import type { IncomingHttpHeaders } from "node:http";

const LOOPBACK_HOSTNAMES = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

function firstHeaderValue(
	value: string | string[] | undefined,
): string | undefined {
	const raw = Array.isArray(value) ? value[0] : value;
	if (raw === undefined) {
		return undefined;
	}
	const first = raw.split(",")[0]?.trim();
	return first === "" ? undefined : first;
}

function matchesTargetHost(
	originUrl: URL,
	rawHost: string | undefined,
): boolean {
	if (rawHost === undefined) {
		return false;
	}
	let targetUrl: URL;
	try {
		targetUrl = new URL(`${originUrl.protocol}//${rawHost}`);
	} catch {
		return false;
	}
	if (originUrl.host === targetUrl.host) {
		return true;
	}
	return (
		LOOPBACK_HOSTNAMES.has(originUrl.hostname) &&
		LOOPBACK_HOSTNAMES.has(targetUrl.hostname)
	);
}

export function isAllowedRequestOrigin(headers: IncomingHttpHeaders): boolean {
	const origin = headers.origin;
	if (origin === undefined) {
		return true;
	}
	let originUrl: URL;
	try {
		originUrl = new URL(origin);
	} catch {
		return false;
	}
	if (originUrl.protocol !== "http:" && originUrl.protocol !== "https:") {
		return false;
	}
	const host = firstHeaderValue(headers.host);
	const forwardedHost = firstHeaderValue(headers["x-forwarded-host"]);
	return (
		matchesTargetHost(originUrl, host) ||
		matchesTargetHost(originUrl, forwardedHost)
	);
}
