const MAX_LENGTH = 200;
// Parentheses would break out of the User-Agent comment the contact is put in.
const ALLOWED_CHARACTERS_RE = /^[\x20-\x27\x2a-\x7e]*$/;
const URL_RE = /^https?:\/\/[^\s/?#]+\S*$/i;
const EMAIL_RE = /^[^\s@/:]+@[^\s@/:]+\.[^\s@/:]+$/;

/** Why the trimmed input is not a usable contact. Empty is valid: no contact. */
export function findMusicBrainzContactError(input: string): string | undefined {
	const contact = input.trim();
	const isValid =
		contact === "" ||
		(contact.length <= MAX_LENGTH &&
			ALLOWED_CHARACTERS_RE.test(contact) &&
			(EMAIL_RE.test(contact) ||
				(URL_RE.test(contact) && URL.canParse(contact))));
	return isValid
		? undefined
		: `Enter an http(s) URL or an e-mail address: at most ${MAX_LENGTH} ASCII characters, without parentheses.`;
}
