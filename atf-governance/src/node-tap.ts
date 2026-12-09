/** Reconcile the original Node TAP for one top-level Shop selection. */
export function matchesNodeTap(tap: string, names: readonly string[], runId: string): boolean {
  const lines = tap.split(/\r?\n/);
  const outcomes = lines.filter(line => /^(?:not )?ok\b/.test(line));
  const checkLine = (prefix: string, expected: string) => {
    const records = lines.filter(line => line.startsWith(prefix));
    return records.length === 1 && records[0] === expected;
  };
  const extent = lines.filter(line => line.startsWith('# Extent: '));
  // Node escapes backslashes in TAP comments on Windows.
  const report = extent[0]?.slice('# Extent: '.length).replace(/\\+/g, '/').split('/').slice(-2);
  return lines[0] === 'TAP version 13'
    && outcomes.length === names.length
    && names.every((name, index) => outcomes[index] === `ok ${index + 1} - ${name}`)
    && checkLine('1..', '1..' + names.length)
    && checkLine('# tests ', '# tests ' + names.length)
    && checkLine('# pass ', '# pass ' + names.length)
    && ['fail', 'cancelled', 'skipped', 'todo'].every(name => checkLine('# ' + name + ' ', '# ' + name + ' 0'))
    && extent.length === 1 && report?.[0] === runId && report[1] === 'extent-report.html';
}
