import { useAtomValue, useSetAtom } from "jotai";
import { useCallback, useRef } from "react";

import { useNotification } from "../../../../lib/mantine/hooks/useNotification";
import { mpdCapabilitiesAtom } from "../../../mpd/states/atoms/mpdCapabilitiesAtom";
import { loadMoreRecentlyAddedFastStateActionAtom } from "../states/actions/loadMoreRecentlyAddedFastStateActionAtom";
import { recentlyAddedFastStateAtom } from "../states/atoms/recentlyAddedFastStateAtom";

const LOAD_RETRY_BACKOFF_MS = 5_000;

/** Undefined unless the server supports progressive (fast) loading. */
export function useLoadMoreRecentlyAdded(): (() => void) | undefined {
	const notify = useNotification();
	const capabilities = useAtomValue(mpdCapabilitiesAtom);
	const fastState = useAtomValue(recentlyAddedFastStateAtom);
	const loadMore = useSetAtom(loadMoreRecentlyAddedFastStateActionAtom);

	const lastErrorAtRef = useRef<number | undefined>(undefined);
	const hadErrorRef = useRef(fastState.error !== undefined);
	hadErrorRef.current = fastState.error !== undefined;

	const onLoadMore = useCallback(() => {
		if (
			lastErrorAtRef.current !== undefined &&
			Date.now() - lastErrorAtRef.current < LOAD_RETRY_BACKOFF_MS
		) {
			return;
		}
		const wasInError = hadErrorRef.current;
		loadMore()
			.then(() => {
				lastErrorAtRef.current = undefined;
			})
			.catch((err) => {
				lastErrorAtRef.current = Date.now();
				console.error("Failed to load more recently added songs:", err);
				if (!wasInError) {
					notify({
						status: "error",
						title: "Failed to load more recently added songs",
						description: err instanceof Error ? err.message : String(err),
					});
				}
			});
	}, [loadMore, notify]);

	return capabilities?.isMpd024OrLater === true ? onLoadMore : undefined;
}
