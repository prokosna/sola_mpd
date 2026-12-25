import type { MpdDeps } from "../types/mpdDeps.js";
import { executeMpdCommand } from "./executeMpdCommand.js";
import { resolveCurrentMpdProfile } from "./resolveCurrentMpdProfile.js";

export async function clearQueueUseCase(
	input: { profileName?: string } & MpdDeps,
): Promise<void> {
	const { mpdClient, mpdProfileStateRepository } = input;
	const profile = resolveCurrentMpdProfile(
		mpdProfileStateRepository,
		input.profileName,
	);
	await executeMpdCommand(mpdClient, profile, { case: "clear", value: {} });
}
