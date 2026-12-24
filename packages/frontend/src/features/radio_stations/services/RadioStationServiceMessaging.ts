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

	play = (stationId: string, profileName: string) =>
		this.sendPlayback({
			case: "play",
			value: { id: stationId, profileName },
		});

	enqueue = (stationId: string, profileName: string) =>
		this.sendPlayback({
			case: "enqueue",
			value: { id: stationId, profileName },
		});

	private send = async (command: Command): Promise<RadioStation[]> => {
		const result = await this.request(command);
		if (result.case !== "stations") {
			throw new Error("No radio station list in the response");
		}
		return result.value.stations;
	};

	private sendPlayback = async (command: Command): Promise<RadioStation> => {
		const result = await this.request(command);
		if (result.case !== "station") {
			throw new Error("No radio station in the response");
		}
		return result.value;
	};

	private request = async (command: Command) => {
		const res = await this.client.fetch(
			SOCKETIO_RADIO_STATION_COMMAND,
			toBinary(
				RadioStationRequestSchema,
				create(RadioStationRequestSchema, { command }),
			),
			(bytes) => fromBinary(RadioStationResponseSchema, bytes),
		);
		if (res.result.case === "error") {
			throw new Error(res.result.value.message);
		}
		return res.result;
	};
}
