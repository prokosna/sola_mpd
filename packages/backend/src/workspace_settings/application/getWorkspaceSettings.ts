import type { WorkspaceSettings } from "@sola_mpd/shared/src/models/workspace_settings_pb.js";

import type { WorkspaceSettingsReader } from "../repositories/WorkspaceSettingsRepository.js";

export const getWorkspaceSettings = (
	repository: WorkspaceSettingsReader,
): WorkspaceSettings => repository.get();
