import {
	create,
	fromBinary,
	type MessageInitShape,
	toBinary,
} from "@bufbuild/protobuf";
import { SOCKETIO_WORKSPACE_SETTINGS_COMMAND } from "@sola_mpd/shared/src/const/socketio.js";
import {
	type WorkspaceSettings,
	WorkspaceSettingsRequestSchema,
	WorkspaceSettingsResponseSchema,
} from "@sola_mpd/shared/src/models/workspace_settings_pb.js";

import type { MessagingClient } from "../../../lib/messaging/MessagingClient";
import type {
	AdvancedSearchSettingsPatch,
	CoverArtSettingsPatch,
	WorkspaceSettingsRepository,
} from "./WorkspaceSettingsRepository";

type Command = MessageInitShape<
	typeof WorkspaceSettingsRequestSchema
>["command"];

export class WorkspaceSettingsRepositoryMessaging
	implements WorkspaceSettingsRepository
{
	constructor(private readonly client: MessagingClient) {}

	get = () => this.send({ case: "get", value: {} });

	updateCoverArt = (patch: CoverArtSettingsPatch) =>
		this.send({ case: "updateCoverArt", value: patch });

	updateAdvancedSearch = (patch: AdvancedSearchSettingsPatch) =>
		this.send({ case: "updateAdvancedSearch", value: patch });

	private send = async (command: Command): Promise<WorkspaceSettings> => {
		const { result } = await this.client.fetch(
			SOCKETIO_WORKSPACE_SETTINGS_COMMAND,
			toBinary(
				WorkspaceSettingsRequestSchema,
				create(WorkspaceSettingsRequestSchema, { command }),
			),
			(bytes) => fromBinary(WorkspaceSettingsResponseSchema, bytes),
		);
		if (result.case === "error") {
			throw new Error(result.value.message);
		}
		if (result.case !== "settings") {
			throw new Error("No workspace settings in the response");
		}
		return result.value;
	};
}
