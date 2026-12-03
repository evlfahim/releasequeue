export function withRefreshButton(html: string): string {
  const button = `<button id="rq-refresh" style="position:fixed;top:8px;right:8px;padding:.35rem .8rem;border-radius:6px;border:1px solid #bfdbfe;background:#eff6ff;color:#1d4ed8;cursor:pointer;font:inherit">Refresh</button>`;
  const script = `<script>const vscode=acquireVsCodeApi();document.getElementById('rq-refresh').addEventListener('click',()=>vscode.postMessage({type:'refresh'}));</script>`;
  return html.replace('</body>', button + script + '</body>');
}

export function errorPage(title: string, detail: string): string {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return `<!doctype html><html><head><meta charset="utf-8"><title>ReleaseQueue</title></head><body style="font-family:system-ui;max-width:640px;margin:3rem auto;padding:0 1rem;color:#1f2937"><h1>${esc(title)}</h1><p>${esc(detail)}</p></body></html>`;
}
