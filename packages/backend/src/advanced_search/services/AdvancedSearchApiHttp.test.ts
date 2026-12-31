import {
	AdvancedSearchCommand_SimilarityType,
	AdvancedSearchCommand_TextToMusicType,
} from "@sola_mpd/shared/src/models/advanced_search_pb.js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AdvancedSearchApiHttp } from "./AdvancedSearchApiHttp.js";

const advancedSearchApiHttp = new AdvancedSearchApiHttp();

const endpoint = "http://lainbow.test";

function mockFetch(status: number, body?: unknown) {
	const fetchMock = vi.fn().mockResolvedValue(
		new Response(body === undefined ? "" : JSON.stringify(body), {
			status,
			headers: { "Content-Type": "application/json" },
		}),
	);
	vi.stubGlobal("fetch", fetchMock);
	return fetchMock;
}

const similarInput = {
	endpoint,
	songPath: "a/b.mp3",
	similarityType: AdvancedSearchCommand_SimilarityType.MUQ,
	limit: 10,
};
const textInput = {
	endpoint,
	query: "lofi",
	textToMusicType: AdvancedSearchCommand_TextToMusicType.MUQ_MULAN,
	limit: 10,
};

describe("AdvancedSearchApiHttp", () => {
	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it("maps 404 of similarity search to a not-analyzed error", async () => {
		mockFetch(404, { detail: "Song not found" });
		const result = await advancedSearchApiHttp.searchSimilarSongs(similarInput);
		expect(result).toEqual({
			kind: "error",
			message:
				"This song has not been analyzed yet. Lainbow analyzes new songs automatically, so please try again later.",
		});
	});

	it("maps 422 of similarity search including the detail", async () => {
		mockFetch(422, { detail: "bad model" });
		const result = await advancedSearchApiHttp.searchSimilarSongs(similarInput);
		expect(result).toEqual({
			kind: "error",
			message: "Lainbow cannot run this search: bad model",
		});
	});

	it("throws on other failures of similarity search", async () => {
		mockFetch(500, { detail: "boom" });
		await expect(
			advancedSearchApiHttp.searchSimilarSongs(similarInput),
		).rejects.toThrow("status 500");
	});

	it("returns file paths of similarity search", async () => {
		mockFetch(200, { songs: [{ file_path: "x.mp3" }] });
		const result = await advancedSearchApiHttp.searchSimilarSongs(similarInput);
		expect(result).toEqual({ kind: "songs", filePaths: ["x.mp3"] });
	});

	it("maps 503 of text search to a not-ready error", async () => {
		mockFetch(503, { detail: "engine down" });
		const result = await advancedSearchApiHttp.searchTextToMusic(textInput);
		expect(result).toEqual({
			kind: "error",
			message:
				"Text search is not ready yet. Lainbow's analysis engine is starting up or not running.",
		});
	});

	it("maps 422 of text search including the detail", async () => {
		mockFetch(422, { detail: "query too long" });
		const result = await advancedSearchApiHttp.searchTextToMusic(textInput);
		expect(result).toEqual({
			kind: "error",
			message: "Lainbow cannot run this search: query too long",
		});
	});

	it("returns file paths of text search", async () => {
		mockFetch(200, { songs: [{ file_path: "y.mp3" }] });
		const result = await advancedSearchApiHttp.searchTextToMusic(textInput);
		expect(result).toEqual({ kind: "songs", filePaths: ["y.mp3"] });
	});

	it("returns stats on fetchStats success and throws on non-OK", async () => {
		mockFetch(200, {
			total_songs: 100,
			songs_with_mert: 80,
			songs_with_clap: 70,
			songs_with_muq: 60,
			songs_with_muq_mulan: 50,
			pending_tasks: 2,
			running_tasks: 1,
		});
		const stats = await advancedSearchApiHttp.fetchStats(endpoint);
		expect(stats.totalSongs).toBe(100);
		expect(stats.songsWithAcousticFeatures).toBe(0);
		expect(stats.songsWithMert).toBe(80);
		expect(stats.songsWithClap).toBe(70);
		expect(stats.songsWithMuq).toBe(60);
		expect(stats.songsWithMuqMulan).toBe(50);
		expect(stats.pendingTasks).toBe(2);
		expect(stats.runningTasks).toBe(1);

		mockFetch(500);
		await expect(advancedSearchApiHttp.fetchStats(endpoint)).rejects.toThrow(
			"status 500",
		);
	});

	it("throws on non-OK responses for scanLibrary and analyze", async () => {
		mockFetch(502);
		await expect(advancedSearchApiHttp.scanLibrary(endpoint)).rejects.toThrow(
			"status 502",
		);

		mockFetch(503);
		await expect(advancedSearchApiHttp.analyze(endpoint)).rejects.toThrow(
			"status 503",
		);
	});

	it.each(["http://lainbow.test/", "http://lainbow.test///"])(
		"strips trailing slashes from %s across all methods",
		async (rawEndpoint) => {
			const statsMock = mockFetch(200, {
				total_songs: 1,
				songs_with_mert: 1,
				songs_with_clap: 1,
				songs_with_muq: 1,
				songs_with_muq_mulan: 1,
				pending_tasks: 0,
				running_tasks: 0,
			});
			await advancedSearchApiHttp.fetchStats(rawEndpoint);
			expect(statsMock.mock.calls[0]?.[0]).toBe(
				"http://lainbow.test/api/v1/stats",
			);

			const textMock = mockFetch(200, { songs: [] });
			await advancedSearchApiHttp.searchTextToMusic({
				...textInput,
				endpoint: rawEndpoint,
			});
			expect(textMock.mock.calls[0]?.[0]).toBe(
				"http://lainbow.test/api/v1/songs/search?q=lofi&model_name=muq_mulan&limit=10",
			);

			const similarMock = mockFetch(200, { songs: [] });
			await advancedSearchApiHttp.searchSimilarSongs({
				...similarInput,
				endpoint: rawEndpoint,
			});
			expect(similarMock.mock.calls[0]?.[0]).toBe(
				"http://lainbow.test/api/v1/songs/a%2Fb.mp3/similar?model_name=muq&limit=10",
			);

			const scanMock = mockFetch(200);
			await advancedSearchApiHttp.scanLibrary(rawEndpoint);
			expect(scanMock.mock.calls[0]?.[0]).toBe(
				"http://lainbow.test/api/v1/batch/scan/run",
			);
			expect(scanMock.mock.calls[0]?.[1]?.method).toBe("POST");

			const analyzeMock = mockFetch(200);
			await advancedSearchApiHttp.analyze(rawEndpoint);
			expect(analyzeMock.mock.calls[0]?.[0]).toBe(
				"http://lainbow.test/api/v1/batch/analyze/run",
			);
			expect(analyzeMock.mock.calls[0]?.[1]?.method).toBe("POST");
		},
	);

	it("uses the 20s default timeout when timeoutMs is not provided", async () => {
		const timeoutSpy = vi.spyOn(AbortSignal, "timeout");
		mockFetch(200, { songs: [] });

		await advancedSearchApiHttp.searchTextToMusic(textInput);

		expect(timeoutSpy).toHaveBeenCalledWith(20_000);
		timeoutSpy.mockRestore();
	});

	it("attaches a timeout AbortSignal to fetch calls", async () => {
		const timeoutSpy = vi.spyOn(AbortSignal, "timeout");
		const client = new AdvancedSearchApiHttp({ timeoutMs: 1234 });

		const fetchMock = mockFetch(200, { songs: [] });
		await client.searchTextToMusic(textInput);

		expect(timeoutSpy).toHaveBeenCalledWith(1234);
		expect(fetchMock.mock.calls[0]?.[1]?.signal).toBeInstanceOf(AbortSignal);
		timeoutSpy.mockRestore();
	});

	it("aborts a stalled request when the configured timeout elapses", async () => {
		const client = new AdvancedSearchApiHttp({ timeoutMs: 10 });
		const fetchMock = vi.fn((_url: string, init?: RequestInit) => {
			return new Promise<Response>((_resolve, reject) => {
				init?.signal?.addEventListener("abort", () => {
					reject(init.signal?.reason);
				});
			});
		});
		vi.stubGlobal("fetch", fetchMock);

		await expect(client.fetchStats(endpoint)).rejects.toThrow();
	});
});
