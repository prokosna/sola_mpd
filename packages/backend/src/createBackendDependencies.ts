import type { AdvancedSearchApi } from "./advanced_search/services/AdvancedSearchApi.js";
import { AdvancedSearchApiHttp } from "./advanced_search/services/AdvancedSearchApiHttp.js";
import type { ConfigRepositories } from "./configs/repositories/ConfigRepository.js";
import { createConfigRepositoriesFile } from "./configs/repositories/ConfigRepositoryFile.js";
import type { CoverArtCache } from "./cover_art/repositories/CoverArtCache.js";
import { CoverArtCacheMemory } from "./cover_art/repositories/CoverArtCacheMemory.js";
import type { CoverArtSource } from "./cover_art/services/CoverArtSource.js";
import { CoverArtSourceMpdClient } from "./cover_art/services/CoverArtSourceMpdClient.js";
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
	coverArtCache: CoverArtCache;
	/** Asked in order; the first hit wins. */
	coverArtSources: CoverArtSource[];
};

export function createBackendDependencies(options: {
	dbDirectory: string;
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
		coverArtCache: new CoverArtCacheMemory(),
		coverArtSources: [new CoverArtSourceMpdClient(mpdClient)],
	};
}
