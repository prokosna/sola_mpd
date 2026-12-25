import type { MpdDeps } from "../types/mpdDeps.js";
import { executeMpdCommand } from "./executeMpdCommand.js";
import { resolveCurrentMpdProfile } from "./resolveCurrentMpdProfile.js";

export async function addUriToQueueUseCase(
	input: { uri: string; profileName?: string } & MpdDeps,
): Promise<void> {
	const { mpdClient, mpdProfileStateRepository, uri } = input;
	const profile = resolveCurrentMpdProfile(
		mpdProfileStateRepository,
		input.profileName,
	);
	await executeMpdCommand(mpdClient, profile, {
		case: "add",
		value: { uri },
	});
}
