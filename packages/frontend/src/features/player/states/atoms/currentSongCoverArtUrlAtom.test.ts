import { atom, createStore } from "jotai";
import { describe, expect, it, vi } from "vitest";

import { currentSongCoverArtUrlAtom } from "./currentSongCoverArtUrlAtom";

const atoms = vi.hoisted(() => ({
	settings: undefined as
		| { webSourcesEnabled: boolean; musicbrainzContact: string }
		| undefined,
	stats: undefined as { lastUpdated?: { seconds: bigint } } | undefined,
}));

vi.mock("./currentSongAtom", () => ({
	currentSongAtom: atom(() => ({ path: "a.flac" })),
}));
vi.mock("../../../profile", () => ({
	currentMpdProfileAtom: atom(() => ({ name: "p" })),
}));
vi.mock("../../../stats", () => ({ statsAtom: atom(() => atoms.stats) }));
vi.mock("../../../workspace_settings", () => ({
	coverArtSettingsAtom: atom(() => atoms.settings),
}));

const stats = { lastUpdated: { seconds: 12n } };

describe("currentSongCoverArtUrlAtom", () => {
	it.each([
		["stats", undefined, { webSourcesEnabled: false, musicbrainzContact: "" }],
		["workspace settings", stats, undefined],
	])("is undefined until %s are loaded", (_label, loaded, settings) => {
		atoms.stats = loaded;
		atoms.settings = settings;

		expect(createStore().get(currentSongCoverArtUrlAtom)).toBeUndefined();
	});

	it.each([
		[false, "", "w0"],
		[true, "", "w1"],
		[true, "me@example.org", "w2"],
	])(
		"names the policy for web sources %s and contact %j as %s",
		(webSourcesEnabled, musicbrainzContact, policy) => {
			atoms.stats = stats;
			atoms.settings = { webSourcesEnabled, musicbrainzContact };

			const url = createStore().get(currentSongCoverArtUrlAtom) ?? "";

			const params = new URL(url, "http://localhost").searchParams;
			expect([params.get("v"), params.get("policy")]).toEqual(["12", policy]);
			expect(url).not.toContain("example.org");
		},
	);
});
