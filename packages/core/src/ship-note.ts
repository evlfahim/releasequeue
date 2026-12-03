import type { Commit } from './index.js';
import type { TestResultsSummary } from './test-results.js';
import type { ScreenshotDiff } from './screenshots.js';

export interface ImpactGroup {
  impact: 'breaking' | 'feature' | 'fix' | 'docs' | 'chore' | 'other';
  label: string;
  commits: Commit[];
}

export interface RiskItem {
  severity: 'high' | 'medium' | 'low';
  message: string;
}

export interface ShipNoteInput {
  commits: Commit[];
  testResults?: TestResultsSummary | null;
  screenshotDiff?: ScreenshotDiff | null;
  previousTag?: string | null;
  branch?: string;
  range?: string;
}

export interface GeneratedShipNote {
  summary: string;
  changes: string[];
  risks: string[];
  rollback: string;
  nextAction: string;
  impactGroups: ImpactGroup[];
  riskScore: number;
  riskItems: RiskItem[];
  stats: {
    commits: number;
    filesChanged: number;
    breaking: number;
    prs: number[];
  };
}

const IMPACT_ORDER: ImpactGroup['impact'][] = ['breaking', 'feature', 'fix', 'docs', 'chore', 'other'];
const IMPACT_LABELS: Record<ImpactGroup['impact'], string> = {
  breaking: 'Breaking changes',
  feature: 'New features',
  fix: 'Bug fixes',
  docs: 'Documentation',
  chore: 'Maintenance',
  other: 'Other',
};

function impactOf(commit: Commit): ImpactGroup['impact'] {
  const c = commit.conventional;
  if (c.breaking) return 'breaking';
  switch (c.type) {
    case 'feat': return 'feature';
    case 'fix': return 'fix';
    case 'docs': return 'docs';
    case 'chore': case 'build': case 'ci': case 'test': case 'refactor': case 'perf': return 'chore';
    default: return 'other';
  }
}

export function groupChangesByImpact(commits: Commit[]): ImpactGroup[] {
  const groups = new Map<ImpactGroup['impact'], Commit[]>();
  for (const c of commits) {
    const impact = impactOf(c);
    if (!groups.has(impact)) groups.set(impact, []);
    groups.get(impact)!.push(c);
  }
  const out: ImpactGroup[] = [];
  for (const impact of IMPACT_ORDER) {
    const list = groups.get(impact);
    if (list && list.length > 0) out.push({ impact, label: IMPACT_LABELS[impact], commits: list });
  }
  return out;
}

export function scoreRisks(input: ShipNoteInput): { score: number; items: RiskItem[] } {
  const items: RiskItem[] = [];
  let score = 0;
  const { commits, testResults, screenshotDiff } = input;

  const breaking = commits.filter((c) => c.conventional.breaking);
  if (breaking.length > 0) {
    score += 30;
    items.push({ severity: 'high', message: `${breaking.length} breaking change${breaking.length === 1 ? '' : 's'}: ${breaking.map((c) => c.conventional.subject).join('; ')}` });
  }

  if (testResults && testResults.total > 0) {
    if (testResults.failed > 0) {
      score += 35;
      const failedAreas = Object.entries(testResults.areas).filter(([, a]) => a.failed > 0).map(([name]) => name);
      items.push({ severity: 'high', message: `${testResults.failed} test failure${testResults.failed === 1 ? '' : 's'}${failedAreas.length ? ` in ${failedAreas.join(', ')}` : ''}` });
    } else {
      score += 0;
      items.push({ severity: 'low', message: `All ${testResults.total} tests passing` });
    }
    if (testResults.skipped > 0) {
      score += 5;
      items.push({ severity: 'low', message: `${testResults.skipped} test${testResults.skipped === 1 ? '' : 's'} skipped` });
    }
  } else {
    score += 10;
    items.push({ severity: 'medium', message: 'No test results provided — risk unverified' });
  }

  const files = new Set(commits.flatMap((c) => c.files));
  if (files.size > 20) {
    score += 15;
    items.push({ severity: 'medium', message: `Large change surface: ${files.size} files touched` });
  } else if (files.size > 10) {
    score += 8;
    items.push({ severity: 'low', message: `${files.size} files touched` });
  }

  if (screenshotDiff) {
    const big = screenshotDiff.changed.filter((c) => Math.abs(c.sizeDelta) > 0.25 * Math.max(c.beforeSize, 1));
    if (screenshotDiff.added.length > 0 || screenshotDiff.removed.length > 0) {
      score += 5;
      items.push({ severity: 'low', message: `Screenshots added/removed: ${screenshotDiff.added.length} added, ${screenshotDiff.removed.length} removed` });
    }
    if (big.length > 0) {
      score += 10;
      items.push({ severity: 'medium', message: `${big.length} screenshot${big.length === 1 ? '' : 's'} changed by >25% in size` });
    }
  }

  const migrations = commits.filter((c) => c.files.some((f) => /migration|schema/i.test(f)));
  if (migrations.length > 0) {
    score += 15;
    items.push({ severity: 'medium', message: `Migration/schema files changed (${migrations.length} commit${migrations.length === 1 ? '' : 's'})` });
  }

  return { score: Math.min(100, score), items };
}

export function draftRollback(input: ShipNoteInput): string {
  const { previousTag, commits, branch } = input;
  const breaking = commits.filter((c) => c.conventional.breaking);
  const parts: string[] = [];
  if (previousTag) {
    parts.push(`Roll back to tag ${previousTag} (git reset --hard ${previousTag} or redeploy that tag)`);
  } else if (commits.length > 0) {
    parts.push(`Roll back to ${commits[commits.length - 1].shortHash} (before this range) or revert the range`);
  } else {
    parts.push('No commits in range — nothing to roll back');
  }
  if (breaking.length > 0) {
    parts.push(`Breaking changes present — verify feature flags / config compatibility before rollback`);
  }
  const migrations = commits.filter((c) => c.files.some((f) => /migration|schema/i.test(f)));
  if (migrations.length > 0) {
    parts.push(`Check migration rollback path (${migrations.length} migration-related commit${migrations.length === 1 ? '' : 's'})`);
  }
  if (branch) parts.push(`Branch: ${branch}`);
  return parts.join('. ') + '.';
}

export function nextShipAction(input: ShipNoteInput, riskScore: number): string {
  const { testResults, commits } = input;
  if (testResults && testResults.failed > 0) {
    return `Fix the ${testResults.failed} failing test${testResults.failed === 1 ? '' : 's'} and re-run CI before shipping`;
  }
  if (riskScore >= 50) {
    return 'Hold the ship — review high-risk items above, then re-run tests and ship';
  }
  const breaking = commits.filter((c) => c.conventional.breaking);
  if (breaking.length > 0) {
    return 'Ship behind a feature flag, verify the breaking change in staging, then roll out';
  }
  if (commits.length === 0) return 'No commits in range — add commits or widen the range';
  return 'Ship it — merge to main and deploy';
}

export function generateShipNote(input: ShipNoteInput): GeneratedShipNote {
  const { commits } = input;
  const impactGroups = groupChangesByImpact(commits);
  const { score, items } = scoreRisks(input);
  const files = new Set(commits.flatMap((c) => c.files));
  const prs = [...new Set(commits.map((c) => c.prNumber).filter((n): n is number => n !== null))];
  const breaking = commits.filter((c) => c.conventional.breaking);

  const changes = impactGroups.flatMap((g) =>
    g.commits.map((c) => `[${c.conventional.type}] ${c.conventional.subject}${c.prNumber ? ` (#${c.prNumber})` : ''}`)
  );

  const summaryParts = [`${commits.length} commit${commits.length === 1 ? '' : 's'}`];
  if (prs.length > 0) summaryParts.push(`${prs.length} PR${prs.length === 1 ? '' : 's'} (${prs.map((p) => `#${p}`).join(', ')})`);
  if (files.size > 0) summaryParts.push(`${files.size} file${files.size === 1 ? '' : 's'} changed`);
  if (breaking.length > 0) summaryParts.push(`${breaking.length} breaking`);
  if (input.testResults && input.testResults.total > 0) {
    summaryParts.push(`${input.testResults.passed}/${input.testResults.total} tests passing`);
  }
  const summary = summaryParts.join(', ') + '.';

  const risks = items.filter((i) => i.severity !== 'low' || i.message.includes('passing')).map((i) => i.message);
  const rollback = draftRollback(input);
  const nextAction = nextShipAction(input, score);

  return {
    summary,
    changes,
    risks,
    rollback,
    nextAction,
    impactGroups,
    riskScore: score,
    riskItems: items,
    stats: { commits: commits.length, filesChanged: files.size, breaking: breaking.length, prs },
  };
}
