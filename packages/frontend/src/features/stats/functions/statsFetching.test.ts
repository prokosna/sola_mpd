import { create } from "@bufbuild/protobuf";
import { MpdProfileSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { describe, expect, it } from "vitest";

import { buildUpdateDatabaseCommand } from "./statsFetching";

describe("buildUpdateDatabaseCommand", () => {
	it("builds an update command for the profile", () => {
		const profile = create(MpdProfileSchema, { name: "test" });

		const req = buildUpdateDatabaseCommand(profile);

		expect(req.profile).toBe(profile);
		expect(req.command.case).toBe("update");
	});
});
