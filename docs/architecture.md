# Architecture

Reference for the layering and folder conventions of `sola_mpd`. Read this before adding a
file to an existing feature or creating a new feature folder. The short version lives in
[CLAUDE.md](../CLAUDE.md); this document is the full contract.

## Layering

Hexagonal architecture with a functional core. Pure functions carry the business logic;
every external dependency is reached through a Port (interface) implemented by an Adapter.

- **Ports** use pure business names — `MpdClient`, `NotificationService`. No `Port`/`Adapter`
  suffix, no technology in the name.
- **Adapters** are named `<PortName><Technology>` — `MpdClientMpd3`, `AdvancedSearchApiHttp`. The
  suffix names what the adapter actually depends on: an adapter built on another port is named
  after that port (`MpdClientMessaging` is built on `MessagingClient`).
- One Port per file, one Adapter per file, co-located in the same folder.
- Every Port must have at least one Adapter. Port-only or Adapter-only is not allowed.
- These rules cover driven (outbound) ports and channel ports. Feature code on the driving
  (inbound) side is written as registration functions instead — see
  [Driving side](#driving-side).

### Driving side

- **Channel ports** describe a kind of inbound channel and have one adapter per technology.
  `MessagingServer` (`packages/backend/src/lib/messaging/`) mirrors the frontend's
  `MessagingClient`; its adapters are `MessagingServerSocketIo` and, in `packages/desktop`,
  `MessagingServerElectronIpc`. A channel port used by one feature lives in that feature's
  `transports` (`McpMessageHandler`, which keeps `node:http` types because MCP is served only
  over HTTP).
- Wire channel names (`SOCKETIO_*`) are part of the protocol and keep their names on every
  transport, including Electron IPC.
- `ResourceServer` (`packages/backend/src/lib/resources/`) is the second channel port: binary
  resources loaded by URL from `/resources/<name>`. Its adapters are `ResourceServerExpress`
  and, in `packages/desktop`, `ResourceServerElectronProtocol`; features bind to it with
  `register<Feature>Resources(server, deps)`.
- **Registration functions**, `register<Feature>Handlers(server, deps)` in the feature's
  `transports`, bind channels to use cases: decode the request, call the use case, encode the
  response, map failures to the feature's error response. MCP tools follow the same shape
  (`register*Tools` in `mcp/transports`).
- Inbound code calls use cases, never ports directly.
- **Change announcements.** Server-owned state is announced by the use case that saves it,
  through the feature's `<Feature>ChangeNotifier` port. Client-owned config documents are
  announced by the config save handler, to every peer except the sender.
- Per-connection state (event subscriptions) lives in `transports`, keyed by peer id.
- **Errors.** A handler that throws or rejects makes the caller's promise reject on every
  channel. Responses that have an error case keep it; channels that succeed with an empty
  response reject; streamed results report failures on their callback channel. Nothing is
  swallowed into an empty or default response.

### Composition root

Concrete adapters are constructed only in a composition root, with their configuration passed
in; nothing else imports an adapter instance. The backend builds the dependencies shared by web
and desktop in one place and registers every feature's handlers on a `MessagingServer` and a
`ResourceServer`. The web entry point adds Socket.IO, Express and MCP; the desktop main process
adds the Electron adapter. The shared part never imports Express, Socket.IO, SQLite or MCP. On
the frontend the root is `injectDependencies()` in `useJotaiStore.tsx`.

## Package by Feature

Code is grouped by feature (concern), not by technical layer, so everything belonging to one
concern is co-located. Within a feature, the folders below have fixed meanings.

### Common to all packages

| Folder         | Contents                                                                                                                                                                                                                                                    |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `types`        | Type definitions referenced from other feature packages. Types that stay inside a feature may live next to their usage.                                                                                                                                     |
| `const`        | Constant definitions.                                                                                                                                                                                                                                       |
| `functions`    | Business logic as pure functions. No I/O: nothing asynchronous, no ports, no notifications. **Unit tests required.**                                                                                                                                        |
| `services`     | Business-domain Ports and Adapters for external interactions (`MpdClient`, `AdvancedSearchApi`).                                                                                                                                                            |
| `repositories` | Persistence Ports and Adapters (`ConfigRepository`, `BrowserStateRepository`). Use this instead of `services` when the concern is state storage rather than a business operation.                                                                           |
| `transports`   | Backend only. Registration functions that bind incoming messages to use cases (`registerMpdHandlers`), per-connection state (`MpdEventSubscriptions`), and channel ports used by a single feature (`McpMessageHandler`). See [Driving side](#driving-side). |
| `models`       | Domain models. They exist only in `shared` and are defined via protobuf.                                                                                                                                                                                    |
| `utils`        | Helpers with no relation to business logic. Always check whether the code belongs in `functions` instead. Unit tests recommended.                                                                                                                           |

Outside features, `lib` (code that exists solely to wrap an external library, plus ports
shared by every feature such as `lib/messaging` and `lib/id_generator`), `utils`, and `const`
folders may be used at the package level.

### Frontend

- `application`: One use case per file, named after its function with a verb phrase
  (`fetchCurrentSong.ts`). Use cases orchestrate ports passed in as arguments and leave rules to
  `functions`. Only `states` and other use cases call them; they never import components, hooks or
  states.
- `components`: React components. No logic — they render from hooks and props. One component
  per file.
- `hooks`: Aggregate props for components so component files stay small. No business logic.
  Names start with `useXxx`.
- `states`: Jotai state, split into `atoms` and `actions` following CQRS.
  - `states/atoms`: Async atoms returning Promises are named `xxxAsyncAtom`. Atoms that unwrap
    a Promise into a synchronous value (via `atomWithSync()` etc.) are named `xxxAtom`. The
    `xxxSyncAtom` suffix must not be used in new code. Derived atoms apply functions from
    `functions` to produce the data a view needs. Export atoms directly — do not wrap them in
    React hooks; consumers use `useAtomValue()`. Services are atoms too: adapters are injected
    when the Jotai store is created, which is what lets derived atoms use them.
  - `states/actions`: Write-only Jotai actions, suffixed `xxxActionAtom`. **Actions are the
    only way to update atoms.** Export them directly; consumers use `useSetAtom()`.
  - The one exception is an effect atom (`atomEffect` from `jotai-effect`), named
    `syncXxxEffectAtom` and kept in `states/atoms` next to the atom it writes. It may only
    react to a dependency change by marking or resetting state the view derives from (for
    example, setting a loading flag when the selected playlist changes) — never perform a user
    operation, fetch, or call a service. Mount it from the feature's hook with
    `useAtomValue()`. If the state can instead be derived from its inputs, derive it and do
    not add an effect.
  - Reading an atom never touches the UI. A failed load is wrapped in a `LoadError`
    (`error_notification`) through `atomWithSync`'s `toError`; `atomWithSync` re-raises it
    unhandled and `useErrorNotification` shows it.

### Backend

- `application`: One use case per file, named after its function (`getQueueUseCase.ts`); an
  orchestration helper shared by use cases gets its own file the same way. Use cases hold no
  logic themselves — they orchestrate models and ports to realize a single use case. They
  take and return domain models, never wire bytes, and receive ports as arguments instead of
  importing adapters.
- Application files must not declare port interfaces. Import port contracts from the feature's
  `services` or `repositories` folder. `application` never imports from `transports`: inbound
  code depends on use cases, not the other way round.
- Add colocated `{file_name}.test.ts` for use cases with orchestration branches or side-effect
  coordination. Use ports/adapters as the test boundary and cover the success path plus key
  failure or idempotency paths.

## Workspace settings

Settings that apply to every device live in one server-side document,
`WorkspaceSettings` (`workspace_settings.proto`), owned by the `workspace_settings` feature.

- It holds flags, choices and thresholds. Collections get their own document; secrets are
  server environment variables.
- The backend reads it through `WorkspaceSettingsReader`, which other features receive from
  the composition root. It is always resolved: every section present, defaults applied.
- It is written only by the `updateWorkspaceSettings` use case. It is not exposed on the
  `SOCKETIO_CONFIG_*` channels or the Raw Data editor.
- On the frontend, other features use only what the feature's `index.ts` exports for them:
  read atoms (`coverArtSettingsAtom`) and editor components (`CoverArtSettingsEditor`,
  which the settings page renders). Adding either means exporting it from that index and
  adding its file to `WORKSPACE_SETTINGS_PUBLIC_FILES` in `scripts/lint-architecture.mjs`.

To add a setting:

1. Add the proto field; use `optional` when its default is not the zero value.
2. Give it that default, or its new section, in `resolveWorkspaceSettings`.
3. Handle it in `applyWorkspaceSettingsUpdate` (a new section also gets an update command).
4. Add the UI.

## Enforced invariants

`pnpm lint_architecture` (part of `pnpm lint`, an error gate) enforces these import and
export rules on non-test source:

- `socket.io` is imported only by `MessagingServerSocketIo.ts` and the backend `index.ts`;
  `socket.io-client` only by `MessagingClientSocketIo.ts`; `electron` only under
  `packages/desktop/src/`; `express` only by the backend `index.ts`, `mcpRouter.ts`,
  `ResourceServerExpress.ts` and the plugins, which run their own servers.
- Use cases (`application/`) do not import `fromBinary`, `toBinary`, `fromJson` or `toJson`
  from `@bufbuild/protobuf`, and do not import from `transports/`.
- Use cases and inbound code (`transports/`) import `services/` and `repositories/` as types
  only.
- Backend code calls `.broadcast(...)` only in `services/*Messaging.ts` adapters,
  `registerConfigHandlers.ts` and `lib/messaging/`.
- The import closure of the desktop main entry (`packages/desktop/src/main/index.ts`) and of
  `createBackendDependencies.ts`, `registerMessagingHandlers.ts` and
  `registerResourceHandlers.ts`, which desktop bundles, never reaches `socket.io`, `express`,
  `better-sqlite3` or `@modelcontextprotocol/*`.
- A file in `application/` exports at most one function, and is named after it. Re-exported
  functions count; classes, types and constants do not.
- Pure code (`functions/`) declares no `async` function, uses no `await`, does not reference
  `Promise` or call `.then`, `.catch` or `.finally`, and imports nothing from `services/`,
  `repositories/`, `states/`, `application/`, `transports/`, `lib/messaging`, `lib/mantine` or
  `lib/ipc`, directly or through a re-export. Nor does it import `@mantine/notifications`,
  `jotai` or Node built-ins (`createHash` excepted), or use `fetch`, `localStorage`, `sessionStorage`, `navigator`,
  `XMLHttpRequest`, `WebSocket`, `document` or `window`.
- Frontend use cases (`application/`) do not import from `components/`, `hooks/` or `states/`,
  and are imported only by `states/` and `application/`.
- `states/atoms/` does not import `lib/mantine` or `@mantine/notifications`, directly or
  through a re-export.
- Outside `workspace_settings/` and the composition roots (`createBackendDependencies.ts`,
  `useJotaiStore.tsx`), imports from a `workspace_settings/` folder are type-only. The
  exceptions are the frontend's public files and the handler registration in
  `registerMessagingHandlers.ts`.
- The workspace settings channel names, document key and file name are imported only inside
  `workspace_settings/` and the composition roots; `migrateConfigDocument.ts` also imports the
  document key.

## Testing

Tests live beside the code they cover as `{file_name}.test.ts`.
