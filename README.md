# strict-env

Validate and type `process.env` in one call. Instead of failing on the first missing variable, it collects every missing or invalid one into a single readable error — so a misconfigured deploy tells you everything wrong at once, not one restart-and-retry at a time.

Zero dependencies. Ships both ESM and CommonJS, with full TypeScript types inferred from the schema.

```bash
npm install github:YoussefAyach01/strict-env
```

## Usage

```ts
import { strictEnv, str, num, bool, url, oneOf } from 'strict-env';

const env = strictEnv({
  PORT: num({ default: 3000 }),
  DATABASE_URL: url(),
  DEBUG: bool({ default: false }),
  NODE_ENV: oneOf(['development', 'production', 'test'] as const),
  API_KEY: str(),
});

// env is fully typed: { PORT: number; DATABASE_URL: string; DEBUG: boolean; NODE_ENV: 'development' | 'production' | 'test'; API_KEY: string }
```

If `DATABASE_URL` and `API_KEY` are both missing:

```
EnvValidationError: Invalid environment variables:
  - DATABASE_URL: missing
  - API_KEY: missing
```

## Field types

| Function                | Type                  | Notes                                                      |
| ----------------------- | --------------------- | ---------------------------------------------------------- |
| `str()`                 | `string`              | passed through as-is                                       |
| `num()`                 | `number`              | parsed with `Number()`, rejects `NaN`                      |
| `bool()`                | `boolean`             | accepts `true/false`, `1/0`, `yes/no` (case-insensitive)   |
| `url()`                 | `string`              | validated with the `URL` constructor, returned as a string |
| `oneOf([...] as const)` | union of the literals | rejects any value not in the list                          |

Every field accepts `{ default: value }` to make it optional.

## Why this exists

Every one of the small backend services built this sprint ([`task-api-hardened`](https://github.com/), [`auth-service`](https://github.com/)) hand-rolled the same 15-line "read `process.env`, apply a default, throw if missing" block in their `config.ts`. This factors that out, with the added benefit of reporting _all_ config problems at once instead of playing whack-a-mole with one `undefined` at a time in production logs.

## Tests

```bash
npm install
npm test
```

## Publishing (maintainer notes)

CI (`.github/workflows/ci.yml`) runs typecheck/lint/test/build on every push and PR. Pushing a `v*` tag additionally publishes to npm, gated on tests passing — this requires an `NPM_TOKEN` repo secret (an npm automation token with publish rights), which wasn't set up in this automated session since it needs an npm account:

```bash
npm version patch   # or minor/major — bumps package.json and creates a git tag
git push --follow-tags
```
