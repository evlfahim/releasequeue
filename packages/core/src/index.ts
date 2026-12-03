import type { RiskItem } from './ship-note.js';

export const CORE_VERSION = '0.1.0';

export interface ShipNote {
  summary: string;
  changes: string[];
  risks: RiskItem[];
  rollback: string;
  nextAction: string;
}

export function createEmptyShipNote(): ShipNote {
  return {
    summary: '',
    changes: [],
    risks: [],
    rollback: '',
    nextAction: '',
  };
}

export interface ConventionalCommit {
  type: string;
  scope: string | null;
  breaking: boolean;
  subject: string;
  raw: string;
}

export interface Commit {
  hash: string;
  shortHash: string;
  author: string;
  email: string;
  date: string;
  subject: string;
  body: string;
  prNumber: number | null;
  conventional: ConventionalCommit;
  files: string[];
}

export function parseConventionalCommit(message: string): ConventionalCommit {
  const subject = message.split('\n')[0].trim();
  const m = subject.match(/^([a-zA-Z]+)(?:\(([^)]+)\))?(!)?(?::)\s*(.*)$/);
  if (!m) {
    return { type: 'other', scope: null, breaking: false, subject, raw: message };
  }
  return {
    type: m[1].toLowerCase(),
    scope: m[2] ?? null,
    breaking: m[3] === '!',
    subject: m[4].trim(),
    raw: message,
  };
}

export function extractPrNumber(message: string): number | null {
  const m = message.match(/#(\d+)/);
  return m ? parseInt(m[1], 10) : null;
}


export * from './test-results.js';


export * from './ship-note.js';

export * from './render.js';
