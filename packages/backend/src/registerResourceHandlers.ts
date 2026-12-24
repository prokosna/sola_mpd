import { registerCoverArtResources } from "./cover_art/transports/registerCoverArtResources.js";
import type { BackendDependencies } from "./createBackendDependencies.js";
import type { ResourceServer } from "./lib/resources/ResourceServer.js";

export function registerResourceHandlers(
	server: ResourceServer,
	deps: BackendDependencies,
): void {
	registerCoverArtResources(server, deps);
}
