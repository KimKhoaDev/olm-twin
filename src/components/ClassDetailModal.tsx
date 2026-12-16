import { useEffect, useState } from 'react';
import { BookOpen, MessageCircle, Send, Users, X } from 'lucide-react';
import { OLM_QUERIES } from '../config/olmEndpoints';
import { olmClient } from '../api/olmClient';
import type {
  OlmClassCourseware,
  OlmClassGroup,
  OlmClassStudent,
  OlmClassTeacher,
  OlmMessage,
} from '../types/olm';
import { LottiePlayer } from './LottiePlayer';
import type { LessonTarget } from './LessonPlayerModal';

interface ClassDetailModalProps {
  group: OlmClassGroup | null;
  onClose: () => void;
  onOpenLesson: (target: LessonTarget) => void;
}

export function ClassDetailModal({ group, onClose, onOpenLesson }: ClassDetailModalProps) {
  const [subTab, setSubTab] = useState<'courseware' | 'members' | 'chat'>('courseware');
  const [coursewares, setCoursewares] = useState<OlmClassCourseware[]>([]);
  const [students, setStudents] = useState<OlmClassStudent[]>([]);
  const [teachers, setTeachers] = useState<OlmClassTeacher[]>([]);
  const [messages, setMessages] = useState<OlmMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');

  useEffect(() => {
    if (!group) return;
    const token = olmClient.getAccessToken();
    if (!token) return;
    const gid = Number(group._id);
    setLoading(true);
    setStatus('');

    Promise.all([
      olmClient.graphql<{ coursewares?: { edges?: Array<{ node?: OlmClassCourseware }> } }>(
        OLM_QUERIES.listClassesCourseware,
        { access_token: token, filter: { id_group: gid }, first: 20 }
      ),
      olmClient.graphql<{ listStudentsOfGroupIds?: OlmClassStudent[] }>(
        OLM_QUERIES.listStudentsOfGroupIds,
        { access_token: token, group_ids: [gid] }
      ),
      olmClient.graphql<{ listTeacherOfGroup?: OlmClassTeacher[] }>(
        OLM_QUERIES.listTeacherOfGroup,
        { access_token: token, id_group: gid }
      ),
      olmClient.graphql<{ messages?: { edges?: Array<{ node?: OlmMessage }> } }>(
        OLM_QUERIES.messages,
        { access_token: token, filter: { id_group: String(group._id) }, first: 25 }
      ),
    ])
      .then(([cwRes, stRes, tcRes, msgRes]) => {
        if (cwRes.data?.coursewares?.edges) {
          setCoursewares(
            cwRes.data.coursewares.edges
              .map((e) => e.node)
              .filter((x): x is OlmClassCourseware => Boolean(x))
          );
        }
        if (stRes.data?.listStudentsOfGroupIds) setStudents(stRes.data.listStudentsOfGroupIds);
        if (tcRes.data?.listTeacherOfGroup) setTeachers(tcRes.data.listTeacherOfGroup);
        if (msgRes.data?.messages?.edges) {
          setMessages(
            msgRes.data.messages.edges
              .map((e) => e.node)
              .filter((x): x is OlmMessage => Boolean(x))
          );
        }
      })
      .finally(() => setLoading(false));
  }, [group]);

  if (!group) return null;

  async function handleSendChat() {
    if (!group || !chatInput.trim()) return;
    const token = olmClient.getAccessToken();
    if (!token) return;
    const res = await olmClient.graphql(OLM_QUERIES.createMessage, {
      access_token: token,
      formCreateMessage: {
        id_group: String(group._id),
        message: chatInput.trim(),
      },
    });
    if (res.errors?.length) {
      setStatus(`Lỗi gửi tin nhắn: ${res.errors[0].message}`);
    } else {
      setMessages((prev) => [
        ...prev,
        {
          _id: String(Date.now()),
          from_name: 'Bạn',
          message: chatInput.trim(),
          timed: 'Vừa xong',
        },
      ]);
      setChatInput('');
      setStatus('');
    }
  }

  return (
    <div className="olm-modal-backdrop" onClick={onClose}>
      <div className="olm-modal" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <div>
            <strong style={{ fontSize: 15 }}>{group.name || group.group_name}</strong>
            <div style={{ fontSize: 11.5, color: 'var(--olm-text-muted)' }}>
              Khối {group.grade ?? '?'} · {group.countStudent ?? students.length} học sinh
            </div>
          </div>
          <button className="olm-icon-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="olm-chip-row" style={{ marginBottom: 12 }}>
          <button className={`olm-chip ${subTab === 'courseware' ? 'active' : ''}`} onClick={() => setSubTab('courseware')}>
            <BookOpen size={12} style={{ marginRight: 4 }} /> Học liệu ({coursewares.length})
          </button>
          <button className={`olm-chip ${subTab === 'members' ? 'active' : ''}`} onClick={() => setSubTab('members')}>
            <Users size={12} style={{ marginRight: 4 }} /> Thành viên ({teachers.length + students.length})
          </button>
          <button className={`olm-chip ${subTab === 'chat' ? 'active' : ''}`} onClick={() => setSubTab('chat')}>
            <MessageCircle size={12} style={{ marginRight: 4 }} /> Chat lớp ({messages.length})
          </button>
        </div>

        {loading && <LottiePlayer src="./assets/animations/loading.json" size={64} />}

        {!loading && subTab === 'courseware' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {coursewares.length === 0 ? (
              <div className="olm-empty">Chưa có học liệu nào được giao trong lớp này.</div>
            ) : (
              coursewares.map((cw, i) => (
                <div key={cw._id || i} className="olm-card" style={{ padding: 10, boxShadow: 'none' }}>
                  <div style={{ fontSize: 13, fontWeight: 700 }}>
                    {cw.title || cw.cate?.title || cw.subject_detail?.title || `Học liệu #${cw.id_skill || cw._id}`}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--olm-text-muted)', marginBottom: 6 }}>
                    Đã làm: {cw.countDone ?? 0} / {cw.countStudentAssigned ?? 0}
                  </div>
                  <button
                    className="olm-btn primary"
                    style={{ padding: '6px 12px', fontSize: 12 }}
                    onClick={() => {
                      onClose();
                      onOpenLesson({
                        categoryId: cw.cate?.id || cw.id_skill || 0,
                        coursewareId: cw._id ? Number(cw._id) : undefined,
                        title: cw.title || cw.cate?.title || cw.subject_detail?.title,
                        url: cw._url || cw.url,
                      });
                    }}
                  >
                    Làm bài ngay
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {!loading && subTab === 'members' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--olm-primary)' }}>
              Giáo viên ({teachers.length})
            </div>
            {teachers.map((t, i) => (
              <div key={t._id || i} className="olm-card" style={{ padding: 8, boxShadow: 'none' }}>
                <strong>{t.user?.name || t.user?.username || t.iduser}</strong>
                <div style={{ fontSize: 11, color: 'var(--olm-text-muted)' }}>
                  {(t.subjects || []).map((s) => s.title).join(', ') || t.role || 'Giáo viên'}
                </div>
              </div>
            ))}
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--olm-primary)', marginTop: 4 }}>
              Học sinh ({students.length})
            </div>
            {students.map((s, i) => (
              <div key={s.iduser || i} className="olm-card" style={{ padding: 8, boxShadow: 'none' }}>
                <strong>{s.name || s.username}</strong>
                {s.username && <span style={{ fontSize: 11, color: 'var(--olm-text-muted)', marginLeft: 6 }}>@{s.username}</span>}
              </div>
            ))}
          </div>
        )}

        {!loading && subTab === 'chat' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ maxHeight: 260, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
              {messages.map((m) => (
                <div key={m._id} className="olm-card" style={{ padding: 8, boxShadow: 'none' }}>
                  <div style={{ fontSize: 11, fontWeight: 700 }}>{m.from_name || m._from}</div>
                  <div style={{ fontSize: 12.5 }}>{m.message}</div>
                  <div style={{ fontSize: 10, color: 'var(--olm-text-muted)' }}>{m.timed || m.date_sent}</div>
                </div>
              ))}
            </div>
            {status && <div className="olm-code">{status}</div>}
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                className="olm-input"
                placeholder="Nhắn tin vào lớp..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
              />
              <button className="olm-btn primary" onClick={handleSendChat}>
                <Send size={14} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
