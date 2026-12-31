import type { Folder } from "@sola_mpd/shared/src/models/file_explore_pb.js";
import { atom } from "jotai";

import { currentMpdProfileAtom } from "../../../profile/states/atoms/mpdProfileAtom";
import { profileScopedSelectedFileExploreFolderAtom } from "../atoms/fileExploreFoldersAtom";

export const setSelectedFileExploreFolderActionAtom = atom(
	null,
	(get, set, folder: Folder | undefined) => {
		const profileName = get(currentMpdProfileAtom)?.name;
		if (profileName === undefined) {
			set(profileScopedSelectedFileExploreFolderAtom, undefined);
			return;
		}
		set(profileScopedSelectedFileExploreFolderAtom, {
			profileName,
			state: folder,
		});
	},
);
