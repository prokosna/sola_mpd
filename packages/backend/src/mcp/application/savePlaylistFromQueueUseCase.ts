import type { MpdDeps } from "../types/mpdDeps.js";
import { executeMpdCommand } from "./executeMpdCommand.js";
import { resolveCurrentMpdProfile } from "./resolveCurrentMpdProfile.js";

export async function savePlaylistFromQueueUseCase(
	input: { name: string } & MpdDeps & { profileName?: string },
): Promise<void> {
	const profile = resolveCurrentMpdProfile(
		input.mpdProfileStateRepository,
		input.profileName,
	);
	await executeMpdCommand(input.mpdClient, profile, {
		case: "save",
		value: { name: input.name },
	});
}
