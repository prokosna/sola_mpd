import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useCoverArtDisplay } from "./useCoverArtDisplay";

const render = () =>
	renderHook(({ url }) => useCoverArtDisplay(url), {
		initialProps: { url: "a" as string | undefined },
	});

describe("useCoverArtDisplay", () => {
	it("keeps the previous image until the next one loads", () => {
		const { result, rerender } = render();
		act(() => result.current.onLoad("a"));

		rerender({ url: "b" });
		expect(result.current.visibleUrl).toBe("a");
		expect(result.current.pendingUrl).toBe("b");

		act(() => result.current.onLoad("b"));
		expect(result.current.visibleUrl).toBe("b");
		expect(result.current.pendingUrl).toBeUndefined();
	});

	it("drops the previous image when the next one fails", () => {
		const { result, rerender } = render();
		act(() => result.current.onLoad("a"));
		rerender({ url: "b" });

		act(() => result.current.onError("b"));

		expect(result.current.visibleUrl).toBeUndefined();
		expect(result.current.pendingUrl).toBeUndefined();
	});

	it("does not bring back an image after the placeholder", () => {
		const { result, rerender } = render();
		act(() => result.current.onLoad("a"));

		rerender({ url: undefined });
		expect(result.current.visibleUrl).toBeUndefined();
		rerender({ url: "b" });

		expect(result.current.visibleUrl).toBeUndefined();
		expect(result.current.pendingUrl).toBe("b");
	});

	it.each(["onLoad", "onError"] as const)(
		"ignores a late %s for a skipped URL",
		(event) => {
			const { result, rerender } = render();
			act(() => result.current.onLoad("a"));
			rerender({ url: "b" });
			const lateEvent = result.current[event];
			rerender({ url: "c" });

			act(() => lateEvent("b"));

			expect(result.current.visibleUrl).toBe("a");
			expect(result.current.pendingUrl).toBe("c");
		},
	);
});
