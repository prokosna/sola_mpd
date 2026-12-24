import { create } from "@bufbuild/protobuf";
import { MpdProfileSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { describe, expect, it } from "vitest";
import {
	buildRecentlyAddedFastDeltaRequest,
	computeSinceTime,
} from "./recentlyAddedFastFetch";

describe("computeSinceTime", () => {
	it("returns local midnight of the date daysAgo before now", () => {
		const now = new Date(2026, 4, 4, 15, 30, 12, 345);
		expect(computeSinceTime(0, now).getTime()).toBe(
			new Date(2026, 4, 4).getTime(),
		);
		expect(computeSinceTime(90, now).getTime()).toBe(
			new Date(2026, 1, 3).getTime(),
		);
	});

	it("crosses month and year boundaries on calendar days", () => {
		const now = new Date(2026, 0, 2, 0, 1);
		expect(computeSinceTime(2, now).getTime()).toBe(
			new Date(2025, 11, 31).getTime(),
		);
	});

	it("does not mutate the supplied reference time", () => {
		const now = new Date(2026, 4, 4, 12);
		const before = now.getTime();
		computeSinceTime(30, now);
		expect(now.getTime()).toBe(before);
	});
});

describe("buildRecentlyAddedFastDeltaRequest", () => {
	it("searches newest first from the offset without an upper bound", () => {
		const req = buildRecentlyAddedFastDeltaRequest(
			create(MpdProfileSchema, { name: "test" }),
			new Date(0),
			7,
		);
		expect(req.command.case).toBe("search");
		if (req.command.case !== "search") return;
		expect(req.command.value.sort?.descending).toBe(true);
		expect(req.command.value.window).toMatchObject({ start: 7, end: 0 });
	});
});
