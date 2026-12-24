import type { Plugin } from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";
import type { Song } from "@sola_mpd/shared/src/models/song_pb.js";
import { atom } from "jotai";

import { executePluginWithRouting } from "../../application/executePluginWithRouting";
import { pluginServiceAtom } from "../atoms/pluginServiceAtom";
import { appendPluginExecutionWarningLogActionAtom } from "./appendPluginExecutionWarningLogActionAtom";
import { clearPluginExecutionWarningLogsActionAtom } from "./clearPluginExecutionWarningLogsActionAtom";
import { recordPluginExecutionResponseActionAtom } from "./recordPluginExecutionResponseActionAtom";

export const executePluginActionAtom = atom(
	null,
	(
		get,
		set,
		params: {
			plugin: Plugin;
			songs: Song[];
			parameters: Map<string, string>;
		},
	) => {
		set(clearPluginExecutionWarningLogsActionAtom);

		executePluginWithRouting(
			params.plugin,
			params.songs,
			params.parameters,
			get(pluginServiceAtom),
			{
				onResponse: (resp) => {
					set(recordPluginExecutionResponseActionAtom, resp);
				},
				onWarning: (message) => {
					set(appendPluginExecutionWarningLogActionAtom, message);
				},
				onError: (error) => {
					set(recordPluginExecutionResponseActionAtom, error);
				},
				onComplete: (resp) => {
					set(recordPluginExecutionResponseActionAtom, resp);
				},
			},
		);
	},
);
