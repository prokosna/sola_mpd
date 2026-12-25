import { computeViewStateBlobToken } from "../functions/computeViewStateBlobToken.js";
import type { ViewStateBlobRepository } from "../repositories/ViewStateBlobRepository.js";

export const saveViewStateBlobUseCase = (
	repository: ViewStateBlobRepository,
	data: string,
): string => {
	const token = computeViewStateBlobToken(data);
	repository.put(token, data);
	return token;
};
