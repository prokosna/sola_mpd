import type {
	ResourceHandler,
	ResourceServer,
} from "#backend/lib/resources/ResourceServer.js";
import {
	RESOURCE_SECURITY_HEADERS,
	runResourceHandler,
} from "#backend/lib/resources/runResourceHandler.js";

/** The scheme has a single protocol handler, which routes resource URLs here. */
export class ResourceServerElectronProtocol implements ResourceServer {
	private readonly handlers = new Map<string, ResourceHandler>();

	handle(name: string, handler: ResourceHandler): void {
		this.handlers.set(name, handler);
	}

	async respond(name: string, request: Request): Promise<Response> {
		if (request.method !== "GET") {
			return new Response(undefined, { status: 405 });
		}
		const response = await runResourceHandler(this.handlers.get(name), {
			params: new URL(request.url).searchParams,
		});
		const headers = {
			...RESOURCE_SECURITY_HEADERS,
			"Cache-Control": response.cacheControl,
		};
		if (response.status !== 200) {
			return new Response(undefined, { status: response.status, headers });
		}
		return new Response(new Uint8Array(response.body), {
			status: response.status,
			headers: { ...headers, "Content-Type": response.contentType },
		});
	}
}
