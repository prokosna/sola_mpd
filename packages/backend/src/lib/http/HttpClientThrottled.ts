import type { Clock } from "../clock/Clock.js";
import {
	type HttpClient,
	HttpPolicyError,
	type HttpRequestOptions,
	HttpRequestSkippedError,
	type HttpResponse,
} from "./HttpClient.js";

const MAX_WAITING = 3;
const COOLDOWN_MS = 30_000;
const MAX_COOLDOWN_MS = 5 * 60_000;

type Waiting = {
	isStillWanted?: () => boolean;
	start: () => void;
	reject: (error: unknown) => void;
};

function cooldownMs(retryAfter: string | undefined, now: number): number {
	const value = retryAfter?.trim() ?? "";
	const ms = /^\d+$/.test(value)
		? Number(value) * 1000
		: Date.parse(value) - now;
	return Number.isFinite(ms) && ms >= 0
		? Math.min(ms, MAX_COOLDOWN_MS)
		: COOLDOWN_MS;
}

/**
 * Spaces out request starts and backs off from a server that is busy or out of
 * reach. A request beyond the waiting limit displaces the oldest waiting one.
 */
export class HttpClientThrottled implements HttpClient {
	private readonly waiting: Waiting[] = [];
	private nextStartAt = 0;
	private cooldownUntil = 0;
	private isDraining = false;

	constructor(
		private readonly httpClient: HttpClient,
		private readonly options: { minIntervalMs: number; clock: Clock },
	) {}

	get(url: string, options: HttpRequestOptions): Promise<HttpResponse> {
		return new Promise((resolve, reject) => {
			if (this.options.clock.now() < this.cooldownUntil) {
				reject(this.coolingDownError());
				return;
			}
			this.waiting.push({
				isStillWanted: options.isStillWanted,
				start: () => {
					this.send(url, options).then(resolve, reject);
				},
				reject,
			});
			void this.drain();
			while (this.waiting.length > MAX_WAITING) {
				this.waiting
					.shift()
					?.reject(new HttpRequestSkippedError("Too many waiting requests"));
			}
		});
	}

	/** Starts every request that is due before its first suspension. */
	private async drain(): Promise<void> {
		if (this.isDraining) {
			return;
		}
		this.isDraining = true;
		const { clock, minIntervalMs } = this.options;
		while (this.waiting.length > 0) {
			const delay = this.nextStartAt - clock.now();
			if (delay > 0) {
				await clock.sleep(delay);
				continue;
			}
			const next = this.waiting.shift() as Waiting;
			try {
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
		this.isDraining = false;
	}

	private async send(
		url: string,
		options: HttpRequestOptions,
	): Promise<HttpResponse> {
		try {
			const response = await this.httpClient.get(url, options);
			if (response.status === 503 || response.status === 429) {
				this.coolDown(
					cooldownMs(response.headers.retryAfter, this.options.clock.now()),
				);
			}
			return response;
		} catch (error) {
			if (!(error instanceof HttpPolicyError)) {
				this.coolDown(COOLDOWN_MS);
			}
			throw error;
		}
	}

	private coolDown(ms: number): void {
		this.cooldownUntil = Math.max(
			this.cooldownUntil,
			this.options.clock.now() + ms,
		);
		if (ms > 0) {
			for (const waiting of this.waiting.splice(0)) {
				waiting.reject(this.coolingDownError());
			}
		}
	}

	private coolingDownError(): HttpRequestSkippedError {
		return new HttpRequestSkippedError("Backing off after a failed request");
	}
}
