import { describe, expect, it, vi } from "vitest";
import type {
	HttpRequestOptions,
	HttpResponse,
} from "../../lib/http/HttpClient.js";
import { AlbumCoverSourceCoverArtArchive } from "./AlbumCoverSourceCoverArtArchive.js";

const jpeg = new Uint8Array([0xff, 0xd8, 0xff]);

function setup(status: number, body = new Uint8Array(0)) {
	const get = vi.fn(
		async (
			_url: string,
			_options: HttpRequestOptions,
		): Promise<HttpResponse> => ({ status, headers: {}, body }),
	);
	return { get, source: new AlbumCoverSourceCoverArtArchive({ get }) };
}

describe("AlbumCoverSourceCoverArtArchive", () => {
	it.each(["release", "release-group"] as const)(
		"fetches the front cover of a %s",
		async (kind) => {
			const { get, source } = setup(200, jpeg);

			await expect(source.findFrontCover({ kind, id: "abc" })).resolves.toEqual(
				{ data: jpeg, mimeType: "image/jpeg" },
			);
			expect(get).toHaveBeenCalledWith(
				`https://coverartarchive.org/${kind}/abc/front-500`,
				expect.objectContaining({
					maxBytes: 4 * 1024 * 1024,
					allowedHosts: ["coverartarchive.org", "archive.org", ".archive.org"],
				}),
			);
		},
	);

	it("returns undefined for no cover", async () => {
		await expect(
			setup(404).source.findFrontCover({ kind: "release", id: "abc" }),
		).resolves.toBeUndefined();
	});

	it.each([
		["another status", 500, jpeg],
		["a body that is not an image", 200, new Uint8Array([60, 33])],
		["a bitmap", 200, new Uint8Array([66, 77, 0, 0])],
	])("rejects %s", async (_label, status, body) => {
		await expect(
			setup(status, body).source.findFrontCover({ kind: "release", id: "a" }),
		).rejects.toThrow();
	});
});
