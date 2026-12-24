import { SOCKETIO_RADIO_STATIONS_CHANGED } from "@sola_mpd/shared/src/const/socketio.js";

import type { MessagingServer } from "../../lib/messaging/MessagingServer.js";
import type { RadioStationsChangeNotifier } from "./RadioStationsChangeNotifier.js";

export class RadioStationsChangeNotifierMessaging
	implements RadioStationsChangeNotifier
{
	constructor(private readonly server: MessagingServer) {}

	changed(): void {
		try {
			this.server.broadcast(SOCKETIO_RADIO_STATIONS_CHANGED, new Uint8Array(0));
		} catch (err) {
			// The change is already saved.
			console.error(err);
		}
	}
}
