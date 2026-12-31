import { clone } from "@bufbuild/protobuf";
import {
	type WorkspaceSettings,
	WorkspaceSettingsSchema,
} from "@sola_mpd/shared/src/models/workspace_settings_pb.js";

import type { ConfigRepository } from "../../configs/repositories/ConfigRepository.js";
import {
	resolveWorkspaceSettings,
	type WorkspaceSettingsDefaults,
} from "../functions/resolveWorkspaceSettings.js";
import type { WorkspaceSettingsRepository } from "./WorkspaceSettingsRepository.js";

export class WorkspaceSettingsRepositoryConfig
	implements WorkspaceSettingsRepository
{
	constructor(
		private readonly configRepository: ConfigRepository<WorkspaceSettings>,
		private readonly defaults?: WorkspaceSettingsDefaults,
	) {}

	get(): WorkspaceSettings {
		return resolveWorkspaceSettings(this.configRepository.get(), this.defaults);
	}

	getStored(): WorkspaceSettings {
		return clone(WorkspaceSettingsSchema, this.configRepository.get());
	}

	save(settings: WorkspaceSettings): void {
		this.configRepository.update(clone(WorkspaceSettingsSchema, settings));
	}
}
