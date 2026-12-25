import { useEffect } from "react";

import { showNotification } from "../../../lib/mantine/showNotification";
import { toErrorNotification } from "../functions/toErrorNotification";

// Only rejections no caller handled reach here, so failures a caller already
// reports (profile validation, paged loads) are not notified twice.
export function useErrorNotification(): void {
	useEffect(() => {
		const onUnhandledRejection = (event: PromiseRejectionEvent) => {
			const notification = toErrorNotification(event.reason);
			if (notification === undefined) {
				return;
			}
			event.preventDefault();
			console.error(event.reason);
			showNotification(notification);
		};
		window.addEventListener("unhandledrejection", onUnhandledRejection);
		return () => {
			window.removeEventListener("unhandledrejection", onUnhandledRejection);
		};
	}, []);
}
