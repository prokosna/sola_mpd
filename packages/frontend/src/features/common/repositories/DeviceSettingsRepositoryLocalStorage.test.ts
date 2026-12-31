import { beforeEach, describe, expect, it, vi } from "vitest";

import { DeviceSettingsRepositoryLocalStorage } from "./DeviceSettingsRepositoryLocalStorage";

describe("DeviceSettingsRepositoryLocalStorage", () => {
	let repository: DeviceSettingsRepositoryLocalStorage;

	beforeEach(() => {
		globalThis.localStorage.clear();
		repository = new DeviceSettingsRepositoryLocalStorage();
	});

	it("sets and gets a JSON-serializable value", () => {
		repository.set("sola:v1:device:foo", { a: 1, b: ["x", "y"] });

		expect(repository.get("sola:v1:device:foo")).toEqual({
			a: 1,
			b: ["x", "y"],
		});
	});

	it("swallows a rejected write so the caller's interaction survives", () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
		const setItemSpy = vi
			.spyOn(globalThis.localStorage, "setItem")
			.mockImplementation(() => {
				throw new Error("QuotaExceededError");
			});

		expect(() => repository.set("sola:v1:device:foo", { a: 1 })).not.toThrow();
		expect(errorSpy).toHaveBeenCalledTimes(1);

		setItemSpy.mockRestore();
		errorSpy.mockRestore();
	});

	it("removes a value", () => {
		repository.set("sola:v1:device:foo", "bar");

		repository.remove("sola:v1:device:foo");

		expect(repository.get("sola:v1:device:foo")).toBeUndefined();
	});

	it("returns the default value for a missing key", () => {
		expect(repository.get("sola:v1:device:missing", "fallback")).toBe(
			"fallback",
		);
		expect(repository.get("sola:v1:device:missing")).toBeUndefined();
	});

	it("returns the default value for corrupt stored JSON instead of throwing", () => {
		globalThis.localStorage.setItem("sola:v1:device:corrupt", "{not json");

		expect(() =>
			repository.get("sola:v1:device:corrupt", "fallback"),
		).not.toThrow();
		expect(repository.get("sola:v1:device:corrupt", "fallback")).toBe(
			"fallback",
		);
	});

	it("lists only keys matching the given prefix", () => {
		repository.set("sola:v1:device:foo", 1);
		repository.set("sola:v1:device:profile:Home:bar", 2);
		globalThis.localStorage.setItem("unrelated:key", "3");

		expect(repository.listKeys("sola:v1:device:profile:").sort()).toEqual([
			"sola:v1:device:profile:Home:bar",
		]);
		expect(repository.listKeys("sola:v1:device:").sort()).toEqual([
			"sola:v1:device:foo",
			"sola:v1:device:profile:Home:bar",
		]);
	});

	it("notifies subscribers on matching localStorage and clear events, and unsubscribes", () => {
		const listener = vi.fn();
		const removeSpy = vi.spyOn(window, "removeEventListener");
		const unsubscribe = repository.subscribe("sola:v1:device:foo", listener);

		window.dispatchEvent(
			new StorageEvent("storage", {
				key: "sola:v1:device:foo",
				storageArea: globalThis.localStorage,
			}),
		);
		expect(listener).toHaveBeenCalledTimes(1);

		// Synthetic StorageEvent without storageArea should also notify.
		window.dispatchEvent(
			new StorageEvent("storage", { key: "sola:v1:device:foo" }),
		);
		expect(listener).toHaveBeenCalledTimes(2);

		// localStorage.clear() emits key: null.
		window.dispatchEvent(
			new StorageEvent("storage", {
				key: null,
				storageArea: globalThis.localStorage,
			}),
		);
		expect(listener).toHaveBeenCalledTimes(3);

		// Other keys and other storage areas are ignored.
		window.dispatchEvent(
			new StorageEvent("storage", {
				key: "sola:v1:device:other",
				storageArea: globalThis.localStorage,
			}),
		);
		window.dispatchEvent(
			new StorageEvent("storage", {
				key: "sola:v1:device:foo",
				storageArea: globalThis.sessionStorage,
			}),
		);
		expect(listener).toHaveBeenCalledTimes(3);

		unsubscribe();
		expect(removeSpy).toHaveBeenCalledWith("storage", expect.any(Function));

		window.dispatchEvent(
			new StorageEvent("storage", { key: "sola:v1:device:foo" }),
		);
		expect(listener).toHaveBeenCalledTimes(3);
		removeSpy.mockRestore();
	});
});
