import { create } from "@bufbuild/protobuf";
import {
	type MpdProfile,
	MpdProfileSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
	makeLibraryIndexRegistry,
	makeMpdClient,
	makeMpdProfileStateRepository,
	makeMpdResponse,
} from "../application/testHelpers.js";
import { registerProfileTools } from "./registerProfileTools.js";
import {
	createFakeMcpServer,
	makeRadioStationToolDeps,
	parseToolJson,
} from "./testHelpers.js";

vi.mock("../application/listMpdProfilesUseCase.js", () => ({
	listMpdProfilesUseCase: vi.fn(),
}));

const { listMpdProfilesUseCase } = await import(
	"../application/listMpdProfilesUseCase.js"
);
const listUseCaseMock = vi.mocked(listMpdProfilesUseCase);

function profile(
	name: string,
	host = `${name}.local`,
	port = 6600,
): MpdProfile {
	return create(MpdProfileSchema, { name, host, port });
}

beforeEach(() => {
	listUseCaseMock.mockReset();
});

describe("registerProfileTools / mpd_profiles", () => {
	it("returns the default profile alongside the full list", async () => {
		const a = profile("a");
		const b = profile("b");
		listUseCaseMock.mockReturnValue({
			defaultProfile: b,
			profiles: [a, b],
		});

		const server = createFakeMcpServer();
		registerProfileTools(server as never, {
			mpdClient: makeMpdClient(() => makeMpdResponse({})),
			libraryIndexRegistry: makeLibraryIndexRegistry(),
			mpdProfileStateRepository: makeMpdProfileStateRepository(),
			...makeRadioStationToolDeps(),
		});

		const result = await server.call("mpd_profiles");
		const body = parseToolJson<{
			default_profile: { name: string; host: string; port: number } | null;
			profiles: { name: string }[];
		}>(result);
		expect(body.default_profile?.name).toBe("b");
		expect(body.profiles.map((p) => p.name)).toEqual(["a", "b"]);
	});

	it("reports default_profile=undefined when no profile is selected", async () => {
		listUseCaseMock.mockReturnValue({
			defaultProfile: undefined,
			profiles: [profile("a")],
		});

		const server = createFakeMcpServer();
		registerProfileTools(server as never, {
			mpdClient: makeMpdClient(() => makeMpdResponse({})),
			libraryIndexRegistry: makeLibraryIndexRegistry(),
			mpdProfileStateRepository: makeMpdProfileStateRepository(),
			...makeRadioStationToolDeps(),
		});

		const result = await server.call("mpd_profiles");
		const body = parseToolJson<{ default_profile: unknown }>(result);
		expect(body.default_profile).toBeUndefined();
	});
});
