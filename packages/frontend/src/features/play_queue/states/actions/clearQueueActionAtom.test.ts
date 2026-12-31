import { create } from "@bufbuild/protobuf";
import {
	MpdProfileSchema,
	MpdProfileStateSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { createStore } from "jotai";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { showNotification } from "../../../../lib/mantine/showNotification";
import { deviceSettingsRepositoryAtom } from "../../../common";
import type { MpdClient } from "../../../mpd";
import { mpdClientAtom } from "../../../mpd/states/atoms/mpdClientAtom";
import { setSelectedProfileNameActionAtom } from "../../../profile/states/actions/setSelectedProfileNameActionAtom";
import { mpdProfileStateAsyncAtom } from "../../../profile/states/atoms/mpdProfileAtom";
import { clearQueueActionAtom } from "./clearQueueActionAtom";

vi.mock("../../../../lib/mantine/showNotification", () => ({
	showNotification: vi.fn(),
}));

async function setup(options?: {
	mpdClient?: Partial<MpdClient>;
	hasProfile?: boolean;
}) {
	const hasProfile = options?.hasProfile ?? true;
	const profile = create(MpdProfileSchema, { name: "default" });
	const store = createStore();
	store.set(deviceSettingsRepositoryAtom, {
		get: () => undefined,
		set: () => {},
		remove: () => {},
		listKeys: () => [],
	});
	if (hasProfile) {
		store.set(setSelectedProfileNameActionAtom, "default");
		store.set(
			mpdProfileStateAsyncAtom,
			create(MpdProfileStateSchema, {
				currentProfile: profile,
				profiles: [profile],
			}),
		);
	} else {
		store.set(
			mpdProfileStateAsyncAtom,
			create(MpdProfileStateSchema, { profiles: [] }),
		);
	}
	const commandBulk = vi.fn<MpdClient["commandBulk"]>(async () => undefined);
	store.set(mpdClientAtom, {
		commandBulk,
		...options?.mpdClient,
	} as MpdClient);
	await new Promise((resolve) => setTimeout(resolve, 0));
	return { store, commandBulk };
}

beforeEach(() => {
	vi.mocked(showNotification).mockClear();
});

describe("clearQueueActionAtom", () => {
	it("notifies success after the queue is cleared", async () => {
		const { store, commandBulk } = await setup();

		await store.set(clearQueueActionAtom);

		expect(commandBulk).toHaveBeenCalledOnce();
		expect(showNotification).toHaveBeenCalledExactlyOnceWith({
			status: "success",
			title: "Songs successfully cleared",
			description: "All songs have been removed from the play queue.",
		});
	});

	it("does not notify or run MPD command when profile is undefined", async () => {
		const { store, commandBulk } = await setup({ hasProfile: false });

		await store.set(clearQueueActionAtom);

		expect(commandBulk).not.toHaveBeenCalled();
		expect(showNotification).not.toHaveBeenCalled();
	});

	it("does not notify success when MPD fails", async () => {
		const { store } = await setup({
			mpdClient: {
				commandBulk: vi.fn().mockRejectedValue(new Error("ACK")),
			},
		});

		await expect(store.set(clearQueueActionAtom)).rejects.toThrow("ACK");
		expect(showNotification).not.toHaveBeenCalled();
	});
});
