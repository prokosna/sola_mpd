import { atomWithDefault } from "jotai/utils";
import { atomWithSync } from "../../../../lib/jotai/atomWithSync";
import {
	buildDeviceSettingKey,
	DEVICE_SETTING_KEY_SONG_TABLE_COLUMN_LAYOUT,
	DEVICE_SETTING_KEY_SONG_TABLE_LAYOUT,
	deviceSettingsRepositoryAtom,
} from "../../../common";
import { migrateSongTableDeviceLayout } from "../../application/migrateSongTableDeviceLayout";
import { DEFAULT_SONG_TABLE_DEVICE_LAYOUT } from "../../const/songTableDefaults";
import type { LegacySongTableColumnLayout } from "../../functions/songTableDeviceLayoutMigration";
import type { SongTableDeviceLayout } from "../../types/songTableTypes";
import { songTableStateRepositoryAtom } from "./songTableStateRepositoryAtom";

export const songTableLayoutKey = buildDeviceSettingKey(
	DEVICE_SETTING_KEY_SONG_TABLE_LAYOUT,
);
const legacySongTableColumnLayoutKey = buildDeviceSettingKey(
	DEVICE_SETTING_KEY_SONG_TABLE_COLUMN_LAYOUT,
);

// Not a per-profile key: column widths and sort order have nothing to do
// with which music library is loaded.

/**
 * One-time migration: legacy device key, then the workspace document's
 * deprecated per-column width/sort, then the defaults. A failed
 * workspace fetch resolves to the defaults for this session only —
 * `repository.set` below is skipped, so the next load retries.
 */
export const songTableDeviceLayoutAsyncAtom = atomWithDefault<
	Promise<SongTableDeviceLayout> | SongTableDeviceLayout
>(async (get) => {
	const repository = get(deviceSettingsRepositoryAtom);
	const stored = repository.get<SongTableDeviceLayout>(songTableLayoutKey);
	if (stored !== undefined) {
		return stored;
	}

	const legacyLayout = repository.get<LegacySongTableColumnLayout>(
		legacySongTableColumnLayoutKey,
	);
	const result = await migrateSongTableDeviceLayout(
		legacyLayout,
		get(songTableStateRepositoryAtom),
	);

	if (result.status === "failed") {
		return DEFAULT_SONG_TABLE_DEVICE_LAYOUT;
	}
	repository.set(songTableLayoutKey, result.layout);
	return result.layout;
});

// `unwrap` resolves to `undefined` until the underlying promise first
// settles, which is exactly the "pending" signal consumers must see instead
// of a painted-in-defaults `{}`.
export const songTableDeviceLayoutAtom = atomWithSync(
	songTableDeviceLayoutAsyncAtom,
);
