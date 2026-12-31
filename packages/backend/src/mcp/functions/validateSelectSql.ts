type SqlToken =
	| { kind: "word"; lower: string }
	| { kind: "quoted_id"; lower: string }
	| { kind: "string" }
	| { kind: "punct"; value: string };

const CLAUSE_END_KEYWORDS = new Set([
	"where",
	"group",
	"having",
	"window",
	"order",
	"limit",
	"union",
	"intersect",
	"except",
	"values",
	"returning",
]);

function readQuoted(
	sql: string,
	start: number,
	quoteChar: string,
): { end: number; inner: string } {
	let i = start + 1;
	let inner = "";
	while (i < sql.length) {
		const ch = sql[i];
		if (ch === quoteChar) {
			if (sql[i + 1] === quoteChar) {
				inner += quoteChar;
				i += 2;
				continue;
			}
			return { end: i + 1, inner };
		}
		inner += ch;
		i++;
	}
	return { end: sql.length, inner };
}

function tokenizeSql(sql: string): SqlToken[] {
	const tokens: SqlToken[] = [];
	let i = 0;
	while (i < sql.length) {
		const ch = sql[i];
		if (/\s/.test(ch)) {
			i++;
			continue;
		}
		if (ch === "-" && sql[i + 1] === "-") {
			const nl = sql.indexOf("\n", i + 2);
			i = nl === -1 ? sql.length : nl + 1;
			continue;
		}
		if (ch === "/" && sql[i + 1] === "*") {
			const close = sql.indexOf("*/", i + 2);
			i = close === -1 ? sql.length : close + 2;
			continue;
		}
		if (ch === "'") {
			i = readQuoted(sql, i, "'").end;
			tokens.push({ kind: "string" });
			continue;
		}
		if (ch === '"' || ch === "`") {
			const { end, inner } = readQuoted(sql, i, ch);
			tokens.push({ kind: "quoted_id", lower: inner.toLowerCase() });
			i = end;
			continue;
		}
		if (ch === "[") {
			const close = sql.indexOf("]", i + 1);
			const end = close === -1 ? sql.length : close + 1;
			const inner = sql.slice(i + 1, close === -1 ? sql.length : close);
			tokens.push({ kind: "quoted_id", lower: inner.toLowerCase() });
			i = end;
			continue;
		}
		if (/[A-Za-z_]/.test(ch)) {
			let end = i + 1;
			while (end < sql.length && /[A-Za-z0-9_$]/.test(sql[end])) {
				end++;
			}
			tokens.push({ kind: "word", lower: sql.slice(i, end).toLowerCase() });
			i = end;
			continue;
		}
		tokens.push({ kind: "punct", value: ch });
		i++;
	}
	return tokens;
}

function isWord(token: SqlToken | undefined, word: string): boolean {
	return token?.kind === "word" && token.lower === word;
}

function isPunct(token: SqlToken | undefined, value: string): boolean {
	return token?.kind === "punct" && token.value === value;
}

function findMatchingParen(
	tokens: readonly SqlToken[],
	openIdx: number,
): number {
	let depth = 1;
	for (let i = openIdx + 1; i < tokens.length; i++) {
		if (isPunct(tokens[i], "(")) {
			depth++;
		} else if (isPunct(tokens[i], ")")) {
			depth--;
			if (depth === 0) {
				return i;
			}
		}
	}
	return tokens.length - 1;
}

function bodyReferencesCte(
	tokens: readonly SqlToken[],
	bodyStart: number,
	bodyEnd: number,
	cteName: string,
): boolean {
	const fromStack = [false];
	for (let i = bodyStart; i < bodyEnd; i++) {
		const token = tokens[i];
		if (isPunct(token, "(")) {
			fromStack.push(false);
			continue;
		}
		if (isPunct(token, ")")) {
			if (fromStack.length > 1) {
				fromStack.pop();
			}
			continue;
		}
		const depthIdx = fromStack.length - 1;
		if (isWord(token, "from")) {
			fromStack[depthIdx] = true;
			continue;
		}
		if (token.kind === "word" && CLAUSE_END_KEYWORDS.has(token.lower)) {
			fromStack[depthIdx] = false;
			continue;
		}
		if (!fromStack[depthIdx]) {
			continue;
		}
		const prev = tokens[i - 1];
		const next = tokens[i + 1];
		const isTablePos =
			isWord(prev, "from") || isWord(prev, "join") || isPunct(prev, ",");
		if (
			isTablePos &&
			(token.kind === "word" || token.kind === "quoted_id") &&
			token.lower === cteName &&
			!isPunct(next, ".")
		) {
			return true;
		}
	}
	return false;
}

function rejectRecursiveCtes(tokens: readonly SqlToken[]): void {
	for (let i = 0; i < tokens.length; i++) {
		if (!isWord(tokens[i], "with")) {
			continue;
		}
		if (isWord(tokens[i + 1], "recursive")) {
			throw new Error("Recursive CTEs are not allowed in library_query_sql.");
		}
		let j = i + 1;
		while (j < tokens.length) {
			const nameToken = tokens[j];
			if (nameToken.kind !== "word" && nameToken.kind !== "quoted_id") {
				break;
			}
			const cteName = nameToken.lower;
			j++;
			if (isPunct(tokens[j], "(")) {
				j = findMatchingParen(tokens, j) + 1;
			}
			if (!isWord(tokens[j], "as")) {
				break;
			}
			j++;
			if (isWord(tokens[j], "not") && isWord(tokens[j + 1], "materialized")) {
				j += 2;
			} else if (isWord(tokens[j], "materialized")) {
				j++;
			}
			if (!isPunct(tokens[j], "(")) {
				break;
			}
			const closeIdx = findMatchingParen(tokens, j);
			if (bodyReferencesCte(tokens, j + 1, closeIdx, cteName)) {
				throw new Error("Recursive CTEs are not allowed in library_query_sql.");
			}
			j = closeIdx + 1;
			if (!isPunct(tokens[j], ",")) {
				break;
			}
			j++;
		}
	}
}

/**
 * Lightweight gate that rejects non-read-only, multi-statement, or recursive
 * SQL before handing it to better-sqlite3. The SQLite connection separately
 * runs in `query_only` mode during user queries.
 */
export function validateSelectSql(sql: string): void {
	const rawTokens = tokenizeSql(sql);
	if (rawTokens.length === 0) {
		throw new Error("SQL query is empty.");
	}
	const tokens = isPunct(rawTokens[rawTokens.length - 1], ";")
		? rawTokens.slice(0, -1)
		: rawTokens;
	if (tokens.length === 0) {
		throw new Error("SQL query is empty.");
	}
	if (tokens.some((t) => isPunct(t, ";"))) {
		throw new Error(
			"Multiple SQL statements are not allowed in library_query_sql.",
		);
	}

	let idx = 0;
	if (isWord(tokens[idx], "explain")) {
		idx++;
		if (isWord(tokens[idx], "query") && isWord(tokens[idx + 1], "plan")) {
			idx += 2;
		}
	}
	if (!isWord(tokens[idx], "select") && !isWord(tokens[idx], "with")) {
		throw new Error(
			"Only SELECT / WITH / EXPLAIN statements are allowed in library_query_sql.",
		);
	}

	rejectRecursiveCtes(tokens);
}
