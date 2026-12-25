import { create } from "@bufbuild/protobuf";
import { PlaylistSchema } from "@sola_mpd/shared/src/models/playlist_pb.js";
import { describe, expect, it } from "vitest";

import { validatePlaylistName } from "./validatePlaylistName";

const playlists = [create(PlaylistSchema, { name: "mix" })];

describe("validatePlaylistName", () => {
	it.each([
		["", true, "Playlist name can't be empty."],
		["mix", true, "Playlist name already exists."],
		["new", true, undefined],
		["", false, "Please select a playlist."],
		["gone", false, "Selected playlist doesn't exist."],
		["mix", false, undefined],
	])("validates %j (new: %s)", (name, isNewPlaylist, expected) => {
		expect(validatePlaylistName(name, isNewPlaylist, playlists)).toBe(expected);
	});

	it("knows no existing names while the playlists are loading", () => {
		expect(validatePlaylistName("mix", true, undefined)).toBeUndefined();
		expect(validatePlaylistName("mix", false, undefined)).toBe(
			"Selected playlist doesn't exist.",
		);
	});
});
