import { create } from "@bufbuild/protobuf";
import { BrowserStateSchema } from "@sola_mpd/shared/src/models/browser_pb.js";
import { describe, expect, it, vi } from "vitest";
import { readConfigUseCase } from "./readConfigUseCase.js";
import { createConfigRepository } from "./testHelpers.js";

describe("readConfigUseCase", () => {
	it("readConfigUseCase returns the repository value", () => {
		const state = create(BrowserStateSchema, { filters: [] });
		const repository = createConfigRepository({
			get: vi.fn().mockReturnValue(state),
		});

		const result = readConfigUseCase(repository);

		expect(repository.get).toHaveBeenCalledTimes(1);
		expect(result).toBe(state);
	});
});
