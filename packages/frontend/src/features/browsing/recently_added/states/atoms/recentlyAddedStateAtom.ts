import type { RecentlyAddedState } from "@sola_mpd/shared/src/models/recently_added_pb.js";
import { atomWithDefault } from "jotai/utils";

import { atomWithSync } from "../../../../../lib/jotai/atomWithSync";
import { LoadError } from "../../../../error_notification/types/LoadError";

import { recentlyAddedStateRepositoryAtom } from "./recentlyAddedStateRepositoryAtom";

export const recentlyAddedStateAsyncAtom = atomWithDefault<
	Promise<RecentlyAddedState> | RecentlyAddedState
>(async (get) => {
	const repository = get(recentlyAddedStateRepositoryAtom);
	return await repository.fetch();
});

export const recentlyAddedStateAtom = atomWithSync(
	recentlyAddedStateAsyncAtom,
	{
		toError: (cause) =>
			new LoadError({
				title: "Could not load Recently Added settings",
				notificationId: "recently-added-state-load-error",
				cause,
			}),
	},
);
