import { MpdEvent_EventType } from "@sola_mpd/shared/src/models/mpd/mpd_event_pb.js";
import { useAtomValue, useSetAtom } from "jotai";
import { useEffect } from "react";
import { useNotification } from "../../../lib/mantine/hooks/useNotification";
import { refreshRecentlyAddedSongsActionAtom } from "../../browsing";
import { refreshPlayQueueSongsActionAtom } from "../../play_queue";
import {
	refreshCurrentSongActionAtom,
	refreshPlayerStatusActionAtom,
	refreshPlayerVolumeActionAtom,
} from "../../player";
import {
	refreshPlaylistSongsActionAtom,
	refreshPlaylistsActionAtom,
} from "../../playlist";
import { currentMpdProfileAtom } from "../../profile";
import { refreshStatsActionAtom } from "../../stats";
import { mpdListenerAtom } from "../states/atoms/mpdListenerAtom";

export function MpdEventObserver() {
	const mpdListener = useAtomValue(mpdListenerAtom);
	const profile = useAtomValue(currentMpdProfileAtom);
	const refreshStats = useSetAtom(refreshStatsActionAtom);
	const refreshPlayQueueSongs = useSetAtom(refreshPlayQueueSongsActionAtom);
	const refreshPlaylists = useSetAtom(refreshPlaylistsActionAtom);
	const refreshPlaylistSongs = useSetAtom(refreshPlaylistSongsActionAtom);
	const refreshPlayerVolume = useSetAtom(refreshPlayerVolumeActionAtom);
	const refreshCurrentSong = useSetAtom(refreshCurrentSongActionAtom);
	const refreshPlayerStatus = useSetAtom(refreshPlayerStatusActionAtom);
	const notify = useNotification();
	const refreshRecentlyAddedSongs = useSetAtom(
		refreshRecentlyAddedSongsActionAtom,
	);

	useEffect(() => {
		const refreshRecentlyAdded = () => {
			refreshRecentlyAddedSongs().catch((e) => {
				console.error("Failed to refresh recently added songs:", e);
				notify({
					title: "Failed to refresh recently added songs",
					description: e instanceof Error ? e.message : String(e),
					status: "error",
				});
			});
		};

		if (profile === undefined) {
			return;
		}

		mpdListener.on(MpdEvent_EventType.DATABASE, () => {
			refreshStats();
			refreshRecentlyAdded();
		});
		mpdListener.on(MpdEvent_EventType.UPDATE, () => {
			refreshStats();
			// The database-updating flag lives in the player status.
			refreshPlayerStatus();
		});
		mpdListener.on(MpdEvent_EventType.PLAYLIST, () => {
			refreshPlaylists();
			refreshPlaylistSongs();
		});
		mpdListener.on(MpdEvent_EventType.PLAY_QUEUE, () => {
			refreshPlayQueueSongs();
		});
		mpdListener.on(MpdEvent_EventType.MIXER, () => {
			refreshPlayerVolume();
		});
		mpdListener.on(MpdEvent_EventType.OPTIONS, () => {
			refreshCurrentSong();
			refreshPlayerStatus();
		});
		mpdListener.on(MpdEvent_EventType.PLAYER, () => {
			refreshCurrentSong();
			refreshPlayerStatus();
		});
		mpdListener.onSubscribed((isResubscription) => {
			// State loads on first read; after a reconnect its events may have
			// been missed.
			if (!isResubscription) {
				return;
			}
			refreshCurrentSong();
			refreshPlayerStatus();
			refreshStats();
			refreshPlayQueueSongs();
			refreshPlaylists();
			refreshPlaylistSongs();
			refreshPlayerVolume();
			refreshRecentlyAdded();
		});
		mpdListener.subscribe(profile);

		return () => {
			mpdListener.unsubscribe(profile);
		};
	}, [
		mpdListener,
		notify,
		profile,
		refreshCurrentSong,
		refreshPlayQueueSongs,
		refreshPlayerStatus,
		refreshPlayerVolume,
		refreshPlaylistSongs,
		refreshPlaylists,
		refreshRecentlyAddedSongs,
		refreshStats,
	]);

	return null;
}
