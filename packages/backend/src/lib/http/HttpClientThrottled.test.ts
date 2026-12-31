import { describe, expect, it, vi } from "vitest";
import { createFakeClock } from "../clock/fakeClock.js";
import {
	HttpPolicyError,
	type HttpRequestOptions,
	HttpRequestSkippedError,
	type HttpResponse,
} from "./HttpClient.js";
import {
	HttpClientThrottled,
	type HttpClientThrottledOptions,
} from "./HttpClientThrottled.js";

const options: HttpRequestOptions = { maxBytes: 1, allowedHosts: [] };
const response = (status = 200, retryAfter?: string): HttpResponse => ({
	status,
	headers: { retryAfter },
	body: new Uint8Array(0),
});

function setup(
	minIntervalMs = 1000,
	extraOptions: Partial<
		Omit<HttpClientThrottledOptions, "minIntervalMs" | "clock">
	> = {},
) {
	const { clock, advance } = createFakeClock();
	const started: [string, number][] = [];
	const get = vi.fn(async (url: string) => {
		started.push([url, clock.now()]);
		return response();
	});
	const client = new HttpClientThrottled(
		{ get },
		{ minIntervalMs, clock, ...extraOptions },
	);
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
			["c", 1000],
			["b", 2000],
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

		expect(started.map(([url]) => url)).toEqual(["a", "e", "d", "c"]);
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

	const busy = (retryAfter = "1", status = 503) => {
		return async () => response(status, retryAfter);
	};
	/** Answers each URL from its own script, then with 200. */
	const answer = (
		test: ReturnType<typeof setup>,
		scripts: Record<string, (() => Promise<HttpResponse>)[]>,
	) => {
		const ok = test.get.getMockImplementation() as (
			url: string,
		) => Promise<HttpResponse>;
		test.get.mockImplementation(async (url) => {
			const success = await ok(url);
			return (await scripts[url]?.shift()?.()) ?? success;
		});
	};

	it.each([
		["a 503", busy("1"), 1000],
		["a 429", busy("2", 429), 2000],
		["a zero wait", busy("0"), 1000],
		["a wait of five seconds", busy("5"), 5000],
		["a date", busy("Thu, 01 Jan 1970 00:00:03 GMT"), 3000],
	])(
		"retries after %s, no sooner than asked or than the interval",
		async (_label, outcome, retriedAt) => {
			const test = setup(100);
			answer(test, { a: [outcome] });

			test.request("a");
			await test.advance(10_000);

			expect(test.started).toEqual([
				["a", 0],
				["a", retriedAt],
			]);
			expect(test.results.get("a")).toBe(200);
		},
	);

	it.each([
		["0", 21, 1000],
		["5", 5, 5000],
	])(
		"retries a server asking for %s s only within the budget",
		async (retryAfter, attempts, wait) => {
			const test = setup(0);
			answer(test, {
				a: Array.from({ length: 100 }, () => busy(retryAfter)),
			});

			test.request("a");
			await test.advance(20_000);
			expect(test.get).toHaveBeenCalledTimes(attempts);
			expect(test.results.get("a")).toBe(503);

			// No cooldown, but the last wait still holds.
			test.request("b");
			await test.advance(wait - 1);
			expect(test.results.has("b")).toBe(false);
			await test.advance(1);
			expect(test.results.get("b")).toBe(200);
		},
	);

	it("lets a new request overtake a queued retry, which still completes", async () => {
		const test = setup();
		answer(test, { a: [busy()] });

		test.request("a");
		await test.advance(500);
		test.request("b");
		await test.advance(10_000);

		expect(test.started).toEqual([
			["a", 0],
			["b", 1000],
			["a", 2000],
		]);
		expect([...test.results]).toEqual([
			["b", 200],
			["a", 200],
		]);
	});

	it("returns the last answer when a retry's turn comes too late", async () => {
		const test = setup(11_000);
		answer(test, { a: [busy()] });

		test.request("a");
		await test.advance(500);
		test.request("b");
		await test.advance(21_499);
		expect(test.results.has("a")).toBe(false);
		await test.advance(1);

		expect(test.results.get("a")).toBe(503);
		expect(test.results.get("b")).toBe(200);
		expect(test.get).toHaveBeenCalledTimes(2);
	});

	it("displaces a queued retry when newer requests fill the list", async () => {
		const test = setup();
		answer(test, { a: [busy()] });

		test.request("a");
		await test.advance(500);
		for (const url of ["b", "c", "d"]) {
			test.request(url);
		}
		await test.advance(10_000);

		expect(test.started.map(([url]) => url)).toEqual(["a", "d", "c", "b"]);
		expect(test.results.get("a")).toBeInstanceOf(HttpRequestSkippedError);
	});

	it("does not retry a request that is no longer wanted", async () => {
		const test = setup(0);
		answer(test, { a: [busy()] });
		let isWanted = true;

		test.request("a", { isStillWanted: () => isWanted });
		await test.advance(500);
		isWanted = false;
		await test.advance(10_000);

		expect(test.get).toHaveBeenCalledTimes(1);
		expect(test.results.get("a")).toBeInstanceOf(HttpRequestSkippedError);
	});

	it.each([
		["a longer wait", busy("6"), 6000],
		["no usable wait", busy("soon"), 30_000],
		["a date in the past", busy("Wed, 31 Dec 1969 23:59:00 GMT"), 30_000],
	])(
		"backs off without retrying when a retry meets %s",
		async (_label, outcome, cooldown) => {
			const test = setup(0);
			answer(test, { a: [busy(), outcome] });
			test.request("a");
			await test.advance(1000 + cooldown - 1);
			test.request("b");
			await test.advance(0);

			expect(test.results.get("a")).toBe(503);
			expect(test.results.get("b")).toBeInstanceOf(HttpRequestSkippedError);
			expect(test.get).toHaveBeenCalledTimes(2);
		},
	);

	it("returns a queued retry's answer when a cooldown starts", async () => {
		const test = setup(0);
		answer(test, {
			a: [busy()],
			b: [
				async () => {
					await Promise.resolve();
					return response(503, "60");
				},
			],
		});

		test.request("a");
		test.request("b");
		await test.advance(120_000);

		expect(test.get).toHaveBeenCalledTimes(2);
		expect(test.results.get("a")).toBe(503);
		expect(test.results.get("b")).toBe(503);
	});

	it("does not queue a retry once another request started a cooldown", async () => {
		const test = setup(0);
		answer(test, {
			a: [
				async () => {
					await Promise.resolve();
					return response(503, "1");
				},
			],
			b: [busy("60")],
		});

		test.request("a");
		test.request("b");
		await test.advance(120_000);

		expect(test.get).toHaveBeenCalledTimes(2);
		expect(test.results.get("a")).toBe(503);
		expect(test.results.get("b")).toBe(503);
	});

	it("does not queue a retry when a cooldown starts right after its answer", async () => {
		const test = setup(0);
		answer(test, { a: [busy("1")], b: [busy("60")] });

		test.request("a");
		test.request("b");
		await test.advance(120_000);

		expect(test.get).toHaveBeenCalledTimes(2);
		expect(test.results.get("a")).toBe(503);
		expect(test.results.get("b")).toBe(503);
	});

	it("settles concurrent requests once each, retrying the newest first", async () => {
		const { clock, advance } = createFakeClock();
		const answers: ((value: HttpResponse) => void)[] = [];
		const urls: string[] = [];
		const client = new HttpClientThrottled(
			{
				get: (url) => {
					urls.push(url);
					return new Promise((resolve) => {
						answers.push(resolve);
					});
				},
			},
			{ minIntervalMs: 0, clock },
		);
		const settled = vi.fn();
		for (const url of ["a", "b", "c"]) {
			client.get(url, options).then(({ status }) => settled(url, status));
		}

		// The later requests are answered first.
		for (const i of [2, 0, 1]) {
			answers[i](response(503, "1"));
		}
		await advance(1000);
		for (const resolve of answers.slice(3)) {
			resolve(response());
		}
		await advance(10_000);

		expect(urls).toEqual(["a", "b", "c", "c", "b", "a"]);
		expect(settled.mock.calls).toEqual([
			["c", 200],
			["b", 200],
			["a", 200],
		]);
	});

	it("does not trigger cooldown on a network error when cooldownOnNetworkError is false", async () => {
		const { clock, advance } = createFakeClock();
		const pending: Record<
			string,
			{ resolve: (r: HttpResponse) => void; reject: (e: unknown) => void }
		> = {};
		const get = vi.fn(
			(url: string) =>
				new Promise<HttpResponse>((resolve, reject) => {
					pending[url] = { resolve, reject };
				}),
		);
		const client = new HttpClientThrottled(
			{ get },
			{
				minIntervalMs: 0,
				maxConcurrent: 1,
				cooldownOnNetworkError: false,
				clock,
			},
		);

		const results = new Map<string, unknown>();
		const track = (url: string) =>
			client.get(url, options).then(
				(value) => results.set(url, value.status),
				(error) => results.set(url, error),
			);

		const first = track("release");
		track("queued");
		pending.release.reject(new Error("Timed out after 10000 ms"));
		await first;

		expect(results.get("release")).toBeInstanceOf(Error);
		// Immediate fallback succeeds without waiting 30s; queued request also proceeds.
		const fallback = track("release-group");
		await advance(0);
		expect(get).toHaveBeenCalledTimes(2);
		pending.queued.resolve(response(200));
		await advance(0);
		pending["release-group"].resolve(response(200));
		await fallback;

		expect(results.get("queued")).toBe(200);
		expect(results.get("release-group")).toBe(200);
	});

	it.each([503, 429])(
		"still backs off on HTTP %i even when cooldownOnNetworkError is false",
		async (status) => {
			const { get, request, results, advance } = setup(0, {
				cooldownOnNetworkError: false,
			});
			get.mockImplementationOnce(async () => response(status));
			request("a");
			await advance(0);

			await advance(29_999);
			request("b");
			await advance(0);
			expect(results.get("b")).toBeInstanceOf(HttpRequestSkippedError);
			expect(get).toHaveBeenCalledTimes(1);

			await advance(1);
			request("c");
			await advance(0);
			expect(results.get("c")).toBe(200);
		},
	);

	it("bounds concurrent in-flight requests to maxConcurrent", async () => {
		const { clock, advance } = createFakeClock();
		const pending = new Map<string, (value: HttpResponse) => void>();
		const started: string[] = [];
		let inFlight = 0;
		let maxInFlight = 0;
		const client = new HttpClientThrottled(
			{
				get: (url) => {
					started.push(url);
					inFlight++;
					maxInFlight = Math.max(maxInFlight, inFlight);
					return new Promise((resolve) => {
						pending.set(url, (res) => {
							inFlight--;
							resolve(res);
						});
					});
				},
			},
			{ minIntervalMs: 0, maxConcurrent: 2, clock },
		);

		const results = new Map<string, unknown>();
		for (const url of ["a", "b", "c", "d", "e", "f"]) {
			client.get(url, options).then(
				(value) => results.set(url, value.status),
				(error) => results.set(url, error),
			);
		}
		await advance(0);

		// Two start immediately; among the four waiting, oldest "c" is displaced.
		expect(started).toEqual(["a", "b"]);
		expect(results.get("c")).toBeInstanceOf(HttpRequestSkippedError);

		pending.get("a")?.(response(200));
		await advance(0);
		expect(started).toEqual(["a", "b", "f"]);

		pending.get("b")?.(response(200));
		await advance(0);
		expect(started).toEqual(["a", "b", "f", "e"]);

		pending.get("f")?.(response(200));
		await advance(0);
		expect(started).toEqual(["a", "b", "f", "e", "d"]);

		pending.get("e")?.(response(200));
		pending.get("d")?.(response(200));
		await advance(0);

		expect(maxInFlight).toBe(2);
		for (const url of ["a", "b", "d", "e", "f"]) {
			expect(results.get(url)).toBe(200);
		}
	});

	it("respects both maxConcurrent and minIntervalMs", async () => {
		const { clock, advance } = createFakeClock();
		const pending = new Map<string, (value: HttpResponse) => void>();
		const started: [string, number][] = [];
		const client = new HttpClientThrottled(
			{
				get: (url) => {
					started.push([url, clock.now()]);
					return new Promise((resolve) => {
						pending.set(url, resolve);
					});
				},
			},
			{ minIntervalMs: 1000, maxConcurrent: 1, clock },
		);

		void client.get("a", options);
		void client.get("b", options);
		await advance(2500);
		expect(started).toEqual([["a", 0]]);

		pending.get("a")?.(response(200));
		await advance(0);
		expect(started).toEqual([
			["a", 0],
			["b", 2500],
		]);
	});
});
