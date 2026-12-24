import { create } from "@bufbuild/protobuf";
import { MpdProfileStateSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { describe, expect, it } from "vitest";
import { findMpdProfile } from "./findMpdProfile.js";

const state = create(MpdProfileStateSchema, {
	profiles: [
		{ name: "home", host: "home.local", port: 6600 },
		{ name: "office", host: "office.local", port: 6600 },
	],
});

describe("findMpdProfile", () => {
	it("returns the profile with the given name", () => {
		expect(findMpdProfile(state, "office")?.host).toBe("office.local");
	});

	it("returns undefined for an unknown name", () => {
		expect(findMpdProfile(state, "elsewhere")).toBeUndefined();
	});
});
