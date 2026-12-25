import type { MpdProfile } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import type {
	MpdClient,
	MpdSubscriptionHandler,
} from "../services/MpdClient.js";

type DisconnectMpdEventsUseCaseInput = {
	profile: MpdProfile;
	handlerPromise: Promise<MpdSubscriptionHandler>;
	mpdClient: MpdClient;
};

export const disconnectMpdEventsUseCase = async ({
	profile,
	handlerPromise,
	mpdClient,
}: DisconnectMpdEventsUseCaseInput): Promise<void> => {
	await mpdClient.unsubscribe(profile, await handlerPromise);
};
