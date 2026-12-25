export type HttpRequestOptions = {
	headers?: Record<string, string>;
	/** A larger body rejects. */
	maxBytes: number;
	/** Hosts a request or redirect may go to; a leading dot allows subdomains. */
	allowedHosts: string[];
	/** Asked just before a delayed request starts; false rejects it unsent. */
	isStillWanted?: () => boolean;
};

export type HttpResponse = {
	status: number;
	headers: { retryAfter?: string };
	/** Empty unless the status is 2xx. */
	body: Uint8Array;
};

/** The response broke a limit of the request; the server is reachable. */
export class HttpPolicyError extends Error {}

/** The request was given up before it was sent. */
export class HttpRequestSkippedError extends Error {}

export interface HttpClient {
	get: (url: string, options: HttpRequestOptions) => Promise<HttpResponse>;
}
