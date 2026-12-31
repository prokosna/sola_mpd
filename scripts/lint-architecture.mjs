// Enforces the import and export rules in docs/architecture.md. Biome cannot
// express path-dependent rules, so this reads what oxc-parser extracts.
import { existsSync, globSync, readFileSync } from "node:fs";
import { builtinModules } from "node:module";
import { dirname, join, relative, resolve, sep } from "node:path";
import { parseSync } from "oxc-parser";

const ROOT = process.cwd();

// Protobuf output, matching the exclusions in biome.json.
const GENERATED_GLOBS = [
	"packages/shared/src/models/**",
	"plugins/*/src/models/**",
];

const SOURCE_GLOBS = [
	"packages/*/src/**/*.{ts,tsx}",
	"plugins/*/src/**/*.{ts,tsx}",
];

/** Library -> files (or folders, ending in `/`) allowed to import it. */
const LIBRARY_OWNERS = {
	"socket.io": [
		"packages/backend/src/lib/messaging/MessagingServerSocketIo.ts",
		"packages/backend/src/index.ts",
	],
	"socket.io-client": [
		"packages/frontend/src/lib/messaging/MessagingClientSocketIo.ts",
	],
	electron: ["packages/desktop/src/"],
	express: [
		"packages/backend/src/index.ts",
		"packages/backend/src/lib/resources/ResourceServerExpress.ts",
		"packages/backend/src/mcp/mcpRouter.ts",
		"plugins/",
	],
};

const WIRE_CODEC_NAMES = new Set([
	"fromBinary",
	"toBinary",
	"fromJson",
	"toJson",
]);

const DESKTOP_ENTRY_POINTS = [
	"packages/backend/src/createBackendDependencies.ts",
	"packages/backend/src/registerMessagingHandlers.ts",
	"packages/backend/src/registerResourceHandlers.ts",
	"packages/desktop/src/main/index.ts",
];
const DESKTOP_FORBIDDEN = ["socket.io", "express", "better-sqlite3"];
const DESKTOP_FORBIDDEN_PREFIXES = ["@modelcontextprotocol/"];

// Besides services/*Messaging.ts adapters, what may call `.broadcast()`.
const BROADCAST_OWNERS = [
	"packages/backend/src/configs/transports/registerConfigHandlers.ts",
	"packages/backend/src/lib/messaging/",
];
const MESSAGING_ADAPTER_RE = /\/services\/[^/]+Messaging\.ts$/;

const FUNCTIONS_FORBIDDEN_FOLDERS = [
	"services",
	"repositories",
	"states",
	"application",
	"transports",
	"lib/messaging",
	"lib/mantine",
	"lib/ipc",
];
const FUNCTIONS_FORBIDDEN_PACKAGES = new Set([
	"@mantine/notifications",
	"jotai",
	...builtinModules,
]);
// Built-in exports that only compute, so functions/ may import them.
const PURE_BUILTIN_EXPORTS = { crypto: new Set(["createHash"]) };
const IO_GLOBALS = new Set([
	"fetch",
	"localStorage",
	"sessionStorage",
	"navigator",
	"XMLHttpRequest",
	"WebSocket",
	"document",
	"window",
]);
const PROMISE_METHODS = new Set(["then", "catch", "finally"]);
// Reading state must not touch the UI library.
const STATE_ATOMS_FOLDER = "states/atoms";
const UI_NOTIFICATION_FOLDER = "lib/mantine";
const UI_NOTIFICATION_PACKAGE = "@mantine/notifications";
const FRONTEND_APPLICATION_FORBIDDEN_FOLDERS = [
	"components",
	"hooks",
	"states",
];

// Workspace settings are read and written only through their feature.
const WORKSPACE_SETTINGS_FOLDER = "workspace_settings";
const WORKSPACE_SETTINGS_COMPOSITION_ROOTS = [
	"packages/backend/src/createBackendDependencies.ts",
	"packages/frontend/src/useJotaiStore.tsx",
];
const BACKEND_HANDLER_REGISTRATION =
	"packages/backend/src/registerMessagingHandlers.ts";
// What other frontend features may use: read atoms and editor components.
const WORKSPACE_SETTINGS_PUBLIC_FILES = [
	"packages/frontend/src/features/workspace_settings/components/AdvancedSearchSettingsEditor.tsx",
	"packages/frontend/src/features/workspace_settings/components/CoverArtSettingsEditor.tsx",
	"packages/frontend/src/features/workspace_settings/states/atoms/advancedSearchSettingsAtom.ts",
	"packages/frontend/src/features/workspace_settings/states/atoms/coverArtSettingsAtom.ts",
];
const WORKSPACE_SETTINGS_CONSTANTS = new Set([
	"DOCUMENT_KEY_WORKSPACE_SETTINGS",
	"DB_FILE_NAME_WORKSPACE_SETTINGS",
	"SOCKETIO_WORKSPACE_SETTINGS_COMMAND",
	"SOCKETIO_WORKSPACE_SETTINGS_CHANGED",
]);
const MIGRATION_REGISTRY =
	"packages/backend/src/configs/functions/migrateConfigDocument.ts";
// Importing one of these as a whole would carry the constants along.
const WORKSPACE_SETTINGS_CONST_MODULE_RE =
	/(^@sola_mpd\/shared\/src\/|\/shared\/src\/)const\/(database|socketio)(\.[jt]s)?$/;

const toPosix = (path) => path.split(sep).join("/");

function isTestOnlyFile(file) {
	return (
		/\.test\.tsx?$/.test(file) ||
		/(^|\/)(testHelpers|fake[^/]*)\.tsx?$/.test(file)
	);
}

/** Bare package name of a specifier, or undefined for relative and alias paths. */
function packageName(specifier) {
	if (specifier.startsWith(".") || specifier.startsWith("#")) {
		return undefined;
	}
	const parts = specifier.replace(/^node:/, "").split("/");
	return specifier.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0];
}

/** Absolute path a relative or `#backend/*` specifier points at, without extension probing. */
function rawTarget(fromFile, specifier) {
	if (specifier.startsWith(".")) {
		return resolve(dirname(fromFile), specifier);
	}
	if (specifier.startsWith("#backend/")) {
		return join(
			ROOT,
			"packages/backend/src",
			specifier.slice("#backend/".length),
		);
	}
	return undefined;
}

/** Maps a `.js` specifier to the `.ts(x)` file it stands for. */
function resolveSourceFile(target) {
	const stem = target.replace(/\.[cm]?jsx?$/, "");
	const candidates = [
		target,
		`${stem}.ts`,
		`${stem}.tsx`,
		`${target}.ts`,
		`${target}.tsx`,
		join(target, "index.ts"),
		join(target, "index.tsx"),
	];
	return candidates.find((c) => /\.tsx?$/.test(c) && existsSync(c));
}

function createLineOf(text) {
	const lineStarts = [0];
	for (let i = 0; i < text.length; i++) {
		if (text[i] === "\n") {
			lineStarts.push(i + 1);
		}
	}
	return (offset) => {
		let low = 0;
		let high = lineStarts.length - 1;
		while (low < high) {
			const mid = (low + high + 1) >> 1;
			if (lineStarts[mid] <= offset) {
				low = mid;
			} else {
				high = mid - 1;
			}
		}
		return low + 1;
	};
}

const importCache = new Map();

/**
 * Every import, re-export and string-literal dynamic import of a file.
 * `typeOnly` is true when nothing is emitted at runtime; `names` holds the
 * imported binding names and `valueNames` those used at runtime.
 */
function readImports(file) {
	const cached = importCache.get(file);
	if (cached) {
		return cached;
	}
	const text = readFileSync(file, "utf8");
	const { module } = parseSync(file, text);
	const lineOf = createLineOf(text);
	const imports = [];

	const wholeModule = new Set(["NamespaceObject", "All", "AllButDefault"]);
	const importedName = (e) =>
		wholeModule.has(e.importName.kind)
			? "*"
			: (e.importName.name ?? "default");
	const bindings = (entries) => ({
		typeOnly: entries.length > 0 && entries.every((e) => e.isType),
		names: entries.map(importedName),
		valueNames: entries.filter((e) => !e.isType).map(importedName),
	});

	for (const decl of module.staticImports) {
		imports.push({
			specifier: decl.moduleRequest.value,
			line: lineOf(decl.start),
			...bindings(decl.entries),
		});
	}
	for (const decl of module.staticExports) {
		const bySource = new Map();
		for (const entry of decl.entries) {
			if (entry.moduleRequest) {
				const list = bySource.get(entry.moduleRequest.value) ?? [];
				list.push(entry);
				bySource.set(entry.moduleRequest.value, list);
			}
		}
		for (const [specifier, entries] of bySource) {
			imports.push({
				specifier,
				line: lineOf(decl.start),
				reexport: true,
				...bindings(entries),
			});
		}
	}
	for (const dyn of module.dynamicImports) {
		const raw = text.slice(dyn.moduleRequest.start, dyn.moduleRequest.end);
		const literal = raw.match(/^(["'`])(.*)\1$/s);
		if (literal) {
			imports.push({
				specifier: literal[2],
				line: lineOf(dyn.start),
				typeOnly: false,
				names: [],
				valueNames: ["*"],
			});
		}
	}

	importCache.set(file, imports);
	return imports;
}

/** True when a directory (not the file name) on the path has this name or sub-path. */
function hasSegment(path, segment) {
	// Relative to ROOT: folders above the checkout must not count.
	const dirs = toPosix(relative(ROOT, resolve(ROOT, path)))
		.split("/")
		.slice(0, -1)
		.join("/");
	return `/${dirs}/`.includes(`/${segment}/`);
}

function importsFolder(fromFile, specifier, folders) {
	const target = rawTarget(fromFile, specifier);
	if (target === undefined) {
		return false;
	}
	// A directory import resolves to its index file, whose parent is the folder.
	const resolved = resolveSourceFile(target) ?? target;
	return folders.some((f) => hasSegment(resolved, f));
}

const moduleCache = new Map();

function readModule(file) {
	let module = moduleCache.get(file);
	if (!module) {
		module = parseSync(file, readFileSync(file, "utf8")).module;
		moduleCache.set(file, module);
	}
	return module;
}

/** Where a local export (`export default x`) was imported from, if it was. */
function localImport(module, localName) {
	for (const decl of module.staticImports) {
		for (const entry of decl.entries) {
			if (entry.localName.value === localName) {
				return {
					moduleRequest: decl.moduleRequest,
					importName: entry.importName,
					isType: entry.isType,
				};
			}
		}
	}
	return undefined;
}

/**
 * The files an imported name can come from, following re-exports so that no
 * intermediate file can hide the folder a name lives in. With `valuesOnly`,
 * type-only re-exports are not followed. Packages the name can come from are
 * added to `reached`.
 */
function originFiles(file, name, valuesOnly, reached = [], seen = new Set()) {
	const key = `${file}:${name}`;
	if (seen.has(key)) {
		return [];
	}
	seen.add(key);
	const module = readModule(file);
	const entries = module.staticExports.flatMap((decl) => decl.entries);
	const exportedAs = (entry) =>
		entry.exportName.kind === "Default" ? "default" : entry.exportName.name;
	const declares = entries.some((entry) => exportedAs(entry) === name);
	const origins = declares || name === "*" ? [file] : [];
	for (const entry of entries) {
		// `export * from` has no export name and may supply any name but default.
		const exported = exportedAs(entry) ?? undefined;
		if (exported === undefined && name === "default") {
			continue;
		}
		if (exported !== undefined && name !== "*" && exported !== name) {
			continue;
		}
		const source = entry.moduleRequest
			? entry
			: localImport(module, entry.localName.name);
		if (!source || (valuesOnly && (entry.isType || source.isType))) {
			continue;
		}
		const { kind, name: sourceName } = source.importName;
		let imported = sourceName ?? "*";
		if (exported === undefined) {
			imported = name;
		} else if (kind === "Default") {
			imported = "default";
		}
		const specifier = source.moduleRequest.value;
		const target = rawTarget(file, specifier);
		if (target === undefined) {
			// A local declaration shadows `export *`.
			if (exported !== undefined || !declares || name === "*") {
				reached.push({
					lib: packageName(specifier),
					isBuiltin: specifier.startsWith("node:"),
					name: imported,
				});
			}
			continue;
		}
		const next = resolveSourceFile(target);
		if (next) {
			origins.push(
				...originFiles(next, imported, valuesOnly, reached, seen),
			);
		}
	}
	return origins;
}

/** The files the given names of an import can come from. */
function importOrigins(
	fromFile,
	imp,
	names = imp.names,
	valuesOnly = false,
	reached = [],
) {
	const target = rawTarget(fromFile, imp.specifier);
	const resolved = target && resolveSourceFile(target);
	if (!resolved) {
		return [];
	}
	return names.flatMap((name) =>
		originFiles(resolved, name, valuesOnly, reached),
	);
}

/** The package exports an import reaches through re-exporting files. */
function reexportedPackages(fromFile, imp) {
	const reached = [];
	// A dynamic import has no names and takes the whole module.
	const names = imp.names.length > 0 ? imp.names : ["*"];
	importOrigins(fromFile, imp, names, false, reached);
	return reached;
}

/**
 * True when something used at runtime comes from a port folder, whether the
 * folder is named in the specifier or hidden behind a re-export.
 */
function importsPortValue(fromFile, imp) {
	const folders = ["services", "repositories"];
	if (imp.typeOnly) {
		return false;
	}
	return (
		importsFolder(fromFile, imp.specifier, folders) ||
		importOrigins(fromFile, imp, imp.valueNames, true).some((origin) =>
			folders.some((folder) => hasSegment(origin, folder)),
		)
	);
}

/** True when any imported name is defined under one of the folders. */
function importsFromFolder(fromFile, imp, folders) {
	return (
		importsFolder(fromFile, imp.specifier, folders) ||
		importOrigins(
			fromFile,
			imp,
			imp.names.length > 0 ? imp.names : ["*"],
		).some((origin) =>
			folders.some((folder) => hasSegment(origin, folder)),
		)
	);
}

function importsFrontendApplication(fromFile, imp) {
	const names = imp.names.length > 0 ? imp.names : ["*"];
	return importOrigins(fromFile, imp, names).some(
		(origin) =>
			toPosix(relative(ROOT, origin)).startsWith("packages/frontend/") &&
			hasSegment(origin, "application"),
	);
}

/**
 * True when something used at runtime comes from the workspace settings
 * feature and is not one of its public files.
 */
function importsWorkspaceSettingsInternals(fromFile, imp) {
	if (imp.typeOnly) {
		return false;
	}
	const isPublic = (origin) =>
		WORKSPACE_SETTINGS_PUBLIC_FILES.includes(
			toPosix(relative(ROOT, origin)),
		);
	const origins = importOrigins(
		fromFile,
		imp,
		imp.valueNames.length > 0 ? imp.valueNames : ["*"],
		true,
	).filter((origin) => hasSegment(origin, WORKSPACE_SETTINGS_FOLDER));
	if (origins.length === 0) {
		return importsFolder(fromFile, imp.specifier, [WORKSPACE_SETTINGS_FOLDER]);
	}
	// Barrels pass names through; what matters is where those names live.
	return !origins.every((o) => isPureBarrel(o) || isPublic(o));
}

/** True for an index file that only re-exports. */
function isPureBarrel(file) {
	return (
		/[\\/]index\.tsx?$/.test(file) &&
		readModule(file)
			.staticExports.flatMap((decl) => decl.entries)
			.every((entry) => entry.moduleRequest)
	);
}

/** The restricted workspace settings constants an import brings in. */
function workspaceSettingsConstants(file, imp) {
	const found = imp.names.filter((name) =>
		WORKSPACE_SETTINGS_CONSTANTS.has(name),
	);
	const target = rawTarget(file, imp.specifier);
	// A dynamic import has no names, only the value "*".
	const whole =
		(imp.names.includes("*") || imp.valueNames.includes("*")) &&
		WORKSPACE_SETTINGS_CONST_MODULE_RE.test(
			target ? toPosix(target) : imp.specifier,
		);
	const names = whole ? [...found, "*"] : found;
	return file === MIGRATION_REGISTRY
		? names.filter((name) => name !== "DOCUMENT_KEY_WORKSPACE_SETTINGS")
		: names;
}

function propertyName(member) {
	return member.computed ? member.property.value : member.property.name;
}

/** The method name of a `x.name()` call, else undefined. */
function methodNameOf(call) {
	let callee = call.callee;
	while (
		callee.type === "ChainExpression" ||
		callee.type === "ParenthesizedExpression" ||
		callee.type === "TSNonNullExpression"
	) {
		callee = callee.expression;
	}
	return callee.type === "MemberExpression"
		? propertyName(callee)
		: undefined;
}

/** The lines of every `x.broadcast()` call in a file. */
function findBroadcastCalls(file) {
	const text = readFileSync(file, "utf8");
	const { program } = parseSync(file, text);
	const lineOf = createLineOf(text);
	const lines = [];

	const visit = (node) => {
		if (Array.isArray(node)) {
			node.forEach(visit);
			return;
		}
		if (typeof node?.type !== "string") {
			return;
		}
		if (
			node.type === "CallExpression" &&
			methodNameOf(node) === "broadcast"
		) {
			lines.push(lineOf(node.start));
		}
		Object.values(node).forEach(visit);
	};
	visit(program);
	return lines;
}

/** Names bound by a declaration or parameter pattern. */
function patternNames(pattern) {
	switch (pattern?.type) {
		case "Identifier":
			return [pattern.name];
		case "ObjectPattern":
			return pattern.properties.flatMap((p) =>
				patternNames(p.type === "RestElement" ? p.argument : p.value),
			);
		case "ArrayPattern":
			return pattern.elements.flatMap(patternNames);
		case "AssignmentPattern":
			return patternNames(pattern.left);
		case "RestElement":
			return patternNames(pattern.argument);
		case "TSParameterProperty":
			return patternNames(pattern.parameter);
		default:
			return [];
	}
}

function statementNames(statement) {
	switch (statement?.type) {
		case "VariableDeclaration":
			return statement.declarations.flatMap((d) => patternNames(d.id));
		case "FunctionDeclaration":
		case "ClassDeclaration":
		case "TSEnumDeclaration":
			return patternNames(statement.id);
		case "ImportDeclaration":
			return statement.specifiers.map((s) => s.local.name);
		case "ExportNamedDeclaration":
		case "ExportDefaultDeclaration":
			return statementNames(statement.declaration);
		default:
			return [];
	}
}

/** Names a node brings into scope for its own subtree. */
function scopeNames(node) {
	switch (node.type) {
		case "Program":
		case "BlockStatement":
		case "StaticBlock":
			return node.body.flatMap(statementNames);
		case "SwitchStatement":
			return node.cases.flatMap((c) => c.consequent.flatMap(statementNames));
		case "FunctionDeclaration":
		case "FunctionExpression":
		case "ArrowFunctionExpression":
			return [node.id, ...node.params].flatMap(patternNames);
		case "CatchClause":
			return patternNames(node.param);
		case "ForStatement":
			return statementNames(node.init);
		case "ForInStatement":
		case "ForOfStatement":
			return statementNames(node.left);
		default:
			return [];
	}
}

/** True when the identifier under `key` of `parent` names a member, not a value. */
function isMemberName(parent, key) {
	if (parent.type === "MemberExpression") {
		return key === "property" && !parent.computed;
	}
	if (
		parent.type === "ImportSpecifier" ||
		parent.type === "ExportSpecifier"
	) {
		return key !== "local";
	}
	return key === "key" && !parent.computed;
}

const TYPE_ONLY_NODES = new Set([
	"TSTypeAnnotation",
	"TSTypeAliasDeclaration",
	"TSInterfaceDeclaration",
	"TSTypeParameterDeclaration",
	"TSTypeParameterInstantiation",
]);

/**
 * Asynchronous syntax and uses of I/O globals in a file, as `{ line, kind }`.
 * `var` hoisting out of a block is not modelled.
 */
function findImpurities(file) {
	const text = readFileSync(file, "utf8");
	const { program } = parseSync(file, text);
	const lineOf = createLineOf(text);
	const found = [];
	const add = (node, kind) =>
		found.push({ line: lineOf(node.start), kind: `no ${kind}` });

	const visit = (node, scope, inType, parent, key) => {
		if (Array.isArray(node)) {
			for (const child of node) {
				visit(child, scope, inType, parent, key);
			}
			return;
		}
		if (typeof node?.type !== "string") {
			return;
		}
		const names = scopeNames(node);
		const inner = names.length > 0 ? new Set([...scope, ...names]) : scope;
		const typed = inType || TYPE_ONLY_NODES.has(node.type);

		if (node.async === true) {
			add(node, "async function");
		} else if (
			node.type === "AwaitExpression" ||
			(node.type === "ForOfStatement" && node.await === true)
		) {
			add(node, "await");
		} else if (node.type === "CallExpression") {
			const method = methodNameOf(node);
			if (PROMISE_METHODS.has(method)) {
				add(node, `.${method}()`);
			}
		} else if (
			node.type === "MemberExpression" &&
			node.object.name === "globalThis" &&
			IO_GLOBALS.has(propertyName(node))
		) {
			add(node, `use of the ${propertyName(node)} global`);
		} else if (node.type === "Identifier" && node.name === "Promise") {
			add(node, "reference to Promise");
		} else if (
			node.type === "Identifier" &&
			IO_GLOBALS.has(node.name) &&
			!typed &&
			!scope.has(node.name) &&
			!isMemberName(parent, key)
		) {
			add(node, `use of the ${node.name} global`);
		}

		for (const [childKey, child] of Object.entries(node)) {
			visit(child, inner, typed, node, childKey);
		}
	};
	visit(program, new Set(), false);
	return found;
}

const FUNCTION_VALUES = new Set([
	"ArrowFunctionExpression",
	"FunctionExpression",
]);
const VALUE_WRAPPERS = new Set([
	"ParenthesizedExpression",
	"TSAsExpression",
	"TSSatisfiesExpression",
	"TSNonNullExpression",
]);

function unwrapValue(node) {
	let value = node;
	while (VALUE_WRAPPERS.has(value?.type)) {
		value = value.expression;
	}
	return value;
}

const nameOf = (node) => node.name ?? node.value;

/**
 * The functions a file exports, as a map from export name to function name,
 * following re-exports so that a barrel cannot bundle several.
 */
function exportedFunctions(file, seen = new Set()) {
	const found = new Map();
	if (seen.has(file)) {
		return found;
	}
	seen.add(file);
	const { program } = parseSync(file, readFileSync(file, "utf8"));
	const locals = new Set();
	const imported = new Map();

	const from = (specifier) => {
		const target = rawTarget(file, specifier);
		const next = target && resolveSourceFile(target);
		return next ? exportedFunctions(next, new Set(seen)) : new Map();
	};
	const isFunction = (value) =>
		FUNCTION_VALUES.has(value?.type) ||
		(value?.type === "Identifier" &&
			(locals.has(value.name) || (imported.get(value.name)?.() ?? false)));
	/** The function names a declaration binds. */
	const declared = (node) => {
		if (node?.type === "FunctionDeclaration") {
			return node.id ? [node.id.name] : [];
		}
		if (node?.type === "VariableDeclaration") {
			return node.declarations
				.filter((d) => isFunction(unwrapValue(d.init)))
				.map((d) => d.id.name);
		}
		return [];
	};

	for (const statement of program.body) {
		if (statement.type === "ImportDeclaration") {
			for (const s of statement.specifiers) {
				if (s.type === "ImportNamespaceSpecifier") {
					continue;
				}
				const name = s.imported ? nameOf(s.imported) : "default";
				imported.set(s.local.name, () =>
					from(statement.source.value).has(name),
				);
			}
		}
	}
	// Declarations are hoisted and aliases chain, so repeat until nothing is new.
	let known;
	do {
		known = locals.size;
		for (const statement of program.body) {
			for (const name of declared(statement.declaration ?? statement)) {
				locals.add(name);
			}
		}
	} while (locals.size > known);

	for (const statement of program.body) {
		if (statement.exportKind === "type") {
			continue;
		}
		if (statement.type === "ExportNamedDeclaration") {
			for (const name of declared(statement.declaration)) {
				found.set(name, name);
			}
			const source = statement.source && from(statement.source.value);
			for (const s of statement.specifiers) {
				const local = nameOf(s.local);
				const exported = nameOf(s.exported);
				const matches = source
					? source.has(local)
					: isFunction({ type: "Identifier", name: local });
				if (s.exportKind !== "type" && matches) {
					const real = source ? source.get(local) : local;
					found.set(exported, exported === "default" ? real : exported);
				}
			}
		} else if (statement.type === "ExportDefaultDeclaration") {
			const value = unwrapValue(statement.declaration);
			if (value.type === "FunctionDeclaration" || isFunction(value)) {
				found.set("default", value.id?.name ?? value.name ?? "default");
			}
		} else if (
			statement.type === "ExportAllDeclaration" &&
			!statement.exported
		) {
			for (const [exported, name] of from(statement.source.value)) {
				if (exported !== "default") {
					found.set(exported, name);
				}
			}
		}
	}
	return found;
}

const findings = [];
const report = (file, line, message) =>
	findings.push({ file: toPosix(relative(ROOT, file)), line, message });

const generated = new Set(
	GENERATED_GLOBS.flatMap((glob) => globSync(glob)).map((f) => toPosix(f)),
);
const files = [...new Set(SOURCE_GLOBS.flatMap((glob) => globSync(glob)))]
	.map(toPosix)
	.filter((file) => !generated.has(file) && !isTestOnlyFile(file))
	.sort();

for (const file of files) {
	const abs = resolve(ROOT, file);
	const inApplication = hasSegment(abs, "application");
	const inTransports = hasSegment(abs, "transports");
	const inFunctions = hasSegment(abs, "functions");
	const inFrontendApplication =
		inApplication && file.startsWith("packages/frontend/");

	if (inFunctions) {
		for (const { line, kind } of findImpurities(abs)) {
			report(file, line, `functions/ must be pure: ${kind}`);
		}
	}

	if (
		file.startsWith("packages/backend/src/") &&
		!MESSAGING_ADAPTER_RE.test(file) &&
		!BROADCAST_OWNERS.some((o) =>
			o.endsWith("/") ? file.startsWith(o) : file === o,
		)
	) {
		for (const line of findBroadcastCalls(abs)) {
			report(
				file,
				line,
				"do not call .broadcast() here; announce a change from the use case through a <Feature>ChangeNotifier port",
			);
		}
	}

	if (inApplication) {
		const functions = [...new Set(exportedFunctions(abs).values())];
		const baseName = file
			.slice(file.lastIndexOf("/") + 1)
			.replace(/\.tsx?$/, "");
		if (functions.length > 1) {
			report(
				file,
				1,
				`application/ files export at most one function, not ${functions.join(", ")}`,
			);
		} else if (functions.length === 1 && functions[0] !== baseName) {
			report(
				file,
				1,
				functions[0] === "default"
					? `name the exported function after the file: ${baseName}`
					: `name the file after its exported function: ${functions[0]}.ts`,
			);
		}
	}

	for (const imp of readImports(abs)) {
		const lib = packageName(imp.specifier);

		const owners = lib && LIBRARY_OWNERS[lib];
		if (
			owners &&
			!owners.some((o) => (o.endsWith("/") ? file.startsWith(o) : file === o))
		) {
			report(
				file,
				imp.line,
				`"${lib}" may only be imported by ${owners.join(", ")}`,
			);
		}

		if (
			inFunctions &&
			importsFromFolder(abs, imp, FUNCTIONS_FORBIDDEN_FOLDERS)
		) {
			report(
				file,
				imp.line,
				`functions/ must be pure: do not import from ${FUNCTIONS_FORBIDDEN_FOLDERS.join(", ")}: "${imp.specifier}"`,
			);
		}

		const computesOnly =
			imp.names.length > 0 &&
			imp.names.every((name) => PURE_BUILTIN_EXPORTS[lib]?.has(name));
		if (
			inFunctions &&
			!computesOnly &&
			(imp.specifier.startsWith("node:") ||
				FUNCTIONS_FORBIDDEN_PACKAGES.has(lib))
		) {
			report(
				file,
				imp.line,
				`functions/ must be pure: do not import "${imp.specifier}"`,
			);
		}

		const hidden =
			inFunctions &&
			reexportedPackages(abs, imp).find(
				(r) =>
					(r.isBuiltin || FUNCTIONS_FORBIDDEN_PACKAGES.has(r.lib)) &&
					!PURE_BUILTIN_EXPORTS[r.lib]?.has(r.name),
			);
		if (hidden) {
			report(
				file,
				imp.line,
				`functions/ must be pure: "${imp.specifier}" re-exports from "${hidden.lib}"`,
			);
		}

		if (
			inFrontendApplication &&
			importsFromFolder(abs, imp, FRONTEND_APPLICATION_FORBIDDEN_FOLDERS)
		) {
			report(
				file,
				imp.line,
				`frontend use cases must not import from components, hooks or states: "${imp.specifier}"`,
			);
		}

		if (
			hasSegment(abs, STATE_ATOMS_FOLDER) &&
			(lib === UI_NOTIFICATION_PACKAGE ||
				importsFromFolder(abs, imp, [UI_NOTIFICATION_FOLDER]) ||
				reexportedPackages(abs, imp).some(
					(r) => r.lib === UI_NOTIFICATION_PACKAGE,
				))
		) {
			report(
				file,
				imp.line,
				`states/atoms must not import ${UI_NOTIFICATION_FOLDER} or ${UI_NOTIFICATION_PACKAGE}; notify from an action or raise a LoadError: "${imp.specifier}"`,
			);
		}

		// Barrels only pass a use case on; whoever imports it from them is checked.
		const passesOn = imp.reexport && /(^|\/)index\.tsx?$/.test(file);
		if (
			!passesOn &&
			!inApplication &&
			!hasSegment(abs, "states") &&
			importsFrontendApplication(abs, imp)
		) {
			report(
				file,
				imp.line,
				`frontend use cases may only be imported by states/ and application/: "${imp.specifier}"`,
			);
		}

		const mayUseWorkspaceSettings =
			hasSegment(abs, WORKSPACE_SETTINGS_FOLDER) ||
			WORKSPACE_SETTINGS_COMPOSITION_ROOTS.includes(file);
		const registersHandlers =
			file === BACKEND_HANDLER_REGISTRATION &&
			imp.specifier.includes(`/${WORKSPACE_SETTINGS_FOLDER}/transports/`);
		if (!mayUseWorkspaceSettings && !registersHandlers) {
			if (importsWorkspaceSettingsInternals(abs, imp)) {
				report(
					file,
					imp.line,
					`outside ${WORKSPACE_SETTINGS_FOLDER}/, import it only as types (or a public file): "${imp.specifier}"`,
				);
			}
		}
		// The handler registration binds channels, so it needs no constants.
		if (!mayUseWorkspaceSettings) {
			for (const name of workspaceSettingsConstants(file, imp)) {
				report(
					file,
					imp.line,
					`only ${WORKSPACE_SETTINGS_FOLDER}/ and the composition roots may import ${name === "*" ? `all of "${imp.specifier}"` : name}`,
				);
			}
		}

		const isPortValue =
			(inApplication || inTransports) && importsPortValue(abs, imp);

		if (inApplication) {
			if (lib === "@bufbuild/protobuf") {
				for (const name of imp.names) {
					if (WIRE_CODEC_NAMES.has(name)) {
						report(
							file,
							imp.line,
							`use cases must not import ${name} from "@bufbuild/protobuf"; encode and decode in a transport`,
						);
					}
				}
			}
			if (importsFromFolder(abs, imp, ["transports"])) {
				report(
					file,
					imp.line,
					`use cases must not import from transports: "${imp.specifier}"`,
				);
			}
			if (isPortValue) {
				report(
					file,
					imp.line,
					`use cases may import services/repositories only as types (use "import type"): "${imp.specifier}"`,
				);
			}
		}

		if (inTransports && isPortValue) {
			report(
				file,
				imp.line,
				`transports may import services/repositories only as types (use "import type"): "${imp.specifier}"`,
			);
		}
	}
}

// Desktop bundles the closure of these entry points into the Electron main process.
function checkDesktopClosure() {
	const parent = new Map();
	const queue = [];
	for (const entry of DESKTOP_ENTRY_POINTS) {
		const abs = resolve(ROOT, entry);
		if (!existsSync(abs)) {
			report(abs, 1, "desktop-safe entry point does not exist");
			continue;
		}
		parent.set(abs, undefined);
		queue.push(abs);
	}

	const chainTo = (file) => {
		const chain = [];
		for (let f = file; f !== undefined; f = parent.get(f)) {
			chain.unshift(toPosix(relative(ROOT, f)));
		}
		return chain.join(" -> ");
	};

	while (queue.length > 0) {
		const file = queue.shift();
		for (const imp of readImports(file)) {
			const lib = packageName(imp.specifier);
			if (
				lib &&
				(DESKTOP_FORBIDDEN.includes(lib) ||
					DESKTOP_FORBIDDEN_PREFIXES.some((p) => imp.specifier.startsWith(p)))
			) {
				report(
					file,
					imp.line,
					`"${imp.specifier}" is not desktop-safe but is reachable from the desktop core: ${chainTo(file)} -> ${imp.specifier}`,
				);
				continue;
			}
			const target = rawTarget(file, imp.specifier);
			const next = target && resolveSourceFile(target);
			if (next && !parent.has(next)) {
				parent.set(next, file);
				queue.push(next);
			}
		}
	}
}

checkDesktopClosure();

if (findings.length > 0) {
	findings.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
	for (const { file, line, message } of findings) {
		console.error(`${file}:${line}: ${message}`);
	}
	console.error(
		`\n${findings.length} architecture violation${findings.length === 1 ? "" : "s"}. See docs/architecture.md.`,
	);
	process.exit(1);
}
