import { createStore } from "jotai";
import { describe, expect, it, vi } from "vitest";

import { buildDeviceSettingKey } from "../../const/deviceSettingKeys";
import type { DeviceSettingsRepository } from "../../repositories/DeviceSettingsRepository";
import { createDeviceSettingAtom } from "./deviceSettingAtom";
import { deviceSettingsRepositoryAtom } from "./deviceSettingsRepositoryAtom";

const KEY = "sampleSetting";
const FULL_KEY = buildDeviceSettingKey(KEY);

function createFakeDeviceSettingsRepository(
	initial: Record<string, unknown> = {},
): DeviceSettingsRepository {
	const backing = new Map<string, unknown>(Object.entries(initial));
	return {
		get: vi.fn((k: string, defaultValue?: unknown) =>
			backing.has(k) ? backing.get(k) : defaultValue,
		) as DeviceSettingsRepository["get"],
		set: vi.fn((k: string, value: unknown) => {
			backing.set(k, value);
		}) as DeviceSettingsRepository["set"],
		remove: vi.fn((k: string) => {
			backing.delete(k);
		}) as DeviceSettingsRepository["remove"],
		listKeys: vi.fn((prefix: string) =>
			[...backing.keys()].filter((k) => k.startsWith(prefix)),
		) as DeviceSettingsRepository["listKeys"],
	};
}

describe("createDeviceSettingAtom", () => {
	it("reads and parses the stored value from deviceSettingsRepositoryAtom", () => {
		const { atom: settingAtom } = createDeviceSettingAtom({
			deviceSettingKey: KEY,
			parse: (stored) => (typeof stored === "string" ? stored : "fallback"),
		});
		const store = createStore();
		store.set(
			deviceSettingsRepositoryAtom,
			createFakeDeviceSettingsRepository({ [FULL_KEY]: "custom" }),
		);

		expect(store.get(settingAtom)).toBe("custom");
	});

	it("returns the parsed fallback when the key is missing or invalid", () => {
		const { atom: settingAtom } = createDeviceSettingAtom({
			deviceSettingKey: KEY,
			parse: (stored) => (typeof stored === "number" ? stored : 42),
		});
		const store = createStore();
		store.set(
			deviceSettingsRepositoryAtom,
			createFakeDeviceSettingsRepository({ [FULL_KEY]: "not-a-number" }),
		);

		expect(store.get(settingAtom)).toBe(42);
	});

	it("prefers the in-memory override atom once set, including undefined", () => {
		const { atom: settingAtom, handle } = createDeviceSettingAtom<
			string | undefined
		>({
			deviceSettingKey: KEY,
			parse: (stored) => (typeof stored === "string" ? stored : undefined),
		});
		const store = createStore();
		store.set(
			deviceSettingsRepositoryAtom,
			createFakeDeviceSettingsRepository({ [FULL_KEY]: "stored" }),
		);

		expect(store.get(settingAtom)).toBe("stored");

		store.set(handle.overrideAtom, { value: "updated" });
		expect(store.get(settingAtom)).toBe("updated");

		store.set(handle.overrideAtom, { value: undefined });
		expect(store.get(settingAtom)).toBeUndefined();
	});

	it("subscribes to external repository changes while mounted when syncAcrossTabs is true, clears overrides, and unsubscribes on unmount", () => {
		const { atom: settingAtom, handle } = createDeviceSettingAtom<string>({
			deviceSettingKey: KEY,
			parse: (stored) => (typeof stored === "string" ? stored : "fallback"),
			syncAcrossTabs: true,
		});
		const backing = new Map<string, unknown>([[FULL_KEY, "initial"]]);
		const listeners = new Set<() => void>();
		const unsubscribeSpy = vi.fn();
		const subscribeSpy = vi.fn((key: string, listener: () => void) => {
			if (key === FULL_KEY) {
				listeners.add(listener);
			}
			return () => {
				listeners.delete(listener);
				unsubscribeSpy();
			};
		});

		const repository: DeviceSettingsRepository = {
			...createFakeDeviceSettingsRepository(),
			get: vi.fn((k: string, defaultValue?: unknown) =>
				backing.has(k) ? backing.get(k) : defaultValue,
			) as DeviceSettingsRepository["get"],
			subscribe: subscribeSpy,
		};

		const store = createStore();
		store.set(deviceSettingsRepositoryAtom, repository);

		const onAtomChange = vi.fn();
		const unsubAtom = store.sub(settingAtom, onAtomChange);

		expect(subscribeSpy).toHaveBeenCalledTimes(1);
		expect(subscribeSpy).toHaveBeenCalledWith(FULL_KEY, expect.any(Function));
		expect(store.get(settingAtom)).toBe("initial");

		// Even with an in-memory override set, an external change re-reads the repo.
		store.set(handle.overrideAtom, { value: "in-tab" });
		expect(store.get(settingAtom)).toBe("in-tab");

		backing.set(FULL_KEY, "from-other-tab");
		for (const listener of listeners) {
			listener();
		}

		expect(store.get(settingAtom)).toBe("from-other-tab");
		expect(store.get(handle.overrideAtom)).toBeUndefined();

		unsubAtom();
		expect(unsubscribeSpy).toHaveBeenCalledTimes(1);
	});

	it("does not subscribe to external repository changes by default (syncAcrossTabs omitted or false)", () => {
		const { atom: settingAtom } = createDeviceSettingAtom<string>({
			deviceSettingKey: KEY,
			parse: (stored) => (typeof stored === "string" ? stored : "fallback"),
		});
		const backing = new Map<string, unknown>([[FULL_KEY, "initial"]]);
		const subscribeSpy = vi.fn(() => () => {});

		const repository: DeviceSettingsRepository = {
			...createFakeDeviceSettingsRepository(),
			get: vi.fn((k: string, defaultValue?: unknown) =>
				backing.has(k) ? backing.get(k) : defaultValue,
			) as DeviceSettingsRepository["get"],
			subscribe: subscribeSpy,
		};

		const store = createStore();
		store.set(deviceSettingsRepositoryAtom, repository);

		const onAtomChange = vi.fn();
		const unsubAtom = store.sub(settingAtom, onAtomChange);

		expect(subscribeSpy).not.toHaveBeenCalled();
		expect(store.get(settingAtom)).toBe("initial");

		backing.set(FULL_KEY, "from-other-tab");
		expect(store.get(settingAtom)).toBe("initial");
		expect(onAtomChange).not.toHaveBeenCalled();

		unsubAtom();
	});
});
