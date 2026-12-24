import {
	RESOURCE_COVER_ART,
	RESOURCES_PATH,
} from "@sola_mpd/shared/src/const/resources.js";

export function buildCoverArtUrl({
	profileName,
	path,
	version,
	policy,
}: {
	profileName: string;
	path: string;
	version: string;
	policy: string;
}): string {
	const params = new URLSearchParams({
		profile: profileName,
		path,
		v: version,
		policy,
	});
	return `${RESOURCES_PATH}/${RESOURCE_COVER_ART}?${params}`;
}
