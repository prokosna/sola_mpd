import { useErrorNotification } from "../hooks/useErrorNotification";

export function ErrorNotifier() {
	useErrorNotification();
	return null;
}
