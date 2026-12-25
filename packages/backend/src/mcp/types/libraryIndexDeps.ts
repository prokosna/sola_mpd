import type { MpdProfileState } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import type { ConfigRepository } from "../../configs/repositories/ConfigRepository.js";
import type { MpdClient } from "../../mpd/services/MpdClient.js";
import type { LibraryIndexRegistry } from "../services/LibraryIndexRegistry.js";

export type LibraryIndexDeps = {
	mpdClient: MpdClient;
	libraryIndexRegistry: LibraryIndexRegistry;
	mpdProfileStateRepository: ConfigRepository<MpdProfileState>;
	profileName?: string;
};
