import { describe, expect, it, vi } from "vitest";
import type { IpcBridge } from "../ipc/IpcBridge";
import { MessagingClientElectronIpc } from "./MessagingClientElectronIpc";

const createFakeBridge = (): IpcBridge & {
	emitEvent: (channel: string, payload: Uint8Array) => void;
} => {
	const listeners = new Map<string, (payload: Uint8Array) => void>();
	return {
		invoke: vi.fn(),
		on: vi.fn((channel, callback) => {
			listeners.set(channel, callback);
		}),
		off: vi.fn((channel) => {
			listeners.delete(channel);
		}),
		emitEvent: (channel, payload) => {
			listeners.get(channel)?.(payload);
		},
	};
};

const payload = new Uint8Array([1, 2]);
const decode = (bytes: Uint8Array) => Array.from(bytes);

describe("MessagingClientElectronIpc", () => {
	it("resolves fetch and emit with the invoked payload", async () => {
		const bridge = createFakeBridge();
		vi.mocked(bridge.invoke).mockResolvedValue(new Uint8Array([7, 8]));
		const client = new MessagingClientElectronIpc(bridge);

		await expect(client.fetch("ch", payload, decode)).resolves.toEqual([7, 8]);
		await expect(client.emit("ch", payload)).resolves.toEqual(
			new Uint8Array([7, 8]),
		);
		expect(bridge.invoke).toHaveBeenCalledWith("ch", payload);
	});

	it("strips Electron's remote method error prefix and preserves cause", async () => {
		const bridge = createFakeBridge();
		const rawError = new Error(
			"Error invoking remote method 'socketio_config_save_mpd_profile_state': Error: Disk full",
		);
		vi.mocked(bridge.invoke).mockRejectedValue(rawError);
		const client = new MessagingClientElectronIpc(bridge);

		const fetchErr = await client
			.fetch("socketio_config_save_mpd_profile_state", payload, decode)
			.catch((err: unknown) => err);
		expect(fetchErr).toBeInstanceOf(Error);
		expect((fetchErr as Error).message).toBe("Disk full");
		expect((fetchErr as Error).cause).toBe(rawError);

		const emitErr = await client
			.emit("socketio_config_save_mpd_profile_state", payload)
			.catch((err: unknown) => err);
		expect(emitErr).toBeInstanceOf(Error);
		expect((emitErr as Error).message).toBe("Disk full");
		expect((emitErr as Error).cause).toBe(rawError);
	});

	it("strips prefix without nested Error: prefix", async () => {
		const bridge = createFakeBridge();
		const rawError = new Error(
			"Error invoking remote method 'socketio_mpd_command': Timeout",
		);
		vi.mocked(bridge.invoke).mockRejectedValue(rawError);
		const client = new MessagingClientElectronIpc(bridge);

		await expect(
			client.emit("socketio_mpd_command", payload),
		).rejects.toMatchObject({
			message: "Timeout",
			cause: rawError,
		});
	});

	it("rethrows non-prefixed errors untouched", async () => {
		const bridge = createFakeBridge();
		const rawError = new Error("Plain error");
		vi.mocked(bridge.invoke).mockRejectedValue(rawError);
		const client = new MessagingClientElectronIpc(bridge);

		const err = await client.emit("ch", payload).catch((e: unknown) => e);
		expect(err).toBe(rawError);
	});

	it("subscribes and unsubscribes to events", async () => {
		const bridge = createFakeBridge();
		const client = new MessagingClientElectronIpc(bridge);
		const received: Uint8Array[] = [];

		await client.on("ev", (msg) => {
			received.push(msg);
		});
		bridge.emitEvent("ev", new Uint8Array([9, 10]));
		expect(received).toEqual([new Uint8Array([9, 10])]);

		await client.off("ev");
		expect(bridge.off).toHaveBeenCalledWith("ev");
		bridge.emitEvent("ev", new Uint8Array([11]));
		expect(received).toHaveLength(1);
	});
});
