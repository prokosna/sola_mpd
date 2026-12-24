import { create } from "@bufbuild/protobuf";
import {
	DB_FILE_NAME_RADIO_STATIONS,
	DOCUMENT_KEY_RADIO_STATIONS,
} from "@sola_mpd/shared/src/const/database.js";
import {
	type RadioStations,
	RadioStationsSchema,
} from "@sola_mpd/shared/src/models/radio_station_pb.js";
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
import type { IdGenerator } from "./lib/id_generator/IdGenerator.js";
import { IdGeneratorCrypto } from "./lib/id_generator/IdGeneratorCrypto.js";
import type { MpdClient } from "./mpd/services/MpdClient.js";
import { MpdClientMpd3 } from "./mpd/services/MpdClientMpd3.js";
import type { PluginClient } from "./plugins/services/PluginClient.js";
import { PluginClientConnect } from "./plugins/services/PluginClientConnect.js";
import type { ViewStateBlobRepository } from "./view_state_blobs/repositories/ViewStateBlobRepository.js";
import { ViewStateBlobRepositoryFile } from "./view_state_blobs/repositories/ViewStateBlobRepositoryFile.js";

export type BackendDependencies = {
	mpdClient: MpdClient;
	pluginClient: PluginClient;
	advancedSearchApi: AdvancedSearchApi;
	configRepositories: ConfigRepositories;
	viewStateBlobRepository: ViewStateBlobRepository;
	radioStationRepository: ConfigRepository<RadioStations>;
	idGenerator: IdGenerator;
};

export function createBackendDependencies(options: {
	dbDirectory: string;
}): BackendDependencies {
	return {
		mpdClient: new MpdClientMpd3(),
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
		),
		idGenerator: new IdGeneratorCrypto(),
	};
}
