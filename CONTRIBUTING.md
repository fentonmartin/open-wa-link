# Contributing

Thank you for helping improve this project. Contributions of all sizes are welcome: bug reports, documentation, tests, and code.

## Ground rules

- **English only** in code, comments, docs, and UI text.
- **No runtime dependencies.** The project is plain HTML, CSS, and ES modules. Do not add a build step or a package for something the platform already does.
- **No network calls** from the tool itself, and no analytics or tracking.
- **Keep logic out of the DOM.** Put behaviour in the core module and keep `app.js` as thin wiring.
- **Tests must pass** before you open a pull request.

## Getting started

```
git clone https://github.com/fentonmartin/open-wa-link.git
cd open-wa-link
npm test
npm run serve   # then open http://localhost:8080
```

## Workflow

1. Open an issue first for larger changes, so the approach can be agreed.
2. Create a branch from `master`.
3. Make the change and add or update tests.
4. Run `npm test`.
5. Open a pull request. Describe what changed and why.

## Commit messages

Use short, imperative English messages, for example `fix: handle empty input` or `docs: clarify country code`. Prefixes used so far: `feat`, `fix`, `docs`, `test`, `chore`.

## Reporting security issues

Do not open a public issue for a security problem. See [SECURITY.md](SECURITY.md).

## License

By contributing, you agree that your contribution is licensed under the MIT License.
