import type { GeneratedShipNote } from './ship-note.js';

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export function renderShipNoteMarkdown(note: GeneratedShipNote): string {
  const lines: string[] = [];
  lines.push('# Ship Note');
  lines.push('');
  lines.push(`**Summary:** ${note.summary}`);
  lines.push('');
  lines.push(`**Risk score:** ${note.riskScore}/100`);
  lines.push('');
  lines.push('## Changes');
  for (const group of note.impactGroups) {
    lines.push('');
    lines.push(`### ${group.label}`);
    for (const c of group.commits) {
      lines.push(`- \`${c.conventional.type}\` ${c.conventional.subject}${c.prNumber ? ` (#${c.prNumber})` : ''}`);
    }
  }
  if (note.impactGroups.length === 0) lines.push('- (no commits)');
  lines.push('');
  lines.push('## Risks');
  if (note.riskItems.length === 0) lines.push('- none');
  for (const item of note.riskItems) lines.push(`- [${item.severity}] ${item.message}`);
  lines.push('');
  lines.push('## Rollback');
  lines.push(note.rollback);
  lines.push('');
  lines.push('## Next ship action');
  lines.push(note.nextAction);
  lines.push('');
  return lines.join('\n');
}

export function renderShipNoteHtml(note: GeneratedShipNote): string {
  const riskColor = note.riskScore >= 50 ? '#dc2626' : note.riskScore >= 25 ? '#d97706' : '#16a34a';
  const groups = note.impactGroups.map((g) => `
    <h3>${escapeHtml(g.label)}</h3>
    <ul>${g.commits.map((c) => `<li><code>${escapeHtml(c.conventional.type)}</code> ${escapeHtml(c.conventional.subject)}${c.prNumber ? ` (#${c.prNumber})` : ''}</li>`).join('')}</ul>`).join('');
  const risks = note.riskItems.length === 0
    ? '<li>none</li>'
    : note.riskItems.map((i) => `<li class="risk-${i.severity}">[${escapeHtml(i.severity)}] ${escapeHtml(i.message)}</li>`).join('');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Ship Note</title>
<style>
  body { font-family: system-ui, sans-serif; max-width: 860px; margin: 2rem auto; padding: 0 1rem; color: #1f2937; line-height: 1.5; }
  h1 { font-size: 1.6rem; border-bottom: 2px solid #e5e7eb; padding-bottom: .5rem; }
  .score { display: inline-block; padding: .25rem .75rem; border-radius: 999px; color: #fff; background: ${riskColor}; font-weight: 700; }
  h2 { font-size: 1.15rem; margin-top: 1.75rem; border-bottom: 1px solid #e5e7eb; padding-bottom: .25rem; }
  h3 { font-size: .95rem; color: #374151; margin-bottom: .25rem; }
  code { background: #f3f4f6; padding: .1rem .3rem; border-radius: 4px; font-size: .85em; }
  .risk-high { color: #b91c1c; } .risk-medium { color: #b45309; } .risk-low { color: #15803d; }
  .next { background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: .75rem 1rem; }
</style>
</head>
<body>
<h1>Ship Note</h1>
<p><span class="score">Risk ${note.riskScore}/100</span></p>
<p><strong>Summary:</strong> ${escapeHtml(note.summary)}</p>
<h2>Changes</h2>
${groups || '<p>(no commits)</p>'}
<h2>Risks</h2>
<ul>${risks}</ul>
<h2>Rollback</h2>
<p>${escapeHtml(note.rollback)}</p>
<h2>Next ship action</h2>
<div class="next">${escapeHtml(note.nextAction)}</div>
</body>
</html>
`;
}
