import { OLM_URLS } from '../config/olmEndpoints';
import type { OlmTrafficLog } from '../types/olm';

const STORAGE_TOKEN_KEY = 'olm_twin_access_token';
const STORAGE_USER_ID_KEY = 'olm_twin_user_id';
const STORAGE_MODE_KEY = 'olm_twin_transport_mode';

export type TransportMode = 'direct' | 'proxy';

type LogListener = (logs: OlmTrafficLog[]) => void;

class OlmClient {
  private logs: OlmTrafficLog[] = [];
  private listeners = new Set<LogListener>();

  getAccessToken(): string {
    return localStorage.getItem(STORAGE_TOKEN_KEY) || '';
  }

  setAccessToken(token: string, idUser?: string) {
    if (token.trim()) {
      localStorage.setItem(STORAGE_TOKEN_KEY, token.trim());
    } else {
      localStorage.removeItem(STORAGE_TOKEN_KEY);
    }
    if (idUser !== undefined) {
      if (idUser.trim()) {
        localStorage.setItem(STORAGE_USER_ID_KEY, idUser.trim());
      } else {
        localStorage.removeItem(STORAGE_USER_ID_KEY);
      }
    }
  }

  getUserId(): string {
    return localStorage.getItem(STORAGE_USER_ID_KEY) || '';
  }

  getTransportMode(): TransportMode {
    const saved = localStorage.getItem(STORAGE_MODE_KEY);
    return saved === 'proxy' ? 'proxy' : 'direct';
  }

  setTransportMode(mode: TransportMode) {
    localStorage.setItem(STORAGE_MODE_KEY, mode);
  }

  getEndpointUrl(): string {
    return this.getTransportMode() === 'proxy'
      ? OLM_URLS.graphqlProxy
      : OLM_URLS.graphqlDirect;
  }

  getTtsUrl(text: string): string {
    const base = this.getTransportMode() === 'proxy'
      ? OLM_URLS.ttsAudioProxy
      : OLM_URLS.ttsAudio;
    return `${base}${encodeURIComponent(text)}`;
  }

  subscribeLogs(fn: LogListener): () => void {
    this.listeners.add(fn);
    fn([...this.logs]);
    return () => this.listeners.delete(fn);
  }

  clearLogs() {
    this.logs = [];
    this.listeners.forEach((fn) => fn([]));
  }

  private pushLog(entry: OlmTrafficLog) {
    this.logs = [entry, ...this.logs].slice(0, 60);
    this.listeners.forEach((fn) => fn([...this.logs]));
  }

  async json2html(jsonContent: string): Promise<string | null> {
    if (!jsonContent) return null;
    const url = this.getTransportMode() === 'proxy' ? OLM_URLS.json2htmlProxy : OLM_URLS.json2html;
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ json: jsonContent }),
      });
      if (!res.ok) return null;
      const text = await res.text();
      try {
        const parsed = JSON.parse(text) as { html?: string; data?: string };
        return parsed.html || parsed.data || text;
      } catch {
        return text;
      }
    } catch {
      return null;
    }
  }

  async graphql<T = Record<string, unknown>>(
    query: string,
    variables: Record<string, unknown> = {},
    options?: { operationName?: string; attachToken?: boolean }
  ): Promise<{ data: T | null; errors?: Array<{ message: string }>; raw: unknown }> {
    const token = this.getAccessToken();
    const attachToken = options?.attachToken !== false;
    const finalVars = { ...variables };
    if (attachToken && token && finalVars.access_token === undefined) {
      finalVars.access_token = token;
    }

    const opMatch = query.match(/(?:query|mutation)\s+([A-Za-z0-9_]+)/);
    const operationName = options?.operationName || opMatch?.[1] || 'AnonymousOp';
    const endpoint = this.getEndpointUrl();
    const t0 = performance.now();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          query,
          variables: finalVars,
        }),
      });

      const text = await res.text();
      let parsed: { data?: T; errors?: Array<{ message: string }> } = {};
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = { errors: [{ message: `Non-JSON response (${res.status}): ${text.slice(0, 200)}` }] };
      }

      const durationMs = Math.round(performance.now() - t0);
      const errMsg = parsed.errors?.[0]?.message;

      this.pushLog({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: new Date().toLocaleTimeString('vi-VN'),
        operationName,
        endpoint,
        status: res.status,
        durationMs,
        variables: finalVars,
        ok: res.ok && !parsed.errors?.length,
        error: errMsg,
        preview: text.slice(0, 500),
      });

      return {
        data: parsed.data ?? null,
        errors: parsed.errors,
        raw: parsed,
      };
    } catch (err) {
      const durationMs = Math.round(performance.now() - t0);
      const msg = err instanceof Error ? err.message : String(err);
      this.pushLog({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: new Date().toLocaleTimeString('vi-VN'),
        operationName,
        endpoint,
        status: 0,
        durationMs,
        variables: finalVars,
        ok: false,
        error: msg,
        preview: msg,
      });
      return {
        data: null,
        errors: [{ message: msg }],
        raw: { error: msg },
      };
    }
  }
}

export const olmClient = new OlmClient();
