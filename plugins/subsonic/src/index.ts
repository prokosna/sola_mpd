import http from "node:http";

import { expressConnectMiddleware } from "@connectrpc/connect-express";
import express from "express";

import { SubsonicApiHttp } from "./services/SubsonicApiHttp.js";
import { registerSubsonicRoutes } from "./transports/registerSubsonicRoutes.js";

const app = express();

app.use(
	expressConnectMiddleware({
		routes: (router) =>
			registerSubsonicRoutes(router, {
				appVersion: __APP_VERSION__,
				createSubsonicApi: ({ url, user, password }) =>
					new SubsonicApiHttp(url, user, password),
			}),
	}),
);

const port = process.env.PORT || 3001;
http.createServer(app).listen(port);
console.info(`Running on ${port}`);
