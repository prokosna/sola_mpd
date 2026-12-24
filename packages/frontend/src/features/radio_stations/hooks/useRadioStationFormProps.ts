import { validateRadioStationInput } from "@sola_mpd/shared/src/functions/radioStation.js";
import type { RadioStation } from "@sola_mpd/shared/src/models/radio_station_pb.js";
import { useAtomValue, useSetAtom } from "jotai";
import { type FormEvent, useState } from "react";

import { addRadioStationActionAtom } from "../states/actions/addRadioStationActionAtom";
import { updateRadioStationActionAtom } from "../states/actions/updateRadioStationActionAtom";
import { radioStationsAtom } from "../states/atoms/radioStationsAtom";

export function useRadioStationFormProps(
	station: RadioStation | undefined,
	onClose: () => void,
) {
	const stations = useAtomValue(radioStationsAtom);
	const add = useSetAtom(addRadioStationActionAtom);
	const update = useSetAtom(updateRadioStationActionAtom);

	const [name, setName] = useState(station?.name ?? "");
	const [url, setUrl] = useState(station?.url ?? "");
	const [isSubmitted, setIsSubmitted] = useState(false);
	const [isSaving, setIsSaving] = useState(false);
	const [backendError, setBackendError] = useState<string>();

	const validationErrors = validateRadioStationInput(
		{ name, url },
		stations ?? [],
		station?.id,
	);

	let errors: string[] = [];
	// While saving, the returned list may already contain this very input.
	if (isSubmitted && !isSaving) {
		errors = validationErrors;
		if (errors.length === 0 && backendError !== undefined) {
			errors = [backendError];
		}
	}

	return {
		name,
		url,
		errors,
		isSaving,
		onNameChange: (value: string) => {
			setName(value);
			setBackendError(undefined);
		},
		onUrlChange: (value: string) => {
			setUrl(value);
			setBackendError(undefined);
		},
		onSubmit: async (event: FormEvent) => {
			event.preventDefault();
			if (isSaving) {
				return;
			}
			setIsSubmitted(true);
			if (validationErrors.length > 0) {
				return;
			}
			setIsSaving(true);
			const input = { name, url };
			const error =
				station === undefined
					? await add(input)
					: await update({ id: station.id, input });
			if (error === undefined) {
				onClose();
				return;
			}
			setBackendError(error);
			setIsSaving(false);
		},
	};
}
