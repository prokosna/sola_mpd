import { create } from "@bufbuild/protobuf";
import { useForm } from "@mantine/form";
import {
	type Playlist,
	PlaylistSchema,
} from "@sola_mpd/shared/src/models/playlist_pb.js";
import { useAtomValue } from "jotai";
import { useCallback } from "react";

import { validatePlaylistName } from "../functions/validatePlaylistName";
import { playlistsAtom } from "../states/atoms/playlistAtom";

export function usePlaylistSelectModalForm({
	onOk,
	onCancel,
}: {
	onOk: (playlist: Playlist) => Promise<void>;
	onCancel: () => Promise<void>;
}) {
	const playlists = useAtomValue(playlistsAtom);

	const form = useForm({
		mode: "uncontrolled",
		initialValues: {
			playlistName: "",
			isNewPlaylist: false,
		},
		validate: {
			playlistName: (value, values) =>
				validatePlaylistName(value, values.isNewPlaylist, playlists),
		},
	});

	const handleSubmit = useCallback(
		async (values: typeof form.values) => {
			const playlist = create(PlaylistSchema, {
				name: values.playlistName,
			});
			// A new name needs no separate creation: `playlistadd` creates it.
			onOk(playlist);
			form.reset();
		},
		[onOk, form],
	);

	const handleClose = useCallback(() => {
		onCancel();
		form.reset();
	}, [onCancel, form]);

	return {
		form,
		playlistNames: playlists?.map((playlist) => playlist.name) ?? [],
		onSubmit: form.onSubmit(handleSubmit),
		handleClose,
	};
}
