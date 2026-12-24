import type { Request, Response, Router } from "express";
import type { ResourceHandler, ResourceServer } from "./ResourceServer.js";
import {
	RESOURCE_SECURITY_HEADERS,
	runResourceHandler,
} from "./runResourceHandler.js";

export class ResourceServerExpress implements ResourceServer {
	private readonly handlers = new Map<string, ResourceHandler>();

	constructor(router: Router) {
		router.get("/:name", (req, res) => this.respond(req, res));
		// Keeps unmatched resource URLs away from the SPA fallback.
		router.use((_req, res) => {
			res.set("Cache-Control", "no-store").status(404).end();
		});
	}

	handle(name: string, handler: ResourceHandler): void {
		this.handlers.set(name, handler);
	}

	private async respond(req: Request, res: Response): Promise<void> {
		res.set(RESOURCE_SECURITY_HEADERS);
		// Browsers send Sec-Fetch-Site only to secure origins; this header also
		// stops cross-site pages from loading resources over plain HTTP.
		res.set("Cross-Origin-Resource-Policy", "same-site");

		// A cross-origin page must not probe the library through <img> tags.
		if (req.get("Sec-Fetch-Site") === "cross-site") {
			res.set("Cache-Control", "no-store").status(403).end();
			return;
		}

		const name = String(req.params.name);
		const response = await runResourceHandler(this.handlers.get(name), {
			params: new URL(req.originalUrl, "http://localhost").searchParams,
		});
		res.set("Cache-Control", response.cacheControl).status(response.status);
		if (response.status !== 200) {
			res.end();
			return;
		}
		res.setHeader("Content-Type", response.contentType);
		res.setHeader("Content-Length", response.body.byteLength);
		res.end(response.body);
	}
}
