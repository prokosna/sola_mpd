import {
	Button,
	Checkbox,
	Group,
	Modal,
	Select,
	TextInput,
} from "@mantine/core";
import type { Playlist } from "@sola_mpd/shared/src/models/playlist_pb.js";

import { usePlaylistSelectModalForm } from "../hooks/usePlaylistSelectModalForm";

export type PlaylistSelectModalProps = {
	isOpen: boolean;
	onOk: (playlist: Playlist) => Promise<void>;
	onCancel: () => Promise<void>;
};

export function PlaylistSelectModal(props: PlaylistSelectModalProps) {
	const { form, playlistNames, onSubmit, handleClose } =
		usePlaylistSelectModalForm(props);

	return (
		<Modal
			centered
			opened={props.isOpen}
			onClose={handleClose}
			title="Select a playlist"
		>
			<form onSubmit={onSubmit}>
				{form.getValues().isNewPlaylist ? (
					<TextInput
						withAsterisk
						label="Playlist name"
						placeholder="New playlist name"
						key={form.key("playlistName")}
						{...form.getInputProps("playlistName")}
					/>
				) : (
					<Select
						placeholder="Select a playlist"
						data={playlistNames}
						key={form.key("playlistName")}
						{...form.getInputProps("playlistName")}
					/>
				)}

				<Checkbox
					label="Create a new playlist"
					key={form.key("isNewPlaylist")}
					{...form.getInputProps("isNewPlaylist", { type: "checkbox" })}
				/>

				<Group justify="flex-end">
					<Button type="submit">Add</Button>
					<Button onClick={handleClose} variant="default">
						Cancel
					</Button>
				</Group>
			</form>
		</Modal>
	);
}
