import { notifications, notificationsStore } from "@mantine/notifications";
import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MpdCommandError } from "../types/MpdCommandError";
import { useMpdErrorNotification } from "./useMpdErrorNotification";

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

describe("useMpdErrorNotification", () => {
	beforeEach(() => {
		notifications.clean();
		vi.spyOn(console, "error").mockImplementation(() => {});
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("notifies an unhandled MpdCommandError and marks it handled", () => {
		renderHook(() => useMpdErrorNotification());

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
		renderHook(() => useMpdErrorNotification());

		rejectUnhandled(new MpdCommandError("read ECONNRESET"));
		rejectUnhandled(new MpdCommandError("read ECONNRESET"));
		rejectUnhandled(new MpdCommandError("no such song"));
		rejectUnhandled(new MpdCommandError("read ECONNRESET"));

		expect(shownMessages()).toEqual(["read ECONNRESET", "no such song"]);
	});

	it("notifies the same failure again once the user dismissed it", () => {
		renderHook(() => useMpdErrorNotification());

		rejectUnhandled(new MpdCommandError("read ECONNRESET"));
		const [shown] = notificationsStore.getState().notifications;
		notifications.hide(shown.id as string);
		expect(shownMessages()).toEqual([]);
		rejectUnhandled(new MpdCommandError("read ECONNRESET"));

		expect(shownMessages()).toEqual(["read ECONNRESET"]);
	});

	it("leaves other rejections alone", () => {
		renderHook(() => useMpdErrorNotification());

		const event = rejectUnhandled(new Error("unrelated"));

		expect(event.defaultPrevented).toBe(false);
		expect(shownMessages()).toEqual([]);
	});

	it("stops listening after unmount", () => {
		const { unmount } = renderHook(() => useMpdErrorNotification());
		unmount();

		rejectUnhandled(new MpdCommandError("no such song"));

		expect(shownMessages()).toEqual([]);
	});
});
