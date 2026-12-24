import { create } from "@bufbuild/protobuf";
import { MpdProfileSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { describe, expect, it } from "vitest";
import { buildAllSongsFastChunkRequest } from "./allSongsFastFetch";

describe("buildAllSongsFastChunkRequest", () => {
	it("windows an unsorted, unconditional search", () => {
		const req = buildAllSongsFastChunkRequest(
			create(MpdProfileSchema, { name: "test" }),
			10,
			5,
		);
		expect(req.command.case).toBe("search");
		if (req.command.case !== "search") return;
		expect(req.command.value.conditions).toEqual([]);
		expect(req.command.value.sort).toBeUndefined();
		expect(req.command.value.window).toMatchObject({ start: 10, end: 15 });
	});
});
