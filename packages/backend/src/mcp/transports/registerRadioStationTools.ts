import type { McpServer } from "@modelcontextprotocol/server";
import { findRadioStationByUrl } from "@sola_mpd/shared/src/functions/radioStation.js";
import { z } from "zod";

import { addRadioStationUseCase } from "../../radio_stations/application/addRadioStationUseCase.js";
import { enqueueRadioStationUseCase } from "../../radio_stations/application/enqueueRadioStationUseCase.js";
import { listRadioStationsUseCase } from "../../radio_stations/application/listRadioStationsUseCase.js";
import { moveRadioStationUseCase } from "../../radio_stations/application/moveRadioStationUseCase.js";
import { playRadioStationUseCase } from "../../radio_stations/application/playRadioStationUseCase.js";
import { removeRadioStationUseCase } from "../../radio_stations/application/removeRadioStationUseCase.js";
import { updateRadioStationUseCase } from "../../radio_stations/application/updateRadioStationUseCase.js";
import { resolveCurrentMpdProfile } from "../application/resolveCurrentMpdProfile.js";
import { radioStationToOutput } from "../functions/radioStationToOutput.js";
import {
	toolError,
	toolResultJson,
	toolResultText,
} from "../functions/toolResult.js";
import {
	errorToToolResult,
	mcpProfileNameSchema,
	type RegisterMcpToolsDeps,
} from "./mcpToolHelpers.js";

const stationIdSchema = z
	.string()
	.min(1)
	.describe("Station id as returned by radio_list.");

export function registerRadioStationTools(
	server: McpServer,
	deps: RegisterMcpToolsDeps,
): void {
	const {
		mpdClient,
		mpdProfileStateRepository,
		radioStationRepository,
		radioStationsChangeNotifier,
		idGenerator,
	} = deps;

	const playbackInput = (args: { id: string; profile?: string }) => ({
		stationId: args.id,
		profileName: resolveCurrentMpdProfile(
			mpdProfileStateRepository,
			args.profile,
		).name,
		radioStationRepository,
		radioStationsChangeNotifier,
		mpdProfileStateRepository,
		mpdClient,
	});

	server.registerTool(
		"radio_list",
		{
			title: "List radio stations",
			description:
				"Returns the saved internet radio stations in display order, each with its id, name, and URL.",
			inputSchema: z.object({}),
		},
		async () => {
			try {
				const { stations } = listRadioStationsUseCase(radioStationRepository);
				return toolResultJson({
					stations: stations.map(radioStationToOutput),
				});
			} catch (err) {
				return errorToToolResult(err);
			}
		},
	);

	server.registerTool(
		"radio_add",
		{
			title: "Add a radio station",
			description:
				"Saves a new radio station at the end of the list and returns its id, name, and URL. The URL must be http or https and not already registered. Does not touch the play queue.",
			inputSchema: z.object({
				name: z.string().describe("Display name of the station."),
				url: z.string().describe("Stream or remote playlist URL."),
			}),
		},
		async (args) => {
			try {
				const change = addRadioStationUseCase(
					radioStationRepository,
					radioStationsChangeNotifier,
					idGenerator,
					{ name: args.name, url: args.url },
				);
				if (!change.ok) {
					return toolError(change.message);
				}
				const station = findRadioStationByUrl(args.url, change.value.stations);
				if (station === undefined) {
					return toolError("The station was saved but could not be read back.");
				}
				return toolResultJson(radioStationToOutput(station));
			} catch (err) {
				return errorToToolResult(err);
			}
		},
	);

	server.registerTool(
		"radio_update",
		{
			title: "Edit a radio station",
			description:
				"Replaces the name and URL of a saved station. Both are required: pass the current value (see radio_list) to keep one.",
			inputSchema: z.object({
				id: stationIdSchema,
				name: z.string().describe("New or current display name."),
				url: z.string().describe("New or current URL."),
			}),
		},
		async (args) => {
			try {
				const change = updateRadioStationUseCase(
					radioStationRepository,
					radioStationsChangeNotifier,
					args.id,
					{ name: args.name, url: args.url },
				);
				if (!change.ok) {
					return toolError(change.message);
				}
				return toolResultText(`updated radio station ${args.id}`);
			} catch (err) {
				return errorToToolResult(err);
			}
		},
	);

	server.registerTool(
		"radio_remove",
		{
			title: "Remove a radio station",
			description:
				"Deletes a saved station. Entries already in the play queue stay there.",
			inputSchema: z.object({ id: stationIdSchema }),
		},
		async (args) => {
			try {
				const change = removeRadioStationUseCase(
					radioStationRepository,
					radioStationsChangeNotifier,
					args.id,
				);
				if (!change.ok) {
					return toolError(change.message);
				}
				return toolResultText(`removed radio station ${args.id}`);
			} catch (err) {
				return errorToToolResult(err);
			}
		},
	);

	server.registerTool(
		"radio_move",
		{
			title: "Reorder a radio station",
			description: "Moves a saved station to another position in the list.",
			inputSchema: z.object({
				id: stationIdSchema,
				to_index: z
					.number()
					.int()
					.min(0)
					.describe("New 0-based position. Past the end means last."),
			}),
		},
		async (args) => {
			try {
				const change = moveRadioStationUseCase(
					radioStationRepository,
					radioStationsChangeNotifier,
					args.id,
					args.to_index,
				);
				if (!change.ok) {
					return toolError(change.message);
				}
				return toolResultText(`moved radio station ${args.id}`);
			} catch (err) {
				return errorToToolResult(err);
			}
		},
	);

	server.registerTool(
		"radio_enqueue",
		{
			title: "Add a radio station to the play queue",
			description:
				"Appends exactly one entry for the station to the end of the play queue, without clearing the queue or starting playback. For a remote playlist URL (.pls, .m3u, .xspf, .asx) the entry is its first playable stream. Omitting profile uses the workspace default profile.",
			inputSchema: z.object({
				id: stationIdSchema,
				profile: mcpProfileNameSchema,
			}),
		},
		async (args) => {
			try {
				const { station } = await enqueueRadioStationUseCase(
					playbackInput(args),
				);
				return toolResultText(
					`added radio station "${station.name}" to the queue`,
				);
			} catch (err) {
				return errorToToolResult(err);
			}
		},
	);

	server.registerTool(
		"radio_play",
		{
			title: "Play a radio station",
			description:
				"Appends exactly one entry for the station to the end of the play queue and starts playing it. Does not clear the queue. For a remote playlist URL (.pls, .m3u, .xspf, .asx) the entry is its first playable stream. Omitting profile uses the workspace default profile.",
			inputSchema: z.object({
				id: stationIdSchema,
				profile: mcpProfileNameSchema,
			}),
		},
		async (args) => {
			try {
				const { station } = await playRadioStationUseCase(playbackInput(args));
				return toolResultText(`playing radio station "${station.name}"`);
			} catch (err) {
				return errorToToolResult(err);
			}
		},
	);
}
