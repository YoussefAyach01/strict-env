import assert from 'node:assert/strict';
import { strictEnv, str, num, bool, url, oneOf, EnvValidationError } from '../src/index.js';

function test(name: string, fn: () => void) {
  try {
    fn();
    console.log(`ok - ${name}`);
  } catch (err) {
    console.error(`FAIL - ${name}`);
    throw err;
  }
}

test('parses valid values of every field type', () => {
  const env = strictEnv(
    {
      NAME: str(),
      PORT: num(),
      DEBUG: bool(),
      DATABASE_URL: url(),
      NODE_ENV: oneOf(['development', 'production', 'test'] as const),
    },
    {
      NAME: 'auth-service',
      PORT: '3000',
      DEBUG: 'true',
      DATABASE_URL: 'postgres://localhost:5432/db',
      NODE_ENV: 'production',
    },
  );

  assert.equal(env.NAME, 'auth-service');
  assert.equal(env.PORT, 3000);
  assert.equal(env.DEBUG, true);
  assert.equal(env.DATABASE_URL, 'postgres://localhost:5432/db');
  assert.equal(env.NODE_ENV, 'production');
});

test('applies defaults for missing optional vars', () => {
  const env = strictEnv({ PORT: num({ default: 8080 }) }, {});
  assert.equal(env.PORT, 8080);
});

test('collects every missing/invalid var into one error', () => {
  assert.throws(
    () =>
      strictEnv(
        { A: str(), B: num(), C: bool() },
        { B: 'not-a-number', C: 'not-a-boolean' },
      ),
    (err: unknown) => {
      assert.ok(err instanceof EnvValidationError);
      assert.match(err.message, /A: missing/);
      assert.match(err.message, /B: not a number/);
      assert.match(err.message, /C: not a boolean/);
      return true;
    },
  );
});

test('oneOf rejects values outside the allowed set', () => {
  assert.throws(() =>
    strictEnv({ MODE: oneOf(['a', 'b'] as const) }, { MODE: 'c' }),
  );
});

test('url rejects malformed URLs', () => {
  assert.throws(() => strictEnv({ U: url() }, { U: 'not a url' }));
});

console.log('All tests passed.');
