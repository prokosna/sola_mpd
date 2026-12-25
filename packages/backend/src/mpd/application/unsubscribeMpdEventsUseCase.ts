import type { MpdProfile } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import type {
	MpdClient,
	MpdSubscriptionHandler,
} from "../services/MpdClient.js";

type UnsubscribeMpdEventsUseCaseInput = {
	profile: MpdProfile;
	handlerPromise?: Promise<MpdSubscriptionHandler>;
	mpdClient: MpdClient;
};

export const unsubscribeMpdEventsUseCase = async ({
	profile,
	handlerPromise,
	mpdClient,
}: UnsubscribeMpdEventsUseCaseInput): Promise<MpdProfile | undefined> => {
	if (handlerPromise === undefined) {
		return;
	}
	await mpdClient.unsubscribe(profile, await handlerPromise);
	return profile;
};
