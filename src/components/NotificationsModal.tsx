import { useEffect, useState } from 'react';
import { Bell, CheckCheck, X } from 'lucide-react';
import { OLM_QUERIES } from '../config/olmEndpoints';
import { olmClient } from '../api/olmClient';
import type { OlmNotification } from '../types/olm';
import { LottiePlayer } from './LottiePlayer';

interface NotificationsModalProps {
  open: boolean;
  onClose: () => void;
  onCountChange?: (count: number) => void;
}

export function NotificationsModal({ open, onClose, onCountChange }: NotificationsModalProps) {
  const [items, setItems] = useState<OlmNotification[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    const token = olmClient.getAccessToken();
    if (!token) return;
    setLoading(true);
    setError('');
    olmClient
      .graphql<{
        v2_notis?: { edges?: Array<{ node?: OlmNotification }> };
        countNoti?: number;
      }>(OLM_QUERIES.v2_notis, { access_token: token, filter: {}, first: 20 })
      .then((res) => {
        if (res.data?.v2_notis?.edges) {
          setItems(
            res.data.v2_notis.edges
              .map((e) => e.node)
              .filter((n): n is OlmNotification => Boolean(n))
          );
          if (typeof res.data.countNoti === 'number') {
            onCountChange?.(res.data.countNoti);
          }
        } else {
          setError(res.errors?.[0]?.message || 'Không tải được thông báo.');
        }
      })
      .finally(() => setLoading(false));
  }, [open, onCountChange]);

  if (!open) return null;

  async function markAllRead() {
    const token = olmClient.getAccessToken();
    if (!token) return;
    await olmClient.graphql(OLM_QUERIES.updateNoti, {
      access_token: token,
      formUpdateNoti: { viewed: true },
    });
    setItems((prev) => prev.map((it) => ({ ...it, viewed: true })));
    onCountChange?.(0);
  }

  return (
    <div className="olm-modal-backdrop" onClick={onClose}>
      <div className="olm-modal" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Bell size={17} color="#5252FF" />
            <strong style={{ fontSize: 15 }}>Thông báo OLM</strong>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {items.length > 0 && (
              <button className="olm-icon-btn" onClick={markAllRead} title="Đánh dấu đã đọc">
                <CheckCheck size={14} /> Đã đọc
              </button>
            )}
            <button className="olm-icon-btn" onClick={onClose}>
              <X size={16} />
            </button>
          </div>
        </div>

        {loading && <LottiePlayer src="./assets/animations/loading.json" size={76} />}
        {error && <div className="olm-code" style={{ color: 'var(--olm-red)' }}>{error}</div>}

        {!loading && items.length === 0 && !error && (
          <div className="olm-empty">
            <img src="./assets/icons/empty-state.svg" alt="" />
            <div>Chưa có thông báo mới.</div>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {items.map((n) => (
            <div
              key={n._id}
              className="olm-card"
              style={{
                padding: 10,
                boxShadow: 'none',
                borderColor: n.viewed ? 'var(--olm-border)' : 'var(--olm-primary)',
                background: n.viewed ? 'var(--olm-surface)' : 'var(--olm-primary-soft)',
              }}
            >
              <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 2 }}>
                {n.title_message || n.user_fromuser?.name || 'Thông báo hệ thống'}
              </div>
              <div style={{ fontSize: 12, color: 'var(--olm-text)' }}>{n.message}</div>
              <div style={{ fontSize: 10.5, color: 'var(--olm-text-muted)', marginTop: 4 }}>{n.timed}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
