import { create } from "@bufbuild/protobuf";
import { MantineProvider } from "@mantine/core";
import { AdvancedSearchStatsSchema } from "@sola_mpd/shared/src/models/advanced_search_pb.js";
import { createEvent, fireEvent, render } from "@testing-library/react";
import { createStore, Provider } from "jotai";
import { describe, expect, it } from "vitest";

import { deviceSettingsRepositoryAtom } from "../../common";
import { AdvancedSearchSettings } from "./AdvancedSearchSettings";

describe("AdvancedSearchSettings", () => {
	it("prevents default browser navigation when the form is submitted", () => {
		const store = createStore();
		store.set(deviceSettingsRepositoryAtom, {
			get: () => undefined,
			set: () => {},
			remove: () => {},
			listKeys: () => [],
		});
		const { container } = render(
			<Provider store={store}>
				<MantineProvider>
					<AdvancedSearchSettings
						stats={create(AdvancedSearchStatsSchema, {})}
					/>
				</MantineProvider>
			</Provider>,
		);

		const form = container.querySelector("form");
		expect(form).not.toBeNull();
		if (form === null) {
			return;
		}

		const submitEvent = createEvent.submit(form);
		fireEvent(form, submitEvent);

		expect(submitEvent.defaultPrevented).toBe(true);
	});
});
