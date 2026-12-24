import type { Plugin } from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";
import { useSetAtom } from "jotai";
import { type RefObject, useCallback, useState } from "react";

import { connectPluginActionAtom } from "../states/actions/connectPluginActionAtom";

export function useHandlePluginConnected(
	endpointRef: RefObject<HTMLInputElement | null>,
	setPluginToAdd: (plugin: Plugin | undefined) => void,
) {
	const connectPlugin = useSetAtom(connectPluginActionAtom);
	const [errorMessage, setErrorMessage] = useState("");

	const handlePluginConnected = useCallback(async () => {
		const endpoint = endpointRef.current?.value;
		const result = await connectPlugin(endpoint);

		if (result.success) {
			setErrorMessage("");
			setPluginToAdd(result.plugin);
		} else {
			setErrorMessage(result.errorMessage);
		}
	}, [endpointRef, connectPlugin, setPluginToAdd]);

	return {
		errorMessage,
		handlePluginConnected,
	};
}
