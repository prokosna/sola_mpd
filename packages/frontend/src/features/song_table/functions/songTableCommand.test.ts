import { create } from "@bufbuild/protobuf";
import {
	type MpdRequest,
	MpdResponseSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import {
	type MpdProfile,
	MpdProfileSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { SongSchema } from "@sola_mpd/shared/src/models/song_pb.js";
import { describe, expect, it, vi } from "vitest";
import type { MpdClient } from "../../mpd";

import {
	addSongAndPlay,
	buildAddCommands,
	buildReplaceQueueCommands,
} from "./songTableCommand";

function createProfile(): MpdProfile {
	return create(MpdProfileSchema, {
		name: "test",
		host: "localhost",
		port: 6600,
	});
}

describe("songTableCommand", () => {
	describe("buildAddCommands", () => {
		it("should create add commands for each song", () => {
			const songs = [
				create(SongSchema, { path: "/a.mp3" }),
				create(SongSchema, { path: "/b.mp3" }),
			];
			const profile = createProfile();
			const commands = buildAddCommands(songs, profile);
			expect(commands).toHaveLength(2);
			expect(commands[0].command.case).toBe("add");
			expect(commands[1].command.case).toBe("add");
			if (commands[0].command.case === "add") {
				expect(commands[0].command.value.uri).toBe("/a.mp3");
			}
			if (commands[1].command.case === "add") {
				expect(commands[1].command.value.uri).toBe("/b.mp3");
			}
		});

		it("should return empty array for no songs", () => {
			const commands = buildAddCommands([], createProfile());
			expect(commands).toHaveLength(0);
		});
	});

	describe("buildReplaceQueueCommands", () => {
		it("should start with clear command followed by add commands", () => {
			const songs = [create(SongSchema, { path: "/a.mp3" })];
			const profile = createProfile();
			const commands = buildReplaceQueueCommands(songs, profile);
			expect(commands).toHaveLength(2);
			expect(commands[0].command.case).toBe("clear");
			expect(commands[1].command.case).toBe("add");
		});

		it("should have only clear command for empty songs", () => {
			const commands = buildReplaceQueueCommands([], createProfile());
			expect(commands).toHaveLength(1);
			expect(commands[0].command.case).toBe("clear");
		});
	});

	describe("addSongAndPlay", () => {
		it("adds the song with addid and plays the returned id", async () => {
			const command = vi.fn(async (req: MpdRequest) =>
				create(MpdResponseSchema, {
					command:
						req.command.case === "addid"
							? { case: "addid", value: { id: "42" } }
							: { case: "play", value: {} },
				}),
			);
			const mpdClient = { command } as unknown as MpdClient;

			await addSongAndPlay(
				create(SongSchema, { path: "/a.mp3" }),
				mpdClient,
				createProfile(),
			);

			expect(command.mock.calls.map(([req]) => req.command)).toMatchObject([
				{ case: "addid", value: { uri: "/a.mp3" } },
				{ case: "play", value: { target: { case: "id", value: "42" } } },
			]);
		});

		it("does not play when the add response is unexpected", async () => {
			const command = vi.fn(async () => create(MpdResponseSchema, {}));
			const mpdClient = { command } as unknown as MpdClient;

			await expect(
				addSongAndPlay(
					create(SongSchema, { path: "/a.mp3" }),
					mpdClient,
					createProfile(),
				),
			).rejects.toThrow("Invalid MPD response");
			expect(command).toHaveBeenCalledTimes(1);
		});
	});
});
