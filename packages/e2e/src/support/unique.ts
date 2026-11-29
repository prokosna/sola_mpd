const runId = Date.now().toString(36);
let counter = 0;

export function uniqueName(prefix: string): string {
	counter += 1;
	return `${prefix}-${runId}-${counter}`;
}
