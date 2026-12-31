import { isAllowedAppUrl } from "./protocol.js";

const ALLOWED_SESSION_PERMISSIONS = new Set(["clipboard-sanitized-write"]);

export function isAllowedSessionPermission(
	permission: string,
	requestingUrl: string,
): boolean {
	return (
		ALLOWED_SESSION_PERMISSIONS.has(permission) &&
		isAllowedAppUrl(requestingUrl)
	);
}
