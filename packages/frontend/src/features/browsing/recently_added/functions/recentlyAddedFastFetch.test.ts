import { create } from "@bufbuild/protobuf";
import { timestampDate } from "@bufbuild/protobuf/wkt";
import {
	type FilterCondition,
	FilterCondition_Operator,
} from "@sola_mpd/shared/src/models/filter_pb.js";
import {
	type MpdRequest,
	MpdResponseSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import { MpdProfileSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { Song_MetadataTag } from "@sola_mpd/shared/src/models/song_pb.js";
import { describe, expect, it } from "vitest";

import type { MpdClient } from "../../../mpd";

import {
	computeSinceTime,
	fetchRecentlyAddedFastDelta,
} from "./recentlyAddedFastFetch";

function captureMpdClient(): {
	client: MpdClient;
	requests: MpdRequest[];
} {
	const requests: MpdRequest[] = [];
	const client: MpdClient = {
		async command(req: MpdRequest) {
			requests.push(req);
			return create(MpdResponseSchema, {
				command: { case: "search", value: { songs: [] } },
			});
		},
		async commandBulk() {
			throw new Error("not used");
		},
	} as unknown as MpdClient;
	return { client, requests };
}

describe("fetchRecentlyAddedFastDelta", () => {
	it("builds a search request with added-since, sort -Added and window offset:", async () => {
		const { client, requests } = captureMpdClient();
		const profile = create(MpdProfileSchema, {
			name: "p",
			host: "h",
			port: 6600,
		});
		const since = new Date("2024-03-15T10:30:00.000Z");

		await fetchRecentlyAddedFastDelta(client, profile, since, 250);

		expect(requests).toHaveLength(1);
		const cmd = requests[0].command;
		if (cmd.case !== "search") {
			throw new Error("expected search request");
		}

		expect(cmd.value.conditions).toHaveLength(1);
		const condition = cmd.value.conditions[0] as FilterCondition;
		expect(condition.operator).toBe(FilterCondition_Operator.ADDED_SINCE);
		expect(condition.tag).toBe(Song_MetadataTag.ADDED_AT);
		if (condition.value?.value.case !== "timestamp") {
			throw new Error("expected timestamp value");
		}
		expect(timestampDate(condition.value.value.value).toISOString()).toBe(
			"2024-03-15T10:30:00.000Z",
		);

		expect(cmd.value.sort?.tag).toBe(Song_MetadataTag.ADDED_AT);
		expect(cmd.value.sort?.descending).toBe(true);
		expect(cmd.value.window?.start).toBe(250);
		expect(cmd.value.window?.end).toBe(0);
	});
});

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
