import { create, fromBinary, toBinary } from "@bufbuild/protobuf";
import {
	SOCKETIO_PLUGIN_EXECUTE,
	SOCKETIO_PLUGIN_REGISTER,
} from "@sola_mpd/shared/src/const/socketio.js";
import {
	PluginExecuteRequestWrapperSchema,
	PluginExecuteResponseWrapperSchema,
	PluginRegisterRequestWrapperSchema,
	PluginRegisterResponseWrapperSchema,
} from "@sola_mpd/shared/src/models/plugin/plugin_wrapper_pb.js";
import type { MessagingServer } from "../../lib/messaging/MessagingServer.js";
import { createPluginRegisterErrorBuffer } from "../../utils/errorBufferUtils.js";
import { toErrorMessage } from "../../utils/errorUtils.js";
import { executePluginUseCase } from "../application/executePluginUseCase.js";
import { registerPluginUseCase } from "../application/registerPluginUseCase.js";
import type { PluginClient } from "../services/PluginClient.js";

export function registerPluginHandlers(
	server: MessagingServer,
	deps: { pluginClient: PluginClient },
): void {
	const { pluginClient } = deps;
	const activeControllers = new Map<string, Set<AbortController>>();

	server.onDisconnect((peer) => {
		const controllers = activeControllers.get(peer.id);
		if (controllers === undefined) {
			return;
		}
		activeControllers.delete(peer.id);
		for (const controller of controllers) {
			controller.abort();
		}
	});

	server.handle(SOCKETIO_PLUGIN_REGISTER, async (msg) => {
		try {
			const response = await registerPluginUseCase(
				fromBinary(PluginRegisterRequestWrapperSchema, msg),
				pluginClient,
			);
			return toBinary(PluginRegisterResponseWrapperSchema, response);
		} catch (err) {
			console.error(err);
			return createPluginRegisterErrorBuffer(err);
		}
	});

	// ACK on receipt, not completion: results stream via separate events
	// and execution may outlast the client's ACK timeout.
	server.handle(SOCKETIO_PLUGIN_EXECUTE, (msg, peer) => {
		const request = fromBinary(PluginExecuteRequestWrapperSchema, msg);
		const { callbackEvent } = request;
		const controller = new AbortController();
		let controllers = activeControllers.get(peer.id);
		if (controllers === undefined) {
			controllers = new Set();
			activeControllers.set(peer.id, controllers);
		}
		controllers.add(controller);

		void (async () => {
			try {
				for await (const [event, resp] of executePluginUseCase(
					request,
					pluginClient,
					controller.signal,
				)) {
					peer.send(event, toBinary(PluginExecuteResponseWrapperSchema, resp));
				}
			} catch (err) {
				console.error(err);
				if (callbackEvent) {
					// The failure may be peer.send itself; it must not escape this
					// detached task as an unhandled rejection.
					try {
						peer.send(
							callbackEvent,
							toBinary(
								PluginExecuteResponseWrapperSchema,
								create(PluginExecuteResponseWrapperSchema, {
									result: { case: "error", value: toErrorMessage(err) },
								}),
							),
						);
					} catch (sendErr) {
						console.error(sendErr);
					}
				}
			} finally {
				const peerControllers = activeControllers.get(peer.id);
				if (peerControllers !== undefined) {
					peerControllers.delete(controller);
					if (peerControllers.size === 0) {
						activeControllers.delete(peer.id);
					}
				}
			}
		})();
	});
}
