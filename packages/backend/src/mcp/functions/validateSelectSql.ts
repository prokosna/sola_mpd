const PERMITTED_PREFIXES = ["select", "with"] as const;

/**
 * Strips leading whitespace, `--` line comments, and block comments from SQL.
 */
export function stripLeadingSqlNoise(sql: string): string {
	let cursor = 0;
	while (cursor < sql.length) {
		const remaining = sql.slice(cursor);
		const wsMatch = remaining.match(/^\s+/);
		if (wsMatch !== null) {
			cursor += wsMatch[0].length;
			continue;
		}
		if (remaining.startsWith("--")) {
			const nl = remaining.indexOf("\n");
			cursor += nl === -1 ? remaining.length : nl + 1;
			continue;
		}
		if (remaining.startsWith("/*")) {
			const end = remaining.indexOf("*/");
			cursor += end === -1 ? remaining.length : end + 2;
			continue;
		}
		break;
	}
	return sql.slice(cursor);
}

function startsWithKeyword(stripped: string, keyword: string): boolean {
	const lower = stripped.toLowerCase();
	if (!lower.startsWith(keyword)) {
		return false;
	}
	const next = lower[keyword.length];
	return next === undefined || /\s/.test(next) || next === "(";
}

/**
 * If `sql` (ignoring leading comments and whitespace) starts with `EXPLAIN` or
 * `EXPLAIN QUERY PLAN`, returns the remaining inner statement; otherwise
 * returns `undefined`.
 */
export function stripExplainPrefix(sql: string): string | undefined {
	const stripped = stripLeadingSqlNoise(sql);
	if (!startsWithKeyword(stripped, "explain")) {
		return undefined;
	}
	let rest = stripLeadingSqlNoise(stripped.slice("explain".length));
	if (startsWithKeyword(rest, "query")) {
		const afterQuery = stripLeadingSqlNoise(rest.slice("query".length));
		if (startsWithKeyword(afterQuery, "plan")) {
			rest = stripLeadingSqlNoise(afterQuery.slice("plan".length));
		}
	}
	return rest;
}

function skipQuoted(sql: string, start: number, quoteChar: string): number {
	let i = start + 1;
	while (i < sql.length) {
		if (sql[i] === quoteChar) {
			if (sql[i + 1] === quoteChar) {
				i += 2;
				continue;
			}
			return i + 1;
		}
		i++;
	}
	return sql.length;
}

function assertSingleStatement(stripped: string): void {
	let i = 0;
	while (i < stripped.length) {
		const ch = stripped[i];
		if (ch === "-" && stripped[i + 1] === "-") {
			const nl = stripped.indexOf("\n", i + 2);
			i = nl === -1 ? stripped.length : nl + 1;
			continue;
		}
		if (ch === "/" && stripped[i + 1] === "*") {
			const close = stripped.indexOf("*/", i + 2);
			i = close === -1 ? stripped.length : close + 2;
			continue;
		}
		if (ch === "'" || ch === '"' || ch === "`") {
			i = skipQuoted(stripped, i, ch);
			continue;
		}
		if (ch === "[") {
			const close = stripped.indexOf("]", i + 1);
			i = close === -1 ? stripped.length : close + 1;
			continue;
		}
		if (ch === ";") {
			if (i === 0) {
				throw new Error("SQL query is empty.");
			}
			if (stripLeadingSqlNoise(stripped.slice(i + 1)).length > 0) {
				throw new Error(
					"Multiple SQL statements are not allowed in library_query_sql.",
				);
			}
			return;
		}
		i++;
	}
}

/**
 * Lightweight gate that rejects non-read-only or multi-statement SQL before
 * refreshing the index or handing the query to better-sqlite3. Recursive queries
 * and read-only enforcement are verified by SQLite itself inside
 * `LibraryIndexSqlite.querySql`.
 */
export function validateSelectSql(sql: string): void {
	const stripped = stripLeadingSqlNoise(sql);
	if (stripped.length === 0) {
		throw new Error("SQL query is empty.");
	}
	assertSingleStatement(stripped);
	const target = stripExplainPrefix(stripped) ?? stripped;
	if (!PERMITTED_PREFIXES.some((p) => startsWithKeyword(target, p))) {
		throw new Error(
			"Only SELECT / WITH / EXPLAIN statements are allowed in library_query_sql.",
		);
	}
}
