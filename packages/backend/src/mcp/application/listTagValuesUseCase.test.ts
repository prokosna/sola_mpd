import { create } from "@bufbuild/protobuf";
import { FilterCondition_Operator } from "@sola_mpd/shared/src/models/filter_pb.js";
import type { MpdRequest } from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import { MpdProfileStateSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { Song_MetadataTag } from "@sola_mpd/shared/src/models/song_pb.js";
import { describe, expect, it, vi } from "vitest";
import { UnexpectedMpdResponseError } from "./executeMpdCommand.js";
import { listTagValuesUseCase } from "./listTagValuesUseCase.js";
import { NoCurrentMpdProfileError } from "./resolveCurrentMpdProfile.js";
import {
	makeMpdClient,
	makeMpdProfileStateRepository,
	makeMpdResponse,
	makeProfile,
} from "./testHelpers.js";

function repoWithDefaultProfile() {
	const profile = makeProfile();
	const repo = makeMpdProfileStateRepository();
	vi.mocked(repo.get).mockReturnValue(
		create(MpdProfileStateSchema, {
			profiles: [profile],
			currentProfile: profile,
		}),
	);
	return repo;
}

describe("listTagValuesUseCase", () => {
	it("lists tag values with optional filter conditions and truncates to limit", async () => {
		let captured: MpdRequest | undefined;
		const mpdClient = makeMpdClient((req) => {
			captured = req;
			return makeMpdResponse({
				command: {
					case: "list",
					value: { values: ["Kind of Blue", "Bitches Brew", "Sketches"] },
				},
			});
		});

		const result = await listTagValuesUseCase({
			tag: "album",
			filter: { artist: "Miles Davis" },
			limit: 2,
			mpdClient,
			mpdProfileStateRepository: repoWithDefaultProfile(),
		});

		expect(result).toEqual({
			total: 3,
			values: ["Kind of Blue", "Bitches Brew"],
		});
		expect(captured?.command?.case).toBe("list");
		if (captured?.command?.case === "list") {
			expect(captured.command.value.tag).toBe(Song_MetadataTag.ALBUM);
			expect(captured.command.value.conditions).toHaveLength(1);
			expect(captured.command.value.conditions[0]).toMatchObject({
				tag: Song_MetadataTag.ARTIST,
				operator: FilterCondition_Operator.EQUAL,
			});
		}
	});

	it("sends empty conditions when filter is omitted and handles empty values", async () => {
		let conditionCount = -1;
		const mpdClient = makeMpdClient((req) => {
			if (req.command?.case === "list") {
				conditionCount = req.command.value.conditions.length;
			}
			return makeMpdResponse({
				command: { case: "list", value: { values: [] } },
			});
		});

		const result = await listTagValuesUseCase({
			tag: "genre",
			limit: 10,
			mpdClient,
			mpdProfileStateRepository: repoWithDefaultProfile(),
		});

		expect(conditionCount).toBe(0);
		expect(result).toEqual({ total: 0, values: [] });
	});

	it("throws UnexpectedMpdResponseError when response case mismatches", async () => {
		const mpdClient = makeMpdClient(() => makeMpdResponse({}));

		await expect(
			listTagValuesUseCase({
				tag: "artist",
				limit: 10,
				mpdClient,
				mpdProfileStateRepository: repoWithDefaultProfile(),
			}),
		).rejects.toThrow(UnexpectedMpdResponseError);
	});

	it("throws NoCurrentMpdProfileError when no default profile is configured", async () => {
		const mpdClient = makeMpdClient(() => makeMpdResponse({}));

		await expect(
			listTagValuesUseCase({
				tag: "artist",
				limit: 10,
				mpdClient,
				mpdProfileStateRepository: makeMpdProfileStateRepository(),
			}),
		).rejects.toThrow(NoCurrentMpdProfileError);
	});
});
