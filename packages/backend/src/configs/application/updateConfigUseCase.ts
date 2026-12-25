import type { Message } from "@bufbuild/protobuf";
import type { ConfigRepository } from "../repositories/ConfigRepository.js";

export const updateConfigUseCase = <T extends Message>(
	repository: ConfigRepository<T>,
	value: T,
): void => {
	repository.update(value);
};
