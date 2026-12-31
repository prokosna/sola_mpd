import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { create } from "@bufbuild/protobuf";
import {
	MpdProfileSchema,
	MpdProfileStateSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createConfigRepositoriesFile } from "../../configs/repositories/ConfigRepositoryFile.js";
import {
	MpdProfileNotFoundError,
	NoCurrentMpdProfileError,
	resolveCurrentMpdProfile,
} from "./resolveCurrentMpdProfile.js";

describe("resolveCurrentMpdProfile", () => {
	let tempDir: string;
	let errorSpy: ReturnType<typeof vi.spyOn>;

	beforeEach(() => {
		tempDir = fs.mkdtempSync(
			path.join(os.tmpdir(), "sola-mpd-current-mpd-profile-test-"),
		);
		// db/ doesn't exist yet on the first write in a fresh temp dir, so the
		// backup logs a swallowed error; silence it to keep test output clean.
		errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
	});

	afterEach(() => {
		errorSpy.mockRestore();
		vi.restoreAllMocks();
		fs.rmSync(tempDir, { recursive: true, force: true });
	});

	function createRepository() {
		return createConfigRepositoriesFile(path.join(tempDir, "db"))
			.mpdProfileState;
	}

	function profile(name: string) {
		return create(MpdProfileSchema, {
			name,
			host: `${name}.local`,
			port: 6600,
		});
	}

	it("returns the named profile when it matches listMpdProfiles()", () => {
		const repository = createRepository();
		const a = profile("a");
		const b = profile("b");
		repository.update(
			create(MpdProfileStateSchema, { profiles: [a, b], currentProfile: a }),
		);

		expect(resolveCurrentMpdProfile(repository, "b")).toEqual(b);
	});

	it("throws MpdProfileNotFoundError when the named profile does not match", () => {
		const repository = createRepository();
		const a = profile("a");
		repository.update(
			create(MpdProfileStateSchema, { profiles: [a], currentProfile: a }),
		);

		expect(() => resolveCurrentMpdProfile(repository, "missing")).toThrow(
			MpdProfileNotFoundError,
		);
	});

	it("falls back to the workspace default profile when name is omitted", () => {
		const repository = createRepository();
		const a = profile("a");
		repository.update(
			create(MpdProfileStateSchema, { profiles: [a], currentProfile: a }),
		);

		expect(resolveCurrentMpdProfile(repository)).toEqual(a);
	});

	it("throws NoCurrentMpdProfileError when name is omitted and profiles is empty", () => {
		expect(() => resolveCurrentMpdProfile(createRepository())).toThrow(
			NoCurrentMpdProfileError,
		);
	});

	it("throws NoCurrentMpdProfileError when profiles is empty even if currentProfile is stale", () => {
		const repository = createRepository();
		repository.update(
			create(MpdProfileStateSchema, {
				profiles: [],
				currentProfile: profile("deleted"),
			}),
		);

		expect(() => resolveCurrentMpdProfile(repository)).toThrow(
			NoCurrentMpdProfileError,
		);
	});

	it("returns the canonical entry from profiles when currentProfile has stale connection details", () => {
		const repository = createRepository();
		const stale = create(MpdProfileSchema, {
			name: "a",
			host: "old.local",
			port: 6600,
		});
		const updated = create(MpdProfileSchema, {
			name: "a",
			host: "new.local",
			port: 6601,
			password: "secret",
		});
		repository.update(
			create(MpdProfileStateSchema, {
				profiles: [updated],
				currentProfile: stale,
			}),
		);

		expect(resolveCurrentMpdProfile(repository)).toEqual(updated);
	});

	it("falls back to profiles[0] when currentProfile is unset", () => {
		const repository = createRepository();
		const a = profile("a");
		const b = profile("b");
		repository.update(create(MpdProfileStateSchema, { profiles: [a, b] }));

		expect(resolveCurrentMpdProfile(repository)).toEqual(a);
	});

	it("falls back to profiles[0] when currentProfile is no longer in profiles", () => {
		const repository = createRepository();
		const a = profile("a");
		const b = profile("b");
		repository.update(
			create(MpdProfileStateSchema, {
				profiles: [a, b],
				currentProfile: profile("deleted"),
			}),
		);

		expect(resolveCurrentMpdProfile(repository)).toEqual(a);
	});
});
