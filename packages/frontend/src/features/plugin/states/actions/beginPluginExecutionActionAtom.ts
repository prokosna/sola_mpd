import type { Plugin } from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";
import type { Song } from "@sola_mpd/shared/src/models/song_pb.js";
import { atom } from "jotai";

import { showNotification } from "../../../../lib/mantine/showNotification";
import {
	isPreviousPluginStillRunningAtom,
	pluginExecutionModalOpenAtom,
	pluginExecutionPropsAtom,
} from "../atoms/pluginExecutionAtom";

/** The modal has nothing to show until the target songs are set. */
export const beginPluginExecutionActionAtom = atom(
	null,
	(get, set, args: { plugin: Plugin; songs: Song[] }) => {
		if (get(isPreviousPluginStillRunningAtom)) {
			showNotification({
				status: "warning",
				title: "Previous plugin is still running",
				description: "Please wait until the previous plugin finishes.",
			});
			return;
		}
		if (args.songs.length === 0) {
			return;
		}
		set(pluginExecutionPropsAtom, {
			plugin: args.plugin,
			songs: args.songs,
		});
		set(pluginExecutionModalOpenAtom, "start");
	},
);
