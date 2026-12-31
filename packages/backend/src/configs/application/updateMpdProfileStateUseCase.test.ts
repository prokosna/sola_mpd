import { create } from "@bufbuild/protobuf";
import {
	MpdProfileSchema,
	type MpdProfileState,
	MpdProfileStateSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { describe, expect, it, vi } from "vitest";
import type { MpdClient } from "../../mpd/services/MpdClient.js";
import type { ConfigRepository } from "../repositories/ConfigRepository.js";
import { updateMpdProfileStateUseCase } from "./updateMpdProfileStateUseCase.js";

describe("updateMpdProfileStateUseCase", () => {
	const makeDeps = () => {
		const repository: ConfigRepository<MpdProfileState> = {
			get: vi.fn(),
			update: vi.fn(),
		};
		const pruneProfiles = vi.fn();
		const mpdClient = { pruneProfiles } as unknown as MpdClient;
		return { repository, mpdClient, pruneProfiles };
	};

	it("persists the profile state and prunes stale MPD profiles", async () => {
		const { repository, mpdClient, pruneProfiles } = makeDeps();
		const activeProfile = create(MpdProfileSchema, {
			name: "main",
			host: "localhost",
			port: 6600,
		});
		const state = create(MpdProfileStateSchema, {
			profiles: [activeProfile],
		});

		await updateMpdProfileStateUseCase(repository, state, mpdClient);

		expect(repository.update).toHaveBeenCalledExactlyOnceWith(state);
		expect(pruneProfiles).toHaveBeenCalledExactlyOnceWith([activeProfile]);
	});

	it("does not prune profiles when persisting fails", async () => {
		const { repository, mpdClient, pruneProfiles } = makeDeps();
		vi.mocked(repository.update).mockImplementationOnce(() => {
			throw new Error("disk full");
		});
		const state = create(MpdProfileStateSchema, { profiles: [] });

		await expect(
			updateMpdProfileStateUseCase(repository, state, mpdClient),
		).rejects.toThrow("disk full");
		expect(pruneProfiles).not.toHaveBeenCalled();
	});

	it("logs and resolves when pruning fails after persisting", async () => {
		const { repository, mpdClient, pruneProfiles } = makeDeps();
		pruneProfiles.mockImplementationOnce(() => {
			throw new Error("prune failed");
		});
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
		const state = create(MpdProfileStateSchema, { profiles: [] });

		await expect(
			updateMpdProfileStateUseCase(repository, state, mpdClient),
		).resolves.toBeUndefined();
		expect(repository.update).toHaveBeenCalledTimes(1);
		expect(errorSpy).toHaveBeenCalledTimes(1);
		errorSpy.mockRestore();
	});
});
