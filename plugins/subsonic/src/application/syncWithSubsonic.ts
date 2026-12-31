import { create } from "@bufbuild/protobuf";
import { getSongMetadataAsString } from "@sola_mpd/shared/src/functions/songMetadata.js";
import {
	type PluginExecuteResponse,
	PluginExecuteResponse_Status,
	PluginExecuteResponseSchema,
} from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";
import {
	type Song,
	Song_MetadataTag,
} from "@sola_mpd/shared/src/models/song_pb.js";

import {
	diffResolvedSongs,
	diffSongs,
} from "../functions/subsonicFunctions.js";
import type { SubsonicApi } from "../services/SubsonicApi.js";
import type { SubsonicSong } from "../types/subsonicTypes.js";

export async function* syncWithSubsonic(
	client: SubsonicApi,
	playlistName: string,
	songs: Song[],
): AsyncGenerator<PluginExecuteResponse, void, unknown> {
	yield create(PluginExecuteResponseSchema, {
		message: "Calculating difference between playlists...",
		progressPercentage: 0,
		status: PluginExecuteResponse_Status.OK,
	});

	let playlist = await client.getOrCreatePlaylist(playlistName);
	const existingSongs = await client.fetchSongs(playlist);

	const fastToAddSongs = diffSongs(songs, existingSongs);
	if (fastToAddSongs !== undefined) {
		const total = fastToAddSongs.length;
		for (const [index, song] of fastToAddSongs.entries()) {
			const title = getSongMetadataAsString(song, Song_MetadataTag.TITLE);
			yield create(PluginExecuteResponseSchema, {
				message: `(${index + 1}/${total}) Adding "${title}" to "${playlistName}"`,
				progressPercentage: Math.floor(((index + 1) / total) * 100),
				status: PluginExecuteResponse_Status.OK,
			});

			const subsonicSong = await client.find(song);
			if (subsonicSong === undefined) {
				yield create(PluginExecuteResponseSchema, {
					message: `Failed to find "${title}" in Subsonic`,
					progressPercentage: Math.floor(((index + 1) / total) * 100),
					status: PluginExecuteResponse_Status.WARN,
				});
				continue;
			}
			await client.add(subsonicSong, playlist);
		}
		return;
	}

	// Resolve all target songs before mutating the remote playlist so a lookup
	// failure never deletes the existing playlist, and previously skipped
	// unfound songs do not trigger unnecessary playlist rebuilds.
	const resolvedSongs: SubsonicSong[] = [];
	const totalLookup = songs.length;
	for (const [index, song] of songs.entries()) {
		const title = getSongMetadataAsString(song, Song_MetadataTag.TITLE);
		const progressPercentage = Math.floor(((index + 1) / totalLookup) * 100);
		yield create(PluginExecuteResponseSchema, {
			message: `(${index + 1}/${totalLookup}) Searching "${title}" in Subsonic`,
			progressPercentage,
			status: PluginExecuteResponse_Status.OK,
		});

		const subsonicSong = await client.find(song);
		if (subsonicSong === undefined) {
			yield create(PluginExecuteResponseSchema, {
				message: `Failed to find "${title}" in Subsonic`,
				progressPercentage,
				status: PluginExecuteResponse_Status.WARN,
			});
			continue;
		}
		resolvedSongs.push(subsonicSong);
	}

	let songsToAdd = diffResolvedSongs(resolvedSongs, existingSongs);
	if (songsToAdd === undefined) {
		yield create(PluginExecuteResponseSchema, {
			message:
				"Existing songs don't match to target songs. Deleting playlist...",
			progressPercentage: 0,
			status: PluginExecuteResponse_Status.OK,
		});
		await client.delete(playlist);
		playlist = await client.getOrCreatePlaylist(playlistName);
		songsToAdd = resolvedSongs;
	}

	const totalAdd = songsToAdd.length;
	for (const [index, subsonicSong] of songsToAdd.entries()) {
		const title = subsonicSong.title ?? "";
		yield create(PluginExecuteResponseSchema, {
			message: `(${index + 1}/${totalAdd}) Adding "${title}" to "${playlistName}"`,
			progressPercentage: Math.floor(((index + 1) / totalAdd) * 100),
			status: PluginExecuteResponse_Status.OK,
		});
		await client.add(subsonicSong, playlist);
	}
}
