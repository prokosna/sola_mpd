import { VIEW_STATE_BLOB_MAX_AGE_MS } from "../const/viewStateBlobs.js";
import type { ViewStateBlobRepository } from "../repositories/ViewStateBlobRepository.js";

export { VIEW_STATE_BLOB_MAX_AGE_MS };

export const sweepViewStateBlobsUseCase = (
	repository: ViewStateBlobRepository,
	maxAgeMs: number = VIEW_STATE_BLOB_MAX_AGE_MS,
): number => {
	return repository.sweep(maxAgeMs);
};
