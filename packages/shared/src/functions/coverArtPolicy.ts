// Part of the cover art URL, so that a result cached under one policy is never
// served under another. The contact itself must stay out of URLs.
export function coverArtPolicyTag(
	policy:
		| { webSourcesEnabled: boolean; musicbrainzContact: string }
		| undefined,
): string {
	if (!policy?.webSourcesEnabled) {
		return "w0";
	}
	return policy.musicbrainzContact ? "w2" : "w1";
}
