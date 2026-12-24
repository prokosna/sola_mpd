import {
	create,
	fromBinary,
	type MessageInitShape,
	toBinary,
} from "@bufbuild/protobuf";
import { SOCKETIO_RADIO_STATION_COMMAND } from "@sola_mpd/shared/src/const/socketio.js";
import {
	type RadioStation,
	RadioStationRequestSchema,
	RadioStationResponseSchema,
} from "@sola_mpd/shared/src/models/radio_station_pb.js";

import type { MessagingClient } from "../../../lib/messaging/MessagingClient";
import type {
	RadioStationInput,
	RadioStationService,
} from "./RadioStationService";

type Command = MessageInitShape<typeof RadioStationRequestSchema>["command"];

export class RadioStationServiceMessaging implements RadioStationService {
	constructor(private readonly client: MessagingClient) {}

	list = () => this.send({ case: "list", value: {} });

	add = ({ name, url }: RadioStationInput) =>
		this.send({ case: "add", value: { name, url } });

	update = (id: string, { name, url }: RadioStationInput) =>
		this.send({ case: "update", value: { id, name, url } });

	remove = (id: string) => this.send({ case: "remove", value: { id } });

	move = (id: string, toIndex: number) =>
		this.send({ case: "move", value: { id, toIndex } });

	private send = async (command: Command): Promise<RadioStation[]> => {
		const res = await this.client.fetch(
			SOCKETIO_RADIO_STATION_COMMAND,
			toBinary(
				RadioStationRequestSchema,
				create(RadioStationRequestSchema, { command }),
			),
			(bytes) => fromBinary(RadioStationResponseSchema, bytes),
		);
		switch (res.result.case) {
			case "stations":
				return res.result.value.stations;
			case "error":
				throw new Error(res.result.value.message);
			default:
				throw new Error("No radio station result");
		}
	};
}
