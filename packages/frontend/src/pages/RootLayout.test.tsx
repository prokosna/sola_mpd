import { notifications, notificationsStore } from "@mantine/notifications";
import { render, screen } from "@testing-library/react";
import { createStore } from "jotai";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import { LoadError } from "../features/error_notification";
import { RootLayout } from "./RootLayout";

// Suspends once, like the real hook while the dependencies are injected.
vi.mock("../useJotaiStore", () => {
	let store: ReturnType<typeof createStore> | undefined;
	return {
		useJotaiStore: () => {
			if (store === undefined) {
				throw Promise.resolve().then(() => {
					store = createStore();
				});
			}
			return store;
		},
	};
});

vi.mock("../features/location", () => ({ LocationObserver: () => undefined }));

let failed = false;

function FailingChild() {
	if (!failed) {
		failed = true;
		const event = new Event("unhandledrejection", { cancelable: true });
		Object.assign(event, {
			reason: new LoadError({ title: "Could not load", cause: "offline" }),
		});
		window.dispatchEvent(event);
	}
	return <p>child</p>;
}

describe("RootLayout", () => {
	afterEach(() => {
		notifications.clean();
		vi.restoreAllMocks();
	});

	it("notifies a failure raised on the first render of a child", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		const router = createMemoryRouter([
			{
				path: "/",
				element: <RootLayout />,
				children: [{ path: "/", element: <FailingChild /> }],
			},
		]);

		render(<RouterProvider router={router} />);
		await screen.findByText("child");

		expect(notificationsStore.getState().notifications).toEqual([
			expect.objectContaining({ title: "Could not load", message: "offline" }),
		]);
	});
});
