import { atomWithDefault } from "jotai/utils";

import type { WorkspaceSettingsRepository } from "../../repositories/WorkspaceSettingsRepository";

export const workspaceSettingsRepositoryAtom =
	atomWithDefault<WorkspaceSettingsRepository>(() => {
		throw new Error("Not initialized. Should be setup DI in the provider.");
	});
