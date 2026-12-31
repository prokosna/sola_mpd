import { atom, type PrimitiveAtom } from "jotai";
import { atomEffect } from "jotai-effect";

import { buildDeviceSettingKey } from "../../const/deviceSettingKeys";
import { deviceSettingsRepositoryAtom } from "./deviceSettingsRepositoryAtom";

export type DeviceSettingOverride<T> = { value: T } | undefined;

export type DeviceSettingHandle<T> = {
	key: string;
	overrideAtom: PrimitiveAtom<DeviceSettingOverride<T>>;
};

export type DeviceSettingAtomOptions<T> = {
	deviceSettingKey: string;
	parse: (stored: unknown) => T;
	syncAcrossTabs?: boolean;
};

export function createDeviceSettingAtom<T>(
	options: DeviceSettingAtomOptions<T>,
) {
	const key = buildDeviceSettingKey(options.deviceSettingKey);
	const overrideAtom = atom<DeviceSettingOverride<T>>(undefined);
	const syncAcrossTabs = options.syncAcrossTabs === true;
	const revisionAtom = syncAcrossTabs ? atom(0) : undefined;
	const syncExternalChangeEffectAtom =
		syncAcrossTabs && revisionAtom !== undefined
			? atomEffect((get, set) => {
					const repository = get(deviceSettingsRepositoryAtom);
					if (!repository.subscribe) {
						return;
					}
					return repository.subscribe(key, () => {
						set(overrideAtom, undefined);
						set(revisionAtom, (n) => n + 1);
					});
				})
			: undefined;

	const valueAtom = atom((get) => {
		if (
			syncExternalChangeEffectAtom !== undefined &&
			revisionAtom !== undefined
		) {
			get(syncExternalChangeEffectAtom);
			get(revisionAtom);
		}
		const override = get(overrideAtom);
		if (override !== undefined) {
			return override.value;
		}
		const stored = get(deviceSettingsRepositoryAtom).get<unknown>(key);
		return options.parse(stored);
	});

	return {
		atom: valueAtom,
		handle: { key, overrideAtom } satisfies DeviceSettingHandle<T>,
	};
}
