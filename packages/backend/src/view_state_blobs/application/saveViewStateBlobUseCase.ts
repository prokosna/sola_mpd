import { MAX_VIEW_STATE_BLOB_BYTES } from "../const/viewStateBlobs.js";
import { computeViewStateBlobToken } from "../functions/computeViewStateBlobToken.js";
import type { ViewStateBlobRepository } from "../repositories/ViewStateBlobRepository.js";

export const saveViewStateBlobUseCase = (
	repository: ViewStateBlobRepository,
	data: string,
	maxBytes: number = MAX_VIEW_STATE_BLOB_BYTES,
): string => {
	const byteLength = Buffer.byteLength(data, "utf-8");
	if (byteLength > maxBytes) {
		throw new Error(
			`View state blob exceeds maximum size (${byteLength} > ${maxBytes} bytes)`,
		);
	}
	const token = computeViewStateBlobToken(data);
	repository.put(token, data);
	return token;
};
