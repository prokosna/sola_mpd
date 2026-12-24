import { createStore } from "jotai";
import { describe, expect, it, vi } from "vitest";

import type { PluginService } from "../../services/PluginService";
import { pluginServiceAtom } from "../atoms/pluginServiceAtom";
import { connectPluginActionAtom } from "./connectPluginActionAtom";

describe("connectPluginActionAtom", () => {
	it("registers through the injected plugin service", async () => {
		const register = vi.fn().mockRejectedValue(new Error("unreachable host"));
		const store = createStore();
		store.set(pluginServiceAtom, { register } as unknown as PluginService);

		const result = await store.set(connectPluginActionAtom, "localhost:3001");

		expect(register).toHaveBeenCalledOnce();
		expect(result).toEqual({
			success: false,
			errorMessage: "unreachable host",
		});
	});
});
