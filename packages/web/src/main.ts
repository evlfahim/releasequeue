import { CORE_VERSION } from '@releasequeue/core';

const app = document.getElementById('app');
if (app) {
  app.innerHTML = `<h1>ReleaseQueue</h1><p>Core ${CORE_VERSION} — ship note UI coming soon.</p>`;
}
