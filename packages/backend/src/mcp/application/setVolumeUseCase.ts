import type { MpdDeps } from "../types/mpdDeps.js";
import { executeMpdCommand } from "./executeMpdCommand.js";
import { resolveCurrentMpdProfile } from "./resolveCurrentMpdProfile.js";

export async function setVolumeUseCase(
	input: { volume: number; profileName?: string } & MpdDeps,
): Promise<void> {
	const { mpdClient, mpdProfileStateRepository, volume } = input;
	const profile = resolveCurrentMpdProfile(
		mpdProfileStateRepository,
		input.profileName,
	);
	await executeMpdCommand(mpdClient, profile, {
		case: "setvol",
		value: { vol: volume },
	});
}
