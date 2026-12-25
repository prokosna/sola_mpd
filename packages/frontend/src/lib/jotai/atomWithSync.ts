import { type Atom, atom } from "jotai";
import { unwrap } from "jotai/utils";

type AtomWithSyncOptions = {
	/** What to raise in place of the load's own error. */
	toError?: (cause: unknown) => unknown;
	/** Becomes `undefined` after a failed load instead of keeping the previous value. */
	clearOnFailure?: boolean;
};

// A rejected load would otherwise be thrown during render and unmount the app,
// so it is re-raised unhandled for the global unhandledrejection listeners. A
// promise that never settles makes unwrap keep the previous value.
export function atomWithSync<T>(
	baseAtom: Atom<Promise<T> | T>,
	{ toError, clearOnFailure = false }: AtomWithSyncOptions = {},
) {
	const settledAtom = atom((get) => {
		const value = get(baseAtom);
		if (!(value instanceof Promise)) {
			return value;
		}
		return value.catch((error: unknown) => {
			void Promise.reject(toError === undefined ? error : toError(error));
			return clearOnFailure ? undefined : new Promise<T>(() => {});
		});
	});
	return unwrap(settledAtom, (prev) => prev);
}
