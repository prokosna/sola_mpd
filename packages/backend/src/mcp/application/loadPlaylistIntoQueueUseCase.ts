import { findSkippedPlaylistUris } from "../functions/findSkippedPlaylistUris.js";
import type { MpdDeps } from "../types/mpdDeps.js";
import {
	executeMpdCommand,
	UnexpectedMpdResponseError,
} from "./executeMpdCommand.js";
import { resolveCurrentMpdProfile } from "./resolveCurrentMpdProfile.js";

export class PlaylistQueueReadbackError extends Error {
	constructor(playlistName: string, cause: unknown) {
		super(
			`Loaded playlist "${playlistName}" into the queue, but could not read the queue back to find skipped songs: ${cause instanceof Error ? cause.message : String(cause)}`,
			{ cause },
		);
		this.name = "PlaylistQueueReadbackError";
	}
}

export type LoadPlaylistResult = {
	requested: number;
	skippedUris: string[];
};

export async function loadPlaylistIntoQueueUseCase(
	input: { name: string } & MpdDeps & { profileName?: string },
): Promise<LoadPlaylistResult> {
	const { mpdClient, name } = input;
	const profile = resolveCurrentMpdProfile(
		input.mpdProfileStateRepository,
		input.profileName,
	);
	const playlistRes = await executeMpdCommand(mpdClient, profile, {
		case: "listplaylistinfo",
		value: { name },
	});
	if (playlistRes.command?.case !== "listplaylistinfo") {
		throw new UnexpectedMpdResponseError("listplaylistinfo");
	}
	const uris = playlistRes.command.value.songs.map((song) => song.path);
	const statusRes = await executeMpdCommand(mpdClient, profile, {
		case: "status",
		value: {},
	});
	if (
		statusRes.command?.case !== "status" ||
		statusRes.command.value.status === undefined
	) {
		throw new UnexpectedMpdResponseError("status");
	}
	const queueLengthBefore = statusRes.command.value.status.playQueueLength;
	await executeMpdCommand(mpdClient, profile, {
		case: "load",
		value: { name },
	});
	let appendedUris: string[];
	try {
		const queueRes = await executeMpdCommand(mpdClient, profile, {
			case: "playlistinfo",
			value: {},
		});
		if (queueRes.command?.case !== "playlistinfo") {
			throw new UnexpectedMpdResponseError("playlistinfo");
		}
		appendedUris = queueRes.command.value.songs
			.slice(queueLengthBefore)
			.map((song) => song.path);
	} catch (err) {
		throw new PlaylistQueueReadbackError(name, err);
	}
	return {
		requested: uris.length,
		skippedUris: findSkippedPlaylistUris(uris, appendedUris),
	};
}
