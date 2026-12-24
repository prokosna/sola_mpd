import type { Song } from "@sola_mpd/shared/src/models/song_pb.js";
import { atom } from "jotai";

import { refreshSimilaritySearchSongsActionAtom } from "./refreshSimilaritySearchSongsActionAtom";
import { setIsSimilaritySearchModalOpenActionAtom } from "./setIsSimilaritySearchModalOpenActionAtom";
import { setSimilaritySearchTargetSongActionAtom } from "./setSimilaritySearchTargetSongActionAtom";

export const showSimilarSongsActionAtom = atom(
	null,
	(_get, set, song: Song) => {
		set(setIsSimilaritySearchModalOpenActionAtom, true);
		set(setSimilaritySearchTargetSongActionAtom, song);
		set(refreshSimilaritySearchSongsActionAtom);
	},
);
