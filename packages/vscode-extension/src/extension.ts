import * as vscode from 'vscode';
import { withRefreshButton, errorPage } from './html';

interface PanelState {
  panel: vscode.WebviewPanel;
  repoPath: string;
  range: string;
  testsPath?: string;
}

async function buildNote(state: PanelState) {
  const core = await import('@releasequeue/core');
  const git = await import('@releasequeue/core/git');
  const commits = await git.listCommits(state.repoPath, state.range);
  const previousTag = await git.getPreviousTag(state.repoPath);
  const branch = await git.getCurrentBranch(state.repoPath).catch(() => undefined);
  let testResults = null;
  if (state.testsPath) {
    try {
      const fs = await import('node:fs/promises');
      const text = await fs.readFile(state.testsPath, 'utf8');
      testResults = core.parseTestResults(text);
    } catch {
      testResults = null;
    }
  }
  return core.generateShipNote({ commits, testResults, previousTag, branch, range: state.range });
}

async function renderPanel(state: PanelState): Promise<void> {
  state.panel.webview.html = `<!doctype html><html><body style="font-family:system-ui;padding:2rem"><p>Loading ship note…</p></body></html>`;
  try {
    const core = await import('@releasequeue/core');
    const note = await buildNote(state);
    state.panel.webview.html = withRefreshButton(core.renderShipNoteHtml(note));
  } catch (err) {
    state.panel.webview.html = errorPage('ReleaseQueue', `Could not build ship note: ${err instanceof Error ? err.message : String(err)}`);
  }
}

export function activate(context: vscode.ExtensionContext): void {
  const disposable = vscode.commands.registerCommand('releasequeue.showShipNote', async () => {
    const folder = vscode.workspace.workspaceFolders?.[0];
    if (!folder) {
      vscode.window.showErrorMessage('ReleaseQueue: open a folder first');
      return;
    }
    const repoPath = folder.uri.fsPath;
    const config = vscode.workspace.getConfiguration('releasequeue');
    const range = config.get<string>('range', 'HEAD~10..HEAD');
    const testsPath = config.get<string>('testsPath', '');

    const panel = vscode.window.createWebviewPanel('releasequeueShipNote', 'ReleaseQueue Ship Note', vscode.ViewColumn.One, { enableScripts: true });
    const state: PanelState = { panel, repoPath, range, testsPath: testsPath || undefined };

    panel.webview.onDidReceiveMessage((msg) => {
      if (msg?.type === 'refresh') void renderPanel(state);
    });

    await renderPanel(state);
  });
  context.subscriptions.push(disposable);
}

export function deactivate(): void {}
