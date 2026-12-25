export type CoverArtLoadState = {
	wantedUrl?: string;
	/** The image on screen. */
	loadedUrl?: string;
	/** Set only while it is the wanted URL. */
	failedUrl?: string;
};

/** Forgets what no longer applies once the wanted URL changes. */
export function syncCoverArtLoadState(
	state: CoverArtLoadState,
	url: string | undefined,
): CoverArtLoadState {
	if (state.wantedUrl === url) {
		return state;
	}
	return url === undefined
		? {}
		: { wantedUrl: url, loadedUrl: state.loadedUrl };
}

// Load events can arrive after their URL has stopped being wanted.
export function applyCoverArtLoad(
	state: CoverArtLoadState,
	url: string,
): CoverArtLoadState {
	return url === state.wantedUrl ? { wantedUrl: url, loadedUrl: url } : state;
}

export function applyCoverArtError(
	state: CoverArtLoadState,
	url: string,
): CoverArtLoadState {
	if (url === state.wantedUrl) {
		return { wantedUrl: url, failedUrl: url };
	}
	return url === state.loadedUrl ? { wantedUrl: state.wantedUrl } : state;
}

/** Gives up showing the previous image while the wanted one still loads. */
export function dropPreviousCoverArt(
	state: CoverArtLoadState,
): CoverArtLoadState {
	return state.loadedUrl === undefined || state.loadedUrl === state.wantedUrl
		? state
		: { wantedUrl: state.wantedUrl };
}

/**
 * `visibleUrl` undefined means the placeholder. The previous image stays visible
 * while `pendingUrl` loads, until it is dropped.
 */
export function resolveCoverArtDisplay(
	state: CoverArtLoadState,
	url: string | undefined,
): { visibleUrl: string | undefined; pendingUrl: string | undefined } {
	if (url === undefined || url === state.failedUrl) {
		return { visibleUrl: undefined, pendingUrl: undefined };
	}
	return {
		visibleUrl: state.loadedUrl,
		pendingUrl: url === state.loadedUrl ? undefined : url,
	};
}
