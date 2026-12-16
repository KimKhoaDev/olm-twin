import { useEffect, useState } from 'react';
import { MessageSquare, Send, ThumbsUp, X } from 'lucide-react';
import { OLM_QUERIES } from '../config/olmEndpoints';
import { olmClient } from '../api/olmClient';
import type { OlmDiscussComment, OlmDiscussPost } from '../types/olm';
import { LottiePlayer } from './LottiePlayer';
import { MathHtml } from './MathHtml';

interface QaDetailModalProps {
  post: OlmDiscussPost | null;
  composeMode?: boolean;
  grade: number;
  onClose: () => void;
  onCreated?: () => void;
}

export function QaDetailModal({ post, composeMode, grade, onClose, onCreated }: QaDetailModalProps) {
  const [comments, setComments] = useState<OlmDiscussComment[]>([]);
  const [loading, setLoading] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    if (!post || composeMode) return;
    const token = olmClient.getAccessToken();
    if (!token) return;
    setLoading(true);
    setStatus('');
    olmClient
      .graphql<{ listDiscussComment?: { edges?: Array<{ node?: OlmDiscussComment }> } }>(
        OLM_QUERIES.listDiscussComment,
        {
          access_token: token,
          filter: { id_post: post._id },
          first: 20,
        }
      )
      .then((res) => {
        if (res.data?.listDiscussComment?.edges) {
          setComments(
            res.data.listDiscussComment.edges
              .map((e) => e.node)
              .filter((c): c is OlmDiscussComment => Boolean(c))
          );
        }
      })
      .finally(() => setLoading(false));
  }, [post, composeMode]);

  if (!post && !composeMode) return null;

  async function handleLike() {
    if (!post) return;
    const token = olmClient.getAccessToken();
    if (!token) return;
    const res = await olmClient.graphql(OLM_QUERIES.createDiscussActionPost, {
      access_token: token,
      formCreateDiscussActionPost: { id_post: post._id, typed: 'like' },
    });
    setStatus(res.errors?.[0]?.message || 'Đã gửi tương tác thích bài viết.');
  }

  async function handleSendComment() {
    if (!post || !commentText.trim()) return;
    const token = olmClient.getAccessToken();
    if (!token) return;
    const res = await olmClient.graphql(OLM_QUERIES.createDiscussComment, {
      access_token: token,
      formCreateDiscussComment: { id_post: post._id, content: commentText.trim() },
    });
    if (res.errors?.length) {
      setStatus(`Lỗi gửi bình luận: ${res.errors[0].message}`);
    } else {
      setCommentText('');
      setStatus('Đã gửi bình luận!');
    }
  }

  async function handleCreatePost() {
    if (!newBody.trim()) return;
    const token = olmClient.getAccessToken();
    if (!token) return;
    const res = await olmClient.graphql(OLM_QUERIES.createDiscussPost, {
      access_token: token,
      formCreateDiscussPost: {
        title: newTitle.trim() || undefined,
        content: newBody.trim(),
        id_grade: grade,
      },
    });
    if (res.errors?.length) {
      setStatus(`Lỗi đăng câu hỏi: ${res.errors[0].message}`);
    } else {
      setNewTitle('');
      setNewBody('');
      onCreated?.();
      onClose();
    }
  }

  return (
    <div className="olm-modal-backdrop" onClick={onClose}>
      <div className="olm-modal" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <MessageSquare size={17} color="#5252FF" />
            <strong style={{ fontSize: 15 }}>
              {composeMode ? 'Đặt câu hỏi mới trên OLM' : 'Chi tiết Hỏi đáp'}
            </strong>
          </div>
          <button className="olm-icon-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {composeMode ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <input
              className="olm-input"
              placeholder="Tiêu đề câu hỏi (tùy chọn)"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
            />
            <textarea
              className="olm-textarea"
              rows={5}
              placeholder="Nhập nội dung câu hỏi (hỗ trợ LaTeX $...$)..."
              value={newBody}
              onChange={(e) => setNewBody(e.target.value)}
            />
            <button className="olm-btn primary" onClick={handleCreatePost}>
              <Send size={14} /> Đăng câu hỏi (Khối {grade})
            </button>
            {status && <div className="olm-code">{status}</div>}
          </div>
        ) : (
          post && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="olm-card" style={{ boxShadow: 'none' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
                  <strong>{post.user?.name || post.user?.username || 'Thành viên OLM'}</strong>
                  <span style={{ color: 'var(--olm-text-muted)' }}>{post.timed}</span>
                </div>
                {post.title && <h4 style={{ margin: '0 0 6px', fontSize: 14 }}>{post.title}</h4>}
                <MathHtml content={post.json_content || ''} />
                <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                  <button className="olm-btn ghost" onClick={handleLike}>
                    <ThumbsUp size={14} /> Thích ({post.like ?? 0})
                  </button>
                </div>
              </div>

              {status && <div className="olm-code">{status}</div>}

              <div style={{ fontSize: 12.5, fontWeight: 700 }}>
                Câu trả lời ({comments.length})
              </div>

              {loading && <LottiePlayer src="./assets/animations/loading.json" size={64} />}

              {!loading && comments.map((c) => (
                <div key={c._id} className="olm-card" style={{ padding: 10, boxShadow: 'none' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 4 }}>
                    <strong>
                      {c.user?.name || c.user?.username || 'OLM Member'}
                      {c.user?.iTeacher ? ' · Giáo viên' : ''}
                    </strong>
                    <span style={{ color: 'var(--olm-text-muted)' }}>{c.timed}</span>
                  </div>
                  <MathHtml content={c.json_content || ''} />
                </div>
              ))}

              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  className="olm-input"
                  placeholder="Viết câu trả lời..."
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                />
                <button className="olm-btn primary" onClick={handleSendComment}>
                  <Send size={14} />
                </button>
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
}
