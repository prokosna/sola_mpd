import type { MpdDeps } from "../types/mpdDeps.js";
import { executeMpdCommandsSequentially } from "./executeMpdCommandsSequentially.js";
import { resolveCurrentMpdProfile } from "./resolveCurrentMpdProfile.js";

export type AddUrisToPlaylistResult = {
	added: number;
	failure?: { uri: string; error: unknown };
};

export async function addUrisToPlaylistUseCase(
	input: { name: string; uris: string[] } & MpdDeps & { profileName?: string },
): Promise<AddUrisToPlaylistResult> {
	const { name, uris } = input;
	const profile = resolveCurrentMpdProfile(
		input.mpdProfileStateRepository,
		input.profileName,
	);
	const result = await executeMpdCommandsSequentially(
		input.mpdClient,
		profile,
		uris.map((uri) => ({ case: "playlistadd", value: { name, uri } })),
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
