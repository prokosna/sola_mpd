export interface WorkspaceSettingsChangeNotifier {
	/** Call after the change is saved. Never throws. */
	changed: () => void;
}
