import {
	RESOURCE_COVER_ART,
	RESOURCES_PATH,
} from "@sola_mpd/shared/src/const/resources.js";

export function buildCoverArtUrl({
	profileName,
	path,
	version,
}: {
	profileName: string;
	path: string;
	version: string;
}): string {
	const params = new URLSearchParams({
		profile: profileName,
		path,
		v: version,
	});
	return `${RESOURCES_PATH}/${RESOURCE_COVER_ART}?${params}`;
}
