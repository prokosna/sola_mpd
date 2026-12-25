import type { MpdEvent } from "@sola_mpd/shared/src/models/mpd/mpd_event_pb.js";
import type { MpdProfile } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import type {
	MpdClient,
	MpdSubscriptionHandler,
} from "../services/MpdClient.js";

type SubscribeMpdEventsUseCaseInput = {
	profile: MpdProfile;
	onEvent: (event: MpdEvent) => void;
	mpdClient: MpdClient;
};

export const subscribeMpdEventsUseCase = async ({
	profile,
	onEvent,
	mpdClient,
}: SubscribeMpdEventsUseCaseInput): Promise<{
	profile: MpdProfile;
	handlerPromise: Promise<MpdSubscriptionHandler>;
}> => {
	const handlerPromise = mpdClient.subscribe(profile, onEvent);
	return { profile, handlerPromise };
};
