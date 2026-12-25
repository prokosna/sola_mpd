import { create } from "@bufbuild/protobuf";
import { PlaylistSchema } from "@sola_mpd/shared/src/models/playlist_pb.js";
import { act, renderHook } from "@testing-library/react";
import { createStore, Provider } from "jotai";
import { createElement, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { usePlaylistSelectModalForm } from "./usePlaylistSelectModalForm";

vi.mock("../states/atoms/playlistAtom", async () => {
	const { atom } = await import("jotai");
	const { create } = await import("@bufbuild/protobuf");
	const { PlaylistSchema } = await import(
		"@sola_mpd/shared/src/models/playlist_pb.js"
	);
	const playlistsAtom = atom([create(PlaylistSchema, { name: "mix" })]);
	return { playlistsAtom };
});

const setup = () => {
	const store = createStore();
	const onOk = vi.fn(async () => {});
	const onCancel = vi.fn(async () => {});
	const wrapper = ({ children }: { children: ReactNode }) =>
		createElement(Provider, { store }, children);
	const { result } = renderHook(
		() => usePlaylistSelectModalForm({ onOk, onCancel }),
		{ wrapper },
	);
	return { result, onOk, onCancel };
};

describe("usePlaylistSelectModalForm", () => {
	it("offers the existing playlist names", () => {
		const { result } = setup();

		expect(result.current.playlistNames).toEqual(["mix"]);
	});

	it("submits the chosen playlist and resets the form", () => {
		const { result, onOk } = setup();
		act(() => result.current.form.setFieldValue("playlistName", "mix"));

		act(() => result.current.onSubmit());

		expect(onOk).toHaveBeenCalledWith(create(PlaylistSchema, { name: "mix" }));
		expect(result.current.form.getValues().playlistName).toBe("");
	});

	it("does not submit an invalid name", () => {
		const { result, onOk } = setup();

		act(() => result.current.onSubmit());

		expect(onOk).not.toHaveBeenCalled();
		expect(result.current.form.errors.playlistName).toBe(
			"Please select a playlist.",
		);
	});

	it("cancels and resets the form on close", () => {
		const { result, onCancel } = setup();
		act(() => result.current.form.setFieldValue("playlistName", "mix"));

		act(() => result.current.handleClose());

		expect(onCancel).toHaveBeenCalled();
		expect(result.current.form.getValues().playlistName).toBe("");
	});
});
