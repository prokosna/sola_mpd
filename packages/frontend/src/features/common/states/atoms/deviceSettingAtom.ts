import { atom, type PrimitiveAtom } from "jotai";
import { atomEffect } from "jotai-effect";

import { buildDeviceSettingKey } from "../../const/deviceSettingKeys";
import { deviceSettingsRepositoryAtom } from "./deviceSettingsRepositoryAtom";

export type DeviceSettingOverride<T> = { value: T } | undefined;

export type DeviceSettingHandle<T> = {
	key: string;
	overrideAtom: PrimitiveAtom<DeviceSettingOverride<T>>;
};

export function createDeviceSettingAtom<T>(config: {
	deviceSettingKey: string;
	parse: (stored: unknown) => T;
}) {
	const key = buildDeviceSettingKey(config.deviceSettingKey);
	const overrideAtom = atom<DeviceSettingOverride<T>>(undefined);
	const revisionAtom = atom(0);
	const resetFromExternalChangeAtom = atom(null, (_get, set) => {
		set(overrideAtom, undefined);
		set(revisionAtom, (n) => n + 1);
	});
	const syncExternalChangeEffectAtom = atomEffect((get, set) => {
		const repository = get(deviceSettingsRepositoryAtom);
		if (!repository.subscribe) {
			return;
		}
		return repository.subscribe(key, () => {
			set(resetFromExternalChangeAtom);
		});
	});

	const valueAtom = atom((get) => {
		get(syncExternalChangeEffectAtom);
		get(revisionAtom);
		const override = get(overrideAtom);
		if (override !== undefined) {
			return override.value;
		}
		const stored = get(deviceSettingsRepositoryAtom).get<unknown>(key);
		return config.parse(stored);
	});

	return {
		atom: valueAtom,
		handle: { key, overrideAtom } satisfies DeviceSettingHandle<T>,
	};
}
