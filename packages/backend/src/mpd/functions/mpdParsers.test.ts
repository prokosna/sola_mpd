import { MpdEvent_EventType } from "@sola_mpd/shared/src/models/mpd/mpd_event_pb.js";
import { MpdPlayerStatus_PlaybackState } from "@sola_mpd/shared/src/models/mpd/mpd_player_pb.js";
import {
	AudioFormat_Encoding,
	Song_MetadataTag,
} from "@sola_mpd/shared/src/models/song_pb.js";
import { describe, expect, it } from "vitest";
import {
	parseAddedSongId,
	parseAppendedEntryId,
	parseFolder,
	parseMpdEventType,
	parseMpdOutputDevice,
	parseMpdPlayerStatus,
	parseMpdPlayerVolume,
	parseMpdStats,
	parsePlaylist,
	parseQueueVersion,
	parseSong,
} from "./mpdParsers.js";

describe("parseSong", () => {
	it("returns a song with all fields populated", () => {
		const raw = {
			file: "music/artist/album/track.flac",
			Title: "My Track",
			Artist: "My Artist",
			"Album-Artist": "My Album Artist",
			Album: "My Album",
			Genre: "Rock",
			Composer: "Composer Name",
			Track: "5",
			Disc: "1",
			Date: "2020",
			duration: "245.3",
			format: "44100:16:2",
			"Last-Modified": "2023-01-15T10:00:00Z",
			Id: "42",
			Pos: "3",
			Comment: "a comment",
			Label: "my label",
		};

		const song = parseSong(raw);

		expect(song).toBeDefined();
		expect(song?.path).toBe("music/artist/album/track.flac");

		expect(song?.metadata[Song_MetadataTag.TITLE]?.value).toMatchObject({
			case: "stringValue",
			value: { value: "My Track" },
		});
		expect(song?.metadata[Song_MetadataTag.TRACK]?.value).toMatchObject({
			case: "intValue",
			value: { value: 5 },
		});
		expect(song?.metadata[Song_MetadataTag.DISC]?.value).toMatchObject({
			case: "intValue",
			value: { value: 1 },
		});
		expect(song?.metadata[Song_MetadataTag.FORMAT]?.value).toMatchObject({
			case: "format",
			value: { samplingRate: 44100, bits: 16, channels: 2 },
		});
	});

	it("returns undefined when file field is missing", () => {
		const raw = { Title: "No File" };
		expect(parseSong(raw)).toBeUndefined();
	});

	it("returns undefined when input is undefined", () => {
		expect(parseSong(undefined)).toBeUndefined();
	});

	it("uses empty string for missing optional string fields", () => {
		const raw = { file: "path/to/song.mp3" };
		const song = parseSong(raw);
		expect(song).toBeDefined();

		expect(song?.metadata[Song_MetadataTag.TITLE]?.value).toMatchObject({
			case: "stringValue",
			value: { value: "" },
		});
	});

	it("uses string value for non-numeric track field", () => {
		const raw = { file: "path/to/song.mp3", Track: "not-a-number" };
		const song = parseSong(raw);
		const track = song?.metadata[Song_MetadataTag.TRACK];
		expect(track?.value.case).toBe("stringValue");
	});

	it("parses PCM audio format", () => {
		const raw = { file: "path/to/song.mp3", format: "96000:24:2" };
		const song = parseSong(raw);
		expect(song?.metadata[Song_MetadataTag.FORMAT]?.value).toMatchObject({
			case: "format",
			value: {
				encoding: AudioFormat_Encoding.PCM,
				samplingRate: 96000,
				bits: 24,
				channels: 2,
			},
		});
	});

	it("parses DSD audio format", () => {
		const raw = { file: "path/to/song.dsf", format: "dsd256:1" };
		const song = parseSong(raw);
		expect(song?.metadata[Song_MetadataTag.FORMAT]?.value).toMatchObject({
			case: "format",
			value: {
				encoding: AudioFormat_Encoding.DSD,
				samplingRate: 256,
				channels: 1,
			},
		});
	});

	it("normalizes hyphenated and underscored keys", () => {
		const raw = {
			file: "path/to/song.mp3",
			"Album-Artist": "Artist Name",
			"Last-Modified": "2023-06-01T00:00:00Z",
		};
		const song = parseSong(raw);
		expect(song).toBeDefined();
		expect(song?.metadata[Song_MetadataTag.ALBUM_ARTIST]?.value).toMatchObject({
			case: "stringValue",
			value: { value: "Artist Name" },
		});
	});

	it("joins array values with semicolons", () => {
		const raw = { file: "path/to/song.mp3", Artist: ["Artist A", "Artist B"] };
		const song = parseSong(raw);
		expect(song?.metadata[Song_MetadataTag.ARTIST]?.value).toMatchObject({
			case: "stringValue",
			value: { value: "Artist A; Artist B" },
		});
	});

	it("parses Added attribute into ADDED_AT timestamp", () => {
		const raw = {
			file: "path/to/song.mp3",
			Added: "2024-03-15T10:30:00Z",
		};
		const song = parseSong(raw);
		expect(song?.metadata[Song_MetadataTag.ADDED_AT]?.value).toMatchObject({
			case: "timestamp",
			value: {
				seconds: BigInt(new Date("2024-03-15T10:30:00Z").getTime() / 1000),
			},
		});
	});

	it("leaves ADDED_AT unset when Added is absent", () => {
		const raw = { file: "path/to/song.mp3" };
		const song = parseSong(raw);
		expect(song?.metadata[Song_MetadataTag.ADDED_AT]).toBeUndefined();
	});

	it("leaves ADDED_AT unset when Added is unparseable or negative", () => {
		const songNeg = parseSong({ file: "path/to/song.mp3", Added: "-1" });
		expect(songNeg?.metadata[Song_MetadataTag.ADDED_AT]).toBeUndefined();

		const songJunk = parseSong({ file: "path/to/song.mp3", Added: "garbage" });
		expect(songJunk?.metadata[Song_MetadataTag.ADDED_AT]).toBeUndefined();
	});
});

describe("parseSong stream name", () => {
	it("maps Name to the NAME tag", () => {
		const song = parseSong({
			file: "https://example.com/live",
			Name: "Station",
		});
		expect(song?.metadata[Song_MetadataTag.NAME]?.value).toMatchObject({
			case: "stringValue",
			value: { value: "Station" },
		});
	});

	it("sets an empty NAME when MPD reports none", () => {
		const song = parseSong({ file: "path/to/song.mp3" });
		expect(song?.metadata[Song_MetadataTag.NAME]?.value).toMatchObject({
			case: "stringValue",
			value: { value: "" },
		});
	});
});

describe("parseSong duration", () => {
	it.each([
		["a stream entry without one", undefined],
		["an unparsable one", "abc"],
	])("omits DURATION and TIME for %s", (_, duration) => {
		const song = parseSong({ file: "https://example.com/live", duration });
		expect(song?.metadata[Song_MetadataTag.DURATION]).toBeUndefined();
		expect(song?.metadata[Song_MetadataTag.TIME]).toBeUndefined();
	});

	it("sets DURATION and TIME when MPD reports one", () => {
		const song = parseSong({ file: "a.flac", duration: "12.5" });
		for (const tag of [Song_MetadataTag.DURATION, Song_MetadataTag.TIME]) {
			expect(song?.metadata[tag]?.value).toMatchObject({
				case: "floatValue",
				value: { value: 12.5 },
			});
		}
	});
});

describe("parseAddedSongId", () => {
	it("returns the id", () => {
		expect(parseAddedSongId({ Id: "123" })).toBe("123");
	});

	it.each([undefined, {}, { Id: "" }])("returns undefined for %j", (raw) => {
		expect(parseAddedSongId(raw)).toBeUndefined();
	});
});

describe("parseMpdStats", () => {
	it("returns stats with all fields populated", () => {
		const raw = {
			artists: "100",
			albums: "50",
			songs: "1000",
			uptime: "3600",
			playtime: "720",
			db_playtime: "86400",
			db_update: "1700000000",
		};
		const stats = parseMpdStats("0.23.5", raw);
		expect(stats).toBeDefined();
		expect(stats?.version).toBe("0.23.5");
		expect(stats?.artistsCount).toBe(100);
		expect(stats?.albumsCount).toBe(50);
		expect(stats?.songsCount).toBe(1000);
		expect(stats?.uptime).toBe(3600);
		expect(stats?.playtime).toBe(720);
		expect(stats?.totalPlaytime).toBe(86400);
	});

	it("returns undefined when input is undefined", () => {
		expect(parseMpdStats("0.23.5", undefined)).toBeUndefined();
	});

	it("defaults numeric fields to 0 for invalid values", () => {
		const raw = {
			artists: "not-a-number",
			albums: "",
			songs: "1000",
			uptime: "0",
			playtime: "0",
			db_playtime: "0",
			db_update: "0",
		};
		const stats = parseMpdStats("0.23.5", raw);
		expect(stats?.artistsCount).toBe(0);
		expect(stats?.albumsCount).toBe(0);
		expect(stats?.lastUpdated).toBeUndefined();
	});
});

describe("parseMpdOutputDevice", () => {
	it("returns an output device with all fields", () => {
		const raw = {
			outputid: "0",
			outputname: "My Speaker",
			plugin: "alsa",
			outputenabled: "1",
		};
		const device = parseMpdOutputDevice(raw);
		expect(device).toBeDefined();
		expect(device?.id).toBe(0);
		expect(device?.name).toBe("My Speaker");
		expect(device?.plugin).toBe("alsa");
		expect(device?.isEnabled).toBe(true);
	});

	it("returns undefined when input is undefined", () => {
		expect(parseMpdOutputDevice(undefined)).toBeUndefined();
	});

	it("sets isEnabled false when outputenabled is 0", () => {
		const raw = {
			outputid: "1",
			outputname: "Disabled Output",
			plugin: "null",
			outputenabled: "0",
		};
		const device = parseMpdOutputDevice(raw);
		expect(device?.isEnabled).toBe(false);
	});

	it("sets id to -1 when outputid is missing", () => {
		const raw = {
			outputname: "No Id Output",
			plugin: "alsa",
			outputenabled: "1",
		};
		const device = parseMpdOutputDevice(raw);
		expect(device?.id).toBe(-1);
	});
});

describe("parsePlaylist", () => {
	it("returns a playlist with name and updatedAt", () => {
		const raw = {
			playlist: "my-playlist",
			"Last-Modified": "2023-03-10T12:00:00Z",
		};
		const playlist = parsePlaylist(raw);
		expect(playlist).toBeDefined();
		expect(playlist?.name).toBe("my-playlist");
		expect(playlist?.updatedAt).toBeDefined();
	});

	it("returns undefined when input is undefined", () => {
		expect(parsePlaylist(undefined)).toBeUndefined();
	});

	it("returns undefined when playlist name is empty", () => {
		const raw = { playlist: "" };
		expect(parsePlaylist(raw)).toBeUndefined();
	});

	it("leaves updatedAt undefined when Last-Modified is absent", () => {
		const playlist = parsePlaylist({ playlist: "no-date" });
		expect(playlist?.name).toBe("no-date");
		expect(playlist?.updatedAt).toBeUndefined();
	});

	it("returns undefined when playlist field is missing", () => {
		const raw = { "Last-Modified": "2023-01-01T00:00:00Z" };
		expect(parsePlaylist(raw)).toBeUndefined();
	});
});

describe("parseFolder", () => {
	it("returns a folder with the directory path", () => {
		const raw = { directory: "music/rock" };
		const folder = parseFolder(raw);
		expect(folder).toBeDefined();
		expect(folder?.path).toBe("music/rock");
	});

	it("returns undefined when input is undefined", () => {
		expect(parseFolder(undefined)).toBeUndefined();
	});

	it("returns undefined when directory path is empty", () => {
		const raw = { directory: "" };
		expect(parseFolder(raw)).toBeUndefined();
	});
});

describe("parseMpdPlayerVolume", () => {
	it("returns volume from valid input", () => {
		const raw = { volume: "75" };
		const vol = parseMpdPlayerVolume(raw);
		expect(vol).toBeDefined();
		expect(vol?.volume).toBe(75);
	});

	it("returns volume -1 when input is undefined", () => {
		const vol = parseMpdPlayerVolume(undefined);
		expect(vol).toBeDefined();
		expect(vol?.volume).toBe(-1);
	});

	it("returns volume -1 when volume field is missing", () => {
		const raw = {};
		const vol = parseMpdPlayerVolume(raw);
		expect(vol?.volume).toBe(-1);
	});
});

describe("parseMpdPlayerStatus", () => {
	it("returns status with all fields populated for playing state", () => {
		const raw = {
			repeat: "1",
			random: "0",
			single: "0",
			consume: "1",
			playlistlength: "20",
			state: "play",
			song: "3",
			songid: "42",
			nextsong: "4",
			nextsongid: "43",
			elapsed: "120.5",
			duration: "245.0",
			bitrate: "320",
			audio: "44100:16:2",
		};
		const status = parseMpdPlayerStatus(raw);
		expect(status).toBeDefined();
		expect(status?.isRepeat).toBe(true);
		expect(status?.isRandom).toBe(false);
		expect(status?.isSingle).toBe(false);
		expect(status?.isConsume).toBe(true);
		expect(status?.playQueueLength).toBe(20);
		expect(status?.song).toBe(3);
		expect(status?.songId).toBe(42);
		expect(status?.elapsed).toBe(120.5);
		expect(status?.duration).toBe(245.0);
		expect(status?.bitrate).toBe(320);
	});

	it("returns undefined when input is undefined", () => {
		expect(parseMpdPlayerStatus(undefined)).toBeUndefined();
	});

	it("sets playbackState to STOP for stop state and leaves omitted playback metrics undefined", () => {
		const raw = { state: "stop" };
		const status = parseMpdPlayerStatus(raw);
		expect(status?.playbackState).toBe(MpdPlayerStatus_PlaybackState.STOP);
		expect(status?.elapsed).toBeUndefined();
		expect(status?.duration).toBeUndefined();
		expect(status?.bitrate).toBeUndefined();
	});

	it("preserves explicit zero elapsed/duration/bitrate values", () => {
		const status = parseMpdPlayerStatus({
			state: "play",
			elapsed: "0.000",
			duration: "0",
			bitrate: "0",
		});
		expect(status?.elapsed).toBe(0);
		expect(status?.duration).toBe(0);
		expect(status?.bitrate).toBe(0);
	});

	it("sets playbackState to PAUSE for pause state", () => {
		const raw = { state: "pause" };
		const status = parseMpdPlayerStatus(raw);
		expect(status?.playbackState).toBe(MpdPlayerStatus_PlaybackState.PAUSE);
	});

	it("sets playbackState to UNKNOWN for unrecognized state", () => {
		const raw = { state: "something-else" };
		const status = parseMpdPlayerStatus(raw);
		expect(status?.playbackState).toBe(MpdPlayerStatus_PlaybackState.UNKNOWN);
	});

	it("sets isDatabaseUpdating true when updatingdb is present", () => {
		const raw = { state: "play", updatingdb: "1" };
		const status = parseMpdPlayerStatus(raw);
		expect(status?.isDatabaseUpdating).toBe(true);
	});

	it("sets isDatabaseUpdating false when updatingdb is absent", () => {
		const raw = { state: "play" };
		const status = parseMpdPlayerStatus(raw);
		expect(status?.isDatabaseUpdating).toBe(false);
	});
});

describe("parseMpdEventType", () => {
	it.each([
		["database", MpdEvent_EventType.DATABASE],
		["update", MpdEvent_EventType.UPDATE],
		["mixer", MpdEvent_EventType.MIXER],
		["options", MpdEvent_EventType.OPTIONS],
		["player", MpdEvent_EventType.PLAYER],
		["playlist", MpdEvent_EventType.PLAY_QUEUE],
		["stored_playlist", MpdEvent_EventType.PLAYLIST],
		["output", MpdEvent_EventType.UNKNOWN],
		["toString", MpdEvent_EventType.UNKNOWN],
		[undefined, MpdEvent_EventType.UNKNOWN],
	])("maps %s to %s", (subsystem, expected) => {
		expect(parseMpdEventType(subsystem)).toBe(expected);
	});
});

describe("parseQueueVersion", () => {
	it("reads the queue version from status", () => {
		expect(parseQueueVersion({ playlist: "12", playlistlength: "3" })).toBe(
			"12",
		);
	});

	it("throws without a version", () => {
		expect(() => parseQueueVersion(undefined)).toThrow("Invalid status");
	});
});

describe("parseAppendedEntryId", () => {
	const response = (after: number | string, changes: string[]) =>
		[
			"playlist: 2",
			"playlistlength: 1",
			"list_OK",
			"list_OK",
			"playlist: 3",
			`playlistlength: ${after}`,
			"lastloadedplaylist: http://example.com/list_OK.pls",
			"list_OK",
			...changes,
			"list_OK",
			"OK",
		].join("\n");

	it("returns the id at the old queue length", () => {
		const changes = ["cpos: 0", "Id: 5", "cpos: 1", "Id: 8"];

		expect(parseAppendedEntryId(response(2, changes))).toBe("8");
	});

	it("returns undefined when the length is unchanged", () => {
		expect(parseAppendedEntryId(response(1, []))).toBeUndefined();
	});

	it.each([0, 3, "x", ""])("throws when the length becomes %j", (after) => {
		expect(() => parseAppendedEntryId(response(after, []))).toThrow(
			"Unexpected playlist load response",
		);
	});

	it("throws when the appended position is not reported", () => {
		expect(() => parseAppendedEntryId(response(2, []))).toThrow("Unexpected");
	});

	it("throws on a response without the queue lengths", () => {
		expect(() => parseAppendedEntryId("OK")).toThrow("Unexpected");
	});
});
