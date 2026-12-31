import type { Message } from "@bufbuild/protobuf";
import { createStore } from "jotai";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { browserStateAtom } from "../../browsing/browser/states/atoms/browserStateAtom";
import { browserStateRepositoryAtom } from "../../browsing/browser/states/atoms/browserStateRepositoryAtom";
import { recentlyAddedStateAtom } from "../../browsing/recently_added/states/atoms/recentlyAddedStateAtom";
import { recentlyAddedStateRepositoryAtom } from "../../browsing/recently_added/states/atoms/recentlyAddedStateRepositoryAtom";
import { LoadError } from "../../error_notification/types/LoadError";
import { pluginAtom } from "../../plugin/states/atoms/pluginAtom";
import { pluginStateRepositoryAtom } from "../../plugin/states/atoms/pluginStateRepositoryAtom";
import { mpdProfileStateAtom } from "../../profile/states/atoms/mpdProfileAtom";
import { mpdProfileStateRepositoryAtom } from "../../profile/states/atoms/mpdProfileStateRepositoryAtom";
import { savedSearchesAtom } from "../../search/states/atoms/savedSearchesAtom";
import { savedSearchesRepositoryAtom } from "../../search/states/atoms/savedSearchesRepositoryAtom";
import { songTableServerStateAtom } from "../../song_table/states/atoms/songTableAtom";
import { songTableStateRepositoryAtom } from "../../song_table/states/atoms/songTableStateRepositoryAtom";
import type { StateRepository } from "./StateRepository";

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function failingRepository<T extends Message>(
	cause: Error,
): StateRepository<T> {
	return {
		fetch: async () => {
			throw cause;
		},
		save: () => Promise.resolve(),
	};
}

describe("config state atoms LoadError wrapping", () => {
	const raised: unknown[] = [];

	beforeEach(() => {
		raised.length = 0;
		vi.spyOn(Promise, "reject").mockImplementation((reason) => {
			raised.push(reason);
			return new Promise<never>(() => {});
		});
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it.each([
		{
			name: "mpdProfileStateAtom",
			repoAtom: mpdProfileStateRepositoryAtom,
			stateAtom: mpdProfileStateAtom,
			expectedTitle: "Could not load MPD profiles",
		},
		{
			name: "songTableServerStateAtom",
			repoAtom: songTableStateRepositoryAtom,
			stateAtom: songTableServerStateAtom,
			expectedTitle: "Could not load song table settings",
		},
		{
			name: "browserStateAtom",
			repoAtom: browserStateRepositoryAtom,
			stateAtom: browserStateAtom,
			expectedTitle: "Could not load browser settings",
		},
		{
			name: "recentlyAddedStateAtom",
			repoAtom: recentlyAddedStateRepositoryAtom,
			stateAtom: recentlyAddedStateAtom,
			expectedTitle: "Could not load Recently Added settings",
		},
		{
			name: "savedSearchesAtom",
			repoAtom: savedSearchesRepositoryAtom,
			stateAtom: savedSearchesAtom,
			expectedTitle: "Could not load saved searches",
		},
		{
			name: "pluginAtom",
			repoAtom: pluginStateRepositoryAtom,
			stateAtom: pluginAtom,
			expectedTitle: "Could not load plugins",
		},
	])(
		"wraps $name fetch failures in LoadError",
		async ({ repoAtom, stateAtom, expectedTitle }) => {
			const cause = new Error("transport failed");
			const store = createStore();
			// biome-ignore lint/suspicious/noExplicitAny: Parameterized across heterogeneous StateRepository<T> atoms.
			store.set(repoAtom as any, failingRepository(cause));
			store.sub(stateAtom, () => {});

			await flush();

			expect(raised).toHaveLength(1);
			expect(raised[0]).toBeInstanceOf(LoadError);
			expect((raised[0] as LoadError).title).toBe(expectedTitle);
			expect((raised[0] as LoadError).cause).toBe(cause);
		},
	);
});
