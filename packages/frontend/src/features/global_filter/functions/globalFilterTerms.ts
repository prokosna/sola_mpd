import { normalize } from "@sola_mpd/shared/src/utils/stringUtils.js";

const CLOSING_QUOTES: Record<string, string> = {
	'"': '"＂',
	"＂": '"＂',
	"“": "”",
};

// Tabs and newlines end a phrase, so a pasted table row never collapses into one.
const PHRASE_BREAK = /[\t\r\n\v\f]/;

function findClosingQuote(text: string, openIndex: number): number {
	const closers = CLOSING_QUOTES[text[openIndex]];
	if (closers === undefined) {
		return -1;
	}
	for (let i = openIndex + 1; i < text.length; i++) {
		if (PHRASE_BREAK.test(text[i])) {
			return -1;
		}
		if (closers.includes(text[i])) {
			return i;
		}
	}
	return -1;
}

// Any whitespace separates terms, so rows copied from a song table, which are
// tab-separated, can be pasted into the filter as they are.
export function convertGlobalFilterTextToTerms(text: string): string[] {
	const terms: string[] = [];
	let i = 0;
	while (i < text.length) {
		if (/\s/.test(text[i])) {
			i++;
			continue;
		}
		const closeIndex = findClosingQuote(text, i);
		if (closeIndex >= 0) {
			const phrase = text.slice(i + 1, closeIndex);
			if (phrase.trim() !== "") {
				terms.push(normalize(phrase));
			}
			i = closeIndex + 1;
			continue;
		}
		let end = i;
		while (end < text.length && !/\s/.test(text[end])) {
			end++;
		}
		terms.push(normalize(text.slice(i, end)));
		i = end;
	}
	return terms.filter((term) => term !== "");
}
