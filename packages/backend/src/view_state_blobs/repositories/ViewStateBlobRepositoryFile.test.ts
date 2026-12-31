import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Each test builds its repository in a fresh temp directory; modules are
// reset so the once-per-process backup state does not leak between tests.
describe("ViewStateBlobRepositoryFile", () => {
	let tempDir: string;
	let errorSpy: ReturnType<typeof vi.spyOn>;

	beforeEach(() => {
		tempDir = fs.mkdtempSync(
			path.join(os.tmpdir(), "sola-mpd-view-state-blob-repo-test-"),
		);
		vi.resetModules();
		// db/ doesn't exist yet on the first write in a fresh temp dir, so the
		// backupDbDirectoryOnce() call logs a swallowed error; silence it to
		// keep test output clean.
		errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
	});

	afterEach(() => {
		errorSpy.mockRestore();
		vi.restoreAllMocks();
		fs.rmSync(tempDir, { recursive: true, force: true });
	});

	it("does not touch the filesystem on a bare import", async () => {
		await import("./ViewStateBlobRepositoryFile.js");

		expect(fs.existsSync(path.join(tempDir, "db"))).toBe(false);
	});

	it("put is idempotent: putting the same token twice keeps the original createdAt", async () => {
		const { ViewStateBlobRepositoryFile } = await import(
			"./ViewStateBlobRepositoryFile.js"
		);
		const viewStateBlobRepository = new ViewStateBlobRepositoryFile(
			path.join(tempDir, "db"),
		);

		vi.setSystemTime(1_000);
		viewStateBlobRepository.put("token-a", "first-data");
		const firstEntry = viewStateBlobRepository.get("token-a");

		vi.setSystemTime(2_000);
		viewStateBlobRepository.put("token-a", "second-data");
		const secondEntry = viewStateBlobRepository.get("token-a");

		expect(firstEntry?.data).toBe("first-data");
		expect(secondEntry?.data).toBe("first-data");
		expect(secondEntry?.createdAt).toBe(firstEntry?.createdAt);

		vi.useRealTimers();
	});

	it("get refreshes lastAccessedAt", async () => {
		const { ViewStateBlobRepositoryFile } = await import(
			"./ViewStateBlobRepositoryFile.js"
		);
		const viewStateBlobRepository = new ViewStateBlobRepositoryFile(
			path.join(tempDir, "db"),
		);

		vi.setSystemTime(1_000);
		viewStateBlobRepository.put("token-b", "some-data");

		vi.setSystemTime(5_000);
		const entry = viewStateBlobRepository.get("token-b");

		expect(entry?.lastAccessedAt).toBe(5_000);

		vi.useRealTimers();
	});

	it("get returns undefined for an unknown token", async () => {
		const { ViewStateBlobRepositoryFile } = await import(
			"./ViewStateBlobRepositoryFile.js"
		);
		const viewStateBlobRepository = new ViewStateBlobRepositoryFile(
			path.join(tempDir, "db"),
		);

		expect(viewStateBlobRepository.get("unknown-token")).toBeUndefined();
	});

	it("sweep removes only entries past the cutoff and returns the count", async () => {
		const { ViewStateBlobRepositoryFile } = await import(
			"./ViewStateBlobRepositoryFile.js"
		);
		const viewStateBlobRepository = new ViewStateBlobRepositoryFile(
			path.join(tempDir, "db"),
		);

		const now = 100_000_000;
		vi.setSystemTime(now - 10_000);
		viewStateBlobRepository.put("stale-token", "stale-data");

		vi.setSystemTime(now - 1_000);
		viewStateBlobRepository.put("fresh-token", "fresh-data");

		vi.setSystemTime(now);
		const removedCount = viewStateBlobRepository.sweep(5_000);

		expect(removedCount).toBe(1);
		expect(viewStateBlobRepository.get("stale-token")).toBeUndefined();
		expect(viewStateBlobRepository.get("fresh-token")?.data).toBe("fresh-data");

		vi.useRealTimers();
	});

	it("writes the temp file into the same directory as the destination before renaming", async () => {
		const { ViewStateBlobRepositoryFile } = await import(
			"./ViewStateBlobRepositoryFile.js"
		);
		const viewStateBlobRepository = new ViewStateBlobRepositoryFile(
			path.join(tempDir, "db"),
		);
		const renameSpy = vi.spyOn(fs, "renameSync");

		viewStateBlobRepository.put("token-c", "some-data");

		expect(renameSpy).toHaveBeenCalledTimes(1);
		const [tempPath, destPath] = renameSpy.mock.calls[0] as [string, string];
		expect(path.resolve(path.dirname(tempPath))).toBe(
			path.resolve(path.dirname(destPath)),
		);
		expect(path.basename(destPath)).toBe("view_state_blobs.json");
	});

	it("ignores Object.prototype keys in get and put", async () => {
		const { ViewStateBlobRepositoryFile } = await import(
			"./ViewStateBlobRepositoryFile.js"
		);
		const viewStateBlobRepository = new ViewStateBlobRepositoryFile(
			path.join(tempDir, "db"),
		);

		expect(viewStateBlobRepository.get("constructor")).toBeUndefined();
		expect(viewStateBlobRepository.get("toString")).toBeUndefined();
		expect(fs.existsSync(path.join(tempDir, "db"))).toBe(false);
	});

	it("throws instead of clobbering a corrupt blob store file", async () => {
		const dbDir = path.join(tempDir, "db");
		fs.mkdirSync(dbDir, { recursive: true });
		const filePath = path.join(dbDir, "view_state_blobs.json");
		fs.writeFileSync(filePath, "{corrupt json");

		const { ViewStateBlobRepositoryFile } = await import(
			"./ViewStateBlobRepositoryFile.js"
		);
		const viewStateBlobRepository = new ViewStateBlobRepositoryFile(
			path.join(tempDir, "db"),
		);

		expect(() => viewStateBlobRepository.get("token-a")).toThrow();
		expect(() => viewStateBlobRepository.put("token-a", "data")).toThrow();
		expect(fs.readFileSync(filePath, "utf-8")).toBe("{corrupt json");
	});

	it("evicts expired entries before least-recently-accessed entries when exceeding maxEntries", async () => {
		const { ViewStateBlobRepositoryFile } = await import(
			"./ViewStateBlobRepositoryFile.js"
		);
		const viewStateBlobRepository = new ViewStateBlobRepositoryFile(
			path.join(tempDir, "db"),
			{ maxEntries: 3, maxAgeMs: 5_000 },
		);

		vi.setSystemTime(1_000);
		viewStateBlobRepository.put("expired-token", "expired-data");

		vi.setSystemTime(8_000);
		viewStateBlobRepository.put("fresh-older", "fresh-older-data");

		vi.setSystemTime(9_000);
		viewStateBlobRepository.put("fresh-newer", "fresh-newer-data");

		vi.setSystemTime(10_000);
		viewStateBlobRepository.put("latest-token", "latest-data");

		expect(viewStateBlobRepository.get("expired-token")).toBeUndefined();
		expect(viewStateBlobRepository.get("fresh-older")?.data).toBe(
			"fresh-older-data",
		);
		expect(viewStateBlobRepository.get("fresh-newer")?.data).toBe(
			"fresh-newer-data",
		);
		expect(viewStateBlobRepository.get("latest-token")?.data).toBe(
			"latest-data",
		);

		vi.useRealTimers();
	});

	it("evicts least-recently-accessed entries when all entries are fresh and cap is exceeded", async () => {
		const { ViewStateBlobRepositoryFile } = await import(
			"./ViewStateBlobRepositoryFile.js"
		);
		const viewStateBlobRepository = new ViewStateBlobRepositoryFile(
			path.join(tempDir, "db"),
			{ maxEntries: 2, maxAgeMs: 100_000 },
		);

		vi.setSystemTime(1_000);
		viewStateBlobRepository.put("token-1", "data-1");

		vi.setSystemTime(2_000);
		viewStateBlobRepository.put("token-2", "data-2");

		// Refresh token-1 so token-2 becomes the least recently accessed.
		vi.setSystemTime(3_000);
		expect(viewStateBlobRepository.get("token-1")?.data).toBe("data-1");

		vi.setSystemTime(4_000);
		viewStateBlobRepository.put("token-3", "data-3");

		expect(viewStateBlobRepository.get("token-2")).toBeUndefined();
		expect(viewStateBlobRepository.get("token-1")?.data).toBe("data-1");
		expect(viewStateBlobRepository.get("token-3")?.data).toBe("data-3");

		vi.useRealTimers();
	});

	it("refreshes lastAccessedAt when re-saving an existing token so LRU eviction keeps it", async () => {
		const { ViewStateBlobRepositoryFile } = await import(
			"./ViewStateBlobRepositoryFile.js"
		);
		const viewStateBlobRepository = new ViewStateBlobRepositoryFile(
			path.join(tempDir, "db"),
			{ maxEntries: 2, maxAgeMs: 100_000 },
		);

		vi.setSystemTime(1_000);
		viewStateBlobRepository.put("token-a", "data-a");

		vi.setSystemTime(2_000);
		viewStateBlobRepository.put("token-b", "data-b");

		// Re-saving token-a refreshes its lastAccessedAt, making token-b the LRU entry.
		vi.setSystemTime(3_000);
		viewStateBlobRepository.put("token-a", "data-a");

		vi.setSystemTime(4_000);
		viewStateBlobRepository.put("token-c", "data-c");

		expect(viewStateBlobRepository.get("token-b")).toBeUndefined();
		expect(viewStateBlobRepository.get("token-a")?.data).toBe("data-a");
		expect(viewStateBlobRepository.get("token-c")?.data).toBe("data-c");

		vi.useRealTimers();
	});
});
