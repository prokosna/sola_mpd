import { create } from "@bufbuild/protobuf";
import { Code, ConnectError, type ConnectRouter } from "@connectrpc/connect";

import {
	Plugin_PluginType,
	type PluginExecuteRequest,
	type PluginExecuteResponse,
	PluginInfoSchema,
	type PluginRegisterRequest,
	type PluginRegisterResponse,
	PluginRegisterResponseSchema,
} from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";
import { PluginService } from "@sola_mpd/shared/src/models/plugin/plugin_service_pb.js";

import { syncWithSubsonic } from "../application/syncWithSubsonic.js";
import {
	SUBSONIC_PLUGIN_PARAMETER_KEYS,
	SUBSONIC_REQUEST_PARAMETER_KEYS,
	SUBSONIC_REQUIRED_PLUGIN_PARAMETERS,
	SUBSONIC_REQUIRED_REQUEST_PARAMETERS,
} from "../const/parameters.js";
import type { SubsonicApi } from "../services/SubsonicApi.js";

export type SubsonicRoutesDeps = {
	appVersion: string;
	createSubsonicApi: (params: {
		url: string;
		user: string;
		password: string;
	}) => SubsonicApi;
};

export function registerSubsonicRoutes(
	router: ConnectRouter,
	deps: SubsonicRoutesDeps,
): void {
	const { appVersion, createSubsonicApi } = deps;

	router.service(PluginService, {
		register(_req: PluginRegisterRequest): PluginRegisterResponse {
			return create(PluginRegisterResponseSchema, {
				info: create(PluginInfoSchema, {
					name: "Subsonic",
					version: appVersion,
					description: "Plugin to synchronize songs with a Subsonic playlist.",
					contextMenuTitle: "Sync with Subsonic",
					contextMenuDescription:
						"Start synchronization with the Subsonic playlist.",
					supportedTypes: [Plugin_PluginType.ON_ALL],
					requiredPluginParameters: [...SUBSONIC_REQUIRED_PLUGIN_PARAMETERS],
					requiredRequestParameters: [...SUBSONIC_REQUIRED_REQUEST_PARAMETERS],
				}),
			});
		},

		async *execute(
			req: PluginExecuteRequest,
		): AsyncGenerator<PluginExecuteResponse, void, unknown> {
			try {
				const url = req.pluginParameters[SUBSONIC_PLUGIN_PARAMETER_KEYS.url];
				const user = req.pluginParameters[SUBSONIC_PLUGIN_PARAMETER_KEYS.user];
				const password =
					req.pluginParameters[SUBSONIC_PLUGIN_PARAMETER_KEYS.password];
				const playlistName =
					req.requestParameters[SUBSONIC_REQUEST_PARAMETER_KEYS.playlistName];
				if (!url || !user || !password || !playlistName) {
					throw new ConnectError(
						"Missing required Subsonic parameters (url, user, password, or playlistName).",
						Code.InvalidArgument,
					);
				}
				let parsedUrl: URL;
				try {
					parsedUrl = new URL(url);
				} catch {
					throw new ConnectError(
						`Invalid Subsonic URL: "${url}"`,
						Code.InvalidArgument,
					);
				}
				if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
					throw new ConnectError(
						`Unsupported Subsonic URL protocol: "${parsedUrl.protocol}"`,
						Code.InvalidArgument,
					);
				}
				const client = createSubsonicApi({ url, user, password });
				for await (const resp of syncWithSubsonic(
					client,
					playlistName,
					req.songs,
				)) {
					yield resp;
				}
			} catch (e) {
				if (e instanceof ConnectError) {
					throw e;
				}
				if (e instanceof Error) {
					throw new ConnectError(e.message, Code.Internal);
				}
				throw new ConnectError(
					`Plugin execution failed: ${String(e)}`,
					Code.Internal,
				);
			}
		},
	});
}
