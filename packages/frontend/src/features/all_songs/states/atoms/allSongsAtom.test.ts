import { create } from "@bufbuild/protobuf";
import { MpdResponseSchema } from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import {
	MpdProfileSchema,
	MpdProfileStateSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { MpdStatsSchema } from "@sola_mpd/shared/src/models/mpd/mpd_stats_pb.js";
import { SongSchema } from "@sola_mpd/shared/src/models/song_pb.js";
import { createStore } from "jotai";
import { describe, expect, it, vi } from "vitest";

import { deviceSettingsRepositoryAtom } from "../../../common";
import type { MpdClient } from "../../../mpd";
import { mpdClientAtom } from "../../../mpd/states/atoms/mpdClientAtom";
import { setSelectedProfileNameActionAtom } from "../../../profile/states/actions/setSelectedProfileNameActionAtom";
import { mpdProfileStateAsyncAtom } from "../../../profile/states/atoms/mpdProfileAtom";
import { allSongsAtom } from "./allSongsAtom";

function setupStore(version: string) {
	let resolveStats: (() => void) | undefined;
	const statsGate = new Promise<void>((resolve) => {
		resolveStats = resolve;
	});

	const command = vi.fn<MpdClient["command"]>(async (req) => {
		if (req.command.case === "stats") {
			await statsGate;
			return create(MpdResponseSchema, {
				command: {
					case: "stats",
					value: { stats: create(MpdStatsSchema, { version }) },
				},
			});
		}
		if (req.command.case === "listAllSongs") {
			return create(MpdResponseSchema, {
				command: {
					case: "listAllSongs",
					value: { songs: [create(SongSchema, { path: "slow.flac" })] },
				},
			});
		}
		throw new Error(`Unexpected command: ${req.command.case}`);
	});

	const profile = create(MpdProfileSchema, {
		name: "default",
		host: "localhost",
		port: 6600,
	});
	const store = createStore();
	store.set(deviceSettingsRepositoryAtom, {
		get: () => undefined,
		set: () => {},
		remove: () => {},
		listKeys: () => [],
	});
	store.set(setSelectedProfileNameActionAtom, "default");
	store.set(
		mpdProfileStateAsyncAtom,
		create(MpdProfileStateSchema, {
			currentProfile: profile,
			profiles: [profile],
		}),
	);
	store.set(mpdClientAtom, { command, commandBulk: vi.fn() });

	return {
		store,
		command,
		finishStats: () => resolveStats?.(),
	};
}

describe("allSongsAtom", () => {
	it("waits for stats before choosing a loader and skips listAllSongs on MPD 0.24+", async () => {
		const { store, command, finishStats } = setupStore("0.24.0");

		expect(store.get(allSongsAtom)).toBeUndefined();
		expect(
			command.mock.calls.some(([req]) => req.command.case === "listAllSongs"),
		).toBe(false);

		finishStats();
		await new Promise((resolve) => setTimeout(resolve, 0));

		expect(store.get(allSongsAtom)).toEqual([]);
		expect(
			command.mock.calls.some(([req]) => req.command.case === "listAllSongs"),
		).toBe(false);
	});

	it("falls back to listAllSongs once stats resolves to MPD < 0.24", async () => {
		const { store, command, finishStats } = setupStore("0.23.5");

		expect(store.get(allSongsAtom)).toBeUndefined();
		finishStats();
		await new Promise((resolve) => setTimeout(resolve, 0));

		store.get(allSongsAtom);
		await new Promise((resolve) => setTimeout(resolve, 0));

		expect(store.get(allSongsAtom)?.map((s) => s.path)).toEqual(["slow.flac"]);
		expect(
			command.mock.calls.some(([req]) => req.command.case === "listAllSongs"),
		).toBe(true);
	});
});
