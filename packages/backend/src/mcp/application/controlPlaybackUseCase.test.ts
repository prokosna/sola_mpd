import { create } from "@bufbuild/protobuf";
import type { MpdRequest } from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import { MpdProfileStateSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { describe, expect, it, vi } from "vitest";
import {
	controlPlaybackUseCase,
	SeekPositionRequiredError,
} from "./controlPlaybackUseCase.js";
import { NoCurrentMpdProfileError } from "./resolveCurrentMpdProfile.js";
import {
	makeMpdClient,
	makeMpdProfileStateRepository,
	makeMpdResponse,
	makeProfile,
} from "./testHelpers.js";

function setup() {
	const profile = makeProfile();
	const repo = makeMpdProfileStateRepository();
	vi.mocked(repo.get).mockReturnValue(
		create(MpdProfileStateSchema, {
			profiles: [profile],
			currentProfile: profile,
		}),
	);
	const requests: MpdRequest[] = [];
	const mpdClient = makeMpdClient((req) => {
		requests.push(req);
		return makeMpdResponse({});
	});
	return { profile, repo, mpdClient, requests };
}

describe("controlPlaybackUseCase", () => {
	it("plays without position or with explicit queuePosition", async () => {
		const { repo, mpdClient, requests } = setup();

		await controlPlaybackUseCase({
			action: "play",
			mpdClient,
			mpdProfileStateRepository: repo,
		});
		await controlPlaybackUseCase({
			action: "play",
			queuePosition: 4,
			mpdClient,
			mpdProfileStateRepository: repo,
		});

		expect(requests[0]?.command).toEqual({
			case: "play",
			value: expect.objectContaining({ target: { case: undefined } }),
		});
		expect(requests[1]?.command).toMatchObject({
			case: "play",
			value: { target: { case: "pos", value: "4" } },
		});
	});

	it("maps pause, resume, stop, next, and previous to MPD commands", async () => {
		const { repo, mpdClient, requests } = setup();

		for (const action of [
			"pause",
			"resume",
			"stop",
			"next",
			"previous",
		] as const) {
			await controlPlaybackUseCase({
				action,
				mpdClient,
				mpdProfileStateRepository: repo,
			});
		}

		expect(requests[0]?.command).toMatchObject({
			case: "pause",
			value: { pause: true },
		});
		expect(requests[1]?.command?.case).toBe("play");
		expect(requests[2]?.command?.case).toBe("stop");
		expect(requests[3]?.command?.case).toBe("next");
		expect(requests[4]?.command?.case).toBe("previous");
	});

	it("seeks to seekSeconds on the current song", async () => {
		const { repo, mpdClient, requests } = setup();

		await controlPlaybackUseCase({
			action: "seek",
			seekSeconds: 42,
			mpdClient,
			mpdProfileStateRepository: repo,
		});

		expect(requests[0]?.command).toMatchObject({
			case: "seek",
			value: { time: 42, target: { case: "current", value: true } },
		});
	});

	it("throws SeekPositionRequiredError when action=seek omits seekSeconds", async () => {
		const { repo, mpdClient } = setup();

		await expect(
			controlPlaybackUseCase({
				action: "seek",
				mpdClient,
				mpdProfileStateRepository: repo,
			}),
		).rejects.toThrow(SeekPositionRequiredError);
		expect(mpdClient.execute).not.toHaveBeenCalled();
	});

	it("throws NoCurrentMpdProfileError when no default profile is set", async () => {
		const mpdClient = makeMpdClient(() => makeMpdResponse({}));

		await expect(
			controlPlaybackUseCase({
				action: "stop",
				mpdClient,
				mpdProfileStateRepository: makeMpdProfileStateRepository(),
			}),
		).rejects.toThrow(NoCurrentMpdProfileError);
		expect(mpdClient.execute).not.toHaveBeenCalled();
	});
});
