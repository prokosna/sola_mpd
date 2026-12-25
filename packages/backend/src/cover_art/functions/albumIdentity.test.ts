import { describe, expect, it } from "vitest";
import { toAlbumIdentity } from "./albumIdentity.js";

const RELEASE = "0000000a-1111-2222-3333-444444444444";
const GROUP = "0000000b-1111-2222-3333-444444444444";

describe("toAlbumIdentity", () => {
	it("reads the IDs, the album and the album artists", () => {
		expect(
			toAlbumIdentity({
				MUSICBRAINZ_ALBUMID: [RELEASE.toUpperCase()],
				MUSICBRAINZ_RELEASEGROUPID: [GROUP],
				Album: [" Blue "],
				AlbumArtist: ["A", "B"],
				Artist: ["C"],
			}),
		).toEqual({
			releaseId: RELEASE,
			releaseGroupId: GROUP,
			album: "Blue",
			artists: ["A", "B"],
		});
	});

	it("falls back to the artists", () => {
		expect(
			toAlbumIdentity({ AlbumArtist: [" "], Artist: ["C"] }).artists,
		).toEqual(["C"]);
	});

	it.each([
		"",
		"not-an-id",
		`${RELEASE}/../x`,
		`${RELEASE} ${GROUP}`,
		RELEASE.slice(1),
	])("ignores the malformed ID %j", (id) => {
		expect(
			toAlbumIdentity({ MUSICBRAINZ_ALBUMID: [id] }).releaseId,
		).toBeUndefined();
	});

	it("is empty for no tags", () => {
		expect(toAlbumIdentity({})).toEqual({ artists: [] });
	});
});
