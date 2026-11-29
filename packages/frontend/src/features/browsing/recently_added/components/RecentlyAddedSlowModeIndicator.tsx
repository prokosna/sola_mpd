import { Tooltip } from "@mantine/core";
import { IconAlertCircle } from "@tabler/icons-react";
import { useAtomValue } from "jotai";

import { mpdCapabilitiesAtom } from "../../../mpd/states/atoms/mpdCapabilitiesAtom";

const SLOW_MODE_TOOLTIP_LABEL =
	"Slow mode; upgrade MPD to 0.24+ for instant loading";

export function RecentlyAddedSlowModeIndicator() {
	const capabilities = useAtomValue(mpdCapabilitiesAtom);

	if (capabilities === undefined || capabilities.isMpd024OrLater) {
		return null;
	}

	return (
		<Tooltip label={SLOW_MODE_TOOLTIP_LABEL}>
			<IconAlertCircle size={16} aria-label="Slow compatibility mode" />
		</Tooltip>
	);
}
