import { describe, expect, it } from "vitest";
import { findMusicBrainzContactError } from "./musicBrainzContact.js";

describe("findMusicBrainzContactError", () => {
	it.each([
		"",
		"   ",
		"me@example.org",
		"  me+mpd@sub.example.co.jp  ",
		"http://example.org",
		"https://example.org/~me?x=1#top",
		`https://example.org/${"a".repeat(180)}`,
	])("accepts %j", (input) => {
		expect(findMusicBrainzContactError(input)).toBeUndefined();
	});

	it.each([
		"me",
		"me@localhost",
		"ftp://example.org",
		"https://",
		"https://exa mple.org",
		"my mail is me@example.org",
		"https://example.org/(x)",
		"me(1)@example.org",
		"me@example.org\r\nX-Header: 1",
		"m\u00e9@example.org",
		`https://example.org/${"a".repeat(181)}`,
	])("rejects %j", (input) => {
		expect(findMusicBrainzContactError(input)).toContain("e-mail address");
	});
});
