import { useEffect, useState } from 'react';
import { Bookmark, FolderPlus, Trash2, X } from 'lucide-react';
import { OLM_QUERIES } from '../config/olmEndpoints';
import { olmClient } from '../api/olmClient';
import type { OlmCollection, OlmCollectionItem } from '../types/olm';
import type { LessonTarget } from './LessonPlayerModal';
import { LottiePlayer } from './LottiePlayer';

interface CollectionsModalProps {
  open: boolean;
  onClose: () => void;
  onOpenLesson: (target: LessonTarget) => void;
}

export function CollectionsModal({ open, onClose, onOpenLesson }: CollectionsModalProps) {
  const [collections, setCollections] = useState<OlmCollection[]>([]);
  const [activeCol, setActiveCol] = useState<OlmCollection | null>(null);
  const [items, setItems] = useState<OlmCollectionItem[]>([]);
  const [newTitle, setNewTitle] = useState('');
  const [loading, setLoading] = useState(false);

  async function loadCollections() {
    const token = olmClient.getAccessToken();
    if (!token) return;
    setLoading(true);
    const res = await olmClient.graphql<{ fetchCollection?: { edges?: Array<{ node?: OlmCollection }> } }>(
      OLM_QUERIES.fetchCollection,
      { access_token: token, filter: {}, first: 20 }
    );
    setLoading(false);
    if (res.data?.fetchCollection?.edges) {
      setCollections(
        res.data.fetchCollection.edges
          .map((e) => e.node)
          .filter((c): c is OlmCollection => Boolean(c))
      );
    }
  }

  useEffect(() => {
    if (!open) return;
    setActiveCol(null);
    loadCollections();
  }, [open]);

  if (!open) return null;

  async function handleCreate() {
    const token = olmClient.getAccessToken();
    if (!token || !newTitle.trim()) return;
    await olmClient.graphql(OLM_QUERIES.createMyCollection, {
      access_token: token,
      formCreateMyCollection: { title: newTitle.trim() },
    });
    setNewTitle('');
    loadCollections();
  }

  async function openCollection(col: OlmCollection) {
    const token = olmClient.getAccessToken();
    if (!token) return;
    setActiveCol(col);
    setLoading(true);
    const res = await olmClient.graphql<{ listCollectionItem?: { edges?: Array<{ node?: OlmCollectionItem }> } }>(
      OLM_QUERIES.listCollectionItem,
      { access_token: token, filter: { id_collection: col._id } }
    );
    setLoading(false);
    if (res.data?.listCollectionItem?.edges) {
      setItems(
        res.data.listCollectionItem.edges
          .map((e) => e.node)
          .filter((x): x is OlmCollectionItem => Boolean(x))
      );
    }
  }

  async function deleteItem(id: string) {
    const token = olmClient.getAccessToken();
    if (!token) return;
    await olmClient.graphql(OLM_QUERIES.deleteCollectionItem, {
      access_token: token,
      id_collection_item: id,
    });
    setItems((prev) => prev.filter((it) => it._id !== id));
  }

  return (
    <div className="olm-modal-backdrop" onClick={onClose}>
      <div className="olm-modal" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Bookmark size={17} color="#5252FF" />
            <strong style={{ fontSize: 15 }}>
              {activeCol ? activeCol.title : 'Bộ sưu tập của tôi'}
            </strong>
          </div>
          <button className="olm-icon-btn" onClick={activeCol ? () => setActiveCol(null) : onClose}>
            {activeCol ? 'Quay lại' : <X size={16} />}
          </button>
        </div>

        {loading && <LottiePlayer src="./assets/animations/loading.json" size={64} />}

        {!loading && !activeCol && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                className="olm-input"
                placeholder="Tên bộ sưu tập mới..."
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
              />
              <button className="olm-btn primary" onClick={handleCreate}>
                <FolderPlus size={15} />
              </button>
            </div>
            {collections.length === 0 ? (
              <div className="olm-empty">
                <img src="./assets/icons/empty-list.svg" alt="" />
                <div>Chưa có bộ sưu tập nào.</div>
              </div>
            ) : (
              collections.map((c) => (
                <button
                  key={c._id}
                  className="olm-course-card"
                  style={{ justifyContent: 'space-between', alignItems: 'center' }}
                  onClick={() => openCollection(c)}
                >
                  <strong style={{ fontSize: 13.5 }}>{c.title}</strong>
                  <span className="olm-badge">{c.countItems ?? 0} bài</span>
                </button>
              ))
            )}
          </div>
        )}

        {!loading && activeCol && (
          items.length === 0 ? (
            <div className="olm-empty">Bộ sưu tập chưa có bài học nào.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {items.map((it) => (
                <div key={it._id} className="olm-card" style={{ padding: 10, boxShadow: 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div
                    style={{ flex: 1, cursor: 'pointer' }}
                    onClick={() => {
                      if (it.cate?.id) {
                        onClose();
                        onOpenLesson({ categoryId: it.cate.id, title: it.cate.title });
                      }
                    }}
                  >
                    <div style={{ fontSize: 13, fontWeight: 700 }}>{it.cate?.title || 'Bài học'}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--olm-text-muted)' }}>Lớp {it.cate?.grade ?? '?'}</div>
                  </div>
                  <button className="olm-icon-btn" onClick={() => deleteItem(it._id)}>
                    <Trash2 size={14} color="#e84d39" />
                  </button>
                </div>
              ))}
            </div>
          )
        )}
      </div>
    </div>
  );
}
