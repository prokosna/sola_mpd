import { atom } from "jotai";

import { connectPlugin } from "../../application/connectPlugin";
import { pluginServiceAtom } from "../atoms/pluginServiceAtom";

export const connectPluginActionAtom = atom(
	null,
	(get, _set, endpoint: string | undefined) =>
		connectPlugin(endpoint, get(pluginServiceAtom)),
);
