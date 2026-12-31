import { create } from "@bufbuild/protobuf";
import {
	DB_FILE_NAME_RADIO_STATIONS,
	DB_FILE_NAME_WORKSPACE_SETTINGS,
	DOCUMENT_KEY_RADIO_STATIONS,
	DOCUMENT_KEY_WORKSPACE_SETTINGS,
} from "@sola_mpd/shared/src/const/database.js";
import { validateAndNormalizeAdvancedSearchEndpoint } from "@sola_mpd/shared/src/functions/advancedSearchEndpoint.js";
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
import type { AlbumCoverSource } from "./cover_art/services/AlbumCoverSource.js";
import { AlbumCoverSourceCoverArtArchive } from "./cover_art/services/AlbumCoverSourceCoverArtArchive.js";
import type { ReleaseGroupCatalog } from "./cover_art/services/ReleaseGroupCatalog.js";
import { ReleaseGroupCatalogMusicBrainz } from "./cover_art/services/ReleaseGroupCatalogMusicBrainz.js";
import type { SongCoverArtSource } from "./cover_art/services/SongCoverArtSource.js";
import { SongCoverArtSourceMpdClient } from "./cover_art/services/SongCoverArtSourceMpdClient.js";
import type { CoverArt } from "./cover_art/types/coverArt.js";
import type { LoadingCache } from "./lib/cache/LoadingCache.js";
import { LoadingCacheMemory } from "./lib/cache/LoadingCacheMemory.js";
import { ClockSystem } from "./lib/clock/ClockSystem.js";
import { HttpClientFetch } from "./lib/http/HttpClientFetch.js";
import { HttpClientThrottled } from "./lib/http/HttpClientThrottled.js";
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
	songCoverArtSource: SongCoverArtSource;
	songCoverArtCache: LoadingCache<CoverArt | undefined>;
	albumCoverSource: AlbumCoverSource;
	albumCoverCache: LoadingCache<CoverArt | undefined>;
	releaseGroupCatalog: ReleaseGroupCatalog;
	releaseGroupIdsCache: LoadingCache<string[]>;
};

const MIB = 1024 * 1024;
// MusicBrainz allows one request a second; the margin absorbs network jitter.
const MUSICBRAINZ_MIN_INTERVAL_MS = 1100;
const COVER_ART_MAX_CONCURRENT = 4;
const COVER_ART_MAX_WAITING = 32;
const COVER_ART_TIMEOUT_MS = 10_000;
const COVER_ART_NETWORK_FAILURE_THRESHOLD = 3;
const COVER_ART_NETWORK_FAILURE_COOLDOWN_MS = 10_000;

export function createBackendDependencies(options: {
	dbDirectory: string;
	messagingServer: MessagingServer;
	appVersion: string;
}): BackendDependencies {
	const mpdClient = new MpdClientMpd3();
	const clock = new ClockSystem();
	const httpClient = new HttpClientFetch();
	const createCoverCache = (maxBytes: number) =>
		new LoadingCacheMemory<CoverArt | undefined>({
			maxBytes,
			sizeOf: (coverArt) => coverArt?.data.byteLength ?? 0,
			clock,
		});
	const envLainbowName =
		process.env.LAINBOW_ENDPOINT !== undefined
			? "LAINBOW_ENDPOINT"
			: process.env.VITE_LAINBOW_ENDPOINT !== undefined
				? "VITE_LAINBOW_ENDPOINT"
				: undefined;
	const envLainbow =
		envLainbowName === undefined ? undefined : process.env[envLainbowName];
	const envEndpointValidation =
		envLainbow === undefined
			? undefined
			: validateAndNormalizeAdvancedSearchEndpoint(envLainbow);
	if (envEndpointValidation !== undefined && !envEndpointValidation.ok) {
		console.warn(
			`Ignoring invalid ${envLainbowName} (${JSON.stringify(envLainbow)}): ${envEndpointValidation.message}`,
		);
	}
	const advancedSearchEndpoint = envEndpointValidation?.ok
		? envEndpointValidation.endpoint
		: "";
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
			{ advancedSearchEndpoint },
		),
		workspaceSettingsChangeNotifier:
			new WorkspaceSettingsChangeNotifierMessaging(options.messagingServer),
		songCoverArtSource: new SongCoverArtSourceMpdClient(mpdClient),
		songCoverArtCache: createCoverCache(64 * MIB),
		albumCoverSource: new AlbumCoverSourceCoverArtArchive(
			new HttpClientThrottled(
				new HttpClientFetch(undefined, { timeoutMs: COVER_ART_TIMEOUT_MS }),
				{
					minIntervalMs: 0,
					maxConcurrent: COVER_ART_MAX_CONCURRENT,
					maxWaiting: COVER_ART_MAX_WAITING,
					networkFailureThreshold: COVER_ART_NETWORK_FAILURE_THRESHOLD,
					networkFailureCooldownMs: COVER_ART_NETWORK_FAILURE_COOLDOWN_MS,
					clock,
				},
			),
		),
		albumCoverCache: createCoverCache(32 * MIB),
		releaseGroupCatalog: new ReleaseGroupCatalogMusicBrainz(
			new HttpClientThrottled(httpClient, {
				minIntervalMs: MUSICBRAINZ_MIN_INTERVAL_MS,
				clock,
			}),
			options.appVersion,
		),
		releaseGroupIdsCache: new LoadingCacheMemory<string[]>({
			maxBytes: MIB,
			sizeOf: (ids) => ids.join("").length * 2,
			clock,
		}),
	};
}
