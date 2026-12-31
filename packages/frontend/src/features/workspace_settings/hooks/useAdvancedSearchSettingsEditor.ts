import { validateAndNormalizeAdvancedSearchEndpoint } from "@sola_mpd/shared/src/functions/advancedSearchEndpoint.js";
import { useAtomValue, useSetAtom } from "jotai";
import { useEffect, useState } from "react";

import { updateAdvancedSearchSettingsActionAtom } from "../states/actions/updateAdvancedSearchSettingsActionAtom";
import { advancedSearchSettingsAtom } from "../states/atoms/advancedSearchSettingsAtom";

export function useAdvancedSearchSettingsEditor() {
	const settings = useAtomValue(advancedSearchSettingsAtom);
	const update = useSetAtom(updateAdvancedSearchSettingsActionAtom);
	const savedEndpoint = settings?.endpoint ?? "";
	const [endpoint, setEndpoint] = useState(savedEndpoint);
	const [isSaving, setIsSaving] = useState(false);

	useEffect(() => {
		setEndpoint(savedEndpoint);
	}, [savedEndpoint]);

	const validation = validateAndNormalizeAdvancedSearchEndpoint(endpoint);
	const isDisabled = settings === undefined;
	const errorMessage = validation.ok ? undefined : validation.message;
	const isUnchanged = validation.ok && validation.endpoint === savedEndpoint;
	const canSave = !isDisabled && !isSaving && validation.ok && !isUnchanged;
	const canClear = savedEndpoint !== "";

	const onSubmit = async () => {
		if (!canSave || !validation.ok) {
			return;
		}
		setIsSaving(true);
		try {
			await update({ endpoint: validation.endpoint });
		} finally {
			setIsSaving(false);
		}
	};

	const onClear = async () => {
		if (isDisabled || isSaving || !canClear) {
			return;
		}
		setIsSaving(true);
		try {
			await update({ endpoint: "" });
		} finally {
			setIsSaving(false);
		}
	};

	return {
		isDisabled,
		isSaving,
		endpoint,
		errorMessage,
		canSave,
		canClear,
		onEndpointChange: setEndpoint,
		onSubmit,
		onClear,
	};
}
