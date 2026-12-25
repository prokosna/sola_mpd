import type { MpdDeps } from "../types/mpdDeps.js";
import { executeMpdCommandsSequentially } from "./executeMpdCommandsSequentially.js";
import { resolveCurrentMpdProfile } from "./resolveCurrentMpdProfile.js";

export type AddUrisToQueueResult = {
	added: number;
	failure?: { uri: string; error: unknown };
};

export async function addUrisToQueueUseCase(
	input: { uris: string[]; profileName?: string } & MpdDeps,
): Promise<AddUrisToQueueResult> {
	const { mpdClient, mpdProfileStateRepository, uris } = input;
	const profile = resolveCurrentMpdProfile(
		mpdProfileStateRepository,
		input.profileName,
	);
	const result = await executeMpdCommandsSequentially(
		mpdClient,
		profile,
		uris.map((uri) => ({ case: "add", value: { uri } })),
	);
	if (result.failure === undefined) {
		return { added: result.completed };
	}
	return {
		added: result.completed,
		failure: {
			uri: uris[result.failure.index] as string,
			error: result.failure.error,
		},
	};
}
