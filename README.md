# Motrix Builtin Plugins

English | [简体中文](./README.zh-CN.md)

**Official plugins for [Motrix](https://motrix.app), bundled or installed on demand.**

---

This repository maintains four plugins. Motrix bundles Filename Template and
URL Resolver; Page Scraper and Media Merge are installed separately. They rename
downloads, resolve page links, and combine separate audio and video files. You can
change their settings or turn them off from the **Plugins** page in Motrix.

This repository contains their source code and the scripts used to build and
release them. Read on for a description of each plugin, or skip to
[Development](#development) if you want to work on the code.

## At a glance

| Plugin | What it does |
|--------|--------------|
| 📝 [Filename Template](#-filename-template) | Gives finished downloads consistent names |
| 🔗 [Page Scraper](#-page-scraper) | Finds the file linked from a download page |
| 🎬 [URL Resolver](#-url-resolver) | Turns supported media page URLs into downloadable file URLs |
| 🎞️ [Media Merge](#media-merge) | Manually combines video and audio into MP4 or MKV; installed separately |

## 📝 Filename Template

*Plugin ID: `motrix.filename-template`*

Uses a safe, composable template to rename each download when it finishes.
The name is changed before the file is placed in your download folder, so you
only see the final name. Templates produce the filename stem; the original
extension is preserved automatically.

The template can contain these placeholders:

| Placeholder | Value |
|-------------|-------|
| `{{title}}` | the original filename without its extension |
| `{{original}}` | the complete original filename |
| `{{ext}}` | the original extension without its leading dot |
| `{{date}}` | the task request date in `YYYY-MM-DD` format |
| `{{time}}` | the task request time in `HH-mm-ss` format |
| `{{id}}` | the download task ID |
| `{{host}}` | the source URL hostname |
| `{{domain}}` | the hostname without a leading `www.` |
| `{{urlPath}}` | the decoded source URL path |
| `{{createdBy}}` | `user`, `protocol`, or `api` |
| `{{meta.key}}` | a scalar value supplied through plugin metadata; nested keys work |

`date` and `time` accept the format tokens `YYYY`, `MM`, `DD`, `HH`, `mm`,
and `ss`. For example, with
`{{date:YYYYMMDD}}-{{domain}}-{{title|slug}}`, `Vacation Photos.zip`
downloaded from `www.example.com` is saved as:

```text
20260721-example.com-vacation-photos.zip
```

Expressions can chain filters with `|`:

| Filter | Effect |
|--------|--------|
| `trim` | removes surrounding whitespace |
| `lower` / `upper` | changes letter case |
| `slug` | produces a lowercase, hyphen-separated name |
| `truncate:N` | keeps at most `N` Unicode characters |
| `replace:"old":"new"` | replaces every occurrence of a string |
| `default:"value"` | supplies a value when the input is empty |
| `pad:N` | pads the value on the left with zeroes |

For example, `{{meta.artist|default:"Unknown"|slug}}` safely uses metadata
provided by another plugin. With the default template, `{{title}}`, files
keep their original names because the extension is appended separately.

**Settings**

| Setting | Default | Description |
|---------|---------|-------------|
| Filename template | `{{title}}` | Template for the filename stem; the extension is preserved |

**Notes**

- Works with HTTP, FTP, and BitTorrent downloads.
- Common compound extensions such as `.tar.gz`, `.user.js`, and `.d.ts` are
  kept intact.
- Unsafe characters (`/ \ < > : " | ? *` and control characters) are
  replaced with `_`. Windows reserved names and trailing spaces or dots are
  normalized. Names are limited to 240 UTF-8 bytes without cutting the
  extension.
- Invalid variables or filters cancel the rename instead of risking a broken
  filename. The internal `motrix.filename-template.preview` command returns
  the output plus validation diagnostics for settings UIs.

**Batch rename in New Task**

In Motrix versions with the **Batch rename** switch, paste at least two
HTTP(S) or FTP links. Enter a complete filename with one counter, including
the extension you want to save. For example, `Track-(01+2).mp3` produces
`Track-01.mp3`, `Track-03.mp3`, and `Track-05.mp3`. Use `(10-)` to count
down from 10 or `(001+)` for three-digit numbering. The default step is one.
Magnet links and invalid lines do not consume numbers.

The private `motrix.filename-template.previewBatch` command takes a rule
and a file count. Motrix assigns the previewed names in link order before
starting the downloads. These names take priority over the global template.

## 🔗 Page Scraper

*Plugin ID: `motrix.scraper-hook`*

> **Not bundled with Motrix.** Page Scraper used to ship as a built-in plugin.
> It now installs on demand, because a page lookup is an optional convenience
> and should never be able to hold up a download. Its `beforeCreate` hook runs
> in the `enrich` band: if the lookup fails or runs long, Motrix drops the
> plugin's contribution and downloads the URL you actually gave it.

Sometimes a "download link" leads to an HTML page that contains the real file
link. Without this plugin, Motrix would save the page as an `.html` file.

When you add an HTTP download, the plugin checks whether the URL leads to an
HTML page. If it does, the plugin looks for the first archive or installer
link on that page. It recognizes `.zip`, `.tar.gz`, `.tgz`, `.rar`, `.7z`,
`.exe`, `.dmg`, `.iso`, and `.pkg` links. If it finds one, Motrix downloads
that file instead.

**Example**

```text
URL you add:      https://example.com/downloads.html
URL Motrix uses:  https://example.com/files/app-2.3.1.dmg
```

**Settings**

| Setting | Default | Description |
|---------|---------|-------------|
| Enabled | on | Whether to scan download pages |
| Max page size | 512 KiB | The largest HTML page the plugin will scan (4 KiB–2 MiB) |

**Notes**

- Direct file links are left alone. The plugin only scans URLs that the server
  identifies as HTML pages.
- If the page cannot be opened or has no supported file link, Motrix keeps the
  original URL.
- **Logs** shows every URL change and why it was made.

## 🎬 URL Resolver

*Plugin ID: `motrix.url-resolver`*

This is the base plugin for site-specific media resolvers. A resolver takes a
media page URL and returns the file URL that Motrix should download.

It comes with one example resolver for **Wikimedia Commons**. Paste a URL such
as `https://commons.wikimedia.org/wiki/File:…`, and Motrix downloads the
original file instead of saving the web page.

Support for other websites comes from separate plugins. Once installed, they
can use the settings below, including your preferred quality. If none of the
installed resolvers supports a URL, Motrix leaves it unchanged.

**Settings**

| Setting | Default | Description |
|---------|---------|-------------|
| Preferred quality | `720p` | The quality (`1080p`, `720p`, or `480p`) requested from a site resolver |

## Media Merge

*Plugin ID: `motrix.media-merge`*

An optional official plugin that combines a video and an audio file without
re-encoding. Choose MP4 or MKV, keep the originals, follow progress, or cancel.
Open its **Operations** tab, or select two completed single-file downloads.
Configure FFmpeg in **Settings → Integration → Media Tools** first.

It is **not bundled with Motrix**. It requires `>=2.0.0-beta.48 <3.0.0`.
Use [Motrix 2.0.0](https://motrix.app/download/) or a compatible newer release.
Beta.48 was the first release with the required declarative plugin operations.
The published SDK 2.2.0 supplies the build-time API and manifest schema;
installing it does not add support to an older host.
Read the [plugin guide](plugins/motrix.media-merge/README.md) for compatibility,
Server file selection, logs, and release prerequisites.

## Using the plugins in Motrix

Filename Template and URL Resolver are installed and enabled with Motrix.
Install optional plugins separately from the plugin directory or a `.moext` file.

1. **Find a plugin:** click **Plugins** in the left sidebar.
2. **Enable or disable it:** use the **Enabled** switch on its card or detail
   page.
3. **Change its settings:** open the plugin, go to **Settings**, make your
   changes, and click **Apply**. **Reset** restores the defaults.
4. **Check its activity:** open **Logs** on the detail page to see recent
   renames, URL changes, and resolver matches.

Motrix automatically gives builtin plugins the permissions they need. The
read-only **Access** tab shows those permissions. Bundled plugins can be
turned off, but they cannot be uninstalled. Separately installed plugins use the
normal installation and removal flow; being maintained here does not bundle them.

---

## Development

The rest of this document is for people working on the plugins.

The plugins released here do not have to wait for a new
Motrix release. Each plugin has its own version and tag. Push that tag, and
GitHub Actions builds, tests, packages, signs, and publishes the plugin.
Motrix can then update it separately from the app.

### Repository layout

| Path | Description |
|------|-------------|
| `plugins/motrix.filename-template/` | Renames finished downloads from a user-defined template |
| `plugins/motrix.scraper-hook/` | Checks HTML download pages for direct file links before Motrix resolves the task |
| `plugins/motrix.url-resolver/` | Shared URL resolver with a Wikimedia Commons example |
| `plugins/motrix.media-merge/` | Optional manual audio/video merge command using FFmpeg |
| `shared/esbuild.base.mjs` | Shared `buildPlugin()` configuration used by every plugin build |
| `scripts/pack.mjs` | Builds a plugin, then writes `dist/artifacts/<id>-<version>.moext` and `<id>-<version>.metadata.json` (`id`, `version`, `file`, `sha256`, and `size`) |
| `scripts/keygen.mjs` | Generates the Ed25519 key pair used during initial signing setup or key rotation |
| `scripts/sign.mjs` | Creates a detached, base64-encoded Ed25519 signature (`<file>.sig`) for a `.moext` file |
| `scripts/verify.mjs` | Verifies a signature with the corresponding public key |
| `scripts/parse-tag.mjs` | Reads a release tag (`motrix.<id>@<version>`) and returns its plugin ID and version |
| `tests/` | Vitest tests for packaging, tag parsing, signing, and verification |
| `.github/workflows/ci.yml` | Runs builds, type checks, and tests for pushes and pull requests |
| `.github/workflows/release.yml` | Checks and publishes a plugin when its release tag is pushed |

Every `plugins/<id>/` directory has the same basic structure:
`motrix-plugin.json` for the manifest, `src/` for the TypeScript source,
`locales/` for translated strings, plus `esbuild.config.mjs` and
`tsconfig.json`.

### Commands

```bash
pnpm install               # Install workspace dependencies
pnpm -r build              # Build dist/plugin.js for all plugins
pnpm -r typecheck          # Type-check all plugins without emitting files
pnpm test                  # Run the Vitest suite
pnpm lint                  # Check lint and formatting rules (Biome)
node scripts/pack.mjs      # Package all plugins into dist/artifacts/*.moext
node scripts/pack.mjs <id> # Package one plugin, such as motrix.url-resolver
```

The packaging script runs the selected plugin's `pnpm build` command first,
so you do not need to run `pnpm -r build` beforehand.

### Releases

Each plugin has its own release tag. The format is
`motrix.<name>@<semver>`, for example `motrix.url-resolver@1.1.0`.

Pushing the tag starts the release workflow. GitHub Actions builds, tests,
packages, and signs the plugin, then creates a GitHub Release containing:

- the `.moext` plugin package
- its detached Ed25519 signature, `.moext.sig`
- a `.metadata.json` file with the package's SHA-256 hash and size

To check a downloaded package with the Motrix plugin-signing public key:

```bash
node scripts/verify.mjs <id>-<version>.moext --pub keys/signing-key.pub.pem
```

For the full release checklist, signing-key rules, and first-time setup, see
[docs/releasing.md](./docs/releasing.md).
