import { describe, expect, it } from "vitest";
import { coverArtPolicyTag } from "./coverArtPolicy.js";

describe("coverArtPolicyTag", () => {
	it.each([
		["w0", undefined],
		["w0", { webSourcesEnabled: false, musicbrainzContact: "" }],
		["w0", { webSourcesEnabled: false, musicbrainzContact: "me@x.org" }],
		["w1", { webSourcesEnabled: true, musicbrainzContact: "" }],
		["w2", { webSourcesEnabled: true, musicbrainzContact: "me@x.org" }],
	])("returns %s for %j", (tag, policy) => {
		expect(coverArtPolicyTag(policy)).toBe(tag);
	});
});
