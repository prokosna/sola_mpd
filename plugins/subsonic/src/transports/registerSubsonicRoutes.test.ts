import { create } from "@bufbuild/protobuf";
import { StringValueSchema } from "@bufbuild/protobuf/wkt";
import {
	Code,
	ConnectError,
	createClient,
	createRouterTransport,
} from "@connectrpc/connect";
import {
	Plugin_PluginType,
	PluginExecuteRequestSchema,
	PluginRegisterRequestSchema,
} from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";
import { PluginService } from "@sola_mpd/shared/src/models/plugin/plugin_service_pb.js";
import {
	Song_MetadataTag,
	Song_MetadataValueSchema,
	SongSchema,
} from "@sola_mpd/shared/src/models/song_pb.js";
import { describe, expect, it, vi } from "vitest";

import {
	SUBSONIC_PLUGIN_PARAMETER_KEYS,
	SUBSONIC_REQUEST_PARAMETER_KEYS,
	SUBSONIC_REQUIRED_PLUGIN_PARAMETERS,
	SUBSONIC_REQUIRED_REQUEST_PARAMETERS,
} from "../const/parameters.js";
import type { SubsonicApi } from "../services/SubsonicApi.js";
import type { SubsonicPlaylist, SubsonicSong } from "../types/subsonicTypes.js";
import { registerSubsonicRoutes } from "./registerSubsonicRoutes.js";

const createFakeSubsonicApi = (
	overrides?: Partial<SubsonicApi>,
): SubsonicApi => ({
	find: vi.fn(),
	getOrCreatePlaylist: vi.fn(),
	add: vi.fn(),
	delete: vi.fn(),
	fetchSongs: vi.fn(),
	...overrides,
});

const createTestClient = (
	appVersion: string,
	createSubsonicApi: (params: {
		url: string;
		user: string;
		password: string;
	}) => SubsonicApi = () => createFakeSubsonicApi(),
) => {
	const transport = createRouterTransport((router) => {
		registerSubsonicRoutes(router, { appVersion, createSubsonicApi });
	});
	return createClient(PluginService, transport);
};

describe("registerSubsonicRoutes", () => {
	it("returns plugin metadata including appVersion on register()", async () => {
		const client = createTestClient("4.19.0");

		const response = await client.register(
			create(PluginRegisterRequestSchema, {}),
		);

		expect(response.info).toMatchObject({
			name: "Subsonic",
			version: "4.19.0",
			supportedTypes: [Plugin_PluginType.ON_ALL],
			requiredPluginParameters: [...SUBSONIC_REQUIRED_PLUGIN_PARAMETERS],
			requiredRequestParameters: [...SUBSONIC_REQUIRED_REQUEST_PARAMETERS],
		});
	});

	it.each<{
		label: string;
		pluginParameters: Record<string, string>;
		requestParameters: Record<string, string>;
	}>([
		{
			label: "url",
			pluginParameters: {
				[SUBSONIC_PLUGIN_PARAMETER_KEYS.user]: "user",
				[SUBSONIC_PLUGIN_PARAMETER_KEYS.password]: "pass",
			},
			requestParameters: {
				[SUBSONIC_REQUEST_PARAMETER_KEYS.playlistName]: "Favorites",
			},
		},
		{
			label: "user",
			pluginParameters: {
				[SUBSONIC_PLUGIN_PARAMETER_KEYS.url]: "http://localhost:4533",
				[SUBSONIC_PLUGIN_PARAMETER_KEYS.password]: "pass",
			},
			requestParameters: {
				[SUBSONIC_REQUEST_PARAMETER_KEYS.playlistName]: "Favorites",
			},
		},
		{
			label: "password",
			pluginParameters: {
				[SUBSONIC_PLUGIN_PARAMETER_KEYS.url]: "http://localhost:4533",
				[SUBSONIC_PLUGIN_PARAMETER_KEYS.user]: "user",
			},
			requestParameters: {
				[SUBSONIC_REQUEST_PARAMETER_KEYS.playlistName]: "Favorites",
			},
		},
		{
			label: "playlistName",
			pluginParameters: {
				[SUBSONIC_PLUGIN_PARAMETER_KEYS.url]: "http://localhost:4533",
				[SUBSONIC_PLUGIN_PARAMETER_KEYS.user]: "user",
				[SUBSONIC_PLUGIN_PARAMETER_KEYS.password]: "pass",
			},
			requestParameters: {},
		},
	])(
		"rejects execute() with InvalidArgument when $label is missing",
		async ({ pluginParameters, requestParameters }) => {
			const createSubsonicApi = vi.fn();
			const client = createTestClient("4.19.0", createSubsonicApi);

			const run = async () => {
				for await (const _ of client.execute(
					create(PluginExecuteRequestSchema, {
						pluginParameters,
						requestParameters,
					}),
				)) {
					// Consume stream
				}
			};

			await expect(run()).rejects.toSatisfy(
				(err: unknown) =>
					err instanceof ConnectError && err.code === Code.InvalidArgument,
			);
			expect(createSubsonicApi).not.toHaveBeenCalled();
		},
	);

	it("rejects execute() with InvalidArgument on malformed URL", async () => {
		const createSubsonicApi = vi.fn();
		const client = createTestClient("4.19.0", createSubsonicApi);

		const run = async () => {
			for await (const _ of client.execute(
				create(PluginExecuteRequestSchema, {
					pluginParameters: {
						[SUBSONIC_PLUGIN_PARAMETER_KEYS.url]: "not-a-valid-url",
						[SUBSONIC_PLUGIN_PARAMETER_KEYS.user]: "user",
						[SUBSONIC_PLUGIN_PARAMETER_KEYS.password]: "pass",
					},
					requestParameters: {
						[SUBSONIC_REQUEST_PARAMETER_KEYS.playlistName]: "Favorites",
					},
				}),
			)) {
				// Consume stream
			}
		};

		await expect(run()).rejects.toSatisfy(
			(err: unknown) =>
				err instanceof ConnectError && err.code === Code.InvalidArgument,
		);
		expect(createSubsonicApi).not.toHaveBeenCalled();
	});

	it("rejects execute() with InvalidArgument on unsupported URL protocol", async () => {
		const createSubsonicApi = vi.fn();
		const client = createTestClient("4.19.0", createSubsonicApi);

		const run = async () => {
			for await (const _ of client.execute(
				create(PluginExecuteRequestSchema, {
					pluginParameters: {
						[SUBSONIC_PLUGIN_PARAMETER_KEYS.url]: "ftp://localhost:4533",
						[SUBSONIC_PLUGIN_PARAMETER_KEYS.user]: "user",
						[SUBSONIC_PLUGIN_PARAMETER_KEYS.password]: "pass",
					},
					requestParameters: {
						[SUBSONIC_REQUEST_PARAMETER_KEYS.playlistName]: "Favorites",
					},
				}),
			)) {
				// Consume stream
			}
		};

		await expect(run()).rejects.toSatisfy(
			(err: unknown) =>
				err instanceof ConnectError && err.code === Code.InvalidArgument,
		);
		expect(createSubsonicApi).not.toHaveBeenCalled();
	});

	it("delegates execute() to createSubsonicApi and syncWithSubsonic", async () => {
		const playlist: SubsonicPlaylist = { id: "pl-1", name: "Favorites" };
		const subsonicSong: SubsonicSong = {
			id: "s1",
			title: "Track 1",
			artist: "Artist 1",
			album: "Album 1",
		};
		const api = createFakeSubsonicApi({
			getOrCreatePlaylist: vi.fn().mockResolvedValue(playlist),
			fetchSongs: vi.fn().mockResolvedValue([]),
			find: vi.fn().mockResolvedValue(subsonicSong),
			add: vi.fn().mockResolvedValue(undefined),
		});
		const createSubsonicApi = vi.fn().mockReturnValue(api);
		const client = createTestClient("4.19.0", createSubsonicApi);

		const song = create(SongSchema, {
			metadata: {
				[Song_MetadataTag.TITLE]: create(Song_MetadataValueSchema, {
					value: {
						case: "stringValue",
						value: create(StringValueSchema, { value: "Track 1" }),
					},
				}),
				[Song_MetadataTag.ARTIST]: create(Song_MetadataValueSchema, {
					value: {
						case: "stringValue",
						value: create(StringValueSchema, { value: "Artist 1" }),
					},
				}),
				[Song_MetadataTag.ALBUM]: create(Song_MetadataValueSchema, {
					value: {
						case: "stringValue",
						value: create(StringValueSchema, { value: "Album 1" }),
					},
				}),
			},
		});

		const responses = [];
		for await (const resp of client.execute(
			create(PluginExecuteRequestSchema, {
				pluginParameters: {
					[SUBSONIC_PLUGIN_PARAMETER_KEYS.url]: "https://music.example.com",
					[SUBSONIC_PLUGIN_PARAMETER_KEYS.user]: "alice",
					[SUBSONIC_PLUGIN_PARAMETER_KEYS.password]: "secret",
				},
				requestParameters: {
					[SUBSONIC_REQUEST_PARAMETER_KEYS.playlistName]: "Favorites",
				},
				songs: [song],
			}),
		)) {
			responses.push(resp);
		}

		expect(createSubsonicApi).toHaveBeenCalledWith({
			url: "https://music.example.com",
			user: "alice",
			password: "secret",
		});
		expect(api.getOrCreatePlaylist).toHaveBeenCalledWith("Favorites");
		expect(api.add).toHaveBeenCalledWith(subsonicSong, playlist);
		expect(responses.length).toBeGreaterThanOrEqual(2);
	});

	it("maps unexpected errors during execute() to Internal", async () => {
		const api = createFakeSubsonicApi({
			getOrCreatePlaylist: vi.fn().mockRejectedValue(new Error("boom")),
		});
		const client = createTestClient("4.19.0", () => api);

		const run = async () => {
			for await (const _ of client.execute(
				create(PluginExecuteRequestSchema, {
					pluginParameters: {
						[SUBSONIC_PLUGIN_PARAMETER_KEYS.url]: "http://localhost:4533",
						[SUBSONIC_PLUGIN_PARAMETER_KEYS.user]: "alice",
						[SUBSONIC_PLUGIN_PARAMETER_KEYS.password]: "secret",
					},
					requestParameters: {
						[SUBSONIC_REQUEST_PARAMETER_KEYS.playlistName]: "Favorites",
					},
				}),
			)) {
				// Consume stream
			}
		};

		await expect(run()).rejects.toSatisfy(
			(err: unknown) =>
				err instanceof ConnectError &&
				err.code === Code.Internal &&
				err.rawMessage === "boom",
		);
	});
});
