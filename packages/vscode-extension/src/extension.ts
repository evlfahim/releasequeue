import * as vscode from 'vscode';
import { CORE_VERSION, createEmptyShipNote } from '@releasequeue/core';

export function activate(context: vscode.ExtensionContext): void {
  const disposable = vscode.commands.registerCommand('releasequeue.showShipNote', () => {
    const panel = vscode.window.createWebviewPanel('releasequeueShipNote', 'ReleaseQueue Ship Note', vscode.ViewColumn.One, { enableScripts: false });
    const note = createEmptyShipNote();
    panel.webview.html = `<!doctype html><html><body><h1>ReleaseQueue</h1><p>Core ${CORE_VERSION}</p><p>${note.summary || 'Ship note coming soon.'}</p></body></html>`;
  });
  context.subscriptions.push(disposable);
}

export function deactivate(): void {}
