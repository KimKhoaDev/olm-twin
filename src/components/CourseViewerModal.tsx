import { useEffect, useRef, useState } from 'react';
import { BookOpen, ChevronRight, Volume2, X } from 'lucide-react';
import { OLM_QUERIES, OLM_URLS } from '../config/olmEndpoints';
import { olmClient } from '../api/olmClient';
import type { OlmCategory, OlmCourse, OlmQuestion } from '../types/olm';
import { LottiePlayer } from './LottiePlayer';
import { MathHtml } from './MathHtml';

interface CourseViewerModalProps {
  course: OlmCourse | null;
  onClose: () => void;
}

export function CourseViewerModal({ course, onClose }: CourseViewerModalProps) {
  const [detail, setDetail] = useState<OlmCourse | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<OlmCategory | null>(null);
  const [convertedHtml, setConvertedHtml] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);
  const correctAudioRef = useRef<HTMLAudioElement | null>(null);
  const wrongAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!course) return;
    setDetail(null);
    setSelectedCategory(null);
    setConvertedHtml({});
    setError('');
    setLoading(true);

    olmClient
      .graphql<{ course?: OlmCourse }>(
        OLM_QUERIES.getCourse,
        {
          id: course.id,
          id_parent: 0,
          ...(olmClient.getUserId() ? { iduser: olmClient.getUserId() } : {}),
        },
        { operationName: 'getCourse' }
      )
      .then((res) => {
        if (res.data?.course) {
          setDetail(res.data.course);
        } else {
          setError(res.errors?.[0]?.message || 'Không tải được chi tiết khóa học.');
        }
      })
      .finally(() => setLoading(false));
  }, [course]);

  if (!course) return null;

  async function openCategory(cat: OlmCategory) {
    setLoading(true);
    setError('');
    setFeedback(null);
    setConvertedHtml({});
    const res = await olmClient.graphql<{ category?: OlmCategory }>(
      OLM_QUERIES.getCategory,
      { id: cat.id },
      { operationName: 'getCategory' }
    );
    setLoading(false);
    if (res.data?.category) {
      setSelectedCategory(res.data.category);
    } else {
      setError(res.errors?.[0]?.message || 'Không tải được nội dung bài học (có thể cần access_token).');
    }
  }

  function playFeedback(kind: 'correct' | 'wrong') {
    setFeedback(kind);
    const audio = kind === 'correct' ? correctAudioRef.current : wrongAudioRef.current;
    if (audio) {
      audio.currentTime = 0;
      audio.play().catch(() => {});
    }
  }

  function speakTts(text: string) {
    const clean = text.replace(/<[^>]+>/g, ' ').trim().slice(0, 180);
    if (!clean) return;
    const audio = new Audio(olmClient.getTtsUrl(clean));
    audio.play().catch(() => {});
  }

  async function convertQuestion(q: OlmQuestion) {
    if (!q.json_content) return;
    const html = await olmClient.json2html(q.json_content);
    if (html) {
      setConvertedHtml((prev) => ({ ...prev, [q.id]: html }));
    }
  }

  function collectQuestions(cat: OlmCategory): OlmQuestion[] {
    const out: OlmQuestion[] = [];
    if (cat.questions) out.push(...cat.questions);
    if (cat.questionsByPart) {
      for (const p of cat.questionsByPart) {
        if (p.questions) out.push(...p.questions);
        if (p.childSections) {
          for (const cs of p.childSections) {
            if (cs.questions) out.push(...cs.questions);
          }
        }
      }
    }
    return out;
  }

  const questions = selectedCategory ? collectQuestions(selectedCategory) : [];

  return (
    <div className="olm-modal-backdrop" onClick={onClose}>
      <div className="olm-modal" onClick={(e) => e.stopPropagation()}>
        <audio ref={correctAudioRef} src="./assets/audio/correct.mp3" preload="auto" />
        <audio ref={wrongAudioRef} src="./assets/audio/wrong.mp3" preload="auto" />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <BookOpen size={18} color="#5252FF" />
            <strong style={{ fontSize: 14 }}>
              {selectedCategory ? selectedCategory.title : detail?.name || course.name}
            </strong>
          </div>
          <button className="olm-icon-btn" onClick={selectedCategory ? () => setSelectedCategory(null) : onClose}>
            {selectedCategory ? 'Quay lại' : <X size={16} />}
          </button>
        </div>

        {loading && (
          <div style={{ textAlign: 'center', padding: 16 }}>
            <LottiePlayer src="./assets/animations/loading.json" size={88} />
            <div style={{ fontSize: 12, color: 'var(--olm-text-muted)' }}>Đang tải dữ liệu thật từ OLM...</div>
          </div>
        )}

        {error && <div className="olm-code" style={{ color: 'var(--olm-red)', marginBottom: 10 }}>{error}</div>}

        {!loading && !selectedCategory && detail && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {detail.description && (
              <div style={{ fontSize: 12.5, color: 'var(--olm-text-muted)' }}>
                <MathHtml content={detail.description} />
              </div>
            )}

            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--olm-primary)' }}>
              Danh mục bài học ({detail.categories?.length || 0})
            </div>

            {(detail.categories || []).map((cat) => (
              <div key={cat.id} className="olm-card" style={{ padding: 10 }}>
                <div
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
                  onClick={() => openCategory(cat)}
                >
                  <span style={{ fontSize: 13, fontWeight: 700 }}>{cat.title}</span>
                  <ChevronRight size={16} />
                </div>
                {cat.childrens && cat.childrens.length > 0 && (
                  <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 6, paddingLeft: 10, borderLeft: '2px solid var(--olm-border)' }}>
                    {cat.childrens.map((child) => (
                      <button
                        key={child.id}
                        className="olm-icon-btn"
                        style={{ justifyContent: 'space-between', width: '100%', height: 'auto', padding: '7px 10px' }}
                        onClick={() => openCategory(child)}
                      >
                        <span style={{ textAlign: 'left', fontWeight: 500 }}>{child.title}</span>
                        <ChevronRight size={14} />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {!loading && selectedCategory && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="olm-btn ghost" onClick={() => playFeedback('correct')}>
                <Volume2 size={14} /> Đúng
              </button>
              <button className="olm-btn ghost" onClick={() => playFeedback('wrong')}>
                <Volume2 size={14} /> Sai
              </button>
              <button className="olm-btn ghost" onClick={() => speakTts(selectedCategory.title)}>
                <Volume2 size={14} /> Đọc TTS OLM
              </button>
              <a
                className="olm-btn primary"
                href={`${OLM_URLS.webviewBase}?id=${selectedCategory.id}`}
                target="_blank"
                rel="noreferrer"
                style={{ textDecoration: 'none' }}
              >
                Mở OLM WebView
              </a>
            </div>

            {feedback && (
              <div style={{ textAlign: 'center' }}>
                <LottiePlayer
                  src={feedback === 'correct' ? './assets/animations/emoji-party.json' : './assets/animations/emoji-sad.json'}
                  size={76}
                  loop={false}
                />
              </div>
            )}

            {selectedCategory.content && (
              <div className="olm-card">
                <MathHtml content={selectedCategory.content} />
              </div>
            )}

            {questions.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700 }}>Câu hỏi ({questions.length})</div>
                {questions.map((q, idx) => (
                  <div key={q.id} className="olm-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                      <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--olm-primary)' }}>
                        Câu {idx + 1} · ID #{q.id} {q.q_type ? `· ${q.q_type}` : ''}
                      </span>
                      {q.json_content && (
                        <button className="olm-icon-btn" style={{ height: 26, fontSize: 11 }} onClick={() => convertQuestion(q)}>
                          Render json2html
                        </button>
                      )}
                    </div>
                    {q.static_title && <MathHtml content={q.static_title} />}
                    {convertedHtml[q.id] && (
                      <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid var(--olm-border)' }}>
                        <MathHtml content={convertedHtml[q.id]} />
                      </div>
                    )}
                    {q.json_content && (
                      <details style={{ marginTop: 6 }}>
                        <summary style={{ fontSize: 11.5, cursor: 'pointer', color: 'var(--olm-text-muted)' }}>
                          Xem json_content gốc
                        </summary>
                        <pre className="olm-code">{q.json_content}</pre>
                      </details>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              !selectedCategory.content && (
                <div className="olm-empty">
                  <img src="./assets/icons/empty-state.svg" alt="" />
                  <div>Bài học này hiển thị qua WebView OLM hoặc cần access_token có quyền làm bài.</div>
                </div>
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
}
