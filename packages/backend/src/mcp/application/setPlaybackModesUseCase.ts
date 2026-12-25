import type { MpdDeps } from "../types/mpdDeps.js";
import { executeMpdCommand } from "./executeMpdCommand.js";
import { resolveCurrentMpdProfile } from "./resolveCurrentMpdProfile.js";

export type PlaybackModeName = "repeat" | "random" | "single" | "consume";

export type PlaybackModeChange = { mode: PlaybackModeName; enabled: boolean };

const PLAYBACK_MODE_ORDER: PlaybackModeName[] = [
	"repeat",
	"random",
	"single",
	"consume",
];

export async function setPlaybackModesUseCase(
	input: {
		modes: Partial<Record<PlaybackModeName, boolean>>;
		profileName?: string;
	} & MpdDeps,
): Promise<PlaybackModeChange[]> {
	const { mpdClient, mpdProfileStateRepository, modes } = input;
	const profile = resolveCurrentMpdProfile(
		mpdProfileStateRepository,
		input.profileName,
	);
	const changed: PlaybackModeChange[] = [];
	for (const mode of PLAYBACK_MODE_ORDER) {
		const enabled = modes[mode];
		if (enabled === undefined) continue;
		await executeMpdCommand(mpdClient, profile, {
			case: mode,
			value: { enable: enabled },
		});
		changed.push({ mode, enabled });
	}
	return changed;
}
