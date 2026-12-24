import { create } from "@bufbuild/protobuf";
import {
	FloatValueSchema,
	Int32ValueSchema,
	StringValueSchema,
	timestampDate,
	timestampFromDate,
} from "@bufbuild/protobuf/wkt";
import dayjs from "dayjs";

import {
	type AudioFormat,
	AudioFormat_Encoding,
	type Song,
	Song_MetadataTag,
	type Song_MetadataValue,
	Song_MetadataValueSchema,
} from "../models/song_pb.js";

export function getSongMetadataAsString(
	song: Song,
	tag: Song_MetadataTag,
): string {
	const metadata = song.metadata[tag];
	if (metadata === undefined) {
		return "";
	}
	return convertSongMetadataValueToString(metadata);
}

export function getSongMetadataAsNumber(
	song: Song,
	tag: Song_MetadataTag,
): number | undefined {
	const value = song.metadata[tag];
	if (value === undefined) {
		return undefined;
	}
	switch (value.value.case) {
		case "floatValue":
			return value.value.value.value;
		case "stringValue": {
			const raw = value.value.value.value.trim();
			if (raw === "") {
				return undefined;
			}
			const parsed = Number(raw);
			return Number.isNaN(parsed) ? undefined : parsed;
		}
		case "intValue":
			return value.value.value.value;
		case "timestamp":
			return timestampDate(value.value.value).getTime();
		case "format":
			return value.value.value.samplingRate;
	}
	return undefined;
}

/**
 * Reads a timestamp tag as epoch milliseconds. Returns undefined when the tag
 * is absent, holds a non-timestamp value, or carries a non-positive epoch
 * (MPD emits -1 for "added time unknown").
 */
export function getSongMetadataAsTimestampMs(
	song: Song,
	tag: Song_MetadataTag,
): number | undefined {
	const value = song.metadata[tag];
	if (value === undefined || value.value.case !== "timestamp") {
		return undefined;
	}
	const ms = timestampDate(value.value.value).getTime();
	if (!Number.isFinite(ms) || ms <= 0) {
		return undefined;
	}
	return ms;
}

/**
 * Returns the `AudioFormat` for a tag, or undefined when the tag is absent,
 * holds a non-format value, or carries an all-zero format (which MPD writes
 * when the field is unset).
 */
export function getSongMetadataAsAudioFormat(
	song: Song,
	tag: Song_MetadataTag,
): AudioFormat | undefined {
	const value = song.metadata[tag];
	if (value === undefined || value.value.case !== "format") {
		return undefined;
	}
	const format = value.value.value;
	if (format.samplingRate === 0 && format.bits === 0 && format.channels === 0) {
		return undefined;
	}
	return format;
}

const ISO_DATE_PREFIX_RE = /^\d{4}-\d{2}-\d{2}(?:[T\s].*)?$/;
const CANONICAL_INT_RE = /^(?:0|[1-9]\d*)$/;
const CANONICAL_FLOAT_RE = /^(?:0|[1-9]\d*)\.\d+$/;

function createStringMetadataValue(value: string): Song_MetadataValue {
	return create(Song_MetadataValueSchema, {
		value: {
			case: "stringValue",
			value: create(StringValueSchema, { value }),
		},
	});
}

export function convertStringToSongMetadataValue(
	value: string,
	tag?: Song_MetadataTag,
): Song_MetadataValue {
	if (value === "") {
		return createStringMetadataValue("");
	}

	const allowTimestamp =
		tag === undefined ||
		tag === Song_MetadataTag.UPDATED_AT ||
		tag === Song_MetadataTag.ADDED_AT;
	if (allowTimestamp && ISO_DATE_PREFIX_RE.test(value)) {
		const tryDate = dayjs(value);
		if (tryDate.isValid()) {
			return create(Song_MetadataValueSchema, {
				value: {
					case: "timestamp",
					value: timestampFromDate(tryDate.toDate()),
				},
			});
		}
	}

	const allowInt =
		tag === undefined ||
		tag === Song_MetadataTag.TRACK ||
		tag === Song_MetadataTag.DISC ||
		tag === Song_MetadataTag.ID ||
		tag === Song_MetadataTag.POSITION ||
		tag === Song_MetadataTag.DURATION ||
		tag === Song_MetadataTag.TIME;
	if (allowInt && CANONICAL_INT_RE.test(value)) {
		const parsed = Number(value);
		if (Number.isSafeInteger(parsed)) {
			if (tag === Song_MetadataTag.DURATION || tag === Song_MetadataTag.TIME) {
				return create(Song_MetadataValueSchema, {
					value: {
						case: "floatValue",
						value: create(FloatValueSchema, { value: parsed }),
					},
				});
			}
			return create(Song_MetadataValueSchema, {
				value: {
					case: "intValue",
					value: create(Int32ValueSchema, { value: parsed }),
				},
			});
		}
	}

	const allowFloat =
		tag === undefined ||
		tag === Song_MetadataTag.DURATION ||
		tag === Song_MetadataTag.TIME;
	if (allowFloat && CANONICAL_FLOAT_RE.test(value)) {
		const parsed = Number(value);
		if (Number.isFinite(parsed)) {
			return create(Song_MetadataValueSchema, {
				value: {
					case: "floatValue",
					value: create(FloatValueSchema, { value: parsed }),
				},
			});
		}
	}

	return createStringMetadataValue(value);
}

export function convertSongMetadataValueToString(
	value: Song_MetadataValue | undefined,
): string {
	switch (value?.value.case) {
		case "floatValue":
			return String(value.value.value.value);
		case "intValue":
			return String(value.value.value.value);
		case "timestamp":
			return dayjs(timestampDate(value.value.value)).format("YYYY-MM-DD");
		case "stringValue":
			return value.value.value.value || "";
		case "format":
			return convertAudioFormatToString(value.value.value);
		default:
			return "";
	}
}

export function convertAudioFormatToString(format: AudioFormat): string {
	return `${AudioFormat_Encoding[format.encoding]}: ${format.channels}ch ${
		format.bits
	}bit ${format.samplingRate}Hz`;
}

export function listAllSongMetadataTags(): Song_MetadataTag[] {
	return Object.keys(Song_MetadataTag)
		.filter((v) => Number.isNaN(Number(v)))
		.map((v) => Song_MetadataTag[v as keyof typeof Song_MetadataTag])
		.filter((v) => v !== Song_MetadataTag.UNKNOWN);
}

export function compareSongsByMetadataValue(
	songA: Song,
	songB: Song,
	tag: Song_MetadataTag,
	collator: Intl.Collator,
): number {
	const valueA = songA.metadata[tag];
	const valueB = songB.metadata[tag];
	if (valueA === undefined || valueB === undefined) {
		if (valueA === undefined && valueB === undefined) {
			return 0;
		}
		return valueA === undefined ? -1 : 1;
	}
	if (
		valueA.value.case === "floatValue" &&
		valueB.value.case === "floatValue"
	) {
		return compareNumbers(valueA.value.value.value, valueB.value.value.value);
	}
	if (
		valueA.value.case === "stringValue" &&
		valueB.value.case === "stringValue"
	) {
		return collator.compare(valueA.value.value.value, valueB.value.value.value);
	}
	if (valueA.value.case === "intValue" && valueB.value.case === "intValue") {
		return compareNumbers(valueA.value.value.value, valueB.value.value.value);
	}
	if (valueA.value.case === "timestamp" && valueB.value.case === "timestamp") {
		const dateA = dayjs(timestampDate(valueA.value.value)).format("YYYY-MM-DD");
		const dateB = dayjs(timestampDate(valueB.value.value)).format("YYYY-MM-DD");
		return collator.compare(dateA, dateB);
	}
	if (valueA.value.case === "format" && valueB.value.case === "format") {
		const formatA = convertAudioFormatToString(valueA.value.value);
		const formatB = convertAudioFormatToString(valueB.value.value);
		return collator.compare(formatA, formatB);
	}
	return 0;
}

function compareNumbers(numA: number, numB: number): number {
	if (numA === numB) {
		return 0;
	}
	if (numA > numB) {
		return 1;
	}
	return -1;
}
