import { create } from "@bufbuild/protobuf";
import { MpdProfileSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { vi } from "vitest";
import type { MpdClient } from "../../mpd/services/MpdClient.js";

export const createProfile = () => {
	return create(MpdProfileSchema, {
		name: "default",
		host: "localhost",
		port: 6600,
		password: "",
	});
};

export const createMpdClient = (overrides?: Partial<MpdClient>): MpdClient => {
	return {
		execute: vi.fn(),
		executeBulk: vi.fn(),
		subscribe: vi.fn(),
		unsubscribe: vi.fn(),
		listPlaylistEntries: vi.fn(),
		readEmbeddedPicture: vi.fn(),
		readFolderPicture: vi.fn(),
		readSongTags: vi.fn(),
		pruneProfiles: vi.fn(),
		...overrides,
	};
};
