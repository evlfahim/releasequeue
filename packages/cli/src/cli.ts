#!/usr/bin/env node
import { CORE_VERSION, createEmptyShipNote } from '@releasequeue/core';

const args = process.argv.slice(2);
const cmd = args[0] ?? 'help';

if (cmd === 'ship') {
  const note = createEmptyShipNote();
  console.log(`ReleaseQueue ship note (core ${CORE_VERSION})`);
  console.log('summary: (not yet generated)');
  console.log('next action: (not yet generated)');
} else if (cmd === '--version' || cmd === '-v') {
  console.log(CORE_VERSION);
} else {
  console.log('Usage: release-queue <ship|--version>');
  process.exitCode = cmd === 'help' ? 0 : 1;
}
