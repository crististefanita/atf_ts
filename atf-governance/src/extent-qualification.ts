import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import type { Finding } from './index.js';
import { measureEvidence, type EvidenceFile } from './evidence-toolkit.js';
import { matchesNodeTap } from './node-tap.js';

type Engine = 'playwright' | 'selenium';
type Outcome = 'PASS' | 'FAIL' | 'SKIP';
export interface ExpectedCase { testClass: string; method: string; title: string; policy: string }
interface NativeCase { name: string; outcome: Outcome; durationMs: number }
interface ReceiptOrigin {
  engine: Engine;
  runId: string;
  sourceHead: string;
  exitCode: number;
  cases: NativeCase[];
  htmlSha256: string;
  auditSha256: string;
}
export interface ExecutionSource {
  inputPolicy: 'selected-owner-inputs-v2';
  sourceCommit: string;
  selection: 'shop';
  sourceInputs: Record<string, string>;
  runtimeInputs: Record<string, string>;
}
export type NativeReceipt = ReceiptOrigin & ({ schemaVersion: 1 } | { schemaVersion: 2; reportFiles: EvidenceFile[] }
  | { schemaVersion: 3 | 4; reportFiles: EvidenceFile[]; executionSource: ExecutionSource });
interface Comparison { name: string; expected: string; actual: string; passed: boolean }
interface Exchange { method: string; url: string; comparisons: Comparison[]; responseBodySha256?: string }
interface Event {
  kind: string; title: string; phase: string; target: string; screenshotSha256: string;
  comparisons: Comparison[]; exchanges: Exchange[];
}
interface AuditCase { testClass: string; method: string; title: string; outcome: Outcome; releaseStatus: string; events: Event[] }
interface Audit {
  schemaVersion: number; engine: Engine; runId: string; htmlSha256: string; viewportWidth: number; viewportHeight: number;
  cases: AuditCase[];
}
export interface QualifiedEvidence { receipt: NativeReceipt; audit: Audit; files: EvidenceFile[]; findings: Finding[] }

const digest = (data: Uint8Array) => createHash('sha256').update(data).digest('hex');
const hash = /^[\da-f]{64}$/;
const commit = /^[a-f0-9]{40,64}$/;
const identity = (row: Pick<AuditCase, 'testClass' | 'method' | 'title'>) => [row.testClass, row.method, row.title];

export function validExecutionSource(candidate: unknown, sourceOnly = false): candidate is ExecutionSource {
  if (!candidate || typeof candidate !== 'object') return false;
  const value = candidate as Partial<ExecutionSource>;
  return value.inputPolicy === 'selected-owner-inputs-v2' && value.selection === 'shop'
    && typeof value.sourceCommit === 'string' && commit.test(value.sourceCommit)
    && [value.sourceInputs, value.runtimeInputs].every((inventory, index) => {
      if (!inventory || typeof inventory !== 'object' || Array.isArray(inventory)) return false;
      const entries = Object.entries(inventory);
      return (entries.length > 0 || sourceOnly && index === 1) && entries.every(([path, digest]) => !/[\\:]/.test(path)
        && path.split('/').every(part => part && part !== '.' && part !== '..')
        && typeof digest === 'string' && hash.test(digest));
    });
}

function finding(rule: string, path: string, message: string, hint: string): Finding {
  return { rule, path, message, hint };
}
function exactOrder(actual: readonly unknown[], expected: readonly unknown[]): boolean {
  return JSON.stringify(actual) === JSON.stringify(expected);
}

export async function inspectQualification(directory: string, expected: readonly ExpectedCase[],
  expectedRunId = basename(directory), qualificationInputSha256?: string): Promise<QualifiedEvidence> {
  const files = await measureEvidence(directory);
  const sha256 = (name: string) => files.find(file => file.path === name)?.sha256;
  const receiptPath = join(directory, 'native.json');
  const auditPath = join(directory, 'audit.json');
  const rawReceipt = readFileSync(receiptPath);
  const rawAudit = readFileSync(auditPath);
  const receipt = JSON.parse(rawReceipt.toString('utf8')) as NativeReceipt;
  const audit = JSON.parse(rawAudit.toString('utf8')) as Audit;
  const html = sha256('extent-report.html');
  const findings: Finding[] = [];

  if (![1, 2, 3, 4].includes(receipt.schemaVersion) || audit.schemaVersion !== 2
    || receipt.runId !== expectedRunId || receipt.runId !== audit.runId
    || !['playwright', 'selenium'].includes(receipt.engine) || receipt.engine !== audit.engine
    || !commit.test(receipt.sourceHead)
    || digest(rawReceipt) !== sha256('native.json') || digest(rawAudit) !== sha256('audit.json')
    || receipt.auditSha256 !== sha256('audit.json') || !html || receipt.htmlSha256 !== html || audit.htmlSha256 !== html
    || !Number.isInteger(audit.viewportWidth) || !Number.isInteger(audit.viewportHeight)) {
    findings.push(finding('SHOP-REPORT-ORIGIN', receiptPath, 'The native receipt, audit and original HTML do not identify one engine run.',
      'Retain the original report, audit and Node results together. Do not copy a receipt from another run.'));
  }

  if ((receipt.schemaVersion === 3 || receipt.schemaVersion === 4) && (!validExecutionSource(receipt.executionSource)
    || receipt.executionSource.sourceCommit !== receipt.sourceHead)) {
    findings.push(finding('REPORT-SOURCE', receiptPath, 'The execution source receipt lacks the original scoped inventory.',
      'Qualify the native selection again using the committed source and materialized runtime.'));
  }

  if (receipt.schemaVersion === 2 || receipt.schemaVersion === 3 || receipt.schemaVersion === 4) {
    const observed = files.filter(file => file.path !== 'native.json'
      && !(file.path === 'qualification-inputs.json' && file.sha256 === qualificationInputSha256));
    const recorded = Array.isArray(receipt.reportFiles)
      ? receipt.reportFiles.map(file => [file?.path, file?.bytes, file?.sha256]) : [];
    if (!exactOrder(recorded, observed.map(file => [file.path, file.bytes, file.sha256]))) {
      findings.push(finding('SHOP-REPORT-INVENTORY', receiptPath, 'The retained report file inventory differs from the native receipt.',
        'Restore the original files and remove unrecorded additions. Recheck with the pinned J0 Toolkit.'));
    }
  }

  if (receipt.schemaVersion === 4) {
    const tapPath = join(directory, 'node-test.tap');
    const recorded = sha256('node-test.tap');
    const tap = recorded && readFileSync(tapPath);
    if (!tap || digest(tap) !== recorded || !matchesNodeTap(tap.toString('utf8'), expected.map(row => row.method), receipt.runId)) {
      findings.push(finding('SHOP-REPORT-TAP', tapPath, 'The original Node TAP differs from the qualified selection or report.',
        'Retain the native TAP output for this same selection and restore its passing test points and totals.'));
    }
  }

  if (!Array.isArray(receipt.cases) || !Array.isArray(audit.cases) || receipt.exitCode !== 0
    || !exactOrder(receipt.cases.map(row => row.name), expected.map(row => row.method))
    || !exactOrder(audit.cases.map(identity), expected.map(identity))) {
    findings.push(finding('SHOP-REPORT-SELECTION', receiptPath, 'Native results and rendered case inventory differ from the ordered Shop selection.',
      'Run the declared Shop selection once. Retain the native test names and the original audit in the same order.'));
  }

  if (!Array.isArray(receipt.cases) || !Array.isArray(audit.cases)) return { receipt, audit, files, findings };
  for (const [index, declared] of expected.entries()) {
    const native = receipt.cases[index];
    const observed = audit.cases[index];
    if (!native || !observed) continue;
    if (native.outcome !== 'PASS' || observed.outcome !== 'PASS' || observed.releaseStatus !== 'RELEASED'
      || !Number.isFinite(native.durationMs) || native.durationMs < 0) {
      findings.push(finding('SHOP-REPORT-OUTCOME', receiptPath, declared.testClass + ' lacks matching passing outcomes and completed browser release.',
        'Diagnose the original Node failure or deferred cleanup. Qualify only a passing execution with confirmed browser release.'));
    }
    inspectCase(observed, declared, auditPath, findings);
  }
  return { receipt, audit, files, findings };
}

function inspectCase(observed: AuditCase, expected: ExpectedCase, path: string, findings: Finding[]) {
  const validations = Array.isArray(observed.events) ? observed.events.filter(event => event.kind === 'VALIDATION') : [];
  const invalid = validations.some(event => !hash.test(event.screenshotSha256) || !Array.isArray(event.comparisons)
    || !Array.isArray(event.exchanges)
    || !event.comparisons.every(row => row.passed === true)
    || event.exchanges.some(exchange => !Array.isArray(exchange.comparisons) || !exchange.comparisons.length
      || exchange.comparisons.some(row => row.passed !== true)));
  if (!validations.length || invalid)
    findings.push(finding('SHOP-REPORT-COMPARISON', path, expected.testClass + ' lacks passing checkpoint values or an original screenshot.',
      'Retain the actual viewport capture and each independently evaluated expected, observed and verdict value.'));
  if (invalid) return;
  const api = validations.flatMap(event => event.exchanges);
  const usesApi = ['guest-api','new-account','existing-account'].includes(expected.policy);
  const usesAccount = ['new-account','existing-account'].includes(expected.policy);
  if ((usesApi ? api.length === 0 : api.length !== 0)
    || expected.policy === 'guest-flow' && validations.length !== 1
    || usesAccount && !validations.some(event => event.phase === 'SETUP' && event.exchanges.some(exchange =>
      exchange.method === 'POST' && new URL(exchange.url).pathname === '/users/login')))
    findings.push(finding('SHOP-REPORT-EVIDENCE-LANES', path, expected.testClass + ' does not preserve its UI/API or preparation ownership.',
      'Keep UI-only checkpoints separate from passive API evidence, and keep account authentication in setup.'));
}

const ulid = /\b[0-7][0-9A-HJKMNP-TV-Z]{25}\b/gi;
const volatileApiLabels = new Set([
  'API product id', 'API selected product belongs to search', 'API cart request product',
  'API cart contains configured line', 'API order uses active cart'
]);
const expectedValue = (row: Comparison, api: boolean) => {
  if (api && volatileApiLabels.has(row.name)) return row.expected.replace(ulid, '<ULID>');
  if (api && row.name === 'UI/API invoice correlation') return row.expected.replace(/\bINV-[A-Za-z0-9_-]+\b/g, '<invoice>');
  return row.expected;
};
function signature(audit: Audit) {
  return audit.cases.map(row => [identity(row), row.outcome, row.events.map(event => [
    event.kind, event.title, event.phase, event.target,
    event.comparisons.map(compare => [compare.name, expectedValue(compare, false)]),
    event.exchanges.map(exchange => [exchange.method, new URL(exchange.url).pathname
      .replace(/\/(products|carts)\/([0-7][0-9A-HJKMNP-TV-Z]{25})(?=\/|$)/gi, '/$1/<ULID>'),
    exchange.comparisons.map(compare => [compare.name, expectedValue(compare, true)])])
  ])]);
}

export function compareQualifications(left: QualifiedEvidence, right: QualifiedEvidence): Finding[] {
  const findings = [...left.findings, ...right.findings];
  if (findings.length) return findings;
  const different = left.receipt.engine === right.receipt.engine || left.audit.runId === right.audit.runId
    || left.receipt.sourceHead !== right.receipt.sourceHead
    || left.audit.viewportWidth !== right.audit.viewportWidth || left.audit.viewportHeight !== right.audit.viewportHeight
    || !exactOrder(signature(left.audit), signature(right.audit));
  if (different) findings.push(finding('SHOP-REPORT-ENGINE-PARITY', 'native.json', 'The two engines do not own equivalent source, cases, checkpoints and expectations.',
    'Use one source revision and viewport. Preserve business expectations and normalize only the declared per-run API identities.'));
  if ('executionSource' in left.receipt || 'executionSource' in right.receipt) {
    const equal = 'executionSource' in left.receipt && 'executionSource' in right.receipt
      && sameInputs(left.receipt.executionSource, right.receipt.executionSource);
    if (!equal) findings.push(finding('REPORT-SOURCE', 'native.json', 'The providers did not use the same materialized execution inputs.',
      'Qualify both providers with the same committed source and native build.'));
  }
  return findings;
}

function sameInputs(left: ExecutionSource, right: ExecutionSource): boolean {
  const entries = (inventory: Record<string, string>) => Object.entries(inventory).sort();
  return exactOrder(entries(left.sourceInputs), entries(right.sourceInputs))
    && exactOrder(entries(left.runtimeInputs), entries(right.runtimeInputs));
}
