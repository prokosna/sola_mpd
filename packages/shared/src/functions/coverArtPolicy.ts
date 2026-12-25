// Part of the cover art URL, so that a result cached under one policy is never
// served under another.
export function coverArtPolicyTag(
	policy: { webSourcesEnabled: boolean } | undefined,
): string {
	return policy?.webSourcesEnabled ? "w1" : "w0";
}
