import type { WorkspaceSettings } from "@sola_mpd/shared/src/models/workspace_settings_pb.js";

import {
	applyWorkspaceSettingsUpdate,
	findWorkspaceSettingsUpdateError,
	type WorkspaceSettingsUpdate,
} from "../functions/applyWorkspaceSettingsUpdate.js";
import type { WorkspaceSettingsRepository } from "../repositories/WorkspaceSettingsRepository.js";
import type { WorkspaceSettingsChangeNotifier } from "../services/WorkspaceSettingsChangeNotifier.js";

export const updateWorkspaceSettings = (
	repository: WorkspaceSettingsRepository,
	notifier: WorkspaceSettingsChangeNotifier,
	command: WorkspaceSettingsUpdate,
): WorkspaceSettings => {
	const error = findWorkspaceSettingsUpdateError(command);
	if (error !== undefined) {
		throw new Error(error);
	}
	repository.save(applyWorkspaceSettingsUpdate(repository.get(), command));
	notifier.changed();
	return repository.get();
};
