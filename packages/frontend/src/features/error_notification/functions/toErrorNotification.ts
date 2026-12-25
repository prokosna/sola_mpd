import { MpdCommandError } from "../../mpd/types/MpdCommandError";
import { LoadError } from "../types/LoadError";

type ErrorNotification = {
	id: string | undefined;
	title: string;
	description: string;
	status: "error";
};

/** `undefined` for a failure that is not reported to the user. */
export function toErrorNotification(
	reason: unknown,
): ErrorNotification | undefined {
	if (reason instanceof LoadError) {
		return {
			id: reason.notificationId,
			title: reason.title,
			description: reason.message,
			status: "error",
		};
	}
	if (reason instanceof MpdCommandError) {
		// Error notifications never auto-close, so a failure that keeps
		// recurring (e.g. while the network to MPD is down) stays one
		// notification until the user dismisses it.
		return {
			id: `mpd-command-failed:${reason.message}`,
			title: "MPD command failed",
			description: reason.message,
			status: "error",
		};
	}
	return undefined;
}
