import {
	createDeviceSettingAtom,
	type DeviceSettingHandle,
} from "../../../../common";
import type { SelectionQueryParam } from "../../types/browserSelection";

export type RememberedSelectionHandle = DeviceSettingHandle<
	SelectionQueryParam | undefined
>;

function parseSelectionQueryParam(
	stored: unknown,
): SelectionQueryParam | undefined {
	if (
		stored &&
		typeof stored === "object" &&
		"key" in (stored as Record<string, unknown>) &&
		"value" in (stored as Record<string, unknown>) &&
		typeof (stored as Record<string, unknown>).key === "string" &&
		typeof (stored as Record<string, unknown>).value === "string"
	) {
		const record = stored as { key: string; value: string };
		return { key: record.key, value: record.value };
	}
	return undefined;
}

/**
 * Device-scoped memory of a browsing page's last selection query param.
 * Supplies a default at entry time only — the URL stays the single source of
 * truth once hydrated, so this is never read back except to seed it.
 */
export function createRememberedSelectionAtom(deviceSettingKey: string) {
	return createDeviceSettingAtom<SelectionQueryParam | undefined>({
		deviceSettingKey,
		parse: parseSelectionQueryParam,
	});
}
