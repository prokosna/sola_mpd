import type {
	MpdRequest,
	MpdResponse,
} from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import type { MpdEvent } from "@sola_mpd/shared/src/models/mpd/mpd_event_pb.js";
import type { MpdProfile } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";

import type { MpdPicture } from "../types/mpdPicture.js";

export type MpdSubscriptionHandler = (name?: string) => void;

export interface MpdClient {
	execute: (request: MpdRequest) => Promise<MpdResponse>;
	executeBulk: (requests: MpdRequest[]) => Promise<void>;
	/** The entry URIs of a playlist, leading ones only if it is huge. The queue is untouched. */
	listPlaylistEntries: (profile: MpdProfile, uri: string) => Promise<string[]>;
	/**
	 * Every value of every tag of one song, by MPD's tag names. Undefined when
	 * the database has no such song.
	 */
	readSongTags: (
		profile: MpdProfile,
		path: string,
	) => Promise<Record<string, string[]> | undefined>;
	/** The picture tagged in the song file (MPD 0.22+). */
	readEmbeddedPicture: (
		profile: MpdProfile,
		path: string,
	) => Promise<MpdPicture | undefined>;
	/** The cover image in the song's directory (MPD 0.21+). */
	readFolderPicture: (
		profile: MpdProfile,
		path: string,
	) => Promise<MpdPicture | undefined>;
	subscribe: (
		profile: MpdProfile,
		callback: (event: MpdEvent) => void,
	) => Promise<MpdSubscriptionHandler>;
	unsubscribe: (
		profile: MpdProfile,
		handler: MpdSubscriptionHandler,
	) => Promise<boolean>;
	/** Evicts cached data for removed profiles synchronously and disconnects their clients in the background. */
	pruneProfiles: (activeProfiles: readonly MpdProfile[]) => void;
}
