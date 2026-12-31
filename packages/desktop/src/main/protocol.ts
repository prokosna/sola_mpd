import path from "node:path";
import { RESOURCES_PATH } from "@sola_mpd/shared/src/const/resources.js";

export type StatResult = {
	isDirectory: () => boolean;
};

export function isAllowedAppUrl(rawUrl: string): boolean {
	try {
		const url = new URL(rawUrl);
		return url.protocol === "sola:" && url.hostname === "app";
	} catch {
		return false;
	}
}

/** The resource name for a resource URL, undefined for a renderer file. */
export function resolveResourceName(requestUrl: string): string | undefined {
	if (!isAllowedAppUrl(requestUrl)) {
		return undefined;
	}
	const { pathname } = new URL(requestUrl);
	const prefix = `${RESOURCES_PATH}/`;
	return pathname.startsWith(prefix)
		? pathname.slice(prefix.length)
		: undefined;
}

export async function resolveRendererFilePath(
	rendererRoot: string,
	requestUrl: string,
	statFn: (filePath: string) => Promise<StatResult>,
): Promise<string> {
	const url = new URL(requestUrl);
	const resolvedRoot = path.resolve(rendererRoot);
	const normalizedPathname = url.pathname.replaceAll("\\", "/");
	let filePath = path.resolve(resolvedRoot, `.${normalizedPathname}`);
	const isInsideRenderer =
		filePath === resolvedRoot ||
		filePath.startsWith(`${resolvedRoot}${path.sep}`);

	if (!isInsideRenderer) {
		return path.join(resolvedRoot, "index.html");
	}

	// SPA fallback: serve index.html for paths that don't match a file.
	try {
		const stat = await statFn(filePath);
		if (stat.isDirectory()) {
			filePath = path.join(filePath, "index.html");
		}
	} catch {
		filePath = path.join(resolvedRoot, "index.html");
	}

	return filePath;
}
