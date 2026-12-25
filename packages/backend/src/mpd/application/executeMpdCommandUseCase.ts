import type {
	MpdRequest,
	MpdResponse,
} from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import type { MpdClient } from "../services/MpdClient.js";

export const executeMpdCommandUseCase = (
	request: MpdRequest,
	mpdClient: MpdClient,
): Promise<MpdResponse> => {
	return mpdClient.execute(request);
};
