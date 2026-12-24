import type { RadioStation } from "@sola_mpd/shared/src/models/radio_station_pb.js";
import { act, renderHook } from "@testing-library/react";
import { createStore, Provider } from "jotai";
import type { FormEvent, ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import type { RadioStationService } from "../services/RadioStationService";
import { radioStationServiceAtom } from "../states/atoms/radioStationServiceAtom";
import { useRadioStationFormProps } from "./useRadioStationFormProps";

const event = { preventDefault: () => {} } as FormEvent;

describe("useRadioStationFormProps", () => {
	it("ignores a submit while the previous one is still saving", async () => {
		let finish: (stations: RadioStation[]) => void = () => {};
		const add = vi.fn(
			() =>
				new Promise<RadioStation[]>((resolve) => {
					finish = resolve;
				}),
		);
		const store = createStore();
		store.set(radioStationServiceAtom, {
			list: async () => [],
			add,
		} as unknown as RadioStationService);
		const onClose = vi.fn();
		const { result } = renderHook(
			() => useRadioStationFormProps(undefined, onClose),
			{
				wrapper: ({ children }: { children: ReactNode }) => (
					<Provider store={store}>{children}</Provider>
				),
			},
		);
		act(() => {
			result.current.onNameChange("A");
			result.current.onUrlChange("http://example.com/a");
		});

		act(() => {
			void result.current.onSubmit(event);
		});
		await act(() => result.current.onSubmit(event));

		expect(add).toHaveBeenCalledTimes(1);
		await act(async () => finish([]));
		expect(onClose).toHaveBeenCalledTimes(1);
	});
});
