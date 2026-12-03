export interface AreaResult {
  total: number;
  passed: number;
  failed: number;
  skipped: number;
}

export interface TestResultsSummary {
  total: number;
  passed: number;
  failed: number;
  skipped: number;
  areas: Record<string, AreaResult>;
  source: 'json' | 'junit-xml';
}

function emptyArea(): AreaResult {
  return { total: 0, passed: 0, failed: 0, skipped: 0 };
}

function addResult(areas: Record<string, AreaResult>, area: string, status: string): void {
  const key = area || 'unknown';
  if (!areas[key]) areas[key] = emptyArea();
  const a = areas[key];
  a.total += 1;
  const s = status.toLowerCase();
  if (s === 'passed' || s === 'pass' || s === 'ok' || s === 'success') a.passed += 1;
  else if (s === 'failed' || s === 'fail' || s === 'error' || s === 'failure') a.failed += 1;
  else if (s === 'skipped' || s === 'skip' || s === 'pending') a.skipped += 1;
  else a.failed += 1;
}

function finalize(areas: Record<string, AreaResult>, source: 'json' | 'junit-xml'): TestResultsSummary {
  let total = 0, passed = 0, failed = 0, skipped = 0;
  for (const a of Object.values(areas)) {
    total += a.total; passed += a.passed; failed += a.failed; skipped += a.skipped;
  }
  return { total, passed, failed, skipped, areas, source };
}

function parseJsonResults(text: string): TestResultsSummary {
  const data = JSON.parse(text);
  const areas: Record<string, AreaResult> = {};

  if (Array.isArray(data.suites)) {
    for (const suite of data.suites) {
      const area = String(suite.name ?? suite.area ?? 'unknown');
      if (Array.isArray(suite.tests)) {
        for (const t of suite.tests) {
          addResult(areas, area, String(t.status ?? (t.failed ? 'failed' : 'passed')));
        }
      } else {
        const a = (areas[area] ??= emptyArea());
        a.total = Number(suite.tests ?? suite.total ?? 0);
        a.failed = Number(suite.failed ?? suite.failures ?? 0);
        a.skipped = Number(suite.skipped ?? 0);
        a.passed = Math.max(0, a.total - a.failed - a.skipped);
      }
    }
  } else if (Array.isArray(data.tests)) {
    for (const t of data.tests) {
      addResult(areas, String(t.area ?? t.suite ?? t.file ?? 'unknown'), String(t.status ?? (t.failed ? 'failed' : 'passed')));
    }
  } else if (data.areas && typeof data.areas === 'object') {
    for (const [area, v] of Object.entries(data.areas)) {
      const a = (areas[area] ??= emptyArea());
      const obj = v as Record<string, unknown>;
      a.total = Number(obj.total ?? ((obj.passed ?? 0) as number) + ((obj.failed ?? 0) as number) + ((obj.skipped ?? 0) as number));
      a.passed = Number(obj.passed ?? 0);
      a.failed = Number(obj.failed ?? 0);
      a.skipped = Number(obj.skipped ?? 0);
    }
  } else if (typeof data === 'object' && data !== null) {
    const a = (areas['all'] ??= emptyArea());
    a.total = Number(data.total ?? 0);
    a.passed = Number(data.passed ?? 0);
    a.failed = Number(data.failed ?? 0);
    a.skipped = Number(data.skipped ?? 0);
  }
  return finalize(areas, 'json');
}

function attr(tag: string, name: string): string | null {
  const m = tag.match(new RegExp(`${name}="([^"]*)"`));
  return m ? m[1] : null;
}

function parseJUnitXml(text: string): TestResultsSummary {
  const areas: Record<string, AreaResult> = {};
  const suiteRe = /<testsuite\b[^>]*>/g;
  const suites = text.match(suiteRe) ?? [];
  for (const s of suites) {
    const name = attr(s, 'name') ?? 'unknown';
    const tests = Number(attr(s, 'tests') ?? 0);
    const failures = Number(attr(s, 'failures') ?? 0);
    const errors = Number(attr(s, 'errors') ?? 0);
    const skipped = Number(attr(s, 'skipped') ?? 0);
    const a = (areas[name] ??= emptyArea());
    a.total += tests;
    a.failed += failures + errors;
    a.skipped += skipped;
    a.passed += Math.max(0, tests - failures - errors - skipped);
  }
  if (suites.length === 0) {
    const caseRe = /<testcase\b[^>]*>/g;
    const cases = text.match(caseRe) ?? [];
    for (const c of cases) {
      const area = attr(c, 'classname') ?? attr(c, 'name') ?? 'unknown';
      const idx = text.indexOf(c);
      const hasFailure = /<failure|<error/.test(text.slice(idx, idx + 2000));
      addResult(areas, area, hasFailure ? 'failed' : 'passed');
    }
  }
  return finalize(areas, 'junit-xml');
}

export function parseTestResults(input: string): TestResultsSummary {
  const text = input.trim();
  if (!text) return finalize({}, 'json');
  if (text.startsWith('<')) return parseJUnitXml(text);
  return parseJsonResults(text);
}

export function summarizeTestResults(summary: TestResultsSummary): string {
  const parts = [`${summary.passed}/${summary.total} passed`];
  if (summary.failed > 0) parts.push(`${summary.failed} failed`);
  if (summary.skipped > 0) parts.push(`${summary.skipped} skipped`);
  return parts.join(', ');
}
