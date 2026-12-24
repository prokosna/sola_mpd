import { create } from "@bufbuild/protobuf";
import { Song_MetadataTag } from "@sola_mpd/shared/src/models/song_pb.js";
import { SongTableColumnSchema } from "@sola_mpd/shared/src/models/song_table_pb.js";
import { describe, expect, it } from "vitest";
import {
	buildDeviceLayoutFromServerColumns,
	convertLegacySongTableColumnLayout,
	type LegacySongTableColumnLayout,
} from "../functions/songTableDeviceLayoutMigration";
import { migrateSongTableDeviceLayout } from "./migrateSongTableDeviceLayout";

describe("migrateSongTableDeviceLayout", () => {
	it("uses the legacy device layout without touching the server when present", async () => {
		const legacy: LegacySongTableColumnLayout = {
			[String(Song_MetadataTag.TITLE)]: { widthFlex: 150, isSortDesc: false },
		};
		const fetchServerColumns = async () => {
			throw new Error("must not be called when a legacy layout exists");
		};

		const result = await migrateSongTableDeviceLayout(
			legacy,
			fetchServerColumns,
		);

		expect(result).toEqual({
			status: "migrated",
			layout: convertLegacySongTableColumnLayout(legacy),
		});
	});

	// The async ordering is load-bearing: a device with no local key must
	// wait for a slow backend fetch and end up with the server's values,
	// not the defaults.
	it("waits for a slow backend fetch and resolves to the server's values, not the defaults", async () => {
		const serverColumns = [
			create(SongTableColumnSchema, {
				tag: Song_MetadataTag.TITLE,
				widthFlex: 321,
				sortOrder: 0,
				isSortDesc: true,
			}),
		];
		let resolveFetch: (() => void) | undefined;
		const fetchServerColumns = () =>
			new Promise<typeof serverColumns>((resolve) => {
				resolveFetch = () => resolve(serverColumns);
			});

		const resultPromise = migrateSongTableDeviceLayout(
			undefined,
			fetchServerColumns,
		);

		// The fetch has not settled yet; the promise must still be pending.
		let settled = false;
		resultPromise.then(() => {
			settled = true;
		});
		await Promise.resolve();
		expect(settled).toBe(false);

		resolveFetch?.();
		const result = await resultPromise;

		expect(result).toEqual({
			status: "migrated",
			layout: buildDeviceLayoutFromServerColumns(serverColumns),
		});
	});

	it("resolves to 'failed' without throwing when the backend fetch fails", async () => {
		const fetchServerColumns = async (): Promise<never> => {
			throw new Error("network error");
		};

		const result = await migrateSongTableDeviceLayout(
			undefined,
			fetchServerColumns,
		);

		expect(result).toEqual({ status: "failed" });
	});
});
