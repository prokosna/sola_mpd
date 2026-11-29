import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { DB_DIRECTORY } from "@sola_mpd/shared/src/const/database.js";
import express, { type ErrorRequestHandler } from "express";
import { Server as SocketIOServer } from "socket.io";
import { createBackendDependencies } from "./createBackendDependencies.js";
import { MessagingServerSocketIo } from "./lib/messaging/MessagingServerSocketIo.js";
import { createMcpRouter } from "./mcp/mcpRouter.js";
import { LibraryIndexSqlite } from "./mcp/services/LibraryIndexSqlite.js";
import { McpMessageHandlerStreamableHttp } from "./mcp/transports/McpMessageHandlerStreamableHttp.js";
import { registerMessagingHandlers } from "./registerMessagingHandlers.js";
import { isAllowedRequestOrigin } from "./utils/isAllowedRequestOrigin.js";
import { sweepViewStateBlobsUseCase } from "./view_state_blobs/application/viewStateBlobUseCases.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = http.createServer(app);

const deps = createBackendDependencies({
	dbDirectory: path.resolve(DB_DIRECTORY),
});
const mcpHandler = new McpMessageHandlerStreamableHttp({
	mpdClient: deps.mpdClient,
	libraryIndex: new LibraryIndexSqlite(),
	mpdProfileStateRepository: deps.configRepositories.mpdProfileState,
});

app.use("/mcp", createMcpRouter(mcpHandler));

// One-time startup sweep of view state blobs unused for longer than the
// retention window. Never fatal: a failure here shouldn't block startup.
try {
	sweepViewStateBlobsUseCase(deps.viewStateBlobRepository);
} catch (err) {
	console.error("Failed to sweep view state blobs on startup:", err);
}
const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
	console.error(err);
	res.status(500);
	res.type("text/plain");
	res.send(err.message || "Internal Server Error");
};
app.use(errorHandler);

const MAX_SOCKET_HTTP_BUFFER_BYTES = 16 * 1024 * 1024;

const io = new SocketIOServer(server, {
	path: "/io/",
	maxHttpBufferSize: MAX_SOCKET_HTTP_BUFFER_BYTES,
	allowRequest: (req, callback) => {
		const allowed = isAllowedRequestOrigin(req.headers);
		callback(allowed ? null : "Cross-origin request rejected", allowed);
	},
});
registerMessagingHandlers(new MessagingServerSocketIo(io), deps);

app.use(express.static(path.join(__dirname, "public")));
app.get("*splat", (_req, res) => {
	res.sendFile("index.html", { root: path.join(__dirname, "public") });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
	console.info(`Listening on http://localhost:${PORT}`);
});
