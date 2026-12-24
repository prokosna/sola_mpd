import { describe, expect, it } from "vitest";
import { coverArtPolicyTag } from "./coverArtPolicy.js";

describe("coverArtPolicyTag", () => {
	it.each([
		["w0", { webSourcesEnabled: false }],
		["w1", { webSourcesEnabled: true }],
		["w0", undefined],
	])("returns %s for %j", (tag, policy) => {
		expect(coverArtPolicyTag(policy)).toBe(tag);
	});
});
