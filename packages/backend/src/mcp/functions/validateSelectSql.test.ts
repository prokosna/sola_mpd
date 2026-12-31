import { describe, expect, it } from "vitest";

import { validateSelectSql } from "./validateSelectSql.js";

describe("validateSelectSql", () => {
	it("accepts a plain SELECT and optional trailing semicolon", () => {
		expect(() => validateSelectSql("SELECT * FROM songs")).not.toThrow();
		expect(() => validateSelectSql("SELECT * FROM songs;")).not.toThrow();
	});

	it("accepts non-recursive WITH and EXPLAIN", () => {
		expect(() =>
			validateSelectSql("WITH t AS (SELECT 1) SELECT * FROM t"),
		).not.toThrow();
		expect(() =>
			validateSelectSql(
				"WITH artist AS (SELECT artist FROM songs) SELECT * FROM artist",
			),
		).not.toThrow();
		expect(() =>
			validateSelectSql(
				"WITH a AS (SELECT 1), b AS (SELECT * FROM a) SELECT * FROM b",
			),
		).not.toThrow();
		expect(() =>
			validateSelectSql("EXPLAIN QUERY PLAN SELECT * FROM songs"),
		).not.toThrow();
		expect(() =>
			validateSelectSql("EXPLAIN WITH t AS (SELECT 1) SELECT * FROM t"),
		).not.toThrow();
	});

	it("ignores leading whitespace, line comments and block comments", () => {
		expect(() =>
			validateSelectSql("   -- pick everything\n  SELECT 1"),
		).not.toThrow();
		expect(() => validateSelectSql("/* multi\nline */ SELECT 1")).not.toThrow();
		expect(() =>
			validateSelectSql(
				"SELECT * FROM songs WHERE title = 'WITH RECURSIVE r AS (SELECT 1 FROM r)' /* WITH RECURSIVE */",
			),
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

	it("rejects recursive CTEs with or without the RECURSIVE keyword", () => {
		expect(() =>
			validateSelectSql(
				"WITH RECURSIVE r(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM r) SELECT * FROM r",
			),
		).toThrow();
		expect(() =>
			validateSelectSql("WITH RECURSIVE t(x) AS (SELECT 1) SELECT * FROM t"),
		).toThrow();
		expect(() =>
			validateSelectSql(
				"WITH r(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM r) SELECT * FROM r",
			),
		).toThrow();
		expect(() =>
			validateSelectSql(
				"WITH r(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM songs JOIN r ON 1=1) SELECT * FROM r",
			),
		).toThrow();
		expect(() =>
			validateSelectSql(
				"WITH r(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM songs, r) SELECT * FROM r",
			),
		).toThrow();
		expect(() =>
			validateSelectSql(
				'WITH "r"(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM "r") SELECT * FROM "r"',
			),
		).toThrow();
		expect(() =>
			validateSelectSql(
				"WITH r(x) AS NOT MATERIALIZED (SELECT 1 WHERE EXISTS (SELECT 1 FROM r)) SELECT * FROM r",
			),
		).toThrow();
		expect(() =>
			validateSelectSql(
				"SELECT * FROM (WITH r(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM r) SELECT * FROM r)",
			),
		).toThrow();
	});

	it("rejects empty input", () => {
		expect(() => validateSelectSql("   ")).toThrow();
		expect(() => validateSelectSql("  ; ")).toThrow();
	});
});
