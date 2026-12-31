import { fromBinary, type Message, toBinary } from "@bufbuild/protobuf";
import type { GenMessage } from "@bufbuild/protobuf/codegenv2";
import {
	CONFIG_KEY_BROWSER_STATE,
	CONFIG_KEY_COMMON_SONG_TABLE_STATE,
	CONFIG_KEY_MPD_PROFILE_STATE,
	CONFIG_KEY_PLUGIN_STATE,
	CONFIG_KEY_RECENTLY_ADDED_STATE,
	CONFIG_KEY_SAVED_SEARCHES,
} from "@sola_mpd/shared/src/const/socketio.js";
import { BrowserStateSchema } from "@sola_mpd/shared/src/models/browser_pb.js";
import { MpdProfileStateSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { PluginStateSchema } from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";
import { RecentlyAddedStateSchema } from "@sola_mpd/shared/src/models/recently_added_pb.js";
import { SavedSearchesSchema } from "@sola_mpd/shared/src/models/search_pb.js";
import { SongTableStateSchema } from "@sola_mpd/shared/src/models/song_table_pb.js";
import type { MpdClient } from "../../mpd/services/MpdClient.js";
import { readConfigUseCase } from "../application/readConfigUseCase.js";
import { updateConfigUseCase } from "../application/updateConfigUseCase.js";
import { updateMpdProfileStateUseCase } from "../application/updateMpdProfileStateUseCase.js";
import type {
	ConfigRepositories,
	ConfigRepository,
} from "../repositories/ConfigRepository.js";

export type ConfigBinding = {
	read: () => Buffer;
	update: (data: Buffer) => Promise<void> | void;
};

function bind<T extends Message>(
	schema: GenMessage<T>,
	repository: ConfigRepository<T>,
): ConfigBinding {
	return {
		read: () => Buffer.from(toBinary(schema, readConfigUseCase(repository))),
		update: (data) =>
			updateConfigUseCase(repository, fromBinary(schema, new Uint8Array(data))),
	};
}

export function createConfigBindings(
	repositories: ConfigRepositories,
	mpdClient: MpdClient,
): Record<string, ConfigBinding> {
	return {
		[CONFIG_KEY_BROWSER_STATE]: bind(
			BrowserStateSchema,
			repositories.browserState,
		),
		[CONFIG_KEY_COMMON_SONG_TABLE_STATE]: bind(
			SongTableStateSchema,
			repositories.commonSongTableState,
		),
		[CONFIG_KEY_MPD_PROFILE_STATE]: {
			read: () =>
				Buffer.from(
					toBinary(
						MpdProfileStateSchema,
						readConfigUseCase(repositories.mpdProfileState),
					),
				),
			update: (data) =>
				updateMpdProfileStateUseCase(
					repositories.mpdProfileState,
					fromBinary(MpdProfileStateSchema, new Uint8Array(data)),
					mpdClient,
				),
		},
		[CONFIG_KEY_PLUGIN_STATE]: bind(
			PluginStateSchema,
			repositories.pluginState,
		),
		[CONFIG_KEY_SAVED_SEARCHES]: bind(
			SavedSearchesSchema,
			repositories.savedSearches,
		),
		[CONFIG_KEY_RECENTLY_ADDED_STATE]: bind(
			RecentlyAddedStateSchema,
			repositories.recentlyAddedState,
		),
	};
}
