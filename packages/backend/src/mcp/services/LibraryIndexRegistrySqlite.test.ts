import { create } from "@bufbuild/protobuf";
import { SongSchema } from "@sola_mpd/shared/src/models/song_pb.js";
import { describe, expect, it } from "vitest";

import { LibraryIndexRegistrySqlite } from "./LibraryIndexRegistrySqlite.js";

describe("LibraryIndexRegistrySqlite", () => {
	it("returns isolated mirrors per profile key and reuses existing ones", () => {
		const registry = new LibraryIndexRegistrySqlite();
		try {
			const home = registry.forProfile("home\0localhost:6600");
			const studio = registry.forProfile("studio\0localhost:6601");

			home.refreshIfNeeded([create(SongSchema, { path: "home.flac" })]);
			studio.refreshIfNeeded([
				create(SongSchema, { path: "s1.flac" }),
				create(SongSchema, { path: "s2.flac" }),
			]);

			expect(registry.forProfile("home\0localhost:6600")).toBe(home);
			expect(home.stats().song_count).toBe(1);
			expect(studio.stats().song_count).toBe(2);
		} finally {
			registry.close();
		}
	});

	it("closes and drops stale mirrors when profiles are deleted or renamed", () => {
		const registry = new LibraryIndexRegistrySqlite();
		try {
			const oldIndex = registry.forProfile("old\0localhost:6600");
			const keptIndex = registry.forProfile("kept\0localhost:6601");
			oldIndex.refreshIfNeeded([create(SongSchema, { path: "a.flac" })]);
			keptIndex.refreshIfNeeded([create(SongSchema, { path: "b.flac" })]);

			registry.retainProfiles(new Set(["kept\0localhost:6601"]));

			expect(() => oldIndex.querySql("SELECT 1", [], 1)).toThrow();
			expect(keptIndex.stats().song_count).toBe(1);
			expect(registry.forProfile("old\0localhost:6600")).not.toBe(oldIndex);
		} finally {
			registry.close();
		}
	});
});
