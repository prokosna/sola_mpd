import type { ViewStateBlobRepository } from "../repositories/ViewStateBlobRepository.js";

export const readViewStateBlobUseCase = (
	repository: ViewStateBlobRepository,
	token: string,
): string | undefined => {
	return repository.get(token)?.data;
};
