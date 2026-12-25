import { describe, expect, it } from "vitest";

import { MpdCommandError } from "../../mpd/types/MpdCommandError";
import { LoadError } from "../types/LoadError";
import { toErrorNotification } from "./toErrorNotification";

describe("toErrorNotification", () => {
	it("describes a failed load with its own title and id", () => {
		const error = new LoadError({
			title: "Could not load radio stations",
			notificationId: "radio-stations-load-error",
			cause: new Error("offline"),
		});

		expect(toErrorNotification(error)).toEqual({
			id: "radio-stations-load-error",
			title: "Could not load radio stations",
			description: "offline",
			status: "error",
		});
	});

	it("prefers an explicit message and leaves the id out when there is none", () => {
		const error = new LoadError({
			title: "Plugin unavailable",
			message: "Could not reach plugin a:1: offline",
			cause: "offline",
		});

		expect(toErrorNotification(error)).toMatchObject({
			id: undefined,
			description: "Could not reach plugin a:1: offline",
		});
	});

	it("reports a load that failed on an MPD command as the load only", () => {
		const error = new LoadError({
			title: "Could not load output devices",
			cause: new MpdCommandError("read ECONNRESET"),
		});

		expect(toErrorNotification(error)).toMatchObject({
			title: "Could not load output devices",
			description: "read ECONNRESET",
		});
	});

	it("describes an MPD command failure, identified by its message", () => {
		expect(toErrorNotification(new MpdCommandError("no such song"))).toEqual({
			id: "mpd-command-failed:no such song",
			title: "MPD command failed",
			description: "no such song",
			status: "error",
		});
	});

	it("ignores other failures", () => {
		expect(toErrorNotification(new Error("unrelated"))).toBeUndefined();
	});
});
