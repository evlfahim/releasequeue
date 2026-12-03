import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseTestResults, summarizeTestResults } from '../src/test-results.ts';

test('parses JSON suites with per-test statuses', () => {
  const input = JSON.stringify({ suites: [
    { name: 'auth', tests: [{ status: 'passed' }, { status: 'failed' }] },
    { name: 'api', tests: [{ status: 'passed' }] },
  ] });
  const s = parseTestResults(input);
  assert.equal(s.source, 'json');
  assert.equal(s.total, 3);
  assert.equal(s.passed, 2);
  assert.equal(s.failed, 1);
  assert.equal(s.areas.auth.total, 2);
  assert.equal(s.areas.api.passed, 1);
});

test('parses JSON flat totals', () => {
  const s = parseTestResults(JSON.stringify({ total: 10, passed: 8, failed: 2 }));
  assert.equal(s.total, 10);
  assert.equal(s.failed, 2);
});

test('parses JSON tests array with area', () => {
  const s = parseTestResults(JSON.stringify({ tests: [
    { area: 'web', status: 'passed' },
    { area: 'web', status: 'skipped' },
    { area: 'cli', status: 'failed' },
  ] }));
  assert.equal(s.areas.web.total, 2);
  assert.equal(s.areas.web.skipped, 1);
  assert.equal(s.areas.cli.failed, 1);
});

test('parses JUnit XML testsuites', () => {
  const xml = `<?xml version="1.0"?><testsuites>
    <testsuite name="unit" tests="5" failures="1" errors="0" skipped="1"/>
    <testsuite name="integration" tests="3" failures="0" errors="1" skipped="0"/>
  </testsuites>`;
  const s = parseTestResults(xml);
  assert.equal(s.source, 'junit-xml');
  assert.equal(s.total, 8);
  assert.equal(s.failed, 2);
  assert.equal(s.skipped, 1);
  assert.equal(s.areas.unit.failed, 1);
  assert.equal(s.areas.integration.failed, 1);
});

test('summarize string', () => {
  const s = parseTestResults(JSON.stringify({ total: 4, passed: 3, failed: 1 }));
  assert.equal(summarizeTestResults(s), '3/4 passed, 1 failed');
});
