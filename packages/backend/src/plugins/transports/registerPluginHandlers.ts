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
		void (async () => {
			try {
				for await (const [event, resp] of executePluginUseCase(
					request,
					pluginClient,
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
			}
		})();
	});
}
