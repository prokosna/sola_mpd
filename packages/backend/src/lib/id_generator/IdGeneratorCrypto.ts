import crypto from "node:crypto";
import type { IdGenerator } from "./IdGenerator.js";

export class IdGeneratorCrypto implements IdGenerator {
	generate(): string {
		return crypto.randomUUID();
	}
}
