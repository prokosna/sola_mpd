import type { Timestamp } from "@bufbuild/protobuf/wkt";

export function timestampToIsoString(
	timestamp: Timestamp | undefined,
): string | null {
	if (timestamp === undefined || timestamp.seconds <= 0n) {
		return null;
	}
	return new Date(Number(timestamp.seconds) * 1000).toISOString();
}
