import { useEffect, useState } from 'react';
import { MessageCircle, Send, X } from 'lucide-react';
import { OLM_QUERIES } from '../config/olmEndpoints';
import { olmClient } from '../api/olmClient';
import type { OlmMessage, OlmMessageGroup } from '../types/olm';
import { LottiePlayer } from './LottiePlayer';

interface MessagesModalProps {
  open: boolean;
  onClose: () => void;
}

export function MessagesModal({ open, onClose }: MessagesModalProps) {
  const [groups, setGroups] = useState<OlmMessageGroup[]>([]);
  const [activeGroup, setActiveGroup] = useState<OlmMessageGroup | null>(null);
  const [messages, setMessages] = useState<OlmMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    const token = olmClient.getAccessToken();
    if (!token) return;
    setActiveGroup(null);
    setLoading(true);
    olmClient
      .graphql<{ messageGroups?: { edges?: Array<{ node?: OlmMessageGroup }> } }>(
        OLM_QUERIES.messageGroups,
        { access_token: token, first: 20 }
      )
      .then((res) => {
        if (res.data?.messageGroups?.edges) {
          setGroups(
            res.data.messageGroups.edges
              .map((e) => e.node)
              .filter((g): g is OlmMessageGroup => Boolean(g))
          );
        }
      })
      .finally(() => setLoading(false));
  }, [open]);

  if (!open) return null;

  async function openThread(g: OlmMessageGroup) {
    const token = olmClient.getAccessToken();
    if (!token) return;
    setActiveGroup(g);
    setLoading(true);
    const res = await olmClient.graphql<{ messages?: { edges?: Array<{ node?: OlmMessage }> } }>(
      OLM_QUERIES.messages,
      { access_token: token, filter: { id_group: g._id }, first: 30 }
    );
    setLoading(false);
    if (res.data?.messages?.edges) {
      setMessages(
        res.data.messages.edges
          .map((e) => e.node)
          .filter((m): m is OlmMessage => Boolean(m))
      );
    }
    olmClient.graphql(OLM_QUERIES.updateMessage, {
      access_token: token,
      id_group: g._id,
      read_all: true,
    });
  }

  async function handleSend() {
    if (!activeGroup || !input.trim()) return;
    const token = olmClient.getAccessToken();
    if (!token) return;
    const text = input.trim();
    setInput('');
    await olmClient.graphql(OLM_QUERIES.createMessage, {
      access_token: token,
      formCreateMessage: { id_group: activeGroup._id, message: text },
    });
    setMessages((prev) => [
      ...prev,
      { _id: String(Date.now()), from_name: 'Bạn', message: text, timed: 'Vừa xong' },
    ]);
  }

  return (
    <div className="olm-modal-backdrop" onClick={onClose}>
      <div className="olm-modal" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <MessageCircle size={17} color="#5252FF" />
            <strong style={{ fontSize: 15 }}>
              {activeGroup ? activeGroup.group?.name || 'Cuộc trò chuyện' : 'Tin nhắn OLM'}
            </strong>
          </div>
          <button className="olm-icon-btn" onClick={activeGroup ? () => setActiveGroup(null) : onClose}>
            {activeGroup ? 'Quay lại' : <X size={16} />}
          </button>
        </div>

        {loading && <LottiePlayer src="./assets/animations/loading.json" size={64} />}

        {!loading && !activeGroup && (
          groups.length === 0 ? (
            <div className="olm-empty">
              <img src="./assets/icons/empty-state.svg" alt="" />
              <div>Chưa có cuộc trò chuyện nào.</div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {groups.map((g) => (
                <button
                  key={g._id}
                  className="olm-course-card"
                  style={{ alignItems: 'center' }}
                  onClick={() => openThread(g)}
                >
                  <img
                    src={g.group?.avt || './assets/images/avatar-0.png'}
                    alt=""
                    style={{ width: 42, height: 42, borderRadius: '50%', objectFit: 'cover' }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 700 }}>{g.group?.name || 'Nhóm chat'}</div>
                    <div style={{ fontSize: 12, color: 'var(--olm-text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {g.last_message || g.group?.last_message || 'Bắt đầu trò chuyện'}
                    </div>
                  </div>
                  {(g.group?.unread || 0) > 0 && <span className="olm-badge orange">{g.group?.unread}</span>}
                </button>
              ))}
            </div>
          )
        )}

        {!loading && activeGroup && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ maxHeight: 320, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
              {messages.map((m) => (
                <div key={m._id} className="olm-card" style={{ padding: 8, boxShadow: 'none' }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--olm-primary)' }}>{m.from_name || m._from}</div>
                  <div style={{ fontSize: 13 }}>{m.message}</div>
                  <div style={{ fontSize: 10, color: 'var(--olm-text-muted)' }}>{m.timed || m.date_sent}</div>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                className="olm-input"
                placeholder="Nhập tin nhắn..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
              />
              <button className="olm-btn primary" onClick={handleSend}>
                <Send size={14} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
