# Sola MPD

[Sola MPD](https://prokosna.github.io/sola_mpd/) is an MPD client focused on usability with flexible browsing and search. It runs as a web application (Docker) or a desktop application (Experimental: supporting Windows, macOS and Linux).

The primary goal of this client is to help users efficiently find specific songs within large music libraries and freely organize them into a queue and playlists. If you're looking for a table-oriented UI for better music management, this client might be a good fit. However, if you're seeking a player with fancy visual design, this may not be what you're looking for.

This client has the following features:

- [x] Playback control (Play, Resume, Next, and so on)
- [x] Play queue
- [x] Flexible metadata browser (inspired by [GMPC](http://gmpclient.org/))
- [x] MPD Playlist management
- [x] Flexible search
  - `=`, `!=`, `has`, `regular expression`, etc
  - Flexible AND/OR combinations
  - Saved searches (a.k.a Smart Playlist inspired by [MusicBee](https://www.getmusicbee.com/))
- [x] Database file tree
- [x] Quick filtering box (inspired by MusicBee)
- [x] Plugin for integration with other services
- [x] Intuitive song table editing (powered by [AG Grid](https://www.ag-grid.com/))
- [x] Multiple MPD servers
- [x] Internet radio
  - Save your stations on the server, add them to the play queue, and see the live title while playing
- [x] Cover art
  - From your music files and folders. Optionally (off by default), missing covers are fetched from the [Cover Art Archive](https://coverartarchive.org/), by the album IDs in your MusicBrainz tags, or by artist and album name through [MusicBrainz](https://musicbrainz.org/). Turn it on in the shared settings
- [x] Dark theme
- [x] All songs (Simple full-text search)
- [x] Responsive layout for tablets
- [x] Supports touch devices
- [x] Browse recently added artists, albums and composers
- [x] Playlist sync with Subsonic API compatible service (via plugin)
- [x] Advanced search (requires [Lainbow](https://github.com/prokosna/lainbow))
  - Text-to-Music search (MuQ-MuLan)
  - Similarity search (MuQ)
- [x] MCP server (Beta) for LLM-driven library analysis and control
  - Playback and queue control, plus building stored playlists (add songs, save the queue, load into the queue)
  - Radio station management and playback
  - Structured analytics (top artists, decade breakdown, recently-added per artist, etc.)
  - Read-only SQL queries against an in-memory mirror of the library

Feel free to file an issue if you are interested in any of missing capabilities.

**Sola MPD only supports MPD version 0.21 or later.**

Some features may use MPD's API in a suboptimal way (e.g., loading all songs at once). While the client has been tested and works well in my environment (with a library of approximately 85,000 songs), it might consume excessive memory with significantly larger libraries.

## Screenshot gifs

### Intuitive control

![sola_mpd_usage_queue](https://github.com/user-attachments/assets/003e7a98-3918-440c-929a-8c7e601c9100)

### Flexible browsing

![sola_mpd_usage_browser](https://github.com/user-attachments/assets/ed3d16f2-55cc-4b5a-9a55-aa66326fa82a)

### Advanced search

![sola_mpd_usage_search](https://github.com/user-attachments/assets/b1e59b46-1f35-4186-ad90-28b7aa86188a)

### File explore

![sola_mpd_usage_file_explore](https://github.com/user-attachments/assets/c7213d09-a48e-4ebd-a975-30c57b6801dd)

### Light/Dark theme

![sola_mpd_usage_dark](https://github.com/user-attachments/assets/6aefa0ec-4b66-4562-a9c3-9bbdeb1b8dbc)

### Responsive layout for tablet and mobile

![sola_mpd_responsive](https://github.com/user-attachments/assets/04e0eae5-a3ac-46dc-9078-2b247ff1c217)

### Similarity search

![sola_mpd_similarity_search](https://github.com/user-attachments/assets/27ebfff2-a099-4eb9-b78f-37c9d455bd6f)

### Text-to-Music search

![sola_mpd_text_to_music_search](https://github.com/user-attachments/assets/8935c616-806a-45d1-8331-80fd68136a58)

## How to install

### Desktop application (Experimental)

Pre-built desktop applications for Windows, macOS, and Linux are available on the [Releases](https://github.com/prokosna/sola_mpd/releases) page. The desktop application is currently experimental and may have limitations compared to the web application.

1. Download the appropriate installer for your platform from the latest release
1. Install and launch the application
1. In the setup dialog, enter the endpoint of your MPD server

### Web application (Docker)

The web application needs to be deployed on your server in the local network.

It can be the same server as the MPD server or on a different server, as long as it can communicate with the MPD server.

Sola MPD only requires [Docker](https://docs.docker.com/engine/install/) and Docker Compose to be installed on the server.

If you are using the latest version of Docker, the `compose` command is already included. Otherwise, you need to [install it separately](https://docs.docker.com/compose/install/linux/).

1. Ensure a docker process is running on the server

   ```bash
   docker ps
   ```

   If you have any issues, please confirm if you installed Docker correctly.

1. Clone this repository on your server and check out the latest release tag

   ```bash
   git clone https://github.com/prokosna/sola_mpd.git
   cd sola_mpd
   git checkout $(git tag --sort=-v:refname | head -n 1)
   ```

   The `main` branch may contain unreleased changes; running from a release tag is recommended.

1. [Optional] Edit the docker-compose.yaml file if you want to change the port or other configurations

   ```
   $ vi docker-compose.yaml
   ```

1. **For users migrating from `docker/start.sh`:**
   If you were using the previous version with `docker/start.sh`, run the migration script before starting the new version:

   ```bash
   ./docker/migrate_db.sh
   ```

   This will copy your existing database from the old `sola_db` volume to the new one.

1. Start the application

   ```bash
   docker compose up -d
   ```

1. Access to http://[Your Server IP]:3000 (or the port you configured) from your browser

   If Sola MPD sits behind a reverse proxy that rewrites `Host` without setting `X-Forwarded-Host` (for example nginx's default `proxy_pass`), either forward `Host` / `X-Forwarded-Host` or set `SOLA_ALLOWED_ORIGINS` (comma-separated origins such as `https://mpd.example.com`, or `*` to allow any browser origin).

1. In the setup dialog, please enter the endpoint of your mpd server which can be accessed from the Sola MPD server.

   **If you are using bridge mode and MPD is running on the same server, you need to use "host.docker.internal" instead of "localhost".**

## How to update

Stop the running container, fetch the latest release tag and rebuild the container.

```bash
$ cd sola_mpd
$ docker compose down
$ git fetch --tags
$ git checkout $(git tag --sort=-v:refname | head -n 1)
$ docker compose up --build -d
```

Released tags are listed on the [Releases](https://github.com/prokosna/sola_mpd/releases) page. The `main` branch may contain unreleased changes; running from a release tag is recommended.

## Usage tips (operations & shortcut keys)

| Action                      | Description                                                                                                                 |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Double click                | Add the song to the end of the play queue and play that song                                                                |
| Shift + select a song       | Range selection                                                                                                             |
| Ctrl + select a song        | Multiple selection                                                                                                          |
| Ctrl + A                    | Select all visible songs                                                                                                    |
| Space                       | Pause or resume playback                                                                                                    |
| Add (Context menu)          | Add the selected songs to the play queue                                                                                    |
| Replace (Context menu)      | Replace the current play queue with the selected songs                                                                      |
| Edit Columns (Context menu) | Edit the metadata to be used as columns - The order can be changed by directly dragging & dropping the column on the table. |

## Advanced search

Set up [Lainbow](https://github.com/prokosna/lainbow) to add these features:

- Text-to-Music search ([MuQ-MuLan](https://huggingface.co/OpenMuQ/MuQ-MuLan-large))
- Similarity search ([MuQ](https://huggingface.co/OpenMuQ/MuQ-large-msd-iter))

Lainbow runs next to Sola MPD with Docker Compose; its README covers the setup.
Point Lainbow at the same music folder as MPD's `music_directory`, because songs are matched by their path relative to it.

Lainbow must analyze every song once before search works. Rough time for 100,000 songs:

- **GPU**: about 1.5 days (NVIDIA RTX 5070 Ti). Needs an NVIDIA GPU with 12 GB+ VRAM.
- **CPU only**: about 6 weeks (AMD Ryzen AI 9 HX 370). Needs about 10 GB of free RAM.

Then open **Settings > Shared > Advanced search**, enter your Lainbow endpoint URL (for example `http://localhost:8000` or `http://lainbow:8000` in Docker Compose), and click **Save**. This applies at runtime on both Web/Docker and Desktop without rebuilding.

If you deploy with Docker Compose, `LAINBOW_ENDPOINT` under `services.app.build.args` in [docker-compose.yaml](docker-compose.yaml) remains supported as an initial default before an endpoint is saved in Settings:

```yaml
services:
  app:
    build:
      args:
        LAINBOW_ENDPOINT: "http://your.lainbow.endpoint:port/"
```

Once connected, Advanced Search appears in the sidebar, and Lainbow stats and maintenance actions appear in **Settings > This Device**.
Lainbow scans the library every hour and analyzes new songs on its own. In **Settings > This Device > Advanced Search**, Scan Library starts a scan right away and Retry Failed analyzes songs whose analysis failed again.

<img width="734" height="323" alt="2025-09-13 173633" src="https://github.com/user-attachments/assets/f2d623bb-de82-4b44-96af-1b8fa19ff1a7" />

Lainbow works on a CPU. The first analysis of a large library is much faster with a GPU, and Lainbow can borrow one from another machine (for example a Windows desktop) just for that.

## MCP server (Beta)

Sola MPD exposes a [Model Context Protocol](https://modelcontextprotocol.io/) server so LLM clients (Claude Code, Claude Desktop, etc.) can browse and analyze your library, drive playback, build playlists, and run read-only SQL queries against an in-memory mirror of all songs. The intent is not to wrap MPD commands one-for-one but to support multi-angle questions such as "which artists have I not added music from in two years?" or "break down my library by decade and format."

The server runs on the same Express process as the web UI (it is not included in the desktop application), listening at `POST /mcp` over the [Streamable HTTP](https://modelcontextprotocol.io/docs/concepts/transports#streamable-http) transport in stateless mode. By default, tools target the workspace's default MPD profile configured in Settings; each tool also accepts an optional `profile` argument to target another configured profile.

Both protocol eras are served from that one endpoint: the `2026-07-28` revision and, for clients that have not adopted it yet, the earlier `2025-11-25` through `2024-10-07` revisions. The era is negotiated per request, so no client-side configuration is needed either way.

### Connecting

Point any MCP client at `http://[Your Server IP]:[Sola MPD port]/mcp` (the same port as the web UI — `3000` by default, see `docker-compose.yaml` if you changed it).

### Available tool categories

| Category            | Tools                                                                                                                                                              |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Status              | `mpd_profiles`, `mpd_status`, `mpd_stats`                                                                                                                          |
| Playback            | `playback_control`, `playback_set_volume`, `playback_set_mode`                                                                                                     |
| Queue               | `queue_get`, `queue_add`, `queue_clear`                                                                                                                            |
| Playlists           | `playlist_list`, `playlist_get`, `playlist_add`, `playlist_save_queue`, `playlist_load`                                                                            |
| Radio stations      | `radio_list`, `radio_add`, `radio_update`, `radio_remove`, `radio_move`, `radio_enqueue`, `radio_play`                                                             |
| Library search      | `library_list_tag_values`, `library_search`                                                                                                                        |
| Library analytics   | `library_top_by_tag`, `library_breakdown`, `library_format_distribution`, `library_decade_breakdown`, `library_recently_added_by_artist`, `library_artist_summary` |
| Free-form analytics | `library_query_sql`, `library_index_stats`                                                                                                                         |

`library_query_sql` accepts a single `SELECT` / `WITH` / `EXPLAIN` statement and runs it against an in-memory SQLite mirror of `MPD.listallinfo`. The schema is embedded in the tool description so the LLM can construct queries directly. The mirror is rebuilt only when MPD's database changes, so analytical queries are fast even on large libraries.

## Plugin

Sola MPD has a plugin system to integrate with other services.

For example, I have a use case to synchronize MPD songs with a playlist in an application compatible with [Subsonic API](https://www.subsonic.org/pages/api.jsp) and have developed the Subsonic plugin.

To use the Subsonic plugin:

1. Uncomment the Subsonic plugin in `docker-compose.yaml`

1. Run the plugin container with Sola MPD

   ```
   $ docker compose up --build -d
   ```

1. On the Plugin page in Sola MPD, enter the plugin endpoint (in this case `[Your Server IP]:3001`) and configure the plugin following a dialog (set `Url` to your Subsonic server URL, for example `http://[Your Subsonic IP]:4533`; `/rest` is appended automatically if omitted).

1. When the plugin is available, you will see `Sync with Subsonic` in the right-click context menu and you can create a playlist with selected songs on Sola MPD as long as the exact same songs are available on Subsonic as well.

This plugin is quite specific to my use case, but you can use this as a reference to develop a custom plugin for your use case.

## For developers

### Setup a development environment

Sola MPD is written in TypeScript with React, Vite, Protocol Buffers, Jotai, etc.

```
# 1. Install dependencies, set up a husky hook for format/lint
$ pnpm install

# 2. Build the shared package first
$ pnpm --filter @sola_mpd/shared build

# 3. Run dev servers
$ pnpm dev
```
