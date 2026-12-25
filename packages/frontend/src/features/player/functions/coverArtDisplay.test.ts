import { describe, expect, it } from "vitest";
import {
	applyCoverArtError,
	applyCoverArtLoad,
	dropPreviousCoverArt,
	resolveCoverArtDisplay,
	syncCoverArtLoadState,
} from "./coverArtDisplay";

describe("resolveCoverArtDisplay", () => {
	it.each([
		["the first image loads", {}, "a", undefined, "a"],
		["the image is loaded", { loadedUrl: "a" }, "a", "a", undefined],
		["the next image loads", { loadedUrl: "a" }, "b", "a", "b"],
		["the image failed", { failedUrl: "a" }, "a", undefined, undefined],
		["there is no URL", { loadedUrl: "a" }, undefined, undefined, undefined],
	])("when %s", (_label, state, url, visibleUrl, pendingUrl) => {
		expect(resolveCoverArtDisplay(state, url)).toEqual({
			visibleUrl,
			pendingUrl,
		});
	});
});

describe("syncCoverArtLoadState", () => {
	it("keeps the state while the wanted URL is the same", () => {
		const state = { wantedUrl: "a", failedUrl: "a" };

		expect(syncCoverArtLoadState(state, "a")).toBe(state);
	});

	it("keeps the previous image for a new URL", () => {
		expect(
			syncCoverArtLoadState({ wantedUrl: "a", loadedUrl: "a" }, "b"),
		).toEqual({ wantedUrl: "b", loadedUrl: "a" });
	});

	it("forgets a failure when the URL changes", () => {
		expect(
			syncCoverArtLoadState({ wantedUrl: "a", failedUrl: "a" }, "b"),
		).toEqual({ wantedUrl: "b" });
	});

	it("forgets everything when there is no URL", () => {
		expect(
			syncCoverArtLoadState({ wantedUrl: "a", loadedUrl: "a" }, undefined),
		).toEqual({});
	});
});

// a was shown, then b and c were wanted in turn.
const skipped = { wantedUrl: "c", loadedUrl: "a" };

describe("applyCoverArtLoad", () => {
	it("shows the wanted image", () => {
		expect(applyCoverArtLoad(skipped, "c")).toEqual({
			wantedUrl: "c",
			loadedUrl: "c",
		});
	});

	it.each(["a", "b"])("changes nothing for %s", (url) => {
		expect(applyCoverArtLoad(skipped, url)).toBe(skipped);
	});
});

describe("applyCoverArtError", () => {
	it("drops the previous image when the wanted one fails", () => {
		expect(applyCoverArtError(skipped, "c")).toEqual({
			wantedUrl: "c",
			failedUrl: "c",
		});
	});

	it("drops a failing visible image", () => {
		expect(applyCoverArtError(skipped, "a")).toEqual({ wantedUrl: "c" });
	});

	it("ignores a late failure", () => {
		expect(applyCoverArtError(skipped, "b")).toBe(skipped);
	});
});

describe("dropPreviousCoverArt", () => {
	it("drops the previous image only", () => {
		expect(dropPreviousCoverArt(skipped)).toEqual({ wantedUrl: "c" });
	});

	it.each([
		["the wanted image is shown", { wantedUrl: "a", loadedUrl: "a" }],
		["there is no image", { wantedUrl: "a" }],
	])("keeps the state when %s", (_label, state) => {
		expect(dropPreviousCoverArt(state)).toBe(state);
	});
});
