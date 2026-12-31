import fs from "node:fs";
import path from "node:path";

import { DB_FILE_NAME_VIEW_STATE_BLOBS } from "@sola_mpd/shared/src/const/database.js";

import { backupDbDirectory } from "../../configs/utils/backupDbDirectory.js";
import {
	MAX_VIEW_STATE_BLOBS,
	VIEW_STATE_BLOB_MAX_AGE_MS,
} from "../const/viewStateBlobs.js";
import type {
	ViewStateBlobEntry,
	ViewStateBlobRepository,
} from "./ViewStateBlobRepository.js";

type ViewStateBlobDocument = Record<string, ViewStateBlobEntry>;

export type ViewStateBlobRepositoryFileOptions = {
	maxEntries?: number;
	maxAgeMs?: number;
};

const backedUpDirectories = new Set<string>();

// As in ConfigRepositoryFile, the backup waits for the first write.
function backupDbDirectoryOnce(dbDirectory: string) {
	const key = path.resolve(dbDirectory);
	if (backedUpDirectories.has(key)) {
		return;
	}
	backedUpDirectories.add(key);
	backupDbDirectory(dbDirectory);
}

// Read-through and write-through, unlike ConfigRepositoryFile, so constructing
// it never touches the filesystem.
export class ViewStateBlobRepositoryFile implements ViewStateBlobRepository {
	private readonly localFilePath: string;
	private readonly maxEntries: number;
	private readonly maxAgeMs: number;

	constructor(
		private readonly dbDirectory: string,
		options?: ViewStateBlobRepositoryFileOptions,
	) {
		this.localFilePath = path.join(dbDirectory, DB_FILE_NAME_VIEW_STATE_BLOBS);
		this.maxEntries = options?.maxEntries ?? MAX_VIEW_STATE_BLOBS;
		this.maxAgeMs = options?.maxAgeMs ?? VIEW_STATE_BLOB_MAX_AGE_MS;
	}

	private readDocument(): ViewStateBlobDocument {
		try {
			const fileContent = fs.readFileSync(this.localFilePath, "utf-8");
			const parsed: unknown = JSON.parse(fileContent);
			if (
				typeof parsed !== "object" ||
				parsed === null ||
				Array.isArray(parsed)
			) {
				throw new Error("View state blob store must be a JSON object");
			}
			return parsed as ViewStateBlobDocument;
		} catch (err) {
			if ((err as NodeJS.ErrnoException).code === "ENOENT") {
				return {};
			}
			throw err;
		}
	}

	private writeDocument(document: ViewStateBlobDocument): void {
		backupDbDirectoryOnce(this.dbDirectory);

		const dirPath = path.dirname(this.localFilePath);
		fs.mkdirSync(dirPath, { recursive: true });
		// Temp file must live in the same directory as the destination: rename
		// cannot cross filesystems.
		const tempFilePath = path.join(
			dirPath,
			`.${path.basename(this.localFilePath)}.${process.pid}.${Date.now()}.tmp`,
		);
		try {
			fs.writeFileSync(tempFilePath, JSON.stringify(document, undefined, 2));
			fs.renameSync(tempFilePath, this.localFilePath);
		} catch (err) {
			fs.rmSync(tempFilePath, { force: true });
			throw err;
		}
	}

	get = (token: string): ViewStateBlobEntry | undefined => {
		const document = this.readDocument();
		if (!Object.hasOwn(document, token)) {
			return undefined;
		}
		const entry = document[token];

		const refreshedEntry: ViewStateBlobEntry = {
			...entry,
			lastAccessedAt: Date.now(),
		};
		document[token] = refreshedEntry;
		this.writeDocument(document);
		return refreshedEntry;
	};

	private evictIfNeeded(
		document: ViewStateBlobDocument,
		now: number,
		protectedToken: string,
	): void {
		if (Object.keys(document).length <= this.maxEntries) {
			return;
		}

		const cutoff = now - this.maxAgeMs;
		for (const [key, entry] of Object.entries(document)) {
			if (
				(this.maxEntries <= 0 || key !== protectedToken) &&
				entry.lastAccessedAt < cutoff
			) {
				delete document[key];
			}
		}

		const excess = Object.keys(document).length - this.maxEntries;
		if (excess <= 0) {
			return;
		}

		const remaining = Object.entries(document).filter(
			([key]) => this.maxEntries <= 0 || key !== protectedToken,
		);
		remaining.sort(([, a], [, b]) => a.lastAccessedAt - b.lastAccessedAt);
		for (const [key] of remaining.slice(0, excess)) {
			delete document[key];
		}
	}

	put = (token: string, data: string): void => {
		const document = this.readDocument();
		const now = Date.now();
		if (Object.hasOwn(document, token)) {
			document[token] = { ...document[token], lastAccessedAt: now };
		} else {
			document[token] = { data, createdAt: now, lastAccessedAt: now };
		}
		this.evictIfNeeded(document, now, token);
		this.writeDocument(document);
	};

	sweep = (maxAgeMs: number): number => {
		const document = this.readDocument();
		const cutoff = Date.now() - maxAgeMs;

		let removedCount = 0;
		for (const [token, entry] of Object.entries(document)) {
			if (entry.lastAccessedAt < cutoff) {
				delete document[token];
				removedCount++;
			}
		}

		if (removedCount > 0) {
			this.writeDocument(document);
		}
		return removedCount;
	};
}
