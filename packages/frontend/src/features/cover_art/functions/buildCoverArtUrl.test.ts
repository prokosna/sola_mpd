import { describe, expect, it } from "vitest";
import { buildCoverArtUrl } from "./buildCoverArtUrl";

describe("buildCoverArtUrl", () => {
	it("builds a relative resource URL", () => {
		expect(
			buildCoverArtUrl({
				profileName: "home",
				path: "sample.flac",
				version: "1700000000",
				policy: "w0",
			}),
		).toBe(
			"/resources/cover-art?profile=home&path=sample.flac&v=1700000000&policy=w0",
		);
	});

	it("encodes reserved and non-ASCII characters", () => {
		const url = buildCoverArtUrl({
			profileName: "a&b=c",
			path: "dir/#1 ? 100% + \u00e9.flac",
			version: "0",
			policy: "w1",
		});
		const params = new URL(url, "http://localhost").searchParams;

		expect(Object.fromEntries(params)).toEqual({
			profile: "a&b=c",
			path: "dir/#1 ? 100% + \u00e9.flac",
			v: "0",
			policy: "w1",
		});
	});
});
