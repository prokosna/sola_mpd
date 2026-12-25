import type { MpdDeps } from "../types/mpdDeps.js";
import { executeMpdCommand } from "./executeMpdCommand.js";
import { resolveCurrentMpdProfile } from "./resolveCurrentMpdProfile.js";

export type PlaybackAction =
	| "play"
	| "pause"
	| "resume"
	| "stop"
	| "next"
	| "previous"
	| "seek";

export class SeekPositionRequiredError extends Error {
	constructor() {
		super("action=seek requires seek_seconds.");
		this.name = "SeekPositionRequiredError";
	}
}

export async function controlPlaybackUseCase(
	input: {
		action: PlaybackAction;
		queuePosition?: number;
		seekSeconds?: number;
		profileName?: string;
	} & MpdDeps,
): Promise<void> {
	const { mpdClient, mpdProfileStateRepository, action } = input;
	const profile = resolveCurrentMpdProfile(
		mpdProfileStateRepository,
		input.profileName,
	);
	switch (action) {
		case "play":
			await executeMpdCommand(mpdClient, profile, {
				case: "play",
				value:
					input.queuePosition !== undefined
						? { target: { case: "pos", value: String(input.queuePosition) } }
						: {},
			});
			break;
		case "pause":
			await executeMpdCommand(mpdClient, profile, {
				case: "pause",
				value: { pause: true },
			});
			break;
		// MPD ignores pause while stopped; a bare play also unpauses.
		case "resume":
			await executeMpdCommand(mpdClient, profile, {
				case: "play",
				value: {},
			});
			break;
		case "stop":
			await executeMpdCommand(mpdClient, profile, { case: "stop", value: {} });
			break;
		case "next":
			await executeMpdCommand(mpdClient, profile, { case: "next", value: {} });
			break;
		case "previous":
			await executeMpdCommand(mpdClient, profile, {
				case: "previous",
				value: {},
			});
			break;
		case "seek":
			if (input.seekSeconds === undefined) {
				throw new SeekPositionRequiredError();
			}
			await executeMpdCommand(mpdClient, profile, {
				case: "seek",
				value: {
					time: input.seekSeconds,
					target: { case: "current", value: true },
				},
			});
			break;
	}
}
