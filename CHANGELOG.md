# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [4.20.0](https://github.com/prokosna/sola_mpd/compare/v4.19.0...v4.20.0) (2026-12-31)


### Features

* configure the Advanced Search endpoint in shared workspace settings ([#577](https://github.com/prokosna/sola_mpd/issues/577)) ([b7ff54a](https://github.com/prokosna/sola_mpd/commit/b7ff54a4f634bd1436336311e1678fbeaeb87c59))
* **mcp:** expose queue positions and add track/disc columns to the SQL mirror ([#564](https://github.com/prokosna/sola_mpd/issues/564)) ([50ee083](https://github.com/prokosna/sola_mpd/commit/50ee0839e3c35ab8c95541aa2e7729eeee956fad))


### Bug Fixes

* **backend:** bound Cover Art Archive concurrency and soften failure cooldown ([#561](https://github.com/prokosna/sola_mpd/issues/561)) ([4ce0688](https://github.com/prokosna/sola_mpd/commit/4ce068894bd800dbf7ca6c078b8c7dd34148eb99))
* **backend:** bound view state blobs and validate config schemaVersion ([#573](https://github.com/prokosna/sola_mpd/issues/573)) ([5f25bd2](https://github.com/prokosna/sola_mpd/commit/5f25bd24be7d5765713ac140438dfef8a9afcad8))
* **backend:** disconnect and evict cached state for removed MPD profiles ([#565](https://github.com/prokosna/sola_mpd/issues/565)) ([5158a58](https://github.com/prokosna/sola_mpd/commit/5158a58ef134622a94252d8e3830c10c503438b8))
* **backend:** trim trailing slashes and bound timeouts on Lainbow requests ([#559](https://github.com/prokosna/sola_mpd/issues/559)) ([07f034e](https://github.com/prokosna/sola_mpd/commit/07f034e1a93aefd8e9213c01a38dedd17a748801))
* **deps:** update transitive dependencies to resolve security advisories ([#576](https://github.com/prokosna/sola_mpd/issues/576)) ([207c200](https://github.com/prokosna/sola_mpd/commit/207c2002843d13a207bf5d43280f9c82126eb74a))
* **desktop:** preserve macOS edit menu shortcuts and enforce single-instance lock ([#560](https://github.com/prokosna/sola_mpd/issues/560)) ([f6d3b47](https://github.com/prokosna/sola_mpd/commit/f6d3b47ccb05f4a44f9d4002c2f10c156e4af926))
* **desktop:** unwrap IPC error prefixes, enforce sola://app host, and deny permissions ([#562](https://github.com/prokosna/sola_mpd/issues/562)) ([26b7bf1](https://github.com/prokosna/sola_mpd/commit/26b7bf1fe0cd0f7a9e88dbaf670051faae6e897f))
* **frontend:** add accessible labels to icon controls and replace redirect history ([#569](https://github.com/prokosna/sola_mpd/issues/569)) ([cb5439a](https://github.com/prokosna/sola_mpd/commit/cb5439afeb8f5c6238f3e90a067716fcc2c1454c))
* **frontend:** clear song table loading state when an MPD fetch fails ([#558](https://github.com/prokosna/sola_mpd/issues/558)) ([72d6a0a](https://github.com/prokosna/sola_mpd/commit/72d6a0a00e3bca1fb49ea69695aa998988b14e21))
* **frontend:** derive similarity search loading state from async settlement ([#551](https://github.com/prokosna/sola_mpd/issues/551)) ([2fca50d](https://github.com/prokosna/sola_mpd/commit/2fca50d50acc3d303f6932270397186af33421e4))
* **frontend:** fix the Available badge spelling on plugin cards ([#550](https://github.com/prokosna/sola_mpd/issues/550)) ([c0b21f8](https://github.com/prokosna/sola_mpd/commit/c0b21f8595f74f526cfcde6aff39a532e3740e35))
* **frontend:** guard action success toasts, refresh outputs on reconnect, and reset search state ([#567](https://github.com/prokosna/sola_mpd/issues/567)) ([762912f](https://github.com/prokosna/sola_mpd/commit/762912f81a5c520326643f0c3a7f005be07e831c))
* **frontend:** prevent native form reloads on Enter in settings and plugin modals ([#554](https://github.com/prokosna/sola_mpd/issues/554)) ([9dc7a73](https://github.com/prokosna/sola_mpd/commit/9dc7a7333e94b69b70edfaaa42071874eacac7fa))
* **frontend:** require re-testing an MPD profile when form inputs change ([#555](https://github.com/prokosna/sola_mpd/issues/555)) ([bf60666](https://github.com/prokosna/sola_mpd/commit/bf606666687940f028b9c4797f2254bf312a2486))
* **frontend:** reset discarded edits in the Raw Data JSON editor ([#556](https://github.com/prokosna/sola_mpd/issues/556)) ([d1dfa19](https://github.com/prokosna/sola_mpd/commit/d1dfa19f6a5c8e925a8f26867047c3be19c88b35))
* **frontend:** scope playlist and folder selection to the active MPD profile ([#557](https://github.com/prokosna/sola_mpd/issues/557)) ([e534e53](https://github.com/prokosna/sola_mpd/commit/e534e538b986ffac736165c9f358c6d9dbcc9c8f))
* **frontend:** wrap config repository load failures in LoadError ([#552](https://github.com/prokosna/sola_mpd/issues/552)) ([1e3b586](https://github.com/prokosna/sola_mpd/commit/1e3b58636fcbdc0d0cac13d623715da28398a2b1))
* **mcp:** avoid retaining evicted Song arrays and stream rows into SQLite ([#568](https://github.com/prokosna/sola_mpd/issues/568)) ([bb347ea](https://github.com/prokosna/sola_mpd/commit/bb347eaa8195a0c77ec7bbcc798ca56b2396c452))
* **mcp:** harden default profile resolution, report app version, and accept tab/CRLF SQL ([#566](https://github.com/prokosna/sola_mpd/issues/566)) ([ca93753](https://github.com/prokosna/sola_mpd/commit/ca937534bbe2bf055af54a14951a073221ab4eba))
* **subsonic:** normalize /rest URLs, inline app version, and isolate transports ([#563](https://github.com/prokosna/sola_mpd/issues/563)) ([d09f7ac](https://github.com/prokosna/sola_mpd/commit/d09f7ac07fd92fddfa1e56faedc0f6f09b59c724))

## [4.19.0](https://github.com/prokosna/sola_mpd/compare/v4.18.0...v4.19.0) (2026-12-25)


### Features

* add radio stations ([#527](https://github.com/prokosna/sola_mpd/issues/527)) ([b2c6ac9](https://github.com/prokosna/sola_mpd/commit/b2c6ac9662fe90ce83c958ee0900773e6bcca8cd))
* add server-side workspace settings ([#536](https://github.com/prokosna/sola_mpd/issues/536)) ([891ea91](https://github.com/prokosna/sola_mpd/commit/891ea914db028dad6af8e5334a6da935de5bc1ea))
* **backend:** add MCP tools for radio stations ([#540](https://github.com/prokosna/sola_mpd/issues/540)) ([35ee4b1](https://github.com/prokosna/sola_mpd/commit/35ee4b15f545f970ce5e100c7ed606beb775eaec))
* fetch missing cover art from the web when enabled ([#543](https://github.com/prokosna/sola_mpd/issues/543)) ([7a19b20](https://github.com/prokosna/sola_mpd/commit/7a19b20f47593e8b93d4351511acc2fa2cdd3b05))
* name radio rows queued from a station's playlist URL ([#537](https://github.com/prokosna/sola_mpd/issues/537)) ([2c76112](https://github.com/prokosna/sola_mpd/commit/2c76112fe8187a4b5f8ee5f7396d527aebc56341))
* show internet streams with their station name and live title ([#526](https://github.com/prokosna/sola_mpd/issues/526)) ([da57e1a](https://github.com/prokosna/sola_mpd/commit/da57e1a2245fdaa22c4dc8113ba2ab5918ce448a))
* show the playing song's cover art ([#529](https://github.com/prokosna/sola_mpd/issues/529)) ([a76b34d](https://github.com/prokosna/sola_mpd/commit/a76b34dbde211085b0257c94e9045820139a8b23))


### Bug Fixes

* **backend:** skip invalid stored radio stations when loading them ([#539](https://github.com/prokosna/sola_mpd/issues/539)) ([b81d059](https://github.com/prokosna/sola_mpd/commit/b81d059a3bcc18d6d062f6d163ac5f641fc6382c))
* **deps:** update engine.io and ws to fix denial-of-service vulnerabilities ([#546](https://github.com/prokosna/sola_mpd/issues/546)) ([d2a3b2e](https://github.com/prokosna/sola_mpd/commit/d2a3b2e72c954e9db5feb06640538baa28ab6f0d))
* **frontend:** keep the song table from scrolling while a column is resized ([#531](https://github.com/prokosna/sola_mpd/issues/531)) ([5866848](https://github.com/prokosna/sola_mpd/commit/58668480641456ca003a24ffc8651a9618f6c20c))
* **frontend:** show a stream's name in full-width song tables ([#535](https://github.com/prokosna/sola_mpd/issues/535)) ([c124f0d](https://github.com/prokosna/sola_mpd/commit/c124f0d35de0199b3badd53a8d622b28b1d9209e))
* queue a radio station as exactly one entry ([#532](https://github.com/prokosna/sola_mpd/issues/532)) ([20cfadc](https://github.com/prokosna/sola_mpd/commit/20cfadc101b7a0ac63683a20f02c20231e576b4f))

## [4.18.0](https://github.com/prokosna/sola_mpd/compare/v4.17.0...v4.18.0) (2026-12-23)


### Features

* **frontend:** show the app version in a Settings About tab ([#523](https://github.com/prokosna/sola_mpd/issues/523)) ([706a024](https://github.com/prokosna/sola_mpd/commit/706a02401922d65b6232a004b347f95fd0c944d6))

## [4.17.0](https://github.com/prokosna/sola_mpd/compare/v4.16.0...v4.17.0) (2026-12-21)


### Features

* **frontend:** add an exclude control to the global filter ([#520](https://github.com/prokosna/sola_mpd/issues/520)) ([894894b](https://github.com/prokosna/sola_mpd/commit/894894b51fb4e489e4ac4d1808924f5ce5f68e4e))
* **frontend:** show filtered song count while the global filter applies ([#519](https://github.com/prokosna/sola_mpd/issues/519)) ([8837d6a](https://github.com/prokosna/sola_mpd/commit/8837d6a3515277f68c379b8a43dc93e7c7575d57))

## [4.16.0](https://github.com/prokosna/sola_mpd/compare/v4.15.2...v4.16.0) (2026-12-21)


### Features

* **frontend:** facet Recently Added panels and fix its song order ([#515](https://github.com/prokosna/sola_mpd/issues/515)) ([1f05784](https://github.com/prokosna/sola_mpd/commit/1f057840800006861865c5c70a93625178a2d41b))


### Bug Fixes

* **frontend:** refresh library pages on MPD database change ([#518](https://github.com/prokosna/sola_mpd/issues/518)) ([dbef45c](https://github.com/prokosna/sola_mpd/commit/dbef45c81daf84caece2f2dcba9acdb02fe32880))
* **frontend:** refresh Recently Added on MPD database change ([#516](https://github.com/prokosna/sola_mpd/issues/516)) ([f1b30f1](https://github.com/prokosna/sola_mpd/commit/f1b30f15686fcecbf86294e4ab742b4b97420faa))

## [4.15.2](https://github.com/prokosna/sola_mpd/compare/v4.15.1...v4.15.2) (2026-12-09)


### Bug Fixes

* **frontend:** show one MPD error notification per message while displayed ([#513](https://github.com/prokosna/sola_mpd/issues/513)) ([62aee33](https://github.com/prokosna/sola_mpd/commit/62aee33029ef561e11bef4ac8ea7b79134b73c73))

## [4.15.1](https://github.com/prokosna/sola_mpd/compare/v4.15.0...v4.15.1) (2026-11-30)


### Bug Fixes

* **backend,frontend:** validate request Origin on Socket.IO/MCP and chunk commandBulk ([#500](https://github.com/prokosna/sola_mpd/issues/500)) ([f68f23c](https://github.com/prokosna/sola_mpd/commit/f68f23c448f09f49ee60f976466d6f57bcd5a710))
* **backend:** emit null for unset MCP status/stats fields and evict song cache on DB updates ([#499](https://github.com/prokosna/sola_mpd/issues/499)) ([9a52683](https://github.com/prokosna/sola_mpd/commit/9a52683cfdbf7c4ef1426c6e83d9a9483528a502))
* **frontend:** allow selecting folders with subfolders in File Explore ([#502](https://github.com/prokosna/sola_mpd/issues/502)) ([7de0e8e](https://github.com/prokosna/sola_mpd/commit/7de0e8e02b77992cba233209ac94759a864cebca))
* **frontend:** apply locale comparator, compact artist fallback, and resize guard in SongTable ([#505](https://github.com/prokosna/sola_mpd/issues/505)) ([9faeb1c](https://github.com/prokosna/sola_mpd/commit/9faeb1cf797dfd12733bedffa4420ca1989ebfde))
* **frontend:** normalize Global Filter tokens so accented text matches ([#501](https://github.com/prokosna/sola_mpd/issues/501)) ([e4e23f2](https://github.com/prokosna/sola_mpd/commit/e4e23f2086fd55ab48ad1a9beea5655bdf1dc286))
* **frontend:** preserve unfiltered songs on playlist edits and queue reorder ([#495](https://github.com/prokosna/sola_mpd/issues/495)) ([68cb19a](https://github.com/prokosna/sola_mpd/commit/68cb19a6140196786c7e9c4e11623a9c6b5c9cf7))
* **frontend:** select valid operator on Search tag change and fix numeric equality filter ([#504](https://github.com/prokosna/sola_mpd/issues/504)) ([439a97c](https://github.com/prokosna/sola_mpd/commit/439a97c26e8e524ed0009e2f627a81a0e4f07f3c))
* **frontend:** wait for MPD stats before choosing All Songs and Recently Added loaders ([#503](https://github.com/prokosna/sola_mpd/issues/503)) ([68d2131](https://github.com/prokosna/sola_mpd/commit/68d213161fba17954546388a14cb77a14cfeb225))
* **mcp:** reuse cached library index across calls and scope by profile ([#496](https://github.com/prokosna/sola_mpd/issues/496)) ([ae8f5e7](https://github.com/prokosna/sola_mpd/commit/ae8f5e7f691f400ace4493a60ad18afa7adda2ad))
* **shared,backend:** escape backslashes and reject newlines in MPD arguments ([#498](https://github.com/prokosna/sola_mpd/issues/498)) ([127f318](https://github.com/prokosna/sola_mpd/commit/127f3182fbb30c92a8d1901e15572d7d463361d0))
* **shared,mcp:** preserve string filter values and fix uri_starts_with ([#497](https://github.com/prokosna/sola_mpd/issues/497)) ([d69de9a](https://github.com/prokosna/sola_mpd/commit/d69de9a04a76168a40bc8e5ab6977d98da5c9bfb))
* **subsonic:** align empty-tag song matching between find and diffSongs ([#506](https://github.com/prokosna/sola_mpd/issues/506)) ([af10f9a](https://github.com/prokosna/sola_mpd/commit/af10f9ac0780b670243faee0427932445267960e))
* **subsonic:** resolve target songs before delete and skip rebuild on unfound songs ([#510](https://github.com/prokosna/sola_mpd/issues/510)) ([f2bdc37](https://github.com/prokosna/sola_mpd/commit/f2bdc37baa3c7433f17178cf1a28a3b3c4f776ce))

## [4.15.0](https://github.com/prokosna/sola_mpd/compare/v4.14.2...v4.15.0) (2026-11-29)


### Features

* **frontend:** notify MPD command and load failures ([#465](https://github.com/prokosna/sola_mpd/issues/465)) ([0439307](https://github.com/prokosna/sola_mpd/commit/0439307590b836d64ee3b48274c6c8733c354ea1))


### Bug Fixes

* **backend:** drop the subscription entry before awaiting unsubscribe ([#468](https://github.com/prokosna/sola_mpd/issues/468)) ([a8ad3c0](https://github.com/prokosna/sola_mpd/commit/a8ad3c04591c9c3f7f46847d16f0c7cd0a351c8d))
* **backend:** return empty advanced search results and always remove the temp playlist ([#469](https://github.com/prokosna/sola_mpd/issues/469)) ([b4635df](https://github.com/prokosna/sola_mpd/commit/b4635dfdeb6898f1661d0c2e54a6693251bdf743))
* **backend:** serve the SPA fallback from a root so dot-directory installs work ([#491](https://github.com/prokosna/sola_mpd/issues/491)) ([d2ee9e8](https://github.com/prokosna/sola_mpd/commit/d2ee9e844b91603bcfda844adeb9f7b0557e7de4))
* **backend:** validate Socket.IO payload and ack from untrusted clients ([#467](https://github.com/prokosna/sola_mpd/issues/467)) ([b0013b8](https://github.com/prokosna/sola_mpd/commit/b0013b87b90a74e384112c86109862e48980f28e))
* **desktop:** sweep expired view state blobs at startup ([#472](https://github.com/prokosna/sola_mpd/issues/472)) ([f43254d](https://github.com/prokosna/sola_mpd/commit/f43254d44a5d6c9cb9a40bd548b06c281c1cc0ad))
* **frontend:** identify the current MPD profile by name ([#476](https://github.com/prokosna/sola_mpd/issues/476)) ([ba29e2f](https://github.com/prokosna/sola_mpd/commit/ba29e2fd99fab123f2b375d9cebb575e9bbd9362))
* **frontend:** ignore stale ?vs= token resolutions ([#470](https://github.com/prokosna/sola_mpd/issues/470)) ([d414783](https://github.com/prokosna/sola_mpd/commit/d414783d8e28a6361d4c9e6809559c7a8e5a2e89))
* **frontend:** keep saved searches intact when saving a search fails ([#477](https://github.com/prokosna/sola_mpd/issues/477)) ([87efa13](https://github.com/prokosna/sola_mpd/commit/87efa1332a250f99f55c1879d8d35ed67278eb81))
* **frontend:** keep the similarity search spinner inside its modal ([#482](https://github.com/prokosna/sola_mpd/issues/482)) ([a24e6db](https://github.com/prokosna/sola_mpd/commit/a24e6db4e6e91d23b14abf109ebd4e999cffc614))
* **frontend:** log failed config refreshes instead of leaving them unhandled ([#478](https://github.com/prokosna/sola_mpd/issues/478)) ([9b29b81](https://github.com/prokosna/sola_mpd/commit/9b29b819fb659a40066548d3843622081e022319))
* **frontend:** make plugin callback channel ids match the desktop preload allowlist ([#487](https://github.com/prokosna/sola_mpd/issues/487)) ([795d5dc](https://github.com/prokosna/sola_mpd/commit/795d5dc2f2079b1908de1e1083b78fd1abf7dae1))
* **frontend:** release plugin execute listener on unsubscribe and disconnect ([#483](https://github.com/prokosna/sola_mpd/issues/483)) ([1d091ef](https://github.com/prokosna/sola_mpd/commit/1d091ef6cf7c003c93d1f7ff3390a63c56ebbce8))
* **frontend:** report Scan Library / Retry Failed outcomes ([#475](https://github.com/prokosna/sola_mpd/issues/475)) ([0001fb7](https://github.com/prokosna/sola_mpd/commit/0001fb7d320888daf808c72e8b9167dc103a4399))
* **frontend:** skip success feedback when a save fails ([#479](https://github.com/prokosna/sola_mpd/issues/479)) ([e3d87b9](https://github.com/prokosna/sola_mpd/commit/e3d87b91e3b7efaa0c234359d49220338ea9a07f))
* **frontend:** store the Advanced Search query limit as an integer ([#480](https://github.com/prokosna/sola_mpd/issues/480)) ([3bd69f2](https://github.com/prokosna/sola_mpd/commit/3bd69f2ea5940f1eaa9f8a6de7252f8c6fb789c3))
* **mcp:** bind boolean SQL params and keep duplicate result columns ([#474](https://github.com/prokosna/sola_mpd/issues/474)) ([641620f](https://github.com/prokosna/sola_mpd/commit/641620f6d7ccab2537a588ad64eb7c10d164fc64))
* **messaging:** reject the caller when a Socket.IO handler fails ([#456](https://github.com/prokosna/sola_mpd/issues/456)) ([342b05e](https://github.com/prokosna/sola_mpd/commit/342b05ee2e529eb62e41b1bbb46e91ffe192fce1))
* **subsonic:** treat missing tags as empty when diffing playlists ([#473](https://github.com/prokosna/sola_mpd/issues/473)) ([2912c45](https://github.com/prokosna/sola_mpd/commit/2912c459519ddeb1d04210bb1e9afd4471a4b009))

## [4.14.2](https://github.com/prokosna/sola_mpd/compare/v4.14.1...v4.14.2) (2026-11-20)


### Bug Fixes

* **backend:** fix MPD event amplification, listAllSongs cache race, and missing Last-Modified parsing ([#425](https://github.com/prokosna/sola_mpd/issues/425)) ([55adfab](https://github.com/prokosna/sola_mpd/commit/55adfab8109015e7fc9b981bf8ed34a944cb0841))
* **backend:** prevent data loss and prototype lookup in file repositories ([#424](https://github.com/prokosna/sola_mpd/issues/424)) ([6bf26c9](https://github.com/prokosna/sola_mpd/commit/6bf26c92a38940f12c10b57a348b472a0533b598))
* **desktop:** harden sola:// protocol, window bounds, preload off(), and plugin execute IPC ([#430](https://github.com/prokosna/sola_mpd/issues/430)) ([872a91b](https://github.com/prokosna/sola_mpd/commit/872a91b43173b5a3784287fb189706b1bf95b50a))
* **docker:** use the pnpm version from packageManager ([#443](https://github.com/prokosna/sola_mpd/issues/443)) ([b136e4b](https://github.com/prokosna/sola_mpd/commit/b136e4b1bc5fe7bbc2666debc7ebc14f9d3618fb))
* **frontend:** fix progressive loader retry/profile races and async lifecycle bugs ([#427](https://github.com/prokosna/sola_mpd/issues/427)) ([302d098](https://github.com/prokosna/sola_mpd/commit/302d098bd128b4437a76d23aefe90fe5b127e90c))
* **select_list:** show a selection restored from the URL after reload ([#442](https://github.com/prokosna/sola_mpd/issues/442)) ([9296417](https://github.com/prokosna/sola_mpd/commit/929641743724561ae68e40d7860045dc9be96b80))
* **shared:** guard missing song metadata tags and add comparator tests ([#426](https://github.com/prokosna/sola_mpd/issues/426)) ([74fc3b1](https://github.com/prokosna/sola_mpd/commit/74fc3b1ea0391f4cad0e26b3d39e9717477d2c28))
* **subsonic:** validate parameters, check HTTP/API errors, and add request timeouts ([#429](https://github.com/prokosna/sola_mpd/issues/429)) ([81e2b35](https://github.com/prokosna/sola_mpd/commit/81e2b358dbdd3a0f93d7a06a26cfa2a6648fb431))


### Performance Improvements

* **frontend:** eliminate O(N^2) loops, full-table selection scans, and resize listener churn ([#428](https://github.com/prokosna/sola_mpd/issues/428)) ([f0434f0](https://github.com/prokosna/sola_mpd/commit/f0434f0a8a5dafea7fcdb370f97b6090fc5511c6))

## [4.14.1](https://github.com/prokosna/sola_mpd/compare/v4.14.0...v4.14.1) (2026-10-28)


### Bug Fixes

* **song_table:** stop double-clicking a row from selecting its text ([#421](https://github.com/prokosna/sola_mpd/issues/421)) ([8e46e10](https://github.com/prokosna/sola_mpd/commit/8e46e10c3254d3e9cf9789f44493cd05dcf36c55))

## [4.14.0](https://github.com/prokosna/sola_mpd/compare/v4.13.1...v4.14.0) (2026-10-28)


### Features

* **frontend:** song table and list UI polish ([#418](https://github.com/prokosna/sola_mpd/issues/418)) ([16cca4a](https://github.com/prokosna/sola_mpd/commit/16cca4a1ae6f8801efd0bb440fd8f5522d131d50))
* **song_table:** copy selected songs to the clipboard as TSV ([#417](https://github.com/prokosna/sola_mpd/issues/417)) ([5a63d38](https://github.com/prokosna/sola_mpd/commit/5a63d380d1ddf26c4be58d864a51f5448729862c))


### Bug Fixes

* **global_filter:** match pasted song table rows ([#419](https://github.com/prokosna/sola_mpd/issues/419)) ([a907188](https://github.com/prokosna/sola_mpd/commit/a907188b2a685c0976143bcc060d09aafe777b97))

## [4.13.1](https://github.com/prokosna/sola_mpd/compare/v4.13.0...v4.13.1) (2026-10-27)


### Bug Fixes

* **backend:** bound MPD command waits so dead connections are replaced ([#415](https://github.com/prokosna/sola_mpd/issues/415)) ([e6ede1c](https://github.com/prokosna/sola_mpd/commit/e6ede1c4426d45dedcf49d76fca9f0bf0602fcb8))

## [4.13.0](https://github.com/prokosna/sola_mpd/compare/v4.12.2...v4.13.0) (2026-10-26)


### Features

* **advanced_search:** reliable Text-to-Music and similarity search with Lainbow ([#411](https://github.com/prokosna/sola_mpd/issues/411)) ([b9c6419](https://github.com/prokosna/sola_mpd/commit/b9c6419eb03d42e04c74a66d2322f3cdced61848))

## [4.12.2](https://github.com/prokosna/sola_mpd/compare/v4.12.1...v4.12.2) (2026-10-25)


### Bug Fixes

* **desktop:** set a path-safe Linux executable name for AppImage builds ([#412](https://github.com/prokosna/sola_mpd/issues/412)) ([ec107d4](https://github.com/prokosna/sola_mpd/commit/ec107d4edc026b3b7cad55b39aef1c793ee5cdb0))

## [4.12.1](https://github.com/prokosna/sola_mpd/compare/v4.12.0...v4.12.1) (2026-10-23)


### Bug Fixes

* **deps:** patch dependency vulnerabilities ([#409](https://github.com/prokosna/sola_mpd/issues/409)) ([fd0863a](https://github.com/prokosna/sola_mpd/commit/fd0863a6b59d4b16f12b965a3be092fa59badd4f))

## [4.12.0](https://github.com/prokosna/sola_mpd/compare/v4.11.0...v4.12.0) (2026-10-18)


### Features

* **backend:** MCP playlist write tools ([#404](https://github.com/prokosna/sola_mpd/issues/404)) ([3c383da](https://github.com/prokosna/sola_mpd/commit/3c383dab860fc69ba573aa51078c184d0b8dbabc))
* **frontend:** event-driven player state ([#403](https://github.com/prokosna/sola_mpd/issues/403)) ([efb6bc1](https://github.com/prokosna/sola_mpd/commit/efb6bc19ee04b67533b7189323ef3247fdce077b))
* load stored playlists with MPD load in MCP playlist_load ([#406](https://github.com/prokosna/sola_mpd/issues/406)) ([8bd96c1](https://github.com/prokosna/sola_mpd/commit/8bd96c1d6a151b8d329f961f1df66defc0684a88))


### Bug Fixes

* recover MPD event subscriptions after the MPD connection is lost ([#405](https://github.com/prokosna/sola_mpd/issues/405)) ([131e74b](https://github.com/prokosna/sola_mpd/commit/131e74b94e2ff38acd59c1b82c07f7f766db7d6e))
* start playback when resuming from a stopped player ([#408](https://github.com/prokosna/sola_mpd/issues/408)) ([1930333](https://github.com/prokosna/sola_mpd/commit/1930333bf8b101d17e4f651ff06d304fcc41ef2d))
* sync volume changes made by other MPD clients ([#400](https://github.com/prokosna/sola_mpd/issues/400)) ([f85483e](https://github.com/prokosna/sola_mpd/commit/f85483eea628f026fa2fffa5a4de95708f3ee46e))

## [4.11.0](https://github.com/prokosna/sola_mpd/compare/v4.10.1...v4.11.0) (2026-08-28)


### Features

* add formatted TIME column to song tables and remove zero-padding from duration display ([#398](https://github.com/prokosna/sola_mpd/issues/398)) ([5bdb32d](https://github.com/prokosna/sola_mpd/commit/5bdb32d7d482158ba257a2ce9565a4ee3bd14ebe))

## [4.10.1](https://github.com/prokosna/sola_mpd/compare/v4.10.0...v4.10.1) (2026-08-15)


### Bug Fixes

* **frontend:** remember the last browsing selection per device ([#395](https://github.com/prokosna/sola_mpd/issues/395)) ([3a5d10c](https://github.com/prokosna/sola_mpd/commit/3a5d10c435481fbb76b73228d9c0d9f52e2bb070))

## [4.10.0](https://github.com/prokosna/sola_mpd/compare/v4.9.3...v4.10.0) (2026-08-15)


### Features

* **backend:** migrate MCP to SDK v2 and serve protocol revision 2026-07-28 ([#389](https://github.com/prokosna/sola_mpd/issues/389)) ([3924047](https://github.com/prokosna/sola_mpd/commit/392404731bf29aeccfdd23d14067104dd17baf74))
* **frontend:** sync settings page tabs with the URL ([#387](https://github.com/prokosna/sola_mpd/issues/387)) ([6d38e7f](https://github.com/prokosna/sola_mpd/commit/6d38e7fd189760a99e3f026af5e088488bca760c))
* scope settings and state across workspace, device, and URL layers ([#391](https://github.com/prokosna/sola_mpd/issues/391)) ([cb1e3be](https://github.com/prokosna/sola_mpd/commit/cb1e3be72e9133413a261e39a018c77f0b0d4317))

## [4.9.3](https://github.com/prokosna/sola_mpd/compare/v4.9.2...v4.9.3) (2026-08-01)


### Bug Fixes

* **backend:** ACK one-way socket.io events to prevent client timeouts ([#385](https://github.com/prokosna/sola_mpd/issues/385)) ([a8efaa0](https://github.com/prokosna/sola_mpd/commit/a8efaa073bd868375487503ebb89f9650c6be019))
* **frontend:** prevent MessagingClientSocketIo from hanging on failure ([#383](https://github.com/prokosna/sola_mpd/issues/383)) ([eaf2d6b](https://github.com/prokosna/sola_mpd/commit/eaf2d6bdc85b1fdb2ca5faf6cb9dcb08ea3254d9))
* surface IPC and runtime errors that were previously swallowed ([#386](https://github.com/prokosna/sola_mpd/issues/386)) ([6e82461](https://github.com/prokosna/sola_mpd/commit/6e82461410744e8a8a613259cb6ee4e064515567))

## [4.9.2](https://github.com/prokosna/sola_mpd/compare/v4.9.1...v4.9.2) (2026-05-21)


### Bug Fixes

* **ci:** detect protobuf generated file drift ([#374](https://github.com/prokosna/sola_mpd/issues/374)) ([50094a2](https://github.com/prokosna/sola_mpd/commit/50094a293ed4380eb9235d33c354eaf6cb493de4))

## [4.9.1](https://github.com/prokosna/sola_mpd/compare/v4.9.0...v4.9.1) (2026-05-20)


### Bug Fixes

* **mcp:** robustness fixes to library analytics tools, add distinct_values_seen ([#372](https://github.com/prokosna/sola_mpd/issues/372)) ([1fc62c5](https://github.com/prokosna/sola_mpd/commit/1fc62c56f4788af68f1d3c89d2f83ad4b24fdbd8))

## [4.9.0](https://github.com/prokosna/sola_mpd/compare/v4.8.2...v4.9.0) (2026-05-20)


### Features

* mcp server ([#370](https://github.com/prokosna/sola_mpd/issues/370)) ([6256c12](https://github.com/prokosna/sola_mpd/commit/6256c12b16257a80c96826995f99dd01a90ec117))

## [4.8.2](https://github.com/prokosna/sola_mpd/compare/v4.8.1...v4.8.2) (2026-05-09)


### Features

* display mpd protocol version ([#368](https://github.com/prokosna/sola_mpd/issues/368)) ([68872d7](https://github.com/prokosna/sola_mpd/commit/68872d76a93fb8705d410a9397b84234c90c54b1))

## [4.8.1](https://github.com/prokosna/sola_mpd/compare/v4.8.0...v4.8.1) (2026-05-06)


### Bug Fixes

* ordering in Recently Added ([#366](https://github.com/prokosna/sola_mpd/issues/366)) ([4fa6468](https://github.com/prokosna/sola_mpd/commit/4fa64680ddbfa421ef849ea5d5778b34ba4d709c))

## [4.8.0](https://github.com/prokosna/sola_mpd/compare/v4.7.0...v4.8.0) (2026-05-06)


### Features

* progressive loading in All Songs ([#364](https://github.com/prokosna/sola_mpd/issues/364)) ([66a6c53](https://github.com/prokosna/sola_mpd/commit/66a6c53fc25b8e7a212acfd706afa31aba39d7f2))

## [4.7.0](https://github.com/prokosna/sola_mpd/compare/v4.6.0...v4.7.0) (2026-05-04)


### Features

* add warning indicator on All Songs ([#362](https://github.com/prokosna/sola_mpd/issues/362)) ([eccd5b3](https://github.com/prokosna/sola_mpd/commit/eccd5b3fa098254539ce72bd6748ff38f66b0826))
* faster Recently Added for MPD 0.24+ ([#360](https://github.com/prokosna/sola_mpd/issues/360)) ([30c5719](https://github.com/prokosna/sola_mpd/commit/30c5719fb945264dec50e744f318d1b04325d15c))
* support Added At in Search for MPD 0.24+ ([#363](https://github.com/prokosna/sola_mpd/issues/363)) ([e777957](https://github.com/prokosna/sola_mpd/commit/e7779578150544c43b6154b2821f582b2e7d0b86))

## [4.6.0](https://github.com/prokosna/sola_mpd/compare/v4.5.6...v4.6.0) (2026-05-04)


### Features

* **frontend:** upgrade mantine to v9 ([#357](https://github.com/prokosna/sola_mpd/issues/357)) ([eed1663](https://github.com/prokosna/sola_mpd/commit/eed1663fcde7ad53c5d3c399745c238de142a72d))

## [4.5.6](https://github.com/prokosna/sola_mpd/compare/v4.5.5...v4.5.6) (2026-05-03)


### Bug Fixes

* expand clickable area of seek bar ([#354](https://github.com/prokosna/sola_mpd/issues/354)) ([c15aab0](https://github.com/prokosna/sola_mpd/commit/c15aab0929909f45a456a029eefa8b073f792ae4))

## [4.5.5](https://github.com/prokosna/sola_mpd/compare/v4.5.4...v4.5.5) (2026-05-01)


### Features

* **mpd3:** upgrade mpd3 version to 2.0.0 ([#352](https://github.com/prokosna/sola_mpd/issues/352)) ([cb07604](https://github.com/prokosna/sola_mpd/commit/cb07604c76ed86110cb9e5b48908694a1ddb32c9))

## [4.5.4](https://github.com/prokosna/sola_mpd/compare/v4.5.3...v4.5.4) (2026-04-16)


### Bug Fixes

* update website when new version is released ([#349](https://github.com/prokosna/sola_mpd/issues/349)) ([fe101f2](https://github.com/prokosna/sola_mpd/commit/fe101f2fccb89fb0a9c536322138484269785523))

## [4.5.3](https://github.com/prokosna/sola_mpd/compare/v4.5.2...v4.5.3) (2026-04-16)


### Miscellaneous Chores

* update logo ([#347](https://github.com/prokosna/sola_mpd/issues/347)) ([b3da5e9](https://github.com/prokosna/sola_mpd/commit/b3da5e98ed2d552f742cb499185995d46c25553a))

## [4.5.2](https://github.com/prokosna/sola_mpd/compare/v4.5.1...v4.5.2) (2026-04-14)


### Bug Fixes

* upscale icon file for Mac desktop ([#343](https://github.com/prokosna/sola_mpd/issues/343)) ([f31b8c7](https://github.com/prokosna/sola_mpd/commit/f31b8c7387d8906274744890eb0517f66f169f80))

## [4.5.1](https://github.com/prokosna/sola_mpd/compare/v4.5.0...v4.5.1) (2026-04-14)


### Build System

* release desktop artifacts ([#341](https://github.com/prokosna/sola_mpd/issues/341)) ([7d00928](https://github.com/prokosna/sola_mpd/commit/7d0092802d96e85ce9e39c1009a196d1c89657eb))

## [4.5.0](https://github.com/prokosna/sola_mpd/compare/v4.4.0...v4.5.0) (2026-04-14)


### Features

* add experimental desktop versions ([#339](https://github.com/prokosna/sola_mpd/issues/339)) ([227af3a](https://github.com/prokosna/sola_mpd/commit/227af3ad2bdf6ca46d7e2bb39886ebfcd447e16c))


### Bug Fixes

* not clean shared package to enable dev mode ([b0b4df8](https://github.com/prokosna/sola_mpd/commit/b0b4df8d085432154c24a90637e6c4725dafffc3))
* subsonic Dockerfile ([#336](https://github.com/prokosna/sola_mpd/issues/336)) ([d7a37dc](https://github.com/prokosna/sola_mpd/commit/d7a37dc393ac0ec116330c47e410b8210af57197))

## [4.4.0](https://github.com/prokosna/sola_mpd/compare/v4.3.0...v4.4.0) (2026-03-09)


### Features

* support MPD password ([#328](https://github.com/prokosna/sola_mpd/issues/328)) ([1b5f4ff](https://github.com/prokosna/sola_mpd/commit/1b5f4fff9d68832b99e771b71989c5fc23652954))

## [4.3.0](https://github.com/prokosna/sola_mpd/compare/v4.2.13...v4.3.0) (2026-02-19)


### Features

* highlight and increase width when moving separator ([#325](https://github.com/prokosna/sola_mpd/issues/325)) ([7b35219](https://github.com/prokosna/sola_mpd/commit/7b3521989995ad6815a748c2ef026f01bbe18b5e))


### Bug Fixes

* remove deprecated ag-grid properties ([#323](https://github.com/prokosna/sola_mpd/issues/323)) ([e1d38a4](https://github.com/prokosna/sola_mpd/commit/e1d38a48307de819dfe6aba35c20767d13398bf9))

## [4.2.13](https://github.com/prokosna/sola_mpd/compare/v4.2.12...v4.2.13) (2026-02-11)


### Bug Fixes

* pnpm fmt command ([#321](https://github.com/prokosna/sola_mpd/issues/321)) ([5cfe8f3](https://github.com/prokosna/sola_mpd/commit/5cfe8f35da987bc1e7773760f530092d065bdf8e))
* Revert "chore: upgrade react-resizable-panels to v4 ([#318](https://github.com/prokosna/sola_mpd/issues/318))" ([#319](https://github.com/prokosna/sola_mpd/issues/319)) ([d90520f](https://github.com/prokosna/sola_mpd/commit/d90520f6142ef5bdc9233bf923b21e5b0f0dbfbe))

## [4.2.12](https://github.com/prokosna/sola_mpd/compare/v4.2.11...v4.2.12) (2026-02-11)


### Bug Fixes

* handle undefined track and disc ([#314](https://github.com/prokosna/sola_mpd/issues/314)) ([794955b](https://github.com/prokosna/sola_mpd/commit/794955bfc0aeb408bd95c313786c7d55f5271603))

## [4.2.11](https://github.com/prokosna/sola_mpd/compare/v4.2.10...v4.2.11) (2026-02-11)


### Bug Fixes

* release-please-config ([#311](https://github.com/prokosna/sola_mpd/issues/311)) ([47c3656](https://github.com/prokosna/sola_mpd/commit/47c36564f16de8b341fec31f5895daedc44695fa))

## [4.2.10] - 2026-02-10

### Fixed
- Fixed node version discrepancy between docker and pnpm

## [4.2.9] - 2025-12-17

### Changed
- Updated npm packages

## [4.2.8] - 2025-12-17

### Changed
- Use pnpm instead of npm

## [4.2.7] - 2025-12-15

### Fixed
- Context menu is not positioned correctly on Similarity Search Modal

## [4.2.6] - 2025-12-15

### Added
- Ability to switch profile even if error occurs

## [4.2.5] - 2025-12-15

### Changed
- Containers are set to unless-stopped

## [4.2.4] - 2025-11-04

### Fixed
- Fixed MPD client to handle reconnection

## [4.2.3] - 2025-09-13

### Changed
- Updated npm packages

## [4.2.2] - 2025-09-13

### Changed
- Clear all songs cache when update is executed

## [4.2.1] - 2025-09-13

### Fixed
- Fixed Subsonic plugin to handle empty search query

## [4.2.0] - 2025-09-13

### Added
- Integration with lainbow to unlock similarity search and text-to-music search

## [4.1.10] - 2025-08-18

### Added
- Added release.yml

## [4.1.9] - 2025-08-17

### Fixed
- Fixed logo overlapping issue

## [4.1.8] - 2025-08-17

### Fixed
- Fixed global filter issue on normalization

## [4.1.7] - 2025-08-17

### Changed
- Upgraded connect/buf to v2

## [4.1.6] - 2025-08-17

### Fixed
- Wrong scroll area in FileExplore

### Changed
- Improved FileExplore performance by virtuoso

## [4.1.5] - 2025-08-17

### Fixed
- Fixed wrong z-index of panel handles

## [4.1.4] - 2025-08-17

### Changed
- Upgraded React to 19

## [4.1.3] - 2025-08-16

### Changed
- Upgrade express, ag-grid, vite, jotai-effect, etc to latest versions

## [4.1.2] - 2025-08-16

### Changed
- Upgrade biome to v2

## [4.1.1] - 2025-08-16

### Changed
- Updated npm packages (minor versions)

## [4.1.0] - 2025-08-16

### Changed
- Replaced allotment with react-resizable-panels

### Added
- Added feature to persist layout states in browser storage

### Removed
- Removed feature to persist layout states on the server

## [4.0.1] - 2025-08-16

### Fixed
- Fixed GitHub Actions workflow

## [4.0.0] - 2025-08-16

### Changed
- Replace Chakra UI v2 with Mantine
- Design update according to Mantine

## [3.2.5] - 2025-08-07

### Changed
- Rename Astiga plugin to Subsonic with token authentication

## [3.2.4] - 2025-05-15

### Changed
- Updated mpd3 to 0.1.3

## [3.2.3] - 2025-05-04

### Changed
- Updated mpd3 to 0.1.2
- Changed placeholder of host to localhost

## [3.2.2] - 2025-05-04

### Changed
- Updated mpd3 to 0.1.0

## [3.2.1] - 2025-05-03

### Fixed
- npm audit fix

## [3.2.0] - 2025-05-03

### Changed
- Replaced mpd2 with https://github.com/prokosna/mpd.js for Web Streams API and multi connections

### Added
- Cache for all songs on a server

## [3.1.5] - 2025-05-03

### Fixed
- Better MPD event listener singleton handling

## [3.1.4] - 2025-05-02

### Fixed
- Better MPD client singleton handling

## [3.1.3] - 2025-03-30

### Fixed
- Explicitly added build-base and python3 for node-gyp to fix https://github.com/prokosna/sola_mpd/issues/228

## [3.1.2] - 2025-01-19

### Changed
- Changed auto scroll position from middle to top

## [3.1.1] - 2025-01-18

### Added
- Implemented auto scroll to the current playing song in PlayQueue

### Changed
- Refresh PlayQueue when clicking on the link even without a page transition

## [3.1.0] - 2025-01-18

### Changed
- Recently Added page now has the same functionality as Browser page

## [3.0.9] - 2025-01-13

### Added
- Supported language-aware sorting. The setting is available in Locale tab in the Settings. The locale is stored in a browser storage.

## [3.0.8] - 2025-01-13

### Changed
- Upgraded react-router to v7 

## [3.0.7] - 2025-01-12

### Changed
- Migrated deployment process to Docker Compose
- Updated README.md with Docker Compose deployment instructions
- Added migration script (migrate_db.sh) for users upgrading from previous versions

## [3.0.6] - 2025-01-12

### Changed
- Upgraded Ag-Grid to v33

## [3.0.5] - 2024-12

### Fixed
- Fixed browser filtering when multiple values are selected

## [3.0.4] - 2024-12

### Changed
- Changed default navigation visibility in compact mode

## [3.0.3] - 2024-12

### Fixed
- Limited player text width in compact mode

## [3.0.0] - 2024-12

### Changed
- Major refactoring of the codebase
- Optimized React rendering
- Improved TypeScript types and interfaces
- Enhanced component organization and structure

## [2.3.x] - 2024

### Added
- Support for track and disc in search queries
- Elapsed time display on player
- Artist and composer display in compact mode
- Support for host network mode
- Date type input for updated_at tag query
- Full-text search functionality
- Metrics functionality

### Changed
- Improved MPD session handling
- Enhanced UI for touch devices
- Optimized responsive layout for small screens
- Implemented compact side navigation

### Fixed
- Various UI and performance improvements
- Multiple bug fixes for sorting and filtering
- Socket.io connection handling for large data

## [2.0.0] - 2024-03

### Changed
- Refactored of the application by migrating from Next.js to Vite + Pure SPA
- Major performance improvements
- Enhanced plugin system with Astiga support

## [1.5.3] - 2024-03

### Added
- Initial stable release with core MPD functionality
