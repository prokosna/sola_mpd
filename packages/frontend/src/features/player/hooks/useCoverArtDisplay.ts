import { useCallback, useState } from "react";

import {
	applyCoverArtError,
	applyCoverArtLoad,
	type CoverArtLoadState,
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

	return { ...resolveCoverArtDisplay(synced, url), onLoad, onError };
}
