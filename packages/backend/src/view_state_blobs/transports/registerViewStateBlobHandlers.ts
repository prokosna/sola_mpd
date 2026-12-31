import {
	SOCKETIO_VIEW_STATE_BLOB_FETCH,
	SOCKETIO_VIEW_STATE_BLOB_SAVE,
} from "@sola_mpd/shared/src/const/socketio.js";
import type { MessagingServer } from "../../lib/messaging/MessagingServer.js";
import { readViewStateBlobUseCase } from "../application/readViewStateBlobUseCase.js";
import { saveViewStateBlobUseCase } from "../application/saveViewStateBlobUseCase.js";
import { MAX_VIEW_STATE_BLOB_BYTES } from "../const/viewStateBlobs.js";
import type { ViewStateBlobRepository } from "../repositories/ViewStateBlobRepository.js";

export function registerViewStateBlobHandlers(
	server: MessagingServer,
	deps: { viewStateBlobRepository: ViewStateBlobRepository },
): void {
	const { viewStateBlobRepository } = deps;

	// Payload is the blob text, response is the token text.
	server.handle(SOCKETIO_VIEW_STATE_BLOB_SAVE, (msg) => {
		if (msg.byteLength > MAX_VIEW_STATE_BLOB_BYTES) {
			throw new Error(
				`View state blob exceeds maximum size (${msg.byteLength} > ${MAX_VIEW_STATE_BLOB_BYTES} bytes)`,
			);
		}
		const data = Buffer.from(msg).toString("utf-8");
		const token = saveViewStateBlobUseCase(viewStateBlobRepository, data);
		return Buffer.from(token, "utf-8");
	});

	// Payload is the token text, response is the blob text, or an empty buffer
	// when the token is unknown (blob tokens always resolve to non-empty text,
	// so this is unambiguous).
	server.handle(SOCKETIO_VIEW_STATE_BLOB_FETCH, (msg) => {
		const token = Buffer.from(msg).toString("utf-8");
		const data = readViewStateBlobUseCase(viewStateBlobRepository, token);
		return data === undefined ? new Uint8Array(0) : Buffer.from(data, "utf-8");
	});
}
