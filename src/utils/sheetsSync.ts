import { FinanceState } from '../types/finance';

export interface SheetSyncResponse {
  ok: boolean;
  spreadsheetName?: string;
  syncedAt?: string;
  hasData?: boolean;
  state?: FinanceState;
  error?: string;
}

export async function pingAppsScript(scriptUrl: string): Promise<SheetSyncResponse> {
  const url = `${scriptUrl.trim()}?action=ping`;
  const res = await fetch(url, { method: 'GET', redirect: 'follow' });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return (await res.json()) as SheetSyncResponse;
}

export async function pullStateFromSheet(scriptUrl: string): Promise<SheetSyncResponse> {
  const url = `${scriptUrl.trim()}?action=getState`;
  const res = await fetch(url, { method: 'GET', redirect: 'follow' });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return (await res.json()) as SheetSyncResponse;
}

export async function pushStateToSheet(
  scriptUrl: string,
  state: FinanceState
): Promise<SheetSyncResponse> {
  const res = await fetch(scriptUrl.trim(), {
    method: 'POST',
    redirect: 'follow',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({
      action: 'syncState',
      state,
    }),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return (await res.json()) as SheetSyncResponse;
}
