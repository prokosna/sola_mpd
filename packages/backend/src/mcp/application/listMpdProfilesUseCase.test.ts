import { create } from "@bufbuild/protobuf";
import {
	type MpdProfile,
	MpdProfileSchema,
	MpdProfileStateSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { describe, expect, it, vi } from "vitest";

import { listMpdProfilesUseCase } from "./listMpdProfilesUseCase.js";
import { makeMpdProfileStateRepository } from "./testHelpers.js";

function profile(name: string): MpdProfile {
	return create(MpdProfileSchema, {
		name,
		host: `${name}.local`,
		port: 6600,
	});
}

describe("listMpdProfilesUseCase", () => {
	it("returns all profiles and the resolved default profile", () => {
		const a = profile("a");
		const b = profile("b");
		const repository = makeMpdProfileStateRepository();
		vi.mocked(repository.get).mockReturnValue(
			create(MpdProfileStateSchema, {
				profiles: [a, b],
				currentProfile: b,
			}),
		);

		expect(
			listMpdProfilesUseCase({ mpdProfileStateRepository: repository }),
		).toEqual({
			defaultProfile: b,
			profiles: [a, b],
		});
	});

	it("falls back to the first profile when currentProfile is unset", () => {
		const a = profile("a");
		const b = profile("b");
		const repository = makeMpdProfileStateRepository();
		vi.mocked(repository.get).mockReturnValue(
			create(MpdProfileStateSchema, {
				profiles: [a, b],
			}),
		);

		expect(
			listMpdProfilesUseCase({ mpdProfileStateRepository: repository }),
		).toEqual({
			defaultProfile: a,
			profiles: [a, b],
		});
	});

	it("returns undefined defaultProfile when no profiles are configured", () => {
		const repository = makeMpdProfileStateRepository();
		vi.mocked(repository.get).mockReturnValue(
			create(MpdProfileStateSchema, { profiles: [] }),
		);

		expect(
			listMpdProfilesUseCase({ mpdProfileStateRepository: repository }),
		).toEqual({
			defaultProfile: undefined,
			profiles: [],
		});
	});
});
