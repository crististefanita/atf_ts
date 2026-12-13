import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';

export type Engine = 'playwright' | 'selenium';

export interface RunConfiguration {
  readonly root: string;
  readonly engine: Engine;
  readonly headless: boolean;
  readonly timeoutMs: number;
  readonly width: number;
  readonly height: number;
  readonly baseUrl: string;
  readonly browserBinary: string | undefined;
  readonly driverBinary: string | undefined;
  readonly reportDirectory: string;
  readonly reportFinalizeTimeoutMs?: number | undefined;
}

const keys = {
  'ui.engine': 'ATF_UI_ENGINE',
  'ui.headless': 'ATF_UI_HEADLESS',
  'ui.timeout.seconds': 'ATF_UI_TIMEOUT_SECONDS',
  'ui.viewport.width': 'ATF_UI_VIEWPORT_WIDTH',
  'ui.viewport.height': 'ATF_UI_VIEWPORT_HEIGHT',
  'ui.browser.binary': 'ATF_UI_BROWSER_BINARY',
  'ui.driver.binary': 'ATF_UI_DRIVER_BINARY',
  'app.base.url': 'ATF_APP_BASE_URL',
  'reports.directory': 'ATF_REPORTS_DIRECTORY',
  'reports.finalize.timeout.seconds': 'ATF_REPORT_FINALIZE_TIMEOUT_SECONDS'
} as const;

export function readProperties(file: string): Record<string, string> {
  const values: Record<string, string> = Object.create(null) as Record<string, string>;
  for (const [index, raw] of readFileSync(file, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).entries()) {
    const line = raw.trim();
    if (!line || /^[#!]/.test(line)) continue;
    const equals = line.indexOf('=');
    const key = line.slice(0, equals).trim();
    if (equals < 1 || !key || Object.hasOwn(values, key)) throw new Error('Invalid or duplicate property at ' + file + ':' + (index + 1));
    values[key] = line.slice(equals + 1).trim();
  }
  return values;
}

export function projectRoot(start = process.env.ATF_PROJECT_ROOT?.trim() || process.cwd()): string {
  let candidate = resolve(start);
  for (;;) {
    if (existsSync(join(candidate, 'config', 'atf.properties')) && existsSync(join(candidate, 'tsconfig.base.json'))) return candidate;
    const parent = dirname(candidate);
    if (parent === candidate || process.env.ATF_PROJECT_ROOT?.trim()) break;
    candidate = parent;
  }
  throw new Error('Cannot locate ATF TS. Set ATF_PROJECT_ROOT to the directory containing config/atf.properties and tsconfig.base.json.');
}

export function httpUrl(value: string, key: string): URL {
  const authority = /^https?:\/\/([^/?#]+)/i.exec(value)?.[1];
  const url = URL.parse(value);
  if (!authority || authority.includes('@') || /[\p{Cc}\s\\]/u.test(value) || /%(?![\da-f]{2})/i.test(value) || !url?.hostname)
    throw new Error(key + ' requires an absolute HTTP(S) URL without embedded credentials or invalid characters.');
  return url;
}

function integer(value: string, key: string, min: number, max: number): number {
  const number = Number(value);
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(number) || number < min || number > max)
    throw new Error(key + ' must be an integer in ' + min + '..' + max);
  return number;
}

function binary(root: string, values: Readonly<Record<string, string>>, key: string): string | undefined {
  const value = values[key]?.trim();
  if (!value) return undefined;
  const file = resolve(root, value);
  if (!statSync(file, { throwIfNoEntry: false })?.isFile()) throw new Error(key + ' must name an existing file: ' + file);
  return file;
}

export function configurationFrom(rootPath: string, values: Readonly<Record<string, string>>): RunConfiguration {
  const root = resolve(rootPath);
  for (const key of Object.keys(values)) if (!Object.hasOwn(keys, key)) throw new Error('Unknown configuration key: ' + key);
  const required = (key: keyof typeof keys) => {
    const value = values[key]?.trim();
    if (!value) throw new Error('Missing configuration: ' + key);
    return value;
  };
  const engine = required('ui.engine').toLowerCase();
  if (engine !== 'playwright' && engine !== 'selenium') throw new Error('ui.engine must be playwright or selenium.');
  const headless = required('ui.headless').toLowerCase();
  if (headless !== 'true' && headless !== 'false') throw new Error('ui.headless must be true or false.');
  const output = required('reports.directory');
  const finalizeTimeout = values['reports.finalize.timeout.seconds']?.trim();
  const reportDirectory = resolve(root, output);
  const rel = relative(root, reportDirectory);
  if (!isAbsolute(output) && (rel === '..' || /^\.\.[\\/]/.test(rel) || isAbsolute(rel)))
    throw new Error('reports.directory escapes the project root.');
  return Object.freeze({
    root, engine, headless: headless === 'true',
    timeoutMs: 1000 * integer(required('ui.timeout.seconds'), 'ui.timeout.seconds', 1, 300),
    width: integer(required('ui.viewport.width'), 'ui.viewport.width', 320, 3840),
    height: integer(required('ui.viewport.height'), 'ui.viewport.height', 200, 2160),
    baseUrl: httpUrl(required('app.base.url'), 'app.base.url').href,
    browserBinary: binary(root, values, 'ui.browser.binary'), driverBinary: binary(root, values, 'ui.driver.binary'),
    reportDirectory,
    reportFinalizeTimeoutMs: finalizeTimeout === undefined ? undefined
      : 1000 * integer(finalizeTimeout, 'reports.finalize.timeout.seconds', 1, 900)
  });
}

export function loadConfiguration(root = projectRoot(), environment = process.env): RunConfiguration {
  const values = readProperties(join(root, 'config', 'atf.properties'));
  const allowed = new Set<string>(Object.values(keys));
  for (const name of Object.keys(environment)) if (name.startsWith('ATF_UI_') && !allowed.has(name))
    throw new Error('Unknown UI setting: ' + name + '. Inspect config/atf.properties.');
  for (const [key, name] of Object.entries(keys)) {
    const value = environment[name];
    if (value !== undefined) values[key] = value;
  }
  return configurationFrom(root, values);
}
