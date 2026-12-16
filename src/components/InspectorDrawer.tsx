import { useEffect, useMemo, useState } from 'react';
import { Play, Terminal, Trash2, X } from 'lucide-react';
import { olmClient } from '../api/olmClient';
import { OLM_ALL_QUERIES } from '../config/olmAllQueries';
import type { OlmTrafficLog } from '../types/olm';

interface InspectorDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function InspectorDrawer({ open, onClose }: InspectorDrawerProps) {
  const [logs, setLogs] = useState<OlmTrafficLog[]>([]);
  const [searchOp, setSearchOp] = useState('');
  const [selectedOp, setSelectedOp] = useState('listSubject');
  const [customQuery, setCustomQuery] = useState('query { listSubject { id title } }');
  const [customVars, setCustomVars] = useState('{}');
  const [customOutput, setCustomOutput] = useState('');

  useEffect(() => {
    return olmClient.subscribeLogs(setLogs);
  }, []);

  const opNames = useMemo(() => {
    const all = Object.keys(OLM_ALL_QUERIES);
    if (!searchOp.trim()) return all;
    const q = searchOp.toLowerCase();
    return all.filter((name) => name.toLowerCase().includes(q));
  }, [searchOp]);

  if (!open) return null;

  function loadOperation(name: string) {
    setSelectedOp(name);
    if (OLM_ALL_QUERIES[name]) {
      setCustomQuery(OLM_ALL_QUERIES[name]);
    }
  }

  async function runCustomQuery() {
    let vars: Record<string, unknown> = {};
    try {
      vars = JSON.parse(customVars || '{}');
    } catch {
      setCustomOutput('JSON variables không hợp lệ.');
      return;
    }
    const res = await olmClient.graphql(customQuery, vars);
    setCustomOutput(JSON.stringify(res.raw, null, 2));
  }

  return (
    <div className="olm-modal-backdrop" onClick={onClose}>
      <div className="olm-modal" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Terminal size={16} color="#5252FF" />
            <strong style={{ fontSize: 14 }}>OLM GraphQL & RE Inspector ({Object.keys(OLM_ALL_QUERIES).length} ops)</strong>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button className="olm-icon-btn" onClick={() => olmClient.clearLogs()}>
              <Trash2 size={14} />
            </button>
            <button className="olm-icon-btn" onClick={onClose}>
              <X size={16} />
            </button>
          </div>
        </div>

        <div style={{ fontSize: 11.5, color: 'var(--olm-text-muted)', marginBottom: 8 }}>
          Endpoint đang dùng: <code>{olmClient.getEndpointUrl()}</code>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 14 }}>
          <input
            className="olm-input"
            placeholder="Tìm trong 136 GraphQL query/mutation trích từ libapp.so..."
            value={searchOp}
            onChange={(e) => setSearchOp(e.target.value)}
          />
          <select
            className="olm-input"
            value={selectedOp}
            onChange={(e) => loadOperation(e.target.value)}
          >
            {opNames.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          <textarea
            className="olm-textarea"
            rows={5}
            value={customQuery}
            onChange={(e) => setCustomQuery(e.target.value)}
          />
          <input
            className="olm-input"
            value={customVars}
            onChange={(e) => setCustomVars(e.target.value)}
            placeholder='{"access_token": "..."}'
          />
          <button className="olm-btn primary" onClick={runCustomQuery}>
            <Play size={14} /> Gửi GraphQL Query trực tiếp
          </button>
          {customOutput && <pre className="olm-code" style={{ maxHeight: 160 }}>{customOutput}</pre>}
        </div>

        <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>Live Traffic ({logs.length})</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {logs.map((log) => (
            <div key={log.id} className="olm-card" style={{ padding: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 4 }}>
                <strong>{log.operationName}</strong>
                <span style={{ color: log.ok ? 'var(--olm-green)' : 'var(--olm-red)', fontWeight: 700 }}>
                  HTTP {log.status} · {log.durationMs}ms
                </span>
              </div>
              <div style={{ fontSize: 10.5, color: 'var(--olm-text-muted)', marginBottom: 4 }}>
                {log.timestamp} · {log.endpoint}
              </div>
              {log.error && <div style={{ fontSize: 11, color: 'var(--olm-red)', marginBottom: 4 }}>{log.error}</div>}
              <pre className="olm-code" style={{ maxHeight: 90 }}>{log.preview}</pre>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
