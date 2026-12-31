import type { Clock } from "../clock/Clock.js";
import {
	type HttpClient,
	HttpPolicyError,
	type HttpRequestOptions,
	HttpRequestSkippedError,
	type HttpResponse,
} from "./HttpClient.js";

const MAX_WAITING = 3;
const MAX_RETRY_WAIT_MS = 5000;
const MIN_RETRY_WAIT_MS = 1000;
const RETRY_BUDGET_MS = 20_000;
const COOLDOWN_MS = 30_000;
const MAX_COOLDOWN_MS = 5 * 60_000;

type Waiting = {
	/** Arrival order, which a retry keeps. */
	order: number;
	/** A retry may not start later than this. */
	retryDeadline: number;
	/** The last answer of a request that is waiting to be retried. */
	busyResponse?: HttpResponse;
	isStillWanted?: () => boolean;
	start: () => void;
	resolve: (response: HttpResponse) => void;
	reject: (error: unknown) => void;
};

/** How long a Retry-After header asks to wait; undefined when it does not say. */
function retryAfterMs(
	header: string | undefined,
	now: number,
): number | undefined {
	const value = header?.trim() ?? "";
	const ms = /^\d+$/.test(value)
		? Number(value) * 1000
		: Date.parse(value) - now;
	return ms >= 0 ? ms : undefined;
}

export type HttpClientThrottledOptions = {
	minIntervalMs: number;
	clock: Clock;
	/** Maximum number of concurrent in-flight requests. Defaults to unbounded. */
	maxConcurrent?: number;
	/** Whether a non-policy error starts a global cooldown. Defaults to true. */
	cooldownOnNetworkError?: boolean;
};

/**
 * Spaces out request starts. The newest waiting request, the likeliest still to
 * be wanted, goes first; beyond the limit the oldest is displaced. A short 503 or
 * 429 is retried within a time budget, else returned; a long or unstated wait,
 * or a failure, rejects everything for a while.
 */
export class HttpClientThrottled implements HttpClient {
	private readonly waiting: Waiting[] = [];
	private readonly maxConcurrent: number;
	private readonly cooldownOnNetworkError: boolean;
	private nextStartAt = 0;
	private cooldownUntil = 0;
	private inFlight = 0;
	private isDraining = false;
	private requestCount = 0;

	constructor(
		private readonly httpClient: HttpClient,
		private readonly options: HttpClientThrottledOptions,
	) {
		this.maxConcurrent = options.maxConcurrent ?? Number.POSITIVE_INFINITY;
		this.cooldownOnNetworkError = options.cooldownOnNetworkError ?? true;
	}

	get(url: string, options: HttpRequestOptions): Promise<HttpResponse> {
		return new Promise((resolve, reject) => {
			if (this.options.clock.now() < this.cooldownUntil) {
				reject(this.coolingDownError());
				return;
			}
			const request: Waiting = {
				order: this.requestCount++,
				retryDeadline: this.options.clock.now() + RETRY_BUDGET_MS,
				isStillWanted: options.isStillWanted,
				start: () => {
					this.inFlight++;
					this.send(url, options)
						.finally(() => {
							this.inFlight--;
							void this.drain();
						})
						.then(({ response, isRetryable }) => {
							// Checked here, in the same turn as the enqueueing: another request may
							// have started a cooldown. `nextStartAt` is the earliest retry start.
							if (
								isRetryable &&
								this.options.clock.now() >= this.cooldownUntil &&
								this.nextStartAt <= request.retryDeadline
							) {
								request.busyResponse = response;
								this.enqueue(request);
							} else {
								resolve(response);
							}
						}, reject);
				},
				resolve,
				reject,
			};
			this.enqueue(request);
		});
	}

	private enqueue(request: Waiting): void {
		const newer = this.waiting.findIndex(({ order }) => order > request.order);
		this.waiting.splice(newer === -1 ? this.waiting.length : newer, 0, request);
		void this.drain();
		while (this.waiting.length > MAX_WAITING) {
			this.waiting
				.shift()
				?.reject(new HttpRequestSkippedError("Too many waiting requests"));
		}
	}

	/** Starts every request that is due before its first suspension. */
	private async drain(): Promise<void> {
		if (this.isDraining) {
			return;
		}
		this.isDraining = true;
		const { clock, minIntervalMs } = this.options;
		try {
			while (this.waiting.length > 0 && this.inFlight < this.maxConcurrent) {
				const delay = this.nextStartAt - clock.now();
				if (delay > 0) {
					await clock.sleep(delay);
					continue;
				}
				const next = this.waiting.pop() as Waiting;
				try {
					if (next.busyResponse && clock.now() > next.retryDeadline) {
						next.resolve(next.busyResponse);
						continue;
					}
					if (next.isStillWanted?.() === false) {
						next.reject(new HttpRequestSkippedError("No longer wanted"));
						continue;
					}
					this.nextStartAt = clock.now() + minIntervalMs;
					next.start();
				} catch (error) {
					next.reject(error);
				}
			}
		} finally {
			this.isDraining = false;
		}
	}

	private async send(
		url: string,
		options: HttpRequestOptions,
	): Promise<{ response: HttpResponse; isRetryable: boolean }> {
		try {
			const response = await this.httpClient.get(url, options);
			const isBusy = response.status === 503 || response.status === 429;
			return {
				response,
				isRetryable: isBusy && this.backOff(response.headers.retryAfter),
			};
		} catch (error) {
			if (!(error instanceof HttpPolicyError) && this.cooldownOnNetworkError) {
				this.coolDown(COOLDOWN_MS);
			}
			throw error;
		}
	}

	/** True when the wait is short enough to try the request again. */
	private backOff(retryAfter: string | undefined): boolean {
		const now = this.options.clock.now();
		const ms = retryAfterMs(retryAfter, now);
		if (ms === undefined || ms > MAX_RETRY_WAIT_MS) {
			this.coolDown(Math.min(ms ?? COOLDOWN_MS, MAX_COOLDOWN_MS));
			return false;
		}
		// The floor keeps a client without an interval from retrying in a loop.
		this.nextStartAt = Math.max(
			this.nextStartAt,
			now + Math.max(ms, MIN_RETRY_WAIT_MS),
		);
		return true;
	}

	private coolDown(ms: number): void {
		this.cooldownUntil = Math.max(
			this.cooldownUntil,
			this.options.clock.now() + ms,
		);
		for (const waiting of this.waiting.splice(0)) {
			if (waiting.busyResponse) {
				waiting.resolve(waiting.busyResponse);
			} else {
				waiting.reject(this.coolingDownError());
			}
		}
	}

	private coolingDownError(): HttpRequestSkippedError {
		return new HttpRequestSkippedError("Backing off after a failed request");
	}
}
