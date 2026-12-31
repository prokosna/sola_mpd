import { MpdPlayerStatus_PlaybackState } from "@sola_mpd/shared/src/models/mpd/mpd_player_pb.js";
import { useAtomValue, useSetAtom } from "jotai";
import { useCallback } from "react";
import { togglePauseActionAtom } from "../states/actions/togglePauseActionAtom";
import { currentSongAtom } from "../states/atoms/currentSongAtom";
import { playerStatusPlaybackStateAtom } from "../states/atoms/playerStatusAtom";

export function usePlayerResumeButton() {
	const currentSong = useAtomValue(currentSongAtom);
	const playerStatusPlaybackState = useAtomValue(playerStatusPlaybackStateAtom);
	const togglePause = useSetAtom(togglePauseActionAtom);

	const onButtonClicked = useCallback(() => {
		togglePause();
	}, [togglePause]);

	const isPlaying =
		playerStatusPlaybackState === MpdPlayerStatus_PlaybackState.PLAY;

	return {
		isPlaying,
		label: isPlaying ? "Pause" : "Resume",
		isDisabled: currentSong === undefined,
		onButtonClicked,
		variant: "transparent",
	};
}
