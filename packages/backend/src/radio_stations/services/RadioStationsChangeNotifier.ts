export interface RadioStationsChangeNotifier {
	/** Call after the changed stations are saved. Never throws. */
	changed: () => void;
}
