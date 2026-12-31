import { type Atom, atom } from "jotai";
import { unwrap } from "jotai/utils";

export type AtomLoadState = "loading" | "settled" | "error";

// Accepts a lazy getter so feature UI atoms can reference async song atoms
// without hitting circular-import TDZ issues across feature barrel re-exports.
export function atomLoadState<T>(
	getBaseAtom: () => Atom<Promise<T> | T>,
): Atom<AtomLoadState> {
	const settledStateAtom = atom<Promise<AtomLoadState> | AtomLoadState>(
		(get) => {
			const value = get(getBaseAtom());
			if (!(value instanceof Promise)) {
				return "settled";
			}
			return value.then(
				(): AtomLoadState => "settled",
				(): AtomLoadState => "error",
			);
		},
	);
	return unwrap(settledStateAtom, (): AtomLoadState => "loading");
}
