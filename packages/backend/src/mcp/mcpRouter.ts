import express, { type Request, type Response, Router } from "express";

import {
	type AllowedOrigins,
	isAllowedRequestOrigin,
	parseAllowedOrigins,
} from "../utils/isAllowedRequestOrigin.js";
import type { McpMessageHandler } from "./transports/McpMessageHandler.js";

export function createMcpRouter(
	handler: McpMessageHandler,
	allowedOrigins: AllowedOrigins | undefined = parseAllowedOrigins(
		process.env.SOLA_ALLOWED_ORIGINS,
	),
): ReturnType<typeof Router> {
	const router: ReturnType<typeof Router> = Router();

	router.use((req: Request, res: Response, next) => {
		if (!isAllowedRequestOrigin(req.headers, allowedOrigins)) {
			res.status(403).json({ error: "Cross-origin request rejected" });
			return;
		}
		next();
	});

	// The body is parsed here and handed to the handler so it never re-reads the
	// already-drained Node stream. Method handling (405 for the 2025-era session
	// verbs GET/DELETE, which stateless serving has no use for) belongs to the
	// handler itself, so every method is routed to it.
	router.use(express.json({ limit: "16mb" }));

	router.all("/", async (req: Request, res: Response) => {
		await handler.handleRequest(req, res, req.body);
	});

	return router;
}
