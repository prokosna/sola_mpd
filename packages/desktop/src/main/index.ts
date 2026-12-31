import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
	app,
	BrowserWindow,
	dialog,
	ipcMain,
	Menu,
	net,
	protocol,
	screen,
	session,
	shell,
} from "electron";
import { createBackendDependencies } from "#backend/createBackendDependencies.js";
import { registerMessagingHandlers } from "#backend/registerMessagingHandlers.js";
import { registerResourceHandlers } from "#backend/registerResourceHandlers.js";
import { sweepViewStateBlobsUseCase } from "#backend/view_state_blobs/application/sweepViewStateBlobsUseCase.js";
import { MessagingServerElectronIpc } from "../lib/messaging/MessagingServerElectronIpc.js";
import { ResourceServerElectronProtocol } from "../lib/resources/ResourceServerElectronProtocol.js";
import { buildApplicationMenuTemplate } from "./applicationMenu.js";
import { isAllowedSessionPermission } from "./permissions.js";
import {
	isAllowedAppUrl,
	resolveRendererFilePath,
	resolveResourceName,
} from "./protocol.js";
import {
	DEFAULT_WINDOW_STATE,
	parseWindowState,
	type WindowState,
} from "./windowState.js";

if (process.env.SOLA_USER_DATA_DIR) {
	const customUserDataDir = path.resolve(process.env.SOLA_USER_DATA_DIR);
	fs.mkdirSync(customUserDataDir, { recursive: true });
	app.setPath("userData", customUserDataDir);
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function getRendererPath(): string {
	return app.isPackaged
		? path.join(process.resourcesPath, "renderer")
		: path.join(__dirname, "..", "..", "..", "frontend", "dist");
}

// Acquire the single-instance lock after setting userData so E2E runs with
// distinct SOLA_USER_DATA_DIR values each get an independent lock.
const gotSingleInstanceLock = app.requestSingleInstanceLock();

if (!gotSingleInstanceLock) {
	app.quit();
} else {
	const menuTemplate = buildApplicationMenuTemplate(process.platform);
	Menu.setApplicationMenu(
		menuTemplate === undefined ? null : Menu.buildFromTemplate(menuTemplate),
	);

	// Intercept requests with absolute paths (e.g. /assets/...) and serve them
	// from the frontend dist directory. This is necessary because Vite builds
	// with base "/" which produces absolute asset references that fail under
	// the file:// protocol.
	protocol.registerSchemesAsPrivileged([
		{
			scheme: "sola",
			privileges: {
				standard: true,
				secure: true,
				supportFetchAPI: true,
			},
		},
	]);

	app.on("second-instance", () => {
		const [existingWindow] = BrowserWindow.getAllWindows();
		if (existingWindow !== undefined) {
			if (existingWindow.isMinimized()) {
				existingWindow.restore();
			}
			existingWindow.focus();
			return;
		}
		if (app.isReady()) {
			createWindow();
		}
	});

	app.whenReady().then(async () => {
		session.defaultSession.setPermissionRequestHandler(
			(webContents, permission, callback, details) => {
				const requestingUrl = details?.requestingUrl || webContents.getURL();
				callback(isAllowedSessionPermission(permission, requestingUrl));
			},
		);
		session.defaultSession.setPermissionCheckHandler(
			(webContents, permission, requestingOrigin, details) => {
				const requestingUrl =
					requestingOrigin ||
					details?.requestingUrl ||
					webContents?.getURL() ||
					"";
				return isAllowedSessionPermission(permission, requestingUrl);
			},
		);

		const resourceServer = new ResourceServerElectronProtocol();
		protocol.handle("sola", async (request) => {
			if (!isAllowedAppUrl(request.url)) {
				return new Response("Not Found", { status: 404 });
			}
			const resourceName = resolveResourceName(request.url);
			if (resourceName !== undefined) {
				return resourceServer.respond(resourceName, request);
			}
			const filePath = await resolveRendererFilePath(
				getRendererPath(),
				request.url,
				(target) => fs.promises.stat(target),
			);
			return net.fetch(pathToFileURL(filePath).toString());
		});

		const dbDir = path.join(app.getPath("userData"), "db");
		try {
			const messagingServer = new MessagingServerElectronIpc(ipcMain);
			const deps = createBackendDependencies({
				dbDirectory: dbDir,
				messagingServer,
				appVersion: __APP_VERSION__,
			});
			registerMessagingHandlers(messagingServer, deps);
			registerResourceHandlers(resourceServer, deps);
			try {
				sweepViewStateBlobsUseCase(deps.viewStateBlobRepository);
			} catch (err) {
				console.error("Failed to sweep view state blobs on startup:", err);
			}
		} catch (err) {
			const message = err instanceof Error ? err.message : String(err);
			dialog.showErrorBox(
				"Sola MPD failed to start",
				`${message}\n\nData directory: ${dbDir}`,
			);
			app.quit();
			return;
		}

		createWindow();

		app.on("activate", () => {
			if (BrowserWindow.getAllWindows().length === 0) {
				createWindow();
			}
		});
	});

	app.on("window-all-closed", () => {
		if (process.platform !== "darwin") {
			app.quit();
		}
	});
}

function getWindowStatePath(): string {
	return path.join(app.getPath("userData"), "window-state.json");
}

function loadWindowState(): WindowState {
	try {
		const raw = fs.readFileSync(getWindowStatePath(), "utf-8");
		const workAreas = screen
			.getAllDisplays()
			.map((display) => display.workArea);
		return parseWindowState(raw, workAreas);
	} catch {
		return DEFAULT_WINDOW_STATE;
	}
}

function saveWindowState(window: BrowserWindow): void {
	const isMaximized = window.isMaximized();
	// getNormalBounds() returns pre-maximize bounds so restore size is preserved.
	const bounds = window.getNormalBounds();
	const state: WindowState = {
		width: bounds.width,
		height: bounds.height,
		x: bounds.x,
		y: bounds.y,
		isMaximized,
	};
	try {
		fs.writeFileSync(getWindowStatePath(), JSON.stringify(state));
	} catch {
		// Ignore persistence failures; not critical.
	}
}

function createWindow(): BrowserWindow {
	const state = loadWindowState();
	const mainWindow = new BrowserWindow({
		width: state.width,
		height: state.height,
		x: state.x,
		y: state.y,
		autoHideMenuBar: true,
		webPreferences: {
			preload: path.join(__dirname, "..", "preload", "index.cjs"),
			contextIsolation: true,
			nodeIntegration: false,
			sandbox: true,
			webSecurity: true,
		},
	});

	mainWindow.webContents.setWindowOpenHandler(({ url }) => {
		try {
			const parsed = new URL(url);
			if (parsed.protocol === "http:" || parsed.protocol === "https:") {
				void shell.openExternal(url);
			}
		} catch {
			// Ignore invalid URLs.
		}
		return { action: "deny" };
	});

	mainWindow.webContents.on("will-navigate", (event, url) => {
		if (!url.startsWith("sola://app/")) {
			event.preventDefault();
		}
	});

	if (state.isMaximized) {
		mainWindow.maximize();
	}

	mainWindow.on("close", () => {
		saveWindowState(mainWindow);
	});

	mainWindow.loadURL("sola://app/");

	return mainWindow;
}
