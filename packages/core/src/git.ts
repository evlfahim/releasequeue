import { simpleGit, type SimpleGit } from 'simple-git';
import { extractPrNumber, parseConventionalCommit, type Commit } from './index.js';

function git(repoPath: string): SimpleGit {
  return simpleGit({ baseDir: repoPath });
}

export async function listCommits(repoPath: string, range = 'HEAD~10..HEAD'): Promise<Commit[]> {
  const g = git(repoPath);
  const parts = range.split('..');
  const log = parts.length === 2
    ? await g.log({ from: parts[0], to: parts[1], maxCount: 200 })
    : await g.log({ from: `${range}~1`, to: range, maxCount: 200 });
  const commits: Commit[] = [];
  for (const entry of log.all) {
    const files = await listChangedFiles(g, entry.hash);
    const subject = entry.message.split('\n')[0];
    commits.push({
      hash: entry.hash,
      shortHash: entry.hash.slice(0, 7),
      author: entry.author_name,
      email: entry.author_email,
      date: entry.date,
      subject,
      body: entry.message.split('\n').slice(1).join('\n').trim(),
      prNumber: extractPrNumber(entry.message),
      conventional: parseConventionalCommit(entry.message),
      files,
    });
  }
  return commits;
}

async function listChangedFiles(g: SimpleGit, hash: string): Promise<string[]> {
  try {
    const out = await g.raw(['show', '--pretty=format:', '--name-only', hash]);
    return out.split('\n').map((l) => l.trim()).filter(Boolean);
  } catch {
    return [];
  }
}

export async function getPreviousTag(repoPath: string): Promise<string | null> {
  const g = git(repoPath);
  try {
    const out = await g.raw(['describe', '--tags', '--abbrev=0']);
    return out.trim() || null;
  } catch {
    return null;
  }
}

export async function getCurrentBranch(repoPath: string): Promise<string> {
  const g = git(repoPath);
  const out = await g.revparse(['--abbrev-ref', 'HEAD']);
  return out.trim();
}
