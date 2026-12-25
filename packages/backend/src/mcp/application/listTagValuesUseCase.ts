import {
	buildSearchConditions,
	type SimpleFilter,
} from "../functions/buildSearchConditions.js";
import {
	type SearchableTagName,
	tagNameToMetadataTag,
} from "../functions/tagNameToMetadataTag.js";
import type { MpdDeps } from "../types/mpdDeps.js";
import {
	executeMpdCommand,
	UnexpectedMpdResponseError,
} from "./executeMpdCommand.js";
import { resolveCurrentMpdProfile } from "./resolveCurrentMpdProfile.js";

export async function listTagValuesUseCase(
	input: {
		tag: SearchableTagName;
		filter?: SimpleFilter;
		limit: number;
	} & MpdDeps & { profileName?: string },
): Promise<{ total: number; values: string[] }> {
	const profile = resolveCurrentMpdProfile(
		input.mpdProfileStateRepository,
		input.profileName,
	);
	const conditions = input.filter ? buildSearchConditions(input.filter) : [];
	const res = await executeMpdCommand(input.mpdClient, profile, {
		case: "list",
		value: { tag: tagNameToMetadataTag(input.tag), conditions },
	});
	if (res.command?.case !== "list") {
		throw new UnexpectedMpdResponseError("list");
	}
	const values = res.command.value.values;
	return { total: values.length, values: values.slice(0, input.limit) };
}
