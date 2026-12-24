import {
	buildDeviceLayoutFromServerColumns,
	convertLegacySongTableColumnLayout,
	type LegacySongTableColumnLayout,
} from "../functions/songTableDeviceLayoutMigration";
import type { SongTableStateRepository } from "../repositories/SongTableStateRepository";
import type { SongTableDeviceLayout } from "../types/songTableTypes";

export type SongTableDeviceLayoutMigrationResult =
	| { status: "migrated"; layout: SongTableDeviceLayout }
	| { status: "failed" };

/**
 * Async so a server-only history is never raced by the default winning and
 * getting written first. A failed fetch resolves as "failed"
 * rather than throwing, so the caller can run on defaults without persisting
 * them.
 */
export async function migrateSongTableDeviceLayout(
	legacyLayout: LegacySongTableColumnLayout | undefined,
	songTableStateRepository: SongTableStateRepository,
): Promise<SongTableDeviceLayoutMigrationResult> {
	if (legacyLayout !== undefined) {
		return {
			status: "migrated",
			layout: convertLegacySongTableColumnLayout(legacyLayout),
		};
	}
	try {
		const { columns } = await songTableStateRepository.fetch();
		return {
			status: "migrated",
			layout: buildDeviceLayoutFromServerColumns(columns),
		};
	} catch {
		return { status: "failed" };
	}
}
