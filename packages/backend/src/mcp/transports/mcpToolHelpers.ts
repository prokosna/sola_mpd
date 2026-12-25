import type { MpdProfileState } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import type { RadioStations } from "@sola_mpd/shared/src/models/radio_station_pb.js";
import { z } from "zod";

import type { ConfigRepository } from "../../configs/repositories/ConfigRepository.js";
import type { IdGenerator } from "../../lib/id_generator/IdGenerator.js";
import type { MpdClient } from "../../mpd/services/MpdClient.js";
import type { RadioStationsChangeNotifier } from "../../radio_stations/services/RadioStationsChangeNotifier.js";
import {
	MpdProfileNotFoundError,
	NoCurrentMpdProfileError,
} from "../application/resolveCurrentMpdProfile.js";
import { toolError } from "../functions/toolResult.js";
import type { LibraryIndexRegistry } from "../services/LibraryIndexRegistry.js";

export const mcpProfileNameSchema = z
	.string()
	.optional()
	.describe(
		"Name of the configured MPD profile this call targets. Omit to use the workspace default profile. Call the mpd_profiles tool to list available profile names.",
	);

export type RegisterMcpToolsDeps = {
	mpdClient: MpdClient;
	libraryIndexRegistry: LibraryIndexRegistry;
	mpdProfileStateRepository: ConfigRepository<MpdProfileState>;
	radioStationRepository: ConfigRepository<RadioStations>;
	radioStationsChangeNotifier: RadioStationsChangeNotifier;
	idGenerator: IdGenerator;
};

export function errorMessage(err: unknown): string {
	return err instanceof Error ? err.message : String(err);
}

export function errorToToolResult(err: unknown) {
	if (
		err instanceof NoCurrentMpdProfileError ||
		err instanceof MpdProfileNotFoundError
	) {
		return toolError(err.message);
	}
	return toolError(errorMessage(err));
}
