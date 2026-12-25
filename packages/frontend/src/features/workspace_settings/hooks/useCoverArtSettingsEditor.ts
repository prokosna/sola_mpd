import { findMusicBrainzContactError } from "@sola_mpd/shared/src/functions/musicBrainzContact.js";
import { useAtomValue, useSetAtom } from "jotai";
import { type FormEvent, useRef, useState } from "react";

import { updateCoverArtSettingsActionAtom } from "../states/actions/updateCoverArtSettingsActionAtom";
import { coverArtSettingsAtom } from "../states/atoms/coverArtSettingsAtom";

export function useCoverArtSettingsEditor() {
	const settings = useAtomValue(coverArtSettingsAtom);
	const update = useSetAtom(updateCoverArtSettingsActionAtom);
	// Set only while the field differs from what was last saved.
	const [draft, setDraft] = useState<string | undefined>(undefined);
	const [error, setError] = useState<string | undefined>(undefined);

	const savesInFlight = useRef(0);

	const saved = settings?.musicbrainzContact ?? "";
	const contact = draft ?? saved;

	return {
		isDisabled: settings === undefined,
		isEnabled: settings?.webSourcesEnabled ?? false,
		contact,
		error,
		onEnabledChange: (webSourcesEnabled: boolean) => {
			void update({ webSourcesEnabled });
		},
		onContactChange: (value: string) => {
			// While a save is in flight, the saved value is about to change.
			const isUnchanged = value === saved && savesInFlight.current === 0;
			setDraft(isUnchanged ? undefined : value);
			setError(undefined);
		},
		onContactSubmit: async (event?: FormEvent) => {
			event?.preventDefault();
			if (settings === undefined) {
				return;
			}
			const invalid = findMusicBrainzContactError(contact);
			setError(invalid);
			if (invalid !== undefined) {
				return;
			}
			savesInFlight.current++;
			const succeeded = await update({ musicbrainzContact: contact });
			savesInFlight.current--;
			// Keeps what was typed while the save was in flight.
			const settled = succeeded ? contact : saved;
			setDraft((current) => (current === settled ? undefined : current));
		},
	};
}
