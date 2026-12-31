import { type Message, toJson } from "@bufbuild/protobuf";
import type { GenMessage } from "@bufbuild/protobuf/codegenv2";
import { useCallback, useEffect, useState } from "react";

import { parseSettingsStateJson } from "../functions/parseSettingsStateJson";

export type UseSettingsStatesEditorParams<T extends Message> = {
	schema: GenMessage<T>;
	state: T;
	onSave: (state: T) => Promise<boolean>;
	isOpen: boolean;
	onClose: () => void;
};

export function useSettingsStatesEditor<T extends Message>({
	schema,
	state,
	onSave,
	isOpen,
	onClose,
}: UseSettingsStatesEditorParams<T>) {
	const baseJsonText = JSON.stringify(toJson(schema, state), null, 2);
	const [stateJsonText, setStateJsonText] = useState(baseJsonText);
	const [errorMessage, setErrorMessage] = useState("");
	const [parsedState, setParsedState] = useState<T | undefined>(undefined);

	const reset = useCallback(() => {
		setStateJsonText(baseJsonText);
		setErrorMessage("");
		setParsedState(undefined);
	}, [baseJsonText]);

	useEffect(() => {
		void isOpen;
		reset();
	}, [isOpen, reset]);

	const handleInput = useCallback(
		(value: string) => {
			setStateJsonText(value);
			if (value === baseJsonText) {
				setParsedState(undefined);
				setErrorMessage("");
				return;
			}
			const result = parseSettingsStateJson(schema, value);
			if (result.ok) {
				setParsedState(result.state);
				setErrorMessage("");
			} else {
				setParsedState(undefined);
				setErrorMessage(result.errorMessage);
			}
		},
		[schema, baseJsonText],
	);

	const handleClose = useCallback(() => {
		reset();
		onClose();
	}, [reset, onClose]);

	const handleSave = useCallback(async () => {
		if (parsedState === undefined) return;
		if (await onSave(parsedState)) {
			handleClose();
		}
	}, [parsedState, onSave, handleClose]);

	return {
		stateJsonText,
		errorMessage,
		canSave: parsedState !== undefined && errorMessage === "",
		handleInput,
		handleClose,
		handleSave,
	};
}
