import type { IpcBridge } from "../ipc/IpcBridge";

import type { MessagingClient } from "./MessagingClient";

const IPC_ERROR_PREFIX = /^Error invoking remote method '[^']+': (?:Error: )?/;

const unwrapIpcError = (err: unknown): unknown => {
	if (err instanceof Error && IPC_ERROR_PREFIX.test(err.message)) {
		return new Error(err.message.replace(IPC_ERROR_PREFIX, ""), {
			cause: err,
		});
	}
	return err;
};

export class MessagingClientElectronIpc implements MessagingClient {
	constructor(private bridge: IpcBridge) {}

	isReady = async (): Promise<boolean> => {
		return true;
	};

	private invoke = async (
		event: string,
		payload: Uint8Array,
	): Promise<Uint8Array> => {
		try {
			const resp = await this.bridge.invoke(event, payload);
			return new Uint8Array(resp);
		} catch (err) {
			throw unwrapIpcError(err);
		}
	};

	fetch = async <R>(
		event: string,
		payload: Uint8Array,
		fromBinary: (data: Uint8Array) => R,
	): Promise<R> => {
		return fromBinary(await this.invoke(event, payload));
	};

	emit = async (event: string, payload: Uint8Array): Promise<Uint8Array> => {
		return this.invoke(event, payload);
	};

	on = async (
		event: string,
		callback: (message: Uint8Array) => void,
	): Promise<void> => {
		this.bridge.on(event, (data: Uint8Array) => {
			callback(new Uint8Array(data));
		});
	};

	off = async (event: string): Promise<void> => {
		this.bridge.off(event);
	};

	// IPC lives as long as the renderer, so there is nothing to reconnect.
	onReconnect = (_callback: () => void): void => {};

	// IPC never disconnects while the renderer is alive.
	onDisconnect = (_callback: () => void): (() => void) => {
		return () => {};
	};
}
