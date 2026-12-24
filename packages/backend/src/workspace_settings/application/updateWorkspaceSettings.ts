import type { WorkspaceSettings } from "@sola_mpd/shared/src/models/workspace_settings_pb.js";

import {
	applyWorkspaceSettingsUpdate,
	type WorkspaceSettingsUpdate,
} from "../functions/applyWorkspaceSettingsUpdate.js";
import type { WorkspaceSettingsRepository } from "../repositories/WorkspaceSettingsRepository.js";

export const updateWorkspaceSettings = (
	repository: WorkspaceSettingsRepository,
	command: WorkspaceSettingsUpdate,
): WorkspaceSettings => {
	repository.save(applyWorkspaceSettingsUpdate(repository.get(), command));
	return repository.get();
};
