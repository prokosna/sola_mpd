import { create } from "@bufbuild/protobuf";
import {
	DB_FILE_NAME_RADIO_STATIONS,
	DB_FILE_NAME_WORKSPACE_SETTINGS,
	DOCUMENT_KEY_RADIO_STATIONS,
	DOCUMENT_KEY_WORKSPACE_SETTINGS,
} from "@sola_mpd/shared/src/const/database.js";
import {
	type RadioStations,
	RadioStationsSchema,
} from "@sola_mpd/shared/src/models/radio_station_pb.js";
import {
	type WorkspaceSettings,
	WorkspaceSettingsSchema,
} from "@sola_mpd/shared/src/models/workspace_settings_pb.js";
import type { AdvancedSearchApi } from "./advanced_search/services/AdvancedSearchApi.js";
import { AdvancedSearchApiHttp } from "./advanced_search/services/AdvancedSearchApiHttp.js";
import { getConfigDocumentCurrentVersion } from "./configs/functions/migrateConfigDocument.js";
import type {
	ConfigRepositories,
	ConfigRepository,
} from "./configs/repositories/ConfigRepository.js";
import {
	ConfigRepositoryFile,
	createConfigRepositoriesFile,
} from "./configs/repositories/ConfigRepositoryFile.js";
import type { CoverArtCache } from "./cover_art/repositories/CoverArtCache.js";
import { CoverArtCacheMemory } from "./cover_art/repositories/CoverArtCacheMemory.js";
import type { CoverArtSource } from "./cover_art/services/CoverArtSource.js";
import { CoverArtSourceMpdClient } from "./cover_art/services/CoverArtSourceMpdClient.js";
import type { IdGenerator } from "./lib/id_generator/IdGenerator.js";
import { IdGeneratorCrypto } from "./lib/id_generator/IdGeneratorCrypto.js";
import type { MessagingServer } from "./lib/messaging/MessagingServer.js";
import type { MpdClient } from "./mpd/services/MpdClient.js";
import { MpdClientMpd3 } from "./mpd/services/MpdClientMpd3.js";
import type { PluginClient } from "./plugins/services/PluginClient.js";
import { PluginClientConnect } from "./plugins/services/PluginClientConnect.js";
import { sanitizeRadioStations } from "./radio_stations/functions/sanitizeRadioStations.js";
import type { RadioStationsChangeNotifier } from "./radio_stations/services/RadioStationsChangeNotifier.js";
import { RadioStationsChangeNotifierMessaging } from "./radio_stations/services/RadioStationsChangeNotifierMessaging.js";
import type { ViewStateBlobRepository } from "./view_state_blobs/repositories/ViewStateBlobRepository.js";
import { ViewStateBlobRepositoryFile } from "./view_state_blobs/repositories/ViewStateBlobRepositoryFile.js";
import type { WorkspaceSettingsRepository } from "./workspace_settings/repositories/WorkspaceSettingsRepository.js";
import { WorkspaceSettingsRepositoryConfig } from "./workspace_settings/repositories/WorkspaceSettingsRepositoryConfig.js";
import type { WorkspaceSettingsChangeNotifier } from "./workspace_settings/services/WorkspaceSettingsChangeNotifier.js";
import { WorkspaceSettingsChangeNotifierMessaging } from "./workspace_settings/services/WorkspaceSettingsChangeNotifierMessaging.js";

export type BackendDependencies = {
	mpdClient: MpdClient;
	pluginClient: PluginClient;
	advancedSearchApi: AdvancedSearchApi;
	configRepositories: ConfigRepositories;
	viewStateBlobRepository: ViewStateBlobRepository;
	radioStationRepository: ConfigRepository<RadioStations>;
	radioStationsChangeNotifier: RadioStationsChangeNotifier;
	idGenerator: IdGenerator;
	workspaceSettingsRepository: WorkspaceSettingsRepository;
	workspaceSettingsChangeNotifier: WorkspaceSettingsChangeNotifier;
	coverArtCache: CoverArtCache;
	/** Asked in order; the first hit wins. */
	coverArtSources: CoverArtSource[];
};

export function createBackendDependencies(options: {
	dbDirectory: string;
	messagingServer: MessagingServer;
}): BackendDependencies {
	const mpdClient = new MpdClientMpd3();
	return {
		mpdClient,
		pluginClient: new PluginClientConnect(),
		advancedSearchApi: new AdvancedSearchApiHttp(),
		configRepositories: createConfigRepositoriesFile(options.dbDirectory),
		viewStateBlobRepository: new ViewStateBlobRepositoryFile(
			options.dbDirectory,
		),
		radioStationRepository: new ConfigRepositoryFile<RadioStations>(
			options.dbDirectory,
			DB_FILE_NAME_RADIO_STATIONS,
			RadioStationsSchema,
			DOCUMENT_KEY_RADIO_STATIONS,
			create(RadioStationsSchema, {
				schemaVersion: getConfigDocumentCurrentVersion(
					DOCUMENT_KEY_RADIO_STATIONS,
				),
				stations: [],
			}),
			sanitizeRadioStations,
		),
		radioStationsChangeNotifier: new RadioStationsChangeNotifierMessaging(
			options.messagingServer,
		),
		idGenerator: new IdGeneratorCrypto(),
		workspaceSettingsRepository: new WorkspaceSettingsRepositoryConfig(
			new ConfigRepositoryFile<WorkspaceSettings>(
				options.dbDirectory,
				DB_FILE_NAME_WORKSPACE_SETTINGS,
				WorkspaceSettingsSchema,
				DOCUMENT_KEY_WORKSPACE_SETTINGS,
				create(WorkspaceSettingsSchema, {
					schemaVersion: getConfigDocumentCurrentVersion(
						DOCUMENT_KEY_WORKSPACE_SETTINGS,
					),
				}),
			),
		),
		workspaceSettingsChangeNotifier:
			new WorkspaceSettingsChangeNotifierMessaging(options.messagingServer),
		coverArtCache: new CoverArtCacheMemory(),
		coverArtSources: [new CoverArtSourceMpdClient(mpdClient)],
	};
}
