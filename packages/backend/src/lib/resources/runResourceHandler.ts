import type {
	ResourceHandler,
	ResourceRequest,
	ResourceResponse,
} from "./ResourceServer.js";

// Bodies come from user files: an SVG opened directly must not run scripts.
export const RESOURCE_SECURITY_HEADERS: Record<string, string> = {
	"Content-Security-Policy": "default-src 'none'; sandbox",
	"X-Content-Type-Options": "nosniff",
};

/** Never rejects: an unknown name is a 404 and a failing handler a 500. */
export async function runResourceHandler(
	handler: ResourceHandler | undefined,
	request: ResourceRequest,
): Promise<ResourceResponse> {
	if (handler === undefined) {
		return { status: 404, cacheControl: "no-store" };
	}
	try {
		return await handler(request);
	} catch (err) {
		console.error("Resource handler failed:", err);
		return { status: 500, cacheControl: "no-store" };
	}
}
