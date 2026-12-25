import { useCallback, useEffect, useState } from "react";

import { PREVIOUS_COVER_ART_MAX_MS } from "../const/playerTiming";
import {
	applyCoverArtError,
	applyCoverArtLoad,
	type CoverArtLoadState,
	dropPreviousCoverArt,
	resolveCoverArtDisplay,
	syncCoverArtLoadState,
} from "../functions/coverArtDisplay";

export function useCoverArtDisplay(url: string | undefined) {
	const [state, setState] = useState<CoverArtLoadState>({});

	const synced = syncCoverArtLoadState(state, url);
	if (synced !== state) {
		setState(synced);
	}

	const onLoad = useCallback(
		(loadedUrl: string) =>
			setState((prev) => applyCoverArtLoad(prev, loadedUrl)),
		[],
	);
	const onError = useCallback(
		(failedUrl: string) =>
			setState((prev) => applyCoverArtError(prev, failedUrl)),
		[],
	);

	const { visibleUrl, pendingUrl } = resolveCoverArtDisplay(synced, url);
	// Stays true while songs are skipped, so the time counts from the first change.
	const isPreviousShown = visibleUrl !== undefined && pendingUrl !== undefined;
	useEffect(() => {
		if (!isPreviousShown) {
			return;
		}
		const timer = setTimeout(
			() => setState(dropPreviousCoverArt),
			PREVIOUS_COVER_ART_MAX_MS,
		);
		return () => clearTimeout(timer);
	}, [isPreviousShown]);

	return { visibleUrl, pendingUrl, onLoad, onError };
}
