import { create } from "@bufbuild/protobuf";
import type { MpdRequest } from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import { MpdProfileStateSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { describe, expect, it, vi } from "vitest";
import { NoCurrentMpdProfileError } from "./resolveCurrentMpdProfile.js";
import { setPlaybackModesUseCase } from "./setPlaybackModesUseCase.js";
import {
	makeMpdClient,
	makeMpdProfileStateRepository,
	makeMpdResponse,
	makeProfile,
} from "./testHelpers.js";

describe("setPlaybackModesUseCase", () => {
	it("applies specified modes in fixed order and skips undefined entries", async () => {
		const profile = makeProfile();
		const repo = makeMpdProfileStateRepository();
		vi.mocked(repo.get).mockReturnValue(
			create(MpdProfileStateSchema, {
				profiles: [profile],
				currentProfile: profile,
			}),
		);
		const sent: MpdRequest[] = [];
		const mpdClient = makeMpdClient((req) => {
			sent.push(req);
			return makeMpdResponse({});
		});

		const changed = await setPlaybackModesUseCase({
			modes: { consume: false, repeat: true },
			mpdClient,
			mpdProfileStateRepository: repo,
		});

		expect(changed).toEqual([
			{ mode: "repeat", enabled: true },
			{ mode: "consume", enabled: false },
		]);
		expect(sent.map((r) => r.command?.case)).toEqual(["repeat", "consume"]);
		expect(sent[0]?.command).toMatchObject({
			case: "repeat",
			value: { enable: true },
		});
		expect(sent[1]?.command).toMatchObject({
			case: "consume",
			value: { enable: false },
		});
	});

	it("returns an empty array and issues no commands when all modes are undefined", async () => {
		const profile = makeProfile();
		const repo = makeMpdProfileStateRepository();
		vi.mocked(repo.get).mockReturnValue(
			create(MpdProfileStateSchema, {
				profiles: [profile],
				currentProfile: profile,
			}),
		);
		const mpdClient = makeMpdClient(() => makeMpdResponse({}));

		const changed = await setPlaybackModesUseCase({
			modes: {},
			mpdClient,
			mpdProfileStateRepository: repo,
		});

		expect(changed).toEqual([]);
		expect(mpdClient.execute).not.toHaveBeenCalled();
	});

	it("throws NoCurrentMpdProfileError when no default profile exists", async () => {
		const mpdClient = makeMpdClient(() => makeMpdResponse({}));

		await expect(
			setPlaybackModesUseCase({
				modes: { random: true },
				mpdClient,
				mpdProfileStateRepository: makeMpdProfileStateRepository(),
			}),
		).rejects.toThrow(NoCurrentMpdProfileError);
	});
});
