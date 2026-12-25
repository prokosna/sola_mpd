import { create } from "@bufbuild/protobuf";
import { BrowserStateSchema } from "@sola_mpd/shared/src/models/browser_pb.js";
import { describe, expect, it } from "vitest";
import { createConfigRepository } from "./testHelpers.js";
import { updateConfigUseCase } from "./updateConfigUseCase.js";

describe("updateConfigUseCase", () => {
	it("updateConfigUseCase stores the given value", () => {
		const state = create(BrowserStateSchema, { filters: [] });
		const repository = createConfigRepository();

		updateConfigUseCase(repository, state);

		expect(repository.update).toHaveBeenCalledTimes(1);
		expect(repository.update).toHaveBeenCalledWith(state);
	});
});
