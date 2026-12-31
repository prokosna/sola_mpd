import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { DB_DIRECTORY } from "@sola_mpd/shared/src/const/database.js";
import { RESOURCES_PATH } from "@sola_mpd/shared/src/const/resources.js";
import express, { type ErrorRequestHandler } from "express";
import { Server as SocketIOServer } from "socket.io";
import { createBackendDependencies } from "./createBackendDependencies.js";
import { MessagingServerSocketIo } from "./lib/messaging/MessagingServerSocketIo.js";
import { ResourceServerExpress } from "./lib/resources/ResourceServerExpress.js";
import { createMcpRouter } from "./mcp/mcpRouter.js";
import { LibraryIndexRegistrySqlite } from "./mcp/services/LibraryIndexRegistrySqlite.js";
import { McpMessageHandlerStreamableHttp } from "./mcp/transports/McpMessageHandlerStreamableHttp.js";
import { registerMessagingHandlers } from "./registerMessagingHandlers.js";
import { registerResourceHandlers } from "./registerResourceHandlers.js";
import {
	CROSS_ORIGIN_REJECTED_MESSAGE,
	createOriginRejectionLogger,
	isAllowedRequestOrigin,
	parseAllowedOrigins,
} from "./utils/isAllowedRequestOrigin.js";
import { sweepViewStateBlobsUseCase } from "./view_state_blobs/application/sweepViewStateBlobsUseCase.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = http.createServer(app);
const allowedOrigins = parseAllowedOrigins(process.env.SOLA_ALLOWED_ORIGINS);

const logRejectedSocketOrigin = createOriginRejectionLogger();
const io = new SocketIOServer(server, {
	path: "/io/",
	maxHttpBufferSize: 1.024e9,
	// A plugin run can send a whole library, tens of MB, in chunks as small as a
	// network packet. The default of 10,000 closes the connection at about 14 MB.
	maxBufferedChunks: 256 * 1024,
	allowRequest: (req, callback) => {
		const allowed = isAllowedRequestOrigin(req.headers, allowedOrigins);
		if (!allowed) {
			logRejectedSocketOrigin(req.headers.origin);
		}
		callback(allowed ? null : CROSS_ORIGIN_REJECTED_MESSAGE, allowed);
	},
});
const messagingServer = new MessagingServerSocketIo(io);

const deps = createBackendDependencies({
	dbDirectory: path.resolve(DB_DIRECTORY),
	messagingServer,
	appVersion: __APP_VERSION__,
});
const mcpHandler = new McpMessageHandlerStreamableHttp(
	{
		mpdClient: deps.mpdClient,
		libraryIndexRegistry: new LibraryIndexRegistrySqlite(),
		mpdProfileStateRepository: deps.configRepositories.mpdProfileState,
		radioStationRepository: deps.radioStationRepository,
		radioStationsChangeNotifier: deps.radioStationsChangeNotifier,
		idGenerator: deps.idGenerator,
	},
	__APP_VERSION__,
);

app.use("/mcp", createMcpRouter(mcpHandler, allowedOrigins));

const resourceRouter = express.Router();
registerResourceHandlers(new ResourceServerExpress(resourceRouter), deps);
app.use(RESOURCES_PATH, resourceRouter);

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

registerMessagingHandlers(messagingServer, deps);

app.use(express.static(path.join(__dirname, "public")));
app.get("*splat", (_req, res) => {
	res.sendFile("index.html", { root: path.join(__dirname, "public") });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
	console.info(`Listening on http://localhost:${PORT}`);
});
