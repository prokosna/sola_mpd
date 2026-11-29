import type { IncomingHttpHeaders } from "node:http";

const LOOPBACK_HOSTNAMES = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

export type AllowedOrigins = ReadonlySet<string> | "*";

export function parseAllowedOrigins(
	raw: string | undefined,
): AllowedOrigins | undefined {
	if (raw === undefined) {
		return undefined;
	}
	const entries = raw
		.split(",")
		.map((entry) => entry.trim())
		.filter((entry) => entry !== "");
	if (entries.length === 0) {
		return undefined;
	}
	if (entries.includes("*")) {
		return "*";
	}
	const origins = new Set<string>();
	for (const entry of entries) {
		try {
			const parsed = new URL(entry);
			if (parsed.protocol === "http:" || parsed.protocol === "https:") {
				origins.add(parsed.origin);
			}
		} catch {
			// Ignore malformed entries rather than crashing server startup.
		}
	}
	return origins.size > 0 ? origins : undefined;
}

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

export function isAllowedRequestOrigin(
	headers: IncomingHttpHeaders,
	allowedOrigins?: AllowedOrigins,
): boolean {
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
	if (allowedOrigins === "*" || allowedOrigins?.has(originUrl.origin)) {
		return true;
	}
	const host = firstHeaderValue(headers.host);
	const forwardedHost = firstHeaderValue(headers["x-forwarded-host"]);
	return (
		matchesTargetHost(originUrl, host) ||
		matchesTargetHost(originUrl, forwardedHost)
	);
}
