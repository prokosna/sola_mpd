import { renderHook } from "@testing-library/react";
import type { AgGridEvent } from "ag-grid-community";
import { describe, expect, it, vi } from "vitest";

import { useHandleColumnsUpdated } from "./useHandleColumnsUpdated";

describe("useHandleColumnsUpdated", () => {
	it("ignores in-flight column resize events until finished is true", () => {
		const onColumnsUpdated = vi.fn(async () => {});
		const { result } = renderHook(() =>
			useHandleColumnsUpdated([], true, onColumnsUpdated),
		);

		const api = { getAllGridColumns: () => [] };
		result.current({ api, finished: false } as unknown as AgGridEvent);
		expect(onColumnsUpdated).not.toHaveBeenCalled();

		result.current({ api, finished: true } as unknown as AgGridEvent);
		expect(onColumnsUpdated).toHaveBeenCalledTimes(1);
	});
});
