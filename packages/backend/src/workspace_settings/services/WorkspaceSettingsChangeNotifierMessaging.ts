import { SOCKETIO_WORKSPACE_SETTINGS_CHANGED } from "@sola_mpd/shared/src/const/socketio.js";

import type { MessagingServer } from "../../lib/messaging/MessagingServer.js";
import type { WorkspaceSettingsChangeNotifier } from "./WorkspaceSettingsChangeNotifier.js";

export class WorkspaceSettingsChangeNotifierMessaging
	implements WorkspaceSettingsChangeNotifier
{
	constructor(private readonly server: MessagingServer) {}

	changed(): void {
		try {
			this.server.broadcast(
				SOCKETIO_WORKSPACE_SETTINGS_CHANGED,
				new Uint8Array(0),
			);
		} catch (err) {
			// The change is already saved.
			console.error(err);
		}
	}
}
