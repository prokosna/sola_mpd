const runId = Date.now().toString(36);

export function uniqueName(prefix: string): string {
	return `${prefix}-${runId}`;
}
