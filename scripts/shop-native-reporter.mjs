/** Observe the Node runner's original top-level outcomes independently of Extent. */
export default async function* report(source) {
  const cases = [];
  const paths = [];
  for await (const event of source) {
    const data = event.data;
    if ((event.type === 'test:pass' || event.type === 'test:fail') && data.nesting === 0) {
      cases.push({ name: data.name, outcome: data.skip || data.todo ? 'SKIP' : event.type === 'test:pass' ? 'PASS' : 'FAIL',
        durationMs: data.details.duration_ms });
    }
    if (event.type === 'test:stdout') {
      for (const line of data.message.split(/\r?\n/)) if (line.startsWith('Extent: ')) paths.push(line.slice('Extent: '.length));
    }
  }
  yield JSON.stringify({ cases, paths }) + '\n';
}
