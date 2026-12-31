import { afterEach, describe, expect, it, vi } from "vitest";
import { HttpPolicyError } from "./HttpClient.js";
import { HttpClientFetch } from "./HttpClientFetch.js";

const options = {
	maxBytes: 4,
	allowedHosts: ["example.org", ".cdn.example"],
};

const redirect = (location: string, status = 307) =>
	new Response(undefined, { status, headers: { location } });

function setup(...responses: Response[]) {
	const fetchFn = vi.fn(async (_url: URL, _init?: RequestInit) => {
		const response = responses.shift();
		if (response === undefined) {
			throw new Error("No more responses");
		}
		return response;
	});
	return {
		client: new HttpClientFetch(fetchFn as unknown as typeof fetch),
		fetchFn,
	};
}

const streamed = (chunks: number[][], onCancel = () => {}) => {
	const queue = [...chunks];
	return new ReadableStream<Uint8Array>({
		pull(controller) {
			const chunk = queue.shift();
			if (chunk === undefined) {
				controller.close();
			} else {
				controller.enqueue(new Uint8Array(chunk));
			}
		},
		cancel: onCancel,
	});
};

describe("HttpClientFetch", () => {
	afterEach(() => {
		vi.useRealTimers();
	});

	it("returns the body and sends the headers without following itself", async () => {
		const { client, fetchFn } = setup(new Response(new Uint8Array([1, 2])));

		await expect(
			client.get("https://example.org/a", {
				...options,
				headers: { "User-Agent": "x" },
			}),
		).resolves.toEqual({
			status: 200,
			headers: {},
			body: new Uint8Array([1, 2]),
		});
		expect(fetchFn.mock.calls[0][1]).toMatchObject({
			headers: { "User-Agent": "x" },
			redirect: "manual",
		});
	});

	it("follows relative and subdomain redirects", async () => {
		const { client, fetchFn } = setup(
			redirect("/b"),
			redirect("https://n1.cdn.example/c", 302),
			new Response(new Uint8Array([3])),
		);

		await expect(
			client.get("https://example.org/a", options),
		).resolves.toMatchObject({ status: 200, body: new Uint8Array([3]) });
		expect(fetchFn.mock.calls.map(([url]) => String(url))).toEqual([
			"https://example.org/a",
			"https://example.org/b",
			"https://n1.cdn.example/c",
		]);
	});

	it.each([
		["another host", "https://evil.example/x"],
		["a lookalike host", "https://evilcdn.example/x"],
		["a subdomain of an exact host", "https://a.example.org/x"],
		["plain http", "http://example.org/x"],
		["another port", "https://example.org:8443/x"],
		["a user name", "https://user@example.org/x"],
		["a password", "https://:secret@example.org/x"],
	])("does not follow a redirect to %s", async (_label, location) => {
		const { client, fetchFn } = setup(redirect(location));

		await expect(
			client.get("https://example.org/a", options),
		).rejects.toBeInstanceOf(HttpPolicyError);
		expect(fetchFn).toHaveBeenCalledTimes(1);
	});

	it("does not request a disallowed URL at all", async () => {
		const { client, fetchFn } = setup();

		await expect(client.get("http://example.org/", options)).rejects.toThrow(
			HttpPolicyError,
		);
		expect(fetchFn).not.toHaveBeenCalled();
	});

	it.each([
		"https://example.org:8443/",
		"https://user:secret@example.org/",
		"https://:secret@example.org/",
	])("does not request %s, nor repeat its credentials", async (url) => {
		const { client, fetchFn } = setup(new Response("ok"));

		const error = await client.get(url, options).catch((e: unknown) => e);

		expect(error).toBeInstanceOf(HttpPolicyError);
		expect((error as Error).message).not.toMatch(/user|secret/);
		expect(fetchFn).not.toHaveBeenCalled();
	});

	it("accepts the default port written out", async () => {
		const { client } = setup(new Response("ok"));

		await expect(
			client.get("https://example.org:443/", options),
		).resolves.toMatchObject({ status: 200 });
	});

	it("follows five redirects and no more", async () => {
		const hops = (count: number) =>
			Array.from({ length: count }, () => redirect("/next"));
		const five = setup(...hops(5), new Response("ok"));
		await expect(
			five.client.get("https://example.org/", options),
		).resolves.toMatchObject({ status: 200 });

		const six = setup(...hops(6));
		await expect(
			six.client.get("https://example.org/", options),
		).rejects.toThrow("Too many redirects");
		expect(six.fetchFn).toHaveBeenCalledTimes(6);
	});

	it("returns other statuses without a body", async () => {
		const { client } = setup(
			new Response("a long error page", {
				status: 503,
				headers: { "retry-after": "7" },
			}),
		);

		await expect(client.get("https://example.org/", options)).resolves.toEqual({
			status: 503,
			headers: { retryAfter: "7" },
			body: new Uint8Array(0),
		});
	});

	it.each([
		["its Content-Length", [[1]], { "content-length": "5" }],
		[
			"the streamed bytes",
			[
				[1, 2, 3],
				[4, 5],
				[6, 7],
			],
			{},
		],
	])("cancels a body too large by %s", async (_label, chunks, headers) => {
		const cancel = vi.fn();
		const { client } = setup(
			new Response(streamed(chunks, cancel), { headers }),
		);

		await expect(client.get("https://example.org/", options)).rejects.toThrow(
			"larger than 4 bytes",
		);
		expect(cancel).toHaveBeenCalled();
	});

	it("times out the whole call, including a stalled body", async () => {
		vi.useFakeTimers();
		const fetchFn = async (_url: URL, init?: RequestInit) =>
			new Response(
				new ReadableStream({
					start(controller) {
						init?.signal?.addEventListener("abort", () => {
							controller.error(init.signal?.reason);
						});
					},
				}),
			);
		const client = new HttpClientFetch(fetchFn as unknown as typeof fetch);

		const result = expect(
			client.get("https://example.org/", options),
		).rejects.toThrow("Timed out");
		await vi.advanceTimersByTimeAsync(5000);
		await result;
	});

	it("uses a custom timeout when configured", async () => {
		vi.useFakeTimers();
		const fetchFn = async (_url: URL, init?: RequestInit) =>
			new Response(
				new ReadableStream({
					start(controller) {
						init?.signal?.addEventListener("abort", () => {
							controller.error(init.signal?.reason);
						});
					},
				}),
			);
		const client = new HttpClientFetch(fetchFn as unknown as typeof fetch, {
			timeoutMs: 10_000,
		});

		let settled = false;
		const promise = client.get("https://example.org/", options).catch((e) => {
			settled = true;
			throw e;
		});
		const assertion = expect(promise).rejects.toThrow(
			"Timed out after 10000 ms",
		);

		await vi.advanceTimersByTimeAsync(5000);
		expect(settled).toBe(false);
		await vi.advanceTimersByTimeAsync(5000);
		await assertion;
	});
});
