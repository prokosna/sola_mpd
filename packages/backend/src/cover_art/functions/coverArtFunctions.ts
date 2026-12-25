import type { CoverArtOrigin } from "../types/coverArt.js";

type Signature = {
	mimeType: string;
	parts: { offset: number; bytes: number[] }[];
};

const ascii = (text: string) => [...text].map((c) => c.charCodeAt(0));

const SIGNATURES: Signature[] = [
	{ mimeType: "image/jpeg", parts: [{ offset: 0, bytes: [0xff, 0xd8, 0xff] }] },
	{
		mimeType: "image/png",
		parts: [
			{ offset: 0, bytes: [0x89, ...ascii("PNG"), 0x0d, 0x0a, 0x1a, 0x0a] },
		],
	},
	{ mimeType: "image/gif", parts: [{ offset: 0, bytes: ascii("GIF87a") }] },
	{ mimeType: "image/gif", parts: [{ offset: 0, bytes: ascii("GIF89a") }] },
	{
		mimeType: "image/webp",
		parts: [
			{ offset: 0, bytes: ascii("RIFF") },
			{ offset: 8, bytes: ascii("WEBP") },
		],
	},
	{ mimeType: "image/bmp", parts: [{ offset: 0, bytes: ascii("BM") }] },
];

export function detectImageMimeType(data: Uint8Array): string | undefined {
	return SIGNATURES.find(({ parts }) =>
		parts.every(({ offset, bytes }) =>
			bytes.every((byte, i) => data[offset + i] === byte),
		),
	)?.mimeType;
}

const WEB_MIME_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];

/** For downloaded data, where only the signature is trusted. */
export function detectWebImageMimeType(data: Uint8Array): string | undefined {
	const mimeType = detectImageMimeType(data);
	return WEB_MIME_TYPES.includes(mimeType ?? "") ? mimeType : undefined;
}

// The reported type comes from the file's tag and ends up in an HTTP header.
const IMAGE_MIME_TYPE_RE = /^image\/[\w.+-]+$/i;

export function resolveCoverArtMimeType(
	data: Uint8Array,
	reported?: string,
): string | undefined {
	// An empty picture must not win over a later source.
	if (data.byteLength === 0) {
		return undefined;
	}
	return (
		detectImageMimeType(data) ??
		(IMAGE_MIME_TYPE_RE.test(reported ?? "")
			? reported?.toLowerCase()
			: undefined)
	);
}

export function coverArtCacheKey(
	server: { host: string; port: number },
	path: string,
	version: string,
): string {
	return JSON.stringify([server.host, server.port, path, version]);
}

// A response made under another policy than its URL names must not be cached.
export function coverArtCacheControl({
	origin,
	isPolicyCurrent,
}: {
	origin?: CoverArtOrigin;
	isPolicyCurrent: boolean;
}): string {
	if (!isPolicyCurrent) {
		return "no-store";
	}
	switch (origin) {
		case "local":
			// Immutable because the URL is versioned with the MPD database.
			return "private, max-age=31536000, immutable";
		case "web":
			return "private, max-age=86400";
		default:
			return "private, max-age=3600";
	}
}
