import { create } from "@bufbuild/protobuf";
import { WorkspaceSettingsSchema } from "@sola_mpd/shared/src/models/workspace_settings_pb.js";
import { act, renderHook, waitFor } from "@testing-library/react";
import { createStore, Provider } from "jotai";
import { createElement, type PropsWithChildren } from "react";
import { describe, expect, it, vi } from "vitest";

import type { WorkspaceSettingsRepository } from "../repositories/WorkspaceSettingsRepository";
import { workspaceSettingsAsyncAtom } from "../states/atoms/workspaceSettingsAtom";
import { workspaceSettingsRepositoryAtom } from "../states/atoms/workspaceSettingsRepositoryAtom";
import { useCoverArtSettingsEditor } from "./useCoverArtSettingsEditor";

vi.mock("../../../lib/mantine/showNotification", () => ({
	showNotification: vi.fn(),
}));

const settingsWith = (musicbrainzContact: string) =>
	create(WorkspaceSettingsSchema, {
		coverArt: { webSourcesEnabled: false, musicbrainzContact },
	});

function setup(repository: Partial<WorkspaceSettingsRepository> = {}) {
	const updateCoverArt = vi.fn(
		async ({ musicbrainzContact = "" }: { musicbrainzContact?: string }) =>
			settingsWith(musicbrainzContact.trim()),
	);
	const store = createStore();
	store.set(workspaceSettingsRepositoryAtom, {
		get: async () => settingsWith("old@example.org"),
		updateCoverArt,
		...repository,
	});
	const view = renderHook(() => useCoverArtSettingsEditor(), {
		wrapper: ({ children }: PropsWithChildren) =>
			createElement(Provider, { store }, children),
	});
	const type = (value: string) =>
		act(() => view.result.current.onContactChange(value));
	const submit = () => act(() => view.result.current.onContactSubmit());
	const load = () =>
		waitFor(() => expect(view.result.current.isDisabled).toBe(false));
	const changeElsewhere = (contact: string) =>
		act(async () => {
			store.set(workspaceSettingsAsyncAtom, settingsWith(contact));
		});
	return { ...view, updateCoverArt, type, submit, load, changeElsewhere };
}

describe("useCoverArtSettingsEditor", () => {
	it("is disabled until the settings are loaded", async () => {
		const view = setup();
		expect(view.result.current.isDisabled).toBe(true);

		await view.load();
		expect(view.result.current.contact).toBe("old@example.org");
	});

	it("saves only on submit and shows the saved value", async () => {
		const view = setup();
		await view.load();

		view.type("  new@example.org ");
		expect(view.updateCoverArt).not.toHaveBeenCalled();
		await view.submit();

		expect(view.updateCoverArt).toHaveBeenCalledExactlyOnceWith({
			musicbrainzContact: "  new@example.org ",
		});
		expect(view.result.current.contact).toBe("new@example.org");
	});

	it("shows why an invalid contact is not saved", async () => {
		const view = setup();
		await view.load();

		view.type("nobody");
		await view.submit();

		expect(view.result.current.error).toContain("e-mail address");
		expect(view.updateCoverArt).not.toHaveBeenCalled();
		view.type("nobody@");
		expect(view.result.current.error).toBeUndefined();
	});

	it("keeps the typed text when saving fails", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		const view = setup({
			updateCoverArt: async () => {
				throw new Error("disk full");
			},
		});
		await view.load();

		view.type("new@example.org");
		await view.submit();

		expect(view.result.current.contact).toBe("new@example.org");
	});

	it("follows other devices again once the saved value is restored", async () => {
		const view = setup();
		await view.load();

		view.type("old@example.or");
		view.type("old@example.org");
		await view.changeElsewhere("remote@example.org");

		await waitFor(() =>
			expect(view.result.current.contact).toBe("remote@example.org"),
		);
	});

	/** Submits "new@example.org" and holds the answer back. */
	const submitSlowly = async () => {
		type Saved = ReturnType<typeof settingsWith>;
		let resolve: (settings: Saved) => void = () => {};
		let reject: (error: Error) => void = () => {};
		const response = new Promise<Saved>((onResolve, onReject) => {
			resolve = onResolve;
			reject = onReject;
		});
		const view = setup({ updateCoverArt: () => response });
		await view.load();
		view.type("new@example.org");
		let submitted: Promise<void> | undefined;
		act(() => {
			submitted = view.result.current.onContactSubmit();
		});
		const finish = (succeeds: boolean) =>
			act(async () => {
				if (succeeds) {
					resolve(settingsWith("new@example.org"));
				} else {
					reject(new Error("disk full"));
				}
				await submitted;
			});
		return { ...view, finish };
	};

	it.each(["newer@example.org", "old@example.org"])(
		"keeps %s, typed while a save is in flight",
		async (typed) => {
			const view = await submitSlowly();

			view.type(typed);
			await view.finish(true);

			expect(view.result.current.contact).toBe(typed);
		},
	);

	it("follows other devices after a failed save of a restored value", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		const view = await submitSlowly();

		view.type("old@example.org");
		await view.finish(false);
		await view.changeElsewhere("remote@example.org");

		await waitFor(() =>
			expect(view.result.current.contact).toBe("remote@example.org"),
		);
	});

	it("sends only the switch when the switch changes", async () => {
		const view = setup();
		await view.load();
		view.type("new@example.org");

		await act(async () => view.result.current.onEnabledChange(true));

		expect(view.updateCoverArt).toHaveBeenCalledExactlyOnceWith({
			webSourcesEnabled: true,
		});
	});
});
