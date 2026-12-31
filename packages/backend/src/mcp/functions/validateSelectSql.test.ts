import { describe, expect, it } from "vitest";

import { validateSelectSql } from "./validateSelectSql.js";

describe("validateSelectSql", () => {
	it("accepts a plain SELECT and optional trailing semicolon", () => {
		expect(() => validateSelectSql("SELECT * FROM songs")).not.toThrow();
		expect(() => validateSelectSql("SELECT * FROM songs;")).not.toThrow();
		expect(() =>
			validateSelectSql("SELECT * FROM songs; -- trailing"),
		).not.toThrow();
	});

	it("accepts WITH and EXPLAIN", () => {
		expect(() =>
			validateSelectSql("WITH t AS (SELECT 1) SELECT * FROM t"),
		).not.toThrow();
		expect(() =>
			validateSelectSql(
				"WITH artist AS (SELECT artist FROM songs) SELECT * FROM artist",
			),
		).not.toThrow();
		expect(() =>
			validateSelectSql("EXPLAIN QUERY PLAN SELECT * FROM songs"),
		).not.toThrow();
		expect(() =>
			validateSelectSql("EXPLAIN WITH t AS (SELECT 1) SELECT * FROM t"),
		).not.toThrow();
	});

	it("accepts tab and CRLF whitespace after permitted keywords", () => {
		expect(() => validateSelectSql("SELECT\t* FROM songs")).not.toThrow();
		expect(() => validateSelectSql("SELECT\r\n* FROM songs")).not.toThrow();
		expect(() =>
			validateSelectSql("WITH\tt AS (SELECT 1) SELECT * FROM t"),
		).not.toThrow();
		expect(() =>
			validateSelectSql("EXPLAIN\r\nSELECT * FROM songs"),
		).not.toThrow();
	});

	it("ignores leading whitespace, comments, and semicolons inside quotes", () => {
		expect(() =>
			validateSelectSql("   -- pick everything\n  SELECT 1"),
		).not.toThrow();
		expect(() => validateSelectSql("/* multi\nline */ SELECT 1")).not.toThrow();
		expect(() =>
			validateSelectSql("SELECT * FROM songs WHERE title = 'a; b' /* ; */"),
		).not.toThrow();
		expect(() =>
			validateSelectSql('SELECT "a;b" FROM songs WHERE [c;d] = `e;f`'),
		).not.toThrow();
	});

	it("rejects DML, DDL, multiple statements, and EXPLAIN over non-SELECT", () => {
		expect(() => validateSelectSql("INSERT INTO songs VALUES (1)")).toThrow();
		expect(() => validateSelectSql("DELETE FROM songs")).toThrow();
		expect(() => validateSelectSql("DROP TABLE songs")).toThrow();
		expect(() => validateSelectSql("UPDATE songs SET artist = ''")).toThrow();
		expect(() => validateSelectSql("PRAGMA query_only = OFF")).toThrow();
		expect(() => validateSelectSql("SELECT 1; DELETE FROM songs")).toThrow();
		expect(() => validateSelectSql("SELECT 1; SELECT 2")).toThrow();
		expect(() => validateSelectSql("EXPLAIN DELETE FROM songs")).toThrow();
		expect(() =>
			validateSelectSql("EXPLAIN QUERY PLAN PRAGMA table_info(songs)"),
		).toThrow();
	});

	it("rejects empty input", () => {
		expect(() => validateSelectSql("   ")).toThrow();
		expect(() => validateSelectSql("  ; ")).toThrow();
	});
});
