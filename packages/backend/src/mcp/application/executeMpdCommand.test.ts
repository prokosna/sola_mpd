import { describe, expect, it } from "vitest";
import { executeMpdCommand } from "./executeMpdCommand.js";
import { makeMpdClient, makeMpdResponse, makeProfile } from "./testHelpers.js";

describe("executeMpdCommand", () => {
	it("builds an MpdRequest containing the profile and command and delegates to MpdClient.execute", async () => {
		const profile = makeProfile();
		const response = makeMpdResponse({
			command: { case: "stats", value: { stats: {} } },
		});
		const client = makeMpdClient(() => response);

		const result = await executeMpdCommand(client, profile, {
			case: "stats",
			value: {},
		});

		expect(result).toBe(response);
		expect(client.execute).toHaveBeenCalledOnce();
		const sentRequest = (
			client.execute as unknown as { mock: { calls: unknown[][] } }
		).mock.calls[0]?.[0] as { profile?: unknown; command?: { case: string } };
		expect(sentRequest?.profile).toEqual(profile);
		expect(sentRequest?.command?.case).toBe("stats");
	});
});
