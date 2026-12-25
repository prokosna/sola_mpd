import type { MpdRequestBulk } from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import type { MpdClient } from "../services/MpdClient.js";

export const executeMpdCommandBulkUseCase = async (
	bulk: MpdRequestBulk,
	mpdClient: MpdClient,
): Promise<void> => {
	await mpdClient.executeBulk(bulk.requests);
};
