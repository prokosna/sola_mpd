import { describe, expect, it, vi } from "vitest";
import type {
	HttpRequestOptions,
	HttpResponse,
} from "../../lib/http/HttpClient.js";
import { ReleaseGroupCatalogMusicBrainz } from "./ReleaseGroupCatalogMusicBrainz.js";

const id = "0000000a-1111-2222-3333-444444444444";
const album = { album: "Back in Black", artists: ["AC/DC"] };

function setup(body: string, status = 200) {
	const get = vi.fn(
		async (
			_url: string,
			_options: HttpRequestOptions,
		): Promise<HttpResponse> => ({
			status,
			headers: {},
			body: new TextEncoder().encode(body),
		}),
	);
	const catalog = new ReleaseGroupCatalogMusicBrainz({ get }, "1.2.3");
	return { get, catalog };
}

describe("ReleaseGroupCatalogMusicBrainz", () => {
	it("identifies the application and searches by name", async () => {
		const { get, catalog } = setup(
			JSON.stringify({
				"release-groups": [
					{
						id,
						title: "Back In Black",
						"artist-credit": [{ name: "AC/DC" }],
					},
				],
			}),
		);

		await expect(catalog.findReleaseGroupIds(album)).resolves.toEqual([id]);

		const [url, options] = get.mock.calls[0];
		const parsed = new URL(url);
		expect(parsed.origin + parsed.pathname).toBe(
			"https://musicbrainz.org/ws/2/release-group",
		);
		expect(Object.fromEntries(parsed.searchParams)).toEqual({
			query: 'releasegroup:"Back in Black" AND artist:"AC\\/DC"',
			fmt: "json",
			limit: "10",
		});
		expect(options).toMatchObject({
			headers: {
				"User-Agent": "sola_mpd/1.2.3 ( https://github.com/prokosna/sola_mpd )",
			},
			maxBytes: 1024 * 1024,
			allowedHosts: ["musicbrainz.org"],
		});
	});

	it.each([
		["an error status", "{}", 503],
		["a body that is not JSON", "<html>", 200],
		["an unexpected body", "{}", 200],
	])("rejects %s", async (_label, body, status) => {
		const { catalog } = setup(body, status);

		await expect(catalog.findReleaseGroupIds(album)).rejects.toThrow();
	});
});
