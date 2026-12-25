import { describe, expect, it, vi } from "vitest";
import { createFakeClock } from "../clock/fakeClock.js";
import {
	HttpPolicyError,
	type HttpRequestOptions,
	HttpRequestSkippedError,
	type HttpResponse,
} from "./HttpClient.js";
import { HttpClientThrottled } from "./HttpClientThrottled.js";

const options: HttpRequestOptions = { maxBytes: 1, allowedHosts: [] };
const response = (status = 200, retryAfter?: string): HttpResponse => ({
	status,
	headers: { retryAfter },
	body: new Uint8Array(0),
});

function setup(minIntervalMs = 1000) {
	const { clock, advance } = createFakeClock();
	const started: [string, number][] = [];
	const get = vi.fn(async (url: string) => {
		started.push([url, clock.now()]);
		return response();
	});
	const client = new HttpClientThrottled({ get }, { minIntervalMs, clock });
	const results = new Map<string, unknown>();
	const request = (url: string, extra: Partial<HttpRequestOptions> = {}) => {
		client.get(url, { ...options, ...extra }).then(
			(value) => results.set(url, value.status),
			(error) => results.set(url, error),
		);
	};
	return { get, started, request, results, advance };
}

describe("HttpClientThrottled", () => {
	it("keeps the minimum interval between request starts", async () => {
		const { started, request, advance } = setup();

		for (const url of ["a", "b", "c"]) {
			request(url);
		}
		await advance(5000);
		request("d");
		await advance(0);

		expect(started).toEqual([
			["a", 0],
			["b", 1000],
			["c", 2000],
			["d", 5000],
		]);
	});

	it("does not delay anything with no interval", async () => {
		const { started, request, advance } = setup(0);

		for (const url of ["a", "b", "c", "d", "e"]) {
			request(url);
		}
		await advance(0);

		expect(started).toHaveLength(5);
	});

	it("drops the oldest waiting request beyond three", async () => {
		const { started, request, results, advance } = setup();

		for (const url of ["a", "b", "c", "d", "e"]) {
			request(url);
		}
		await advance(10_000);

		expect(started.map(([url]) => url)).toEqual(["a", "c", "d", "e"]);
		expect(results.get("b")).toBeInstanceOf(HttpRequestSkippedError);
	});

	it("does not send a request that is no longer wanted", async () => {
		const { started, request, results, advance } = setup();
		let isWanted = true;
		request("a");
		request("b", { isStillWanted: () => isWanted });
		request("c");

		isWanted = false;
		await advance(10_000);

		expect(started).toEqual([
			["a", 0],
			["c", 1000],
		]);
		expect(results.get("b")).toBeInstanceOf(HttpRequestSkippedError);
	});

	it.each([
		["a 503", async () => response(503), 30_000],
		["a 429", async () => response(429), 30_000],
		["a Retry-After", async () => response(503, "7"), 7000],
		["a long Retry-After", async () => response(503, "86400"), 300_000],
		[
			"a Retry-After date",
			async () => response(503, "Thu, 01 Jan 1970 00:01:00 GMT"),
			60_000,
		],
		[
			"a network failure",
			async (): Promise<HttpResponse> => {
				throw new TypeError("fetch failed");
			},
			30_000,
		],
	])("backs off after %s", async (_label, outcome, cooldown) => {
		const { get, request, results, advance } = setup(0);
		get.mockImplementationOnce(outcome);
		request("a");
		await advance(0);

		await advance(cooldown - 1);
		request("b");
		await advance(0);
		expect(results.get("b")).toBeInstanceOf(HttpRequestSkippedError);
		expect(get).toHaveBeenCalledTimes(1);

		await advance(1);
		request("c");
		await advance(0);
		expect(results.get("c")).toBe(200);
	});

	it("rejects the waiting requests when it starts backing off", async () => {
		const { get, request, results, advance } = setup();
		get.mockImplementationOnce(async () => response(503));
		request("a");
		request("b");
		await advance(0);

		expect(results.get("a")).toBe(503);
		expect(results.get("b")).toBeInstanceOf(HttpRequestSkippedError);
		await advance(10_000);
		expect(get).toHaveBeenCalledTimes(1);
	});

	it.each([
		["a 404", async () => response(404)],
		[
			"a broken limit",
			async (): Promise<HttpResponse> => {
				throw new HttpPolicyError("too large");
			},
		],
	])("does not back off after %s", async (_label, outcome) => {
		const { get, request, results, advance } = setup(0);
		get.mockImplementationOnce(outcome);
		request("a");
		await advance(0);
		request("b");
		await advance(0);

		expect(results.get("b")).toBe(200);
	});
});
