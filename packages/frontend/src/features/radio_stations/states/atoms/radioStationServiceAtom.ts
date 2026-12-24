import { atomWithDefault } from "jotai/utils";

import type { RadioStationService } from "../../services/RadioStationService";

export const radioStationServiceAtom = atomWithDefault<RadioStationService>(
	() => {
		throw new Error("Not initialized. Should be setup DI in the provider.");
	},
);
