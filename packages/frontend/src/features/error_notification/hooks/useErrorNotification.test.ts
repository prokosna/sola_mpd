import { notifications, notificationsStore } from "@mantine/notifications";
import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MpdCommandError } from "../../mpd/types/MpdCommandError";
import { LoadError } from "../types/LoadError";
import { useErrorNotification } from "./useErrorNotification";

const rejectUnhandled = (reason: unknown): Event => {
	const event = new Event("unhandledrejection", { cancelable: true });
	Object.assign(event, { reason });
	window.dispatchEvent(event);
	return event;
};

const shownMessages = (): unknown[] => {
	const { notifications: shown, queue } = notificationsStore.getState();
	return [...shown, ...queue].map((n) => n.message);
};

describe("useErrorNotification", () => {
	beforeEach(() => {
		notifications.clean();
		vi.spyOn(console, "error").mockImplementation(() => {});
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("notifies an unhandled MpdCommandError and marks it handled", () => {
		renderHook(() => useErrorNotification());

		const event = rejectUnhandled(new MpdCommandError("no such song"));

		expect(event.defaultPrevented).toBe(true);
		const [shown] = notificationsStore.getState().notifications;
		expect(shown).toMatchObject({
			title: "MPD command failed",
			message: "no such song",
			color: "red",
			autoClose: false,
		});
	});

	it("keeps one notification per failure while it is displayed", () => {
		renderHook(() => useErrorNotification());

		rejectUnhandled(new MpdCommandError("read ECONNRESET"));
		rejectUnhandled(new MpdCommandError("read ECONNRESET"));
		rejectUnhandled(new MpdCommandError("no such song"));
		rejectUnhandled(new MpdCommandError("read ECONNRESET"));

		expect(shownMessages()).toEqual(["read ECONNRESET", "no such song"]);
	});

	it("notifies the same failure again once the user dismissed it", () => {
		renderHook(() => useErrorNotification());

		rejectUnhandled(new MpdCommandError("read ECONNRESET"));
		const [shown] = notificationsStore.getState().notifications;
		notifications.hide(shown.id as string);
		expect(shownMessages()).toEqual([]);
		rejectUnhandled(new MpdCommandError("read ECONNRESET"));

		expect(shownMessages()).toEqual(["read ECONNRESET"]);
	});

	it("notifies an unhandled LoadError under its own title", () => {
		renderHook(() => useErrorNotification());

		const event = rejectUnhandled(
			new LoadError({
				title: "Could not load radio stations",
				cause: new MpdCommandError("read ECONNRESET"),
			}),
		);

		expect(event.defaultPrevented).toBe(true);
		const { notifications: shown } = notificationsStore.getState();
		expect(shown).toHaveLength(1);
		expect(shown[0]).toMatchObject({
			title: "Could not load radio stations",
			message: "read ECONNRESET",
			color: "red",
			autoClose: false,
		});
	});

	it("leaves other rejections alone", () => {
		renderHook(() => useErrorNotification());

		const event = rejectUnhandled(new Error("unrelated"));

		expect(event.defaultPrevented).toBe(false);
		expect(shownMessages()).toEqual([]);
	});

	it("stops listening after unmount", () => {
		const { unmount } = renderHook(() => useErrorNotification());
		unmount();

		rejectUnhandled(new MpdCommandError("no such song"));

		expect(shownMessages()).toEqual([]);
	});
});
