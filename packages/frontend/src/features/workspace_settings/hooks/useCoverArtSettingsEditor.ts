import { useAtomValue, useSetAtom } from "jotai";

import { updateCoverArtSettingsActionAtom } from "../states/actions/updateCoverArtSettingsActionAtom";
import { coverArtSettingsAtom } from "../states/atoms/coverArtSettingsAtom";

export function useCoverArtSettingsEditor() {
	const settings = useAtomValue(coverArtSettingsAtom);
	const update = useSetAtom(updateCoverArtSettingsActionAtom);

	return {
		isDisabled: settings === undefined,
		isEnabled: settings?.webSourcesEnabled ?? false,
		onEnabledChange: (webSourcesEnabled: boolean) => {
			void update({ webSourcesEnabled });
		},
	};
}
