import {
	type HttpClient,
	HttpPolicyError,
	type HttpRequestOptions,
	type HttpResponse,
} from "./HttpClient.js";

const MAX_REDIRECTS = 5;
const DEFAULT_TIMEOUT_MS = 5000;
const REDIRECT_STATUSES = [301, 302, 303, 307, 308];

function checkUrl(url: URL, allowedHosts: string[]): void {
	const isAllowedHost = allowedHosts.some((host) =>
		host.startsWith(".") ? url.hostname.endsWith(host) : url.hostname === host,
	);
	if (
		url.protocol !== "https:" ||
		!isAllowedHost ||
		// Empty for the default port.
		url.port !== "" ||
		url.username !== "" ||
		url.password !== ""
	) {
		throw new HttpPolicyError(`Not allowed: ${url.protocol}//${url.host}`);
	}
}

async function discardBody(response: Response): Promise<void> {
	try {
		await response.body?.cancel();
	} catch {
		// Nothing left to release.
	}
}

async function readBody(
	response: Response,
	maxBytes: number,
): Promise<Uint8Array> {
	const tooLarge = () =>
		new HttpPolicyError(`Response is larger than ${maxBytes} bytes`);
	if (Number(response.headers.get("content-length")) > maxBytes) {
		await discardBody(response);
		throw tooLarge();
	}
	const reader = response.body?.getReader();
	if (reader === undefined) {
		return new Uint8Array(0);
	}
	const chunks: Uint8Array[] = [];
	let length = 0;
	for (;;) {
		const { done, value } = await reader.read();
		if (done) {
			break;
		}
		length += value.byteLength;
		if (length > maxBytes) {
			await reader.cancel().catch(() => {});
			throw tooLarge();
		}
		chunks.push(value);
	}
	return new Uint8Array(Buffer.concat(chunks, length));
}

export type HttpClientFetchOptions = {
	timeoutMs?: number;
};

export class HttpClientFetch implements HttpClient {
	private readonly timeoutMs: number;

	constructor(
		private readonly fetchFn: typeof fetch = fetch,
		options?: HttpClientFetchOptions,
	) {
		this.timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
	}

	async get(url: string, options: HttpRequestOptions): Promise<HttpResponse> {
		// One deadline for every hop and the body.
		const abort = new AbortController();
		const timer = setTimeout(() => {
			abort.abort(new Error(`Timed out after ${this.timeoutMs} ms`));
		}, this.timeoutMs);
		try {
			return await this.follow(new URL(url), options, abort.signal);
		} finally {
			clearTimeout(timer);
		}
	}

	private async follow(
		start: URL,
		{ headers, maxBytes, allowedHosts }: HttpRequestOptions,
		signal: AbortSignal,
	): Promise<HttpResponse> {
		let url = start;
		for (let redirects = 0; ; redirects++) {
			checkUrl(url, allowedHosts);
			const response = await this.fetchFn(url, {
				headers,
				redirect: "manual",
				signal,
			});
			const location = response.headers.get("location");
			if (REDIRECT_STATUSES.includes(response.status) && location !== null) {
				await discardBody(response);
				if (redirects === MAX_REDIRECTS) {
					throw new HttpPolicyError(`Too many redirects from ${start.host}`);
				}
				url = new URL(location, url);
				continue;
			}
			let body: Uint8Array = new Uint8Array(0);
			if (response.ok) {
				body = await readBody(response, maxBytes);
			} else {
				await discardBody(response);
			}
			return {
				status: response.status,
				headers: {
					retryAfter: response.headers.get("retry-after") ?? undefined,
				},
				body,
			};
		}
	}
}
