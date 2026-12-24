import type { Plugin } from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";
import type { Song } from "@sola_mpd/shared/src/models/song_pb.js";
import { useAtomValue, useSetAtom } from "jotai";
import { useCallback, useState } from "react";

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

	const onParameterChanged = useCallback((key: string, value: string) => {
		setParameterValues((values) => new Map(values).set(key, value));
	}, []);

	const onExecuted = useCallback(() => {
		executePlugin({ plugin, songs, parameters: parameterValues });
		showPluginExecutionProgress();
	}, [
		executePlugin,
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
		onParameterChanged,
		onExecuted,
		onCanceled,
	};
}
