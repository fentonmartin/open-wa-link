# WA Link

[![License: MIT](https://img.shields.io/badge/License-MIT-111111.svg)](LICENSE)
[![CI](https://github.com/fentonmartin/open-wa-link/actions/workflows/test.yml/badge.svg)](https://github.com/fentonmartin/open-wa-link/actions/workflows/test.yml)
![Node](https://img.shields.io/badge/node-%3E%3D18-339933?logo=node.js&logoColor=white)
![Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)
[![Live](https://img.shields.io/badge/live-tools.fen.my.id-111111)](https://tools.fen.my.id/wa-link)

Create a WhatsApp link (`wa.me`) with an optional pre-filled message. Share it anywhere: a bio, a poster, an email, or a chat.

**Live:** https://tools.fen.my.id/wa-link

Part of **open-\*** — a collection of free, open source tools by Fenton Martin. Use, modify, and share them under the [MIT License](LICENSE).

> Nothing you type leaves your browser. The tool makes no network requests while it builds the link.

## Features

- Accepts local (`0812…`) and international (`+62 812…`) phone numbers.
- Optional pre-filled message, with a length limit.
- Copy the link, or open it in WhatsApp directly.
- No account, no tracking, no server.

## Quick start

No installation is needed to use the tool. To run it on your machine:

```bash
git clone https://github.com/fentonmartin/open-wa-link.git
cd open-wa-link
npm run serve
```

Open http://localhost:8080.

## Notes

- A local number that starts with `0` is converted using country code **62** (Indonesia). To use another default, change `DEFAULT_COUNTRY_CODE` in `link.js`.
- Numbers with a `00` prefix are rejected. Use the international format without `00`.
- The message is limited to 273 characters (`MESSAGE_MAX` in `link.js`).

## Development

The project is plain HTML, CSS, and ES modules. There is no build step and no runtime dependency.

```bash
npm test     # run the unit tests (Node 18+)
```

## How it works

```
index.html     page markup
styles.css     styles (light and dark, follows the system setting)
app.js         UI wiring: reads inputs, shows errors, copies and opens the link
link.js        core logic: normalises numbers, validates messages, builds links (no DOM)
test/          unit tests (node:test)
```

## Contributing

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first. AI coding agents should read [AGENTS.md](AGENTS.md).

## Security

To report a vulnerability, see [SECURITY.md](SECURITY.md). Please do not open a public issue for security problems.

## License

Released under the [MIT License](LICENSE). Copyright (c) 2026 Fenton Martin.
