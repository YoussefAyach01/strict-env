export interface FieldOptions<T> {
  default?: T;
}

export interface Field<T> {
  readonly _parse: (raw: string) => T;
  readonly _hasDefault: boolean;
  readonly _default?: T;
}

function field<T>(parse: (raw: string) => T, options?: FieldOptions<T>): Field<T> {
  return { _parse: parse, _hasDefault: options ? 'default' in options : false, _default: options?.default };
}

export function str(options?: FieldOptions<string>): Field<string> {
  return field((raw) => raw, options);
}

export function num(options?: FieldOptions<number>): Field<number> {
  return field((raw) => {
    const value = Number(raw);
    if (Number.isNaN(value)) {
      throw new Error(`not a number: "${raw}"`);
    }
    return value;
  }, options);
}

export function bool(options?: FieldOptions<boolean>): Field<boolean> {
  return field((raw) => {
    const normalized = raw.trim().toLowerCase();
    if (['true', '1', 'yes'].includes(normalized)) return true;
    if (['false', '0', 'no'].includes(normalized)) return false;
    throw new Error(`not a boolean: "${raw}" (expected true/false, 1/0, or yes/no)`);
  }, options);
}

export function url(options?: FieldOptions<string>): Field<string> {
  return field((raw) => {
    try {
      new URL(raw);
    } catch {
      throw new Error(`not a valid URL: "${raw}"`);
    }
    return raw;
  }, options);
}

export function oneOf<const T extends readonly string[]>(
  values: T,
  options?: FieldOptions<T[number]>,
): Field<T[number]> {
  return field((raw) => {
    if (!(values as readonly string[]).includes(raw)) {
      throw new Error(`must be one of [${values.join(', ')}], got "${raw}"`);
    }
    return raw as T[number];
  }, options);
}

export type Schema = Record<string, Field<unknown>>;

export type InferSchema<S extends Schema> = {
  [K in keyof S]: S[K] extends Field<infer T> ? T : never;
};

export class EnvValidationError extends Error {
  constructor(public readonly issues: string[]) {
    super(`Invalid environment variables:\n  - ${issues.join('\n  - ')}`);
    this.name = 'EnvValidationError';
  }
}

export function strictEnv<S extends Schema>(
  schema: S,
  source: Record<string, string | undefined> = process.env,
): InferSchema<S> {
  const result: Record<string, unknown> = {};
  const issues: string[] = [];

  for (const [key, def] of Object.entries(schema)) {
    const raw = source[key];

    if (raw === undefined || raw === '') {
      if (def._hasDefault) {
        result[key] = def._default;
      } else {
        issues.push(`${key}: missing`);
      }
      continue;
    }

    try {
      result[key] = def._parse(raw);
    } catch (err) {
      issues.push(`${key}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  if (issues.length > 0) {
    throw new EnvValidationError(issues);
  }

  return result as InferSchema<S>;
}
