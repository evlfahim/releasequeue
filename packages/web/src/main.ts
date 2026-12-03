import type { GeneratedShipNote } from '@releasequeue/core';

const app = document.getElementById('app')!;
const statusEl = document.getElementById('status')!;
const noteEl = document.getElementById('note')!;

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function scoreClass(score: number): string {
  return score >= 50 ? 'high' : score >= 25 ? 'mid' : 'low';
}

function renderNote(note: GeneratedShipNote): string {
  const groups = note.impactGroups.map((g) => `
    <h3>${esc(g.label)}</h3>
    <ul>${g.commits.map((c) => `<li><code>${esc(c.conventional.type)}</code> ${esc(c.conventional.subject)}${c.prNumber ? ` (#${c.prNumber})` : ''}</li>`).join('')}</ul>`).join('');
  const risks = note.risks.length === 0
    ? '<li>none</li>'
    : note.risks.map((i) => `<li><span class="badge ${i.severity}">${esc(i.severity)}</span>${esc(i.message)}</li>`).join('');
  return `
    <div class="card">
      <span class="score ${scoreClass(note.riskScore)}">Risk ${note.riskScore}/100</span>
      <p><strong>Summary:</strong> ${esc(note.summary)}</p>
      <div class="stats">
        <span><strong>${note.stats.commits}</strong> commits</span>
        <span><strong>${note.stats.filesChanged}</strong> files</span>
        <span><strong>${note.stats.breaking}</strong> breaking</span>
        <span><strong>${note.stats.prs.length}</strong> PRs</span>
      </div>
    </div>
    <div class="card">
      <h2>Changes</h2>
      ${groups || '<p>(no commits)</p>'}
    </div>
    <div class="card">
      <h2>Risks</h2>
      <ul>${risks}</ul>
    </div>
    <div class="card">
      <h2>Rollback</h2>
      <p>${esc(note.rollback)}</p>
    </div>
    <div class="card">
      <h2>Next ship action</h2>
      <div class="next">${esc(note.nextAction)}</div>
    </div>`;
}

function setStatus(msg: string, isError = false): void {
  statusEl.textContent = msg;
  statusEl.className = 'status' + (isError ? ' error' : '');
}

async function loadNote(url: string): Promise<void> {
  setStatus('Loading…');
  try {
    const res = await fetch(url);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    noteEl.innerHTML = renderNote(data);
    setStatus('Loaded.');
  } catch (err) {
    noteEl.innerHTML = '';
    setStatus(err instanceof Error ? err.message : String(err), true);
  }
}

document.getElementById('regen')!.addEventListener('click', () => {
  const repo = (document.getElementById('repo') as HTMLInputElement).value.trim();
  const range = (document.getElementById('range') as HTMLInputElement).value.trim() || 'HEAD~10..HEAD';
  const tests = (document.getElementById('tests') as HTMLInputElement).value.trim();
  const before = (document.getElementById('before') as HTMLInputElement).value.trim();
  const after = (document.getElementById('after') as HTMLInputElement).value.trim();
  const params = new URLSearchParams({ range });
  if (repo) params.set('repo', repo);
  if (tests) params.set('tests', tests);
  if (before) params.set('screenshots-before', before);
  if (after) params.set('screenshots-after', after);
  loadNote(`/api/note?${params}`);
});

document.getElementById('load')!.addEventListener('click', () => {
  const path = (document.getElementById('note-file') as HTMLInputElement).value.trim();
  const repo = (document.getElementById('repo') as HTMLInputElement).value.trim();
  if (!path) { setStatus('Enter a path to ship-note.json', true); return; }
  const params = new URLSearchParams({ path });
  if (repo) params.set('repo', repo);
  loadNote(`/api/note-file?${params}`);
});

// Auto-load from CLI output if present
const noteFile = (document.getElementById('note-file') as HTMLInputElement);
noteFile.value = 'ship-note.json';
loadNote('/api/note-file?path=ship-note.json');
