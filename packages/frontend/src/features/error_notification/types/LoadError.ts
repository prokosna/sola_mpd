/** A failed background load, carrying what its error notification shows. */
export class LoadError extends Error {
	override readonly name = "LoadError";
	readonly title: string;
	/** Failures sharing an id are displayed once at a time. */
	readonly notificationId: string | undefined;

	constructor(params: {
		title: string;
		cause: unknown;
		/** Defaults to the cause's message. */
		message?: string;
		notificationId?: string;
	}) {
		const { title, cause, notificationId } = params;
		super(
			params.message ??
				(cause instanceof Error ? cause.message : String(cause)),
			{ cause },
		);
		this.title = title;
		this.notificationId = notificationId;
	}
}
