import { describe, expect, it } from "vitest";

import { convertGlobalFilterTextToTerms } from "./globalFilterTerms";

describe("convertGlobalFilterTextToTerms", () => {
	it("should split on spaces and lowercase each term", () => {
		expect(convertGlobalFilterTextToTerms("Foo  Bar")).toEqual(["foo", "bar"]);
	});

	it("should split on tabs and newlines from a pasted table row", () => {
		expect(convertGlobalFilterTextToTerms("Title\tArtist\t\t3:34\n")).toEqual([
			"title",
			"artist",
			"3:34",
		]);
	});

	it("should split on full-width spaces", () => {
		expect(convertGlobalFilterTextToTerms("花譜　寓話")).toEqual([
			"花譜",
			"寓話",
		]);
	});

	it("should return no terms for blank text", () => {
		expect(convertGlobalFilterTextToTerms(" \t ")).toEqual([]);
	});

	it("should normalize diacritics", () => {
		expect(convertGlobalFilterTextToTerms("Café Dvořák")).toEqual([
			"cafe",
			"dvorak",
		]);
	});

	it("should keep a double-quoted phrase as one term", () => {
		expect(convertGlobalFilterTextToTerms('foo "Off  Vocal" bar')).toEqual([
			"foo",
			"off  vocal",
			"bar",
		]);
	});

	it.each([
		['"a b"', "a b"],
		["＂a b＂", "a b"],
		["“a b”", "a b"],
		['＂a b"', "a b"],
	])("should accept the quote style in %s", (text, expected) => {
		expect(convertGlobalFilterTextToTerms(text)).toEqual([expected]);
	});

	it("should treat an unclosed quote as a literal character", () => {
		expect(convertGlobalFilterTextToTerms('"off vocal')).toEqual([
			'"off',
			"vocal",
		]);
	});

	it("should drop empty and whitespace-only phrases", () => {
		expect(convertGlobalFilterTextToTerms('"" foo "  "')).toEqual(["foo"]);
	});

	it("should end a phrase at a tab or newline", () => {
		expect(convertGlobalFilterTextToTerms('"a\tb" c')).toEqual([
			'"a',
			'b"',
			"c",
		]);
		expect(convertGlobalFilterTextToTerms('"a\nb"')).toEqual(['"a', 'b"']);
	});
});
