import { create, fromBinary, toBinary } from "@bufbuild/protobuf";
import { SOCKETIO_WORKSPACE_SETTINGS_COMMAND } from "@sola_mpd/shared/src/const/socketio.js";
import {
	type WorkspaceSettings,
	WorkspaceSettingsRequestSchema,
	WorkspaceSettingsResponseSchema,
} from "@sola_mpd/shared/src/models/workspace_settings_pb.js";

import type { MessagingServer } from "../../lib/messaging/MessagingServer.js";
import { toErrorMessage } from "../../utils/errorUtils.js";
import { getWorkspaceSettings } from "../application/getWorkspaceSettings.js";
import { updateWorkspaceSettings } from "../application/updateWorkspaceSettings.js";
import type { WorkspaceSettingsRepository } from "../repositories/WorkspaceSettingsRepository.js";
import type { WorkspaceSettingsChangeNotifier } from "../services/WorkspaceSettingsChangeNotifier.js";

const createSettingsBuffer = (settings: WorkspaceSettings): Uint8Array =>
	toBinary(
		WorkspaceSettingsResponseSchema,
		create(WorkspaceSettingsResponseSchema, {
			result: { case: "settings", value: settings },
		}),
	);

const createErrorBuffer = (err: unknown): Uint8Array =>
	toBinary(
		WorkspaceSettingsResponseSchema,
		create(WorkspaceSettingsResponseSchema, {
			result: { case: "error", value: { message: toErrorMessage(err) } },
		}),
	);

export function registerWorkspaceSettingsHandlers(
	server: MessagingServer,
	deps: {
		workspaceSettingsRepository: WorkspaceSettingsRepository;
		workspaceSettingsChangeNotifier: WorkspaceSettingsChangeNotifier;
	},
): void {
	server.handle(SOCKETIO_WORKSPACE_SETTINGS_COMMAND, async (msg) => {
		try {
			const { command } = fromBinary(WorkspaceSettingsRequestSchema, msg);
			if (command.case === undefined) {
				return createErrorBuffer("Unsupported command");
			}
			if (command.case === "get") {
				return createSettingsBuffer(
					getWorkspaceSettings(deps.workspaceSettingsRepository),
				);
			}

			const settings = updateWorkspaceSettings(
				deps.workspaceSettingsRepository,
				deps.workspaceSettingsChangeNotifier,
				command,
			);
			return createSettingsBuffer(settings);
		} catch (err) {
			console.error(err);
			return createErrorBuffer(err);
		}
	});
}
