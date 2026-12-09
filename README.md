# WA Link

[![Release](https://img.shields.io/github/v/release/fentonmartin/open-wa-link?style=flat-square&color=111111)](https://github.com/fentonmartin/open-wa-link/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-111111?style=flat-square)](LICENSE)
[![CI](https://github.com/fentonmartin/open-wa-link/actions/workflows/test.yml/badge.svg)](https://github.com/fentonmartin/open-wa-link/actions/workflows/test.yml)
![Node](https://img.shields.io/badge/node-%3E%3D18-339933?style=flat-square&logo=node.js&logoColor=white)
![Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen?style=flat-square)
[![Live](https://img.shields.io/badge/live-lab.fen.my.id%2Fwa--link-111111?style=flat-square)](https://lab.fen.my.id/wa-link)

A simple tool designed for **browser (web) users**: build a WhatsApp link (`wa.me`) with a message that is already filled in, and share it anywhere. No account, no server, no build step.

**Live:** https://lab.fen.my.id/wa-link

![WA Link](docs/screenshot.png)

Part of **open-\***, a collection of free, open source tools by Fenton Martin. Use, modify and share them under the [MIT License](LICENSE).

> Nothing you type leaves your browser. The page makes no network requests while it builds a link.

## Features

- **Saved number.** Enter `0812…` or `+62 812…`; it is stored (normalised to the `62` format) on your device only.
- **Messages with approval.** Keep several named messages, preview each one WhatsApp-style (`*bold*`, `_italic_`, `~strike~`, `` `mono` ``), and tick "I approve this text" before a message can be used. Editing the text revokes the approval.
- **Source tag.** Optionally append `ig`, `tiktok`, `poster`, `bio`, `qr`, `email` or `web` to the message, to see where a chat came from.
- **Build, copy, open.** One click builds the `wa.me` link; copy it or open it in WhatsApp.
- **Export / Import / Hapus Data.** Move everything between devices with a `.json` file, or clear the device.
- **Installable and offline.** A service worker caches the app; the page loads nothing from other origins (CSP `connect-src 'none'`).
- **Bilingual.** Indonesian and English, switched in place, with one URL.
- **Disclaimer on first use.** Shown once per browser, and reachable again from the data section.

## Quick start

No installation is needed to use the tool. To run it locally:

```bash
git clone https://github.com/fentonmartin/open-wa-link.git
cd open-wa-link
npm run serve      # http://localhost:8080
```

Open `http://localhost:8080` (a plain static server; the service worker is skipped on non-HTTPS).

## Development

Plain HTML, CSS and ES modules. No build step, no runtime dependency.

```bash
npm test           # unit tests (node:test), Node 18+
```

## How it works

```
index.html              page markup (Indonesian default, data-en for English)
styles.css              app styles; assets/site.css is the shared chrome
app.js                  UI wiring: gate, messages, approval, backup
link.js                 core logic: numbers, messages, approval, backups (no DOM, no network)
assets/                 shared chrome (site.css) and header controls (site.js, pre.js)
fonts/                  Plus Jakarta Sans + Inter (SIL OFL 1.1, from Fontsource)
sw.js, manifest.webmanifest, icons, avatar.jpg    offline cache and install metadata
test/wa-link.test.mjs   unit tests
```

## Notes

- A local number starting with `0` is converted with country code **62** (Indonesia); change `DEFAULT_COUNTRY_CODE` in `link.js` for another default.
- Numbers starting with `00` are rejected; use the international format without `00`.
- A message is limited to 273 characters (`MESSAGE_MAX` in `link.js`).
- Storage keys: `wa-link:v1` (data), `wa-link:ack:v1` (disclaimer). The theme and language use `fen-theme` and `tools-lang`.

## Contributing

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first; AI coding agents should read [AGENTS.md](AGENTS.md).

## Security

To report a vulnerability, see [SECURITY.md](SECURITY.md). Please do not open a public issue for security problems.

## License

Released under the [MIT License](LICENSE). Copyright (c) 2026 Fenton Martin.
