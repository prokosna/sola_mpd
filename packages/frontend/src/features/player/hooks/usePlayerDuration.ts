import { useAtomValue } from "jotai";
import { formatPlayerDurationLabels } from "../functions/playerDisplay";
import {
	playerStatusDurationAtom,
	playerStatusElapsedAtom,
} from "../states/atoms/playerStatusAtom";

export function usePlayerDuration() {
	const elapsed = useAtomValue(playerStatusElapsedAtom);
	const duration = useAtomValue(playerStatusDurationAtom);
	return formatPlayerDurationLabels(elapsed, duration);
}
