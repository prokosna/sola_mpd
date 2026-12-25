import type { ViewStateBlobRepository } from "../repositories/ViewStateBlobRepository.js";

// Operational parameter, not a design decision: blobs unused for this long
// are swept away on startup.
export const VIEW_STATE_BLOB_MAX_AGE_MS = 90 * 24 * 60 * 60 * 1000;

export const sweepViewStateBlobsUseCase = (
	repository: ViewStateBlobRepository,
	maxAgeMs: number = VIEW_STATE_BLOB_MAX_AGE_MS,
): number => {
	return repository.sweep(maxAgeMs);
};
