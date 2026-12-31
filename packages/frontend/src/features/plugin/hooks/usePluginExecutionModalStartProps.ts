import type { Plugin } from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";
import type { Song } from "@sola_mpd/shared/src/models/song_pb.js";
import { useAtomValue, useSetAtom } from "jotai";
import { useCallback, useState } from "react";

import { validateRequiredParameters } from "../functions/pluginParameterValidation";
import { closePluginExecutionModalActionAtom } from "../states/actions/closePluginExecutionModalActionAtom";
import { executePluginActionAtom } from "../states/actions/executePluginActionAtom";
import { showPluginExecutionProgressActionAtom } from "../states/actions/showPluginExecutionProgressActionAtom";
import { isPreviousPluginStillRunningAtom } from "../states/atoms/pluginExecutionAtom";

export function usePluginExecutionModalStartProps(
	plugin: Plugin,
	songs: Song[],
) {
	const isPreviousPluginStillRunning = useAtomValue(
		isPreviousPluginStillRunningAtom,
	);
	const executePlugin = useSetAtom(executePluginActionAtom);
	const closePluginExecutionModal = useSetAtom(
		closePluginExecutionModalActionAtom,
	);
	const showPluginExecutionProgress = useSetAtom(
		showPluginExecutionProgressActionAtom,
	);

	const [parameterValues, setParameterValues] = useState<Map<string, string>>(
		new Map(),
	);
	const [errorMessage, setErrorMessage] = useState("");

	const onParameterChanged = useCallback((key: string, value: string) => {
		setParameterValues((values) => new Map(values).set(key, value));
		setErrorMessage("");
	}, []);

	const onExecuted = useCallback(() => {
		if (isPreviousPluginStillRunning) {
			return;
		}
		const validationError = validateRequiredParameters(
			plugin.info?.requiredRequestParameters ?? [],
			parameterValues,
		);
		if (validationError !== undefined) {
			setErrorMessage(validationError);
			return;
		}
		setErrorMessage("");
		executePlugin({ plugin, songs, parameters: parameterValues });
		showPluginExecutionProgress();
	}, [
		executePlugin,
		isPreviousPluginStillRunning,
		parameterValues,
		plugin,
		songs,
		showPluginExecutionProgress,
	]);

	const onCanceled = useCallback(() => {
		closePluginExecutionModal();
	}, [closePluginExecutionModal]);

	return {
		isPreviousPluginStillRunning,
		parameterValues,
		errorMessage,
		onParameterChanged,
		onExecuted,
		onCanceled,
	};
}
