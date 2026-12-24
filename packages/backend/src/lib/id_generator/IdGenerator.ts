export interface IdGenerator {
	// Returns an id that has never been returned before.
	generate: () => string;
}
