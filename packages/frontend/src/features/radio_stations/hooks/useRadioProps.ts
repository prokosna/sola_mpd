import type { RadioStation } from "@sola_mpd/shared/src/models/radio_station_pb.js";
import { useAtomValue, useSetAtom } from "jotai";
import { useState } from "react";

import { addRadioStationToQueueActionAtom } from "../states/actions/addRadioStationToQueueActionAtom";
import { moveRadioStationActionAtom } from "../states/actions/moveRadioStationActionAtom";
import { playRadioStationActionAtom } from "../states/actions/playRadioStationActionAtom";
import { removeRadioStationActionAtom } from "../states/actions/removeRadioStationActionAtom";
import { radioStationsAtom } from "../states/atoms/radioStationsAtom";

// `station` is undefined while adding a new one.
export type RadioStationFormTarget = { station: RadioStation | undefined };

export function useRadioProps() {
	const stations = useAtomValue(radioStationsAtom);
	const play = useSetAtom(playRadioStationActionAtom);
	const addToQueue = useSetAtom(addRadioStationToQueueActionAtom);
	const move = useSetAtom(moveRadioStationActionAtom);
	const remove = useSetAtom(removeRadioStationActionAtom);

	const [formTarget, setFormTarget] = useState<RadioStationFormTarget>();
	const [deleteTarget, setDeleteTarget] = useState<RadioStation>();

	return {
		stations,
		formTarget,
		deleteTarget,
		onPlay: play,
		onAddToQueue: addToQueue,
		onMove: (station: RadioStation, toIndex: number) =>
			move({ id: station.id, toIndex }),
		onAdd: () => setFormTarget({ station: undefined }),
		onEdit: (station: RadioStation) => setFormTarget({ station }),
		onFormClose: () => setFormTarget(undefined),
		onDelete: setDeleteTarget,
		onDeleteCancel: () => setDeleteTarget(undefined),
		onDeleteConfirm: async () => {
			if (deleteTarget === undefined) {
				return;
			}
			setDeleteTarget(undefined);
			await remove(deleteTarget.id);
		},
	};
}
