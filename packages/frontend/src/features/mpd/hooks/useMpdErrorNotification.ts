import { useEffect } from "react";

import { showNotification } from "../../../lib/mantine/showNotification";
import { MpdCommandError } from "../types/MpdCommandError";

// Only rejections no caller handled reach here, so failures a caller already
// reports (profile validation, paged loads) are not notified twice.
export function useMpdErrorNotification(): void {
	useEffect(() => {
		const onUnhandledRejection = (event: PromiseRejectionEvent) => {
			if (!(event.reason instanceof MpdCommandError)) {
				return;
			}
			event.preventDefault();
			console.error(event.reason);
			const message = event.reason.message;
			// Error notifications never auto-close, so a failure that keeps
			// recurring (e.g. while the network to MPD is down) stays one
			// notification until the user dismisses it.
			showNotification({
				id: `mpd-command-failed:${message}`,
				title: "MPD command failed",
				description: message,
				status: "error",
			});
		};
		window.addEventListener("unhandledrejection", onUnhandledRejection);
		return () => {
			window.removeEventListener("unhandledrejection", onUnhandledRejection);
		};
	}, []);
}
