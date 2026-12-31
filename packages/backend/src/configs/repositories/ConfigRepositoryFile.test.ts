import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { create, type JsonObject } from "@bufbuild/protobuf";
import { CONFIG_KEY_SAVED_SEARCHES } from "@sola_mpd/shared/src/const/socketio.js";
import { BrowserStateSchema } from "@sola_mpd/shared/src/models/browser_pb.js";
import { MpdProfileStateSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { RecentlyAddedStateSchema } from "@sola_mpd/shared/src/models/recently_added_pb.js";
import {
	type SavedSearches,
	SavedSearchesSchema,
} from "@sola_mpd/shared/src/models/search_pb.js";
import { Song_MetadataTag } from "@sola_mpd/shared/src/models/song_pb.js";
import { SongTableStateSchema } from "@sola_mpd/shared/src/models/song_table_pb.js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Each test builds its repositories in a fresh temp directory; modules are
// reset so the once-per-process backup state does not leak between tests.
describe("ConfigRepositoryFile", () => {
	let tempDir: string;
	let errorSpy: ReturnType<typeof vi.spyOn>;

	beforeEach(() => {
		tempDir = fs.mkdtempSync(
			path.join(os.tmpdir(), "sola-mpd-config-repo-test-"),
		);
		vi.resetModules();
		// db/ doesn't exist yet on the first write in a fresh temp dir, so the
		// backup logs a swallowed error; silence it to keep test output clean.
		errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
	});

	afterEach(() => {
		errorSpy.mockRestore();
		vi.restoreAllMocks();
		vi.doUnmock("../functions/migrateConfigDocument.js");
		fs.rmSync(tempDir, { recursive: true, force: true });
	});

	it("stamps the current schema version when save() runs", async () => {
		const { createConfigRepositoriesFile } = await import(
			"./ConfigRepositoryFile.js"
		);
		const { browserState: browserStateRepository } =
			createConfigRepositoriesFile(path.join(tempDir, "db"));

		browserStateRepository.update(
			create(BrowserStateSchema, { schemaVersion: 0, filters: [] }),
		);

		const written = JSON.parse(
			fs.readFileSync(path.join(tempDir, "db", "browser_state.json"), "utf-8"),
		);
		expect(written.schemaVersion).toBe(2);
	});

	it("leaves the original file intact when the atomic write fails mid-way", async () => {
		const { createConfigRepositoriesFile } = await import(
			"./ConfigRepositoryFile.js"
		);
		const { browserState: browserStateRepository } =
			createConfigRepositoriesFile(path.join(tempDir, "db"));

		const filePath = path.join(tempDir, "db", "browser_state.json");
		const originalContent = fs.readFileSync(filePath, "utf-8");

		vi.spyOn(fs, "writeFileSync").mockImplementation(() => {
			throw new Error("disk full");
		});

		expect(() =>
			browserStateRepository.update(
				create(BrowserStateSchema, { schemaVersion: 1, filters: [] }),
			),
		).toThrow("disk full");

		expect(fs.readFileSync(filePath, "utf-8")).toBe(originalContent);
		const dbFiles = fs.readdirSync(path.join(tempDir, "db"));
		expect(dbFiles.some((name) => name.endsWith(".tmp"))).toBe(false);
	});

	it("writes the temp file into the same directory as the destination before renaming", async () => {
		const { createConfigRepositoriesFile } = await import(
			"./ConfigRepositoryFile.js"
		);
		const { browserState: browserStateRepository } =
			createConfigRepositoriesFile(path.join(tempDir, "db"));

		const renameSpy = vi.spyOn(fs, "renameSync");

		browserStateRepository.update(
			create(BrowserStateSchema, { schemaVersion: 1, filters: [] }),
		);

		expect(renameSpy).toHaveBeenCalledTimes(1);
		const [tempPath, destPath] = renameSpy.mock.calls[0] as [string, string];
		// fs.renameSync cannot cross filesystems, so the temp file must live
		// in the same directory as the file it replaces (path.resolve to
		// normalize away the "./" that path.join drops from the temp path).
		expect(path.resolve(path.dirname(tempPath))).toBe(
			path.resolve(path.dirname(destPath)),
		);
		expect(path.basename(destPath)).toBe("browser_state.json");
	});

	it("ordering regression: migrates the raw document before the default-value fill-in loop runs", async () => {
		const dbDir = path.join(tempDir, "db");
		fs.mkdirSync(dbDir, { recursive: true });
		// Legacy document: no schemaVersion, and missing "filters", which the
		// default value supplies. If the fill-in loop ran before migration,
		// migrateConfigDocument would receive a document that already has
		// "filters" populated with the four defaults.
		fs.writeFileSync(path.join(dbDir, "browser_state.json"), "{}");

		const receivedDocs: JsonObject[] = [];
		vi.doMock("../functions/migrateConfigDocument.js", async () => {
			const actual = await vi.importActual<
				typeof import("../functions/migrateConfigDocument.js")
			>("../functions/migrateConfigDocument.js");
			return {
				...actual,
				migrateConfigDocument: vi.fn((_key: unknown, doc: JsonObject) => {
					receivedDocs.push(doc);
					// Marker: explicitly set "filters" to empty, distinguishable
					// from both the raw legacy doc (key absent) and the default
					// fill-in (four filters). Only detectable downstream if this
					// return value is what actually gets deserialized.
					return { ...doc, filters: [] };
				}),
			};
		});

		const { createConfigRepositoriesFile } = await import(
			"./ConfigRepositoryFile.js"
		);
		const { browserState: browserStateRepository } =
			createConfigRepositoriesFile(path.join(tempDir, "db"));

		expect(receivedDocs).toHaveLength(1);
		expect(receivedDocs[0]).not.toHaveProperty("filters");

		expect(browserStateRepository.get().filters).toHaveLength(0);
	});
});

describe("ConfigRepositoryFile deprecated field preservation on save", () => {
	let tempDir: string;
	let errorSpy: ReturnType<typeof vi.spyOn>;

	beforeEach(() => {
		tempDir = fs.mkdtempSync(
			path.join(os.tmpdir(), "sola-mpd-config-repo-guard-test-"),
		);
		fs.mkdirSync(path.join(tempDir, "db"), { recursive: true });
		vi.resetModules();
		errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
	});

	afterEach(() => {
		errorSpy.mockRestore();
		vi.restoreAllMocks();
		fs.rmSync(tempDir, { recursive: true, force: true });
	});

	it("common_song_table_state: restores columns dropped by a save that only sends columnTags", async () => {
		fs.writeFileSync(
			path.join(tempDir, "db", "common_song_table_state.json"),
			JSON.stringify({
				schemaVersion: 2,
				columns: [{ tag: "TITLE", widthFlex: 1 }],
				columnTags: ["TITLE"],
			}),
		);

		const { createConfigRepositoriesFile } = await import(
			"./ConfigRepositoryFile.js"
		);
		const { commonSongTableState: commonSongTableStateRepository } =
			createConfigRepositoriesFile(path.join(tempDir, "db"));

		commonSongTableStateRepository.update(
			create(SongTableStateSchema, {
				schemaVersion: 2,
				columns: [],
				columnTags: [Song_MetadataTag.ARTIST],
			}),
		);

		const result = commonSongTableStateRepository.get();
		expect(result.columns).toEqual([
			expect.objectContaining({ tag: Song_MetadataTag.TITLE }),
		]);
		expect(result.columnTags).toEqual([Song_MetadataTag.ARTIST]);
	});

	it("browser_state: restores filters dropped by a save that only sends filterTags", async () => {
		fs.writeFileSync(
			path.join(tempDir, "db", "browser_state.json"),
			JSON.stringify({
				schemaVersion: 2,
				filters: [{ tag: "GENRE", order: 0, selectedOrder: -1 }],
				filterTags: ["GENRE"],
			}),
		);

		const { createConfigRepositoriesFile } = await import(
			"./ConfigRepositoryFile.js"
		);
		const { browserState: browserStateRepository } =
			createConfigRepositoriesFile(path.join(tempDir, "db"));

		browserStateRepository.update(
			create(BrowserStateSchema, {
				schemaVersion: 2,
				filters: [],
				filterTags: [Song_MetadataTag.ARTIST],
			}),
		);

		const result = browserStateRepository.get();
		expect(result.filters).toEqual([
			expect.objectContaining({ tag: Song_MetadataTag.GENRE }),
		]);
		expect(result.filterTags).toEqual([Song_MetadataTag.ARTIST]);
	});

	it("recently_added_state: restores filters dropped by a save that only sends filterTags", async () => {
		fs.writeFileSync(
			path.join(tempDir, "db", "recently_added_state.json"),
			JSON.stringify({
				schemaVersion: 2,
				filters: [{ tag: "ALBUM" }],
				filterTags: ["ALBUM"],
			}),
		);

		const { createConfigRepositoriesFile } = await import(
			"./ConfigRepositoryFile.js"
		);
		const { recentlyAddedState: recentlyAddedStateRepository } =
			createConfigRepositoriesFile(path.join(tempDir, "db"));

		recentlyAddedStateRepository.update(
			create(RecentlyAddedStateSchema, {
				schemaVersion: 2,
				filters: [],
				filterTags: [Song_MetadataTag.ARTIST],
			}),
		);

		const result = recentlyAddedStateRepository.get();
		expect(result.filters).toEqual([
			expect.objectContaining({ tag: Song_MetadataTag.ALBUM }),
		]);
		expect(result.filterTags).toEqual([Song_MetadataTag.ARTIST]);
	});

	it("saved_searches: restores each search's columns dropped by a save that only sends columnTags", async () => {
		fs.writeFileSync(
			path.join(tempDir, "db", "saved_searches.json"),
			JSON.stringify({
				schemaVersion: 2,
				searches: [
					{
						name: "Test Search",
						columns: [{ tag: "TITLE" }],
						columnTags: ["TITLE"],
					},
				],
			}),
		);

		const { createConfigRepositoriesFile } = await import(
			"./ConfigRepositoryFile.js"
		);
		const { savedSearches: savedSearchRepository } =
			createConfigRepositoriesFile(path.join(tempDir, "db"));

		savedSearchRepository.update(
			create(SavedSearchesSchema, {
				schemaVersion: 2,
				searches: [
					{
						name: "Test Search",
						columns: [],
						columnTags: [Song_MetadataTag.ARTIST],
					},
				],
			}),
		);

		const result = savedSearchRepository.get();
		expect(result.searches[0]?.columns).toEqual([
			expect.objectContaining({ tag: Song_MetadataTag.TITLE }),
		]);
		expect(result.searches[0]?.columnTags).toEqual([Song_MetadataTag.ARTIST]);
	});
});

describe("ConfigRepositoryFile default documents", () => {
	let tempDir: string;
	let errorSpy: ReturnType<typeof vi.spyOn>;

	beforeEach(() => {
		tempDir = fs.mkdtempSync(
			path.join(os.tmpdir(), "sola-mpd-config-repo-default-test-"),
		);
		vi.resetModules();
		errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
	});

	afterEach(() => {
		errorSpy.mockRestore();
		vi.restoreAllMocks();
		fs.rmSync(tempDir, { recursive: true, force: true });
	});

	it("common_song_table_state: a fresh install populates columnTags alongside the legacy columns", async () => {
		const { createConfigRepositoriesFile } = await import(
			"./ConfigRepositoryFile.js"
		);
		const { commonSongTableState: commonSongTableStateRepository } =
			createConfigRepositoriesFile(path.join(tempDir, "db"));

		expect(commonSongTableStateRepository.get().columnTags).toEqual([
			Song_MetadataTag.TITLE,
			Song_MetadataTag.ARTIST,
			Song_MetadataTag.ALBUM,
		]);
	});

	it("browser_state: a fresh install populates filterTags alongside the legacy filters", async () => {
		const { createConfigRepositoriesFile } = await import(
			"./ConfigRepositoryFile.js"
		);
		const { browserState: browserStateRepository } =
			createConfigRepositoriesFile(path.join(tempDir, "db"));

		expect(browserStateRepository.get().filterTags).toEqual([
			Song_MetadataTag.GENRE,
			Song_MetadataTag.ARTIST,
			Song_MetadataTag.ALBUM,
			Song_MetadataTag.COMPOSER,
		]);
	});

	it("recently_added_state: a fresh install populates filterTags alongside the legacy filters", async () => {
		const { createConfigRepositoriesFile } = await import(
			"./ConfigRepositoryFile.js"
		);
		const { recentlyAddedState: recentlyAddedStateRepository } =
			createConfigRepositoriesFile(path.join(tempDir, "db"));

		expect(recentlyAddedStateRepository.get().filterTags).toEqual([
			Song_MetadataTag.ALBUM,
			Song_MetadataTag.ARTIST,
			Song_MetadataTag.COMPOSER,
		]);
	});

	// A document written before schemaVersion existed carries no version at
	// all, which readDocumentVersion has to treat as version 1 for the chain
	// to run at all.
	it("upgrades a document that predates schemaVersion", async () => {
		fs.mkdirSync(path.join(tempDir, "db"), { recursive: true });
		fs.writeFileSync(
			path.join(tempDir, "db", "common_song_table_state.json"),
			JSON.stringify({
				columns: [
					{ tag: "TITLE", widthFlex: 2, sortOrder: 1, isSortDesc: true },
					{ tag: "ALBUM", widthFlex: 3 },
				],
			}),
		);
		fs.writeFileSync(
			path.join(tempDir, "db", "browser_state.json"),
			JSON.stringify({
				filters: [
					{ tag: "ALBUM", order: 2, selectedOrder: -1 },
					{ tag: "GENRE", order: 0, selectedOrder: -1 },
					{ tag: "ARTIST", order: 1, selectedOrder: -1 },
				],
			}),
		);

		const { createConfigRepositoriesFile } = await import(
			"./ConfigRepositoryFile.js"
		);
		const {
			commonSongTableState: commonSongTableStateRepository,
			browserState: browserStateRepository,
		} = createConfigRepositoriesFile(path.join(tempDir, "db"));

		const songTableState = commonSongTableStateRepository.get();
		expect(songTableState.columnTags).toEqual([
			Song_MetadataTag.TITLE,
			Song_MetadataTag.ALBUM,
		]);
		expect(songTableState.columns).toHaveLength(2);
		expect(browserStateRepository.get().filterTags).toEqual([
			Song_MetadataTag.GENRE,
			Song_MetadataTag.ARTIST,
			Song_MetadataTag.ALBUM,
		]);
	});

	it("keeps a document carrying a field the schema no longer knows", async () => {
		fs.mkdirSync(path.join(tempDir, "db"), { recursive: true });
		fs.writeFileSync(
			path.join(tempDir, "db", "common_song_table_state.json"),
			JSON.stringify({
				schemaVersion: 2,
				columnTags: ["ALBUM"],
				fieldRemovedInAnEarlierVersion: 42,
			}),
		);

		const { createConfigRepositoriesFile } = await import(
			"./ConfigRepositoryFile.js"
		);
		const { commonSongTableState: commonSongTableStateRepository } =
			createConfigRepositoriesFile(path.join(tempDir, "db"));

		expect(commonSongTableStateRepository.get().columnTags).toEqual([
			Song_MetadataTag.ALBUM,
		]);
	});

	it("fails fast with remediation guidance without overwriting a corrupt config file", async () => {
		const dbDir = path.join(tempDir, "db");
		fs.mkdirSync(dbDir, { recursive: true });
		const filePath = path.join(dbDir, "mpd_profile_state.json");
		fs.writeFileSync(filePath, "{corrupt json");

		const { createConfigRepositoriesFile } = await import(
			"./ConfigRepositoryFile.js"
		);

		expect(() => createConfigRepositoriesFile(dbDir)).toThrow(
			/Failed to load config file .*mpd_profile_state\.json.*Fix or restore/,
		);
		expect(fs.readFileSync(filePath, "utf-8")).toBe("{corrupt json");
	});

	it("fails fast without overwriting when schemaVersion is invalid", async () => {
		const dbDir = path.join(tempDir, "db");
		fs.mkdirSync(dbDir, { recursive: true });
		const filePath = path.join(dbDir, "mpd_profile_state.json");
		const originalContent = JSON.stringify({ schemaVersion: -1, profiles: [] });
		fs.writeFileSync(filePath, originalContent);

		const { createConfigRepositoriesFile } = await import(
			"./ConfigRepositoryFile.js"
		);

		expect(() => createConfigRepositoriesFile(dbDir)).toThrow(
			/Failed to load config file .*mpd_profile_state\.json.*Invalid config schemaVersion: -1/,
		);
		expect(fs.readFileSync(filePath, "utf-8")).toBe(originalContent);
	});

	it("keeps localCache unchanged and cleans up temp file if renameSync fails", async () => {
		const { createConfigRepositoriesFile } = await import(
			"./ConfigRepositoryFile.js"
		);
		const { mpdProfileState: mpdProfileStateRepository } =
			createConfigRepositoriesFile(path.join(tempDir, "db"));
		const before = mpdProfileStateRepository.get();

		vi.spyOn(fs, "renameSync").mockImplementationOnce(() => {
			throw new Error("disk full");
		});

		const next = create(MpdProfileStateSchema, {
			profiles: [{ name: "new", host: "127.0.0.1", port: 6600, password: "" }],
		});

		expect(() => mpdProfileStateRepository.update(next)).toThrow("disk full");
		expect(mpdProfileStateRepository.get()).toBe(before);

		const dbFiles = fs.readdirSync(path.join(tempDir, "db"));
		expect(dbFiles.filter((f) => f.endsWith(".tmp"))).toEqual([]);
	});
});

describe("ConfigRepositoryFile load-time sanitizer", () => {
	let tempDir: string;
	let filePath: string;
	const original = JSON.stringify({
		schemaVersion: 1,
		searches: [{ name: "keep" }, { name: "drop" }],
	});

	beforeEach(() => {
		tempDir = fs.mkdtempSync(
			path.join(os.tmpdir(), "sola-mpd-config-repo-sanitize-test-"),
		);
		filePath = path.join(tempDir, "document.json");
		vi.resetModules();
	});

	afterEach(() => {
		vi.restoreAllMocks();
		fs.rmSync(tempDir, { recursive: true, force: true });
	});

	const sanitize = vi.fn((document: SavedSearches) => ({
		document: {
			...document,
			searches: document.searches.filter((search) => search.name !== "drop"),
		},
		problems: ["dropped a search"],
	}));

	const load = async () => {
		const { ConfigRepositoryFile } = await import("./ConfigRepositoryFile.js");
		return new ConfigRepositoryFile<SavedSearches>(
			tempDir,
			"document.json",
			SavedSearchesSchema,
			CONFIG_KEY_SAVED_SEARCHES,
			create(SavedSearchesSchema, { searches: [{ name: "drop" }] }),
			sanitize,
		);
	};

	it("serves the sanitized document and logs each problem without writing", async () => {
		fs.writeFileSync(filePath, original);
		const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

		const repository = await load();
		repository.get();

		expect(repository.get().searches.map((search) => search.name)).toEqual([
			"keep",
		]);
		expect(warnSpy.mock.calls).toEqual([
			[`${path.resolve(filePath)}: dropped a search`],
		]);
		expect(fs.readFileSync(filePath, "utf-8")).toBe(original);
		expect(fs.readdirSync(tempDir)).toEqual(["document.json"]);
	});

	const readBackups = () => {
		const backups = path.join(tempDir, "backups");
		if (!fs.existsSync(backups)) {
			return [];
		}
		return fs
			.readdirSync(backups)
			.map((name) =>
				fs.readFileSync(path.join(backups, name, "document.json"), "utf-8"),
			);
	};

	const writeDocument = (content: string, { backedUpBefore = true } = {}) => {
		fs.writeFileSync(filePath, content);
		if (backedUpBefore) {
			fs.writeFileSync(path.join(tempDir, ".backup-v1-done"), "");
		}
		vi.spyOn(console, "warn").mockImplementation(() => {});
	};

	it("copies the original aside once, despite an earlier directory backup", async () => {
		writeDocument(original);
		const repository = await load();

		repository.update(repository.get());
		repository.update(repository.get());

		expect(readBackups()).toEqual([original]);
		expect(fs.readFileSync(filePath, "utf-8")).not.toContain("drop");
	});

	it("fails the save while the original cannot be copied, then retries", async () => {
		writeDocument(original);
		const backups = path.join(tempDir, "backups");
		fs.writeFileSync(backups, "not a directory");
		const repository = await load();

		expect(() => repository.update(repository.get())).toThrow();
		expect(fs.readFileSync(filePath, "utf-8")).toBe(original);

		fs.rmSync(backups);
		repository.update(repository.get());

		expect(readBackups()).toEqual([original]);
	});

	it("leaves no partial backup when the copy fails midway", async () => {
		writeDocument(original);
		const repository = await load();
		vi.spyOn(fs, "copyFileSync").mockImplementationOnce((_, destination) => {
			fs.writeFileSync(destination, original.slice(0, 5));
			throw new Error("disk full");
		});

		expect(() => repository.update(repository.get())).toThrow("disk full");

		expect(fs.readdirSync(path.join(tempDir, "backups"))).toEqual([]);
		expect(fs.readFileSync(filePath, "utf-8")).toBe(original);
	});

	it("does not collide with a directory backup taken at the same instant", async () => {
		vi.useFakeTimers({ now: new Date("2026-01-02T03:04:05.006Z") });
		writeDocument(original, { backedUpBefore: false });
		const repository = await load();

		repository.update(repository.get());
		vi.useRealTimers();

		expect(readBackups()).toEqual([original, original]);
	});

	it("makes no copy when nothing was dropped", async () => {
		writeDocument(JSON.stringify({ searches: [{ name: "keep" }] }));
		sanitize.mockImplementationOnce((document) => ({
			document,
			problems: [],
		}));
		const repository = await load();

		repository.update(repository.get());

		expect(readBackups()).toEqual([]);
	});

	it("does not sanitize the default document", async () => {
		sanitize.mockClear();

		const repository = await load();

		expect(sanitize).not.toHaveBeenCalled();
		expect(repository.get().searches).toHaveLength(1);
	});
});
