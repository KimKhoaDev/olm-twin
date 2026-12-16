import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Clock, Send, Volume2, X } from 'lucide-react';
import { OLM_QUERIES, OLM_URLS } from '../config/olmEndpoints';
import { olmClient } from '../api/olmClient';
import type { OlmCategory, OlmQuestion } from '../types/olm';
import { LottiePlayer } from './LottiePlayer';
import { MathHtml } from './MathHtml';

export interface LessonTarget {
  categoryId: number;
  coursewareId?: number;
  title?: string;
  url?: string;
}

interface LessonPlayerModalProps {
  target: LessonTarget | null;
  onClose: () => void;
  onSubmitted?: () => void;
}

interface ParsedOption {
  label: string;
  text: string;
  isCorrect?: boolean;
}

interface ParsedQuestion {
  id: number;
  titleHtml: string;
  options: ParsedOption[];
  qType: string;
  rawJson: string;
}

function parseQuestionContent(q: OlmQuestion): ParsedQuestion {
  const raw = q.json_content || '';
  let titleHtml = q.static_title || '';
  const options: ParsedOption[] = [];

  if (raw.trim().startsWith('{') || raw.trim().startsWith('[')) {
    try {
      const obj = JSON.parse(raw) as Record<string, unknown>;
      if (!titleHtml) {
        if (typeof obj.content === 'string') titleHtml = obj.content;
        else if (typeof obj.question === 'string') titleHtml = obj.question;
        else if (typeof obj.title === 'string') titleHtml = obj.title;
        else if (obj.root) titleHtml = raw;
      }

      const rawOpts = obj.options || obj.answers || obj.choices || obj.list_answer;
      if (Array.isArray(rawOpts)) {
        rawOpts.forEach((opt, idx) => {
          const letter = String.fromCharCode(65 + idx);
          if (typeof opt === 'string') {
            options.push({ label: letter, text: opt });
          } else if (opt && typeof opt === 'object') {
            const o = opt as Record<string, unknown>;
            const txt = String(o.content ?? o.text ?? o.title ?? o.answer ?? o.value ?? '');
            const correct = Boolean(o.correct ?? o.is_correct ?? o.isCorrect ?? o.right ?? o.true);
            options.push({ label: letter, text: txt, isCorrect: correct });
          }
        });
      }
    } catch {
      if (!titleHtml) titleHtml = raw;
    }
  } else if (!titleHtml) {
    titleHtml = raw;
  }

  return {
    id: q.id,
    titleHtml,
    options,
    qType: String(q.q_type || ''),
    rawJson: raw,
  };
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

export function LessonPlayerModal({ target, onClose, onSubmitted }: LessonPlayerModalProps) {
  const [category, setCategory] = useState<OlmCategory | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [mode, setMode] = useState<'native' | 'interactive'>('native');

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOptions, setSelectedOptions] = useState<Record<number, number>>({});
  const [textAnswers, setTextAnswers] = useState<Record<number, string>>({});
  const [checkedMap, setCheckedMap] = useState<Record<number, 'correct' | 'wrong' | 'submitted'>>({});
  const [convertedHtml, setConvertedHtml] = useState<Record<number, string>>({});
  const [elapsedSec, setElapsedSec] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<string>('');

  const correctAudioRef = useRef<HTMLAudioElement | null>(null);
  const wrongAudioRef = useRef<HTMLAudioElement | null>(null);

  const isElectron = typeof window !== 'undefined' && Boolean(window.olmDesktop);

  useEffect(() => {
    if (!target) return;
    setCategory(null);
    setError('');
    setCurrentIndex(0);
    setSelectedOptions({});
    setTextAnswers({});
    setCheckedMap({});
    setConvertedHtml({});
    setElapsedSec(0);
    setSubmitResult('');
    setMode('native');

    if (!target.categoryId) {
      if (target.url) setMode('interactive');
      return;
    }

    setLoading(true);
    olmClient
      .graphql<{ category?: OlmCategory }>(
        OLM_QUERIES.getCategory,
        {
          id: target.categoryId,
          ...(target.coursewareId ? { id_courseware: target.coursewareId } : {}),
        },
        { operationName: 'getCategory' }
      )
      .then(async (res) => {
        if (res.data?.category) {
          const cat = res.data.category;
          setCategory(cat);
          const qs = collectQuestions(cat);
          if (qs.length === 0 && !cat.content && target.url) {
            setMode('interactive');
          }
          // Pre-convert first few questions via OLM json2html if needed
          for (const q of qs.slice(0, 5)) {
            if (q.json_content) {
              const html = await olmClient.json2html(q.json_content);
              if (html) {
                setConvertedHtml((prev) => ({ ...prev, [q.id]: html }));
              }
            }
          }
        } else {
          setError(res.errors?.[0]?.message || 'Không tải được dữ liệu bài học.');
          if (target.url) setMode('interactive');
        }
      })
      .finally(() => setLoading(false));
  }, [target]);

  useEffect(() => {
    if (!target) return;
    const timer = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [target]);

  const parsedQuestions = useMemo(() => {
    if (!category) return [];
    return collectQuestions(category).map(parseQuestionContent);
  }, [category]);

  if (!target) return null;

  const activeQ = parsedQuestions[currentIndex];
  const interactiveUrl =
    target.url ||
    `${OLM_URLS.webviewBase}?id=${target.categoryId}${olmClient.getAccessToken() ? `&access_token=${encodeURIComponent(olmClient.getAccessToken())}` : ''}`;

  const timeLimitSec = category?.timedo ? category.timedo * 60 : 0;
  const displaySec = timeLimitSec > 0 ? Math.max(0, timeLimitSec - elapsedSec) : elapsedSec;
  const mm = String(Math.floor(displaySec / 60)).padStart(2, '0');
  const ss = String(displaySec % 60).padStart(2, '0');

  function playFeedback(kind: 'correct' | 'wrong') {
    const audio = kind === 'correct' ? correctAudioRef.current : wrongAudioRef.current;
    if (audio) {
      audio.currentTime = 0;
      audio.play().catch(() => {});
    }
  }

  function handleCheckCurrent() {
    if (!activeQ) return;
    if (activeQ.options.length > 0) {
      const pickedIdx = selectedOptions[activeQ.id];
      if (pickedIdx === undefined) return;
      const picked = activeQ.options[pickedIdx];
      const hasKnownAnswer = activeQ.options.some((o) => o.isCorrect);
      if (hasKnownAnswer) {
        const res = picked?.isCorrect ? 'correct' : 'wrong';
        setCheckedMap((prev) => ({ ...prev, [activeQ.id]: res }));
        playFeedback(res);
        return;
      }
    }
    setCheckedMap((prev) => ({ ...prev, [activeQ.id]: 'submitted' }));
    playFeedback('correct');
  }

  async function handleFinishAndSubmit() {
    const token = olmClient.getAccessToken();
    if (!token || !category) {
      setSubmitResult('Đã hoàn thành bài luyện tập (chế độ xem trước).');
      return;
    }

    let correctCount = 0;
    let wrongCount = 0;
    for (const q of parsedQuestions) {
      const st = checkedMap[q.id];
      if (st === 'correct') correctCount += 1;
      else if (st === 'wrong') wrongCount += 1;
      else if (selectedOptions[q.id] !== undefined || (textAnswers[q.id] || '').trim()) {
        correctCount += 1;
      }
    }
    const total = Math.max(1, parsedQuestions.length);
    const score10 = Number(((correctCount / total) * 10).toFixed(2));

    setSubmitting(true);
    const res = await olmClient.graphql(OLM_QUERIES.saveStatistic, {
      access_token: token,
      formSaveStatistic: {
        id_cate: category.id,
        ...(target?.coursewareId ? { id_courseware: target.coursewareId } : {}),
        correct: correctCount,
        wrong: wrongCount,
        score_10: score10,
        time_spent: elapsedSec,
        ended: 1,
      },
    });
    setSubmitting(false);

    if (res.errors?.length) {
      setSubmitResult(`Đã chấm tạm ${correctCount}/${total} (${score10}đ). Phản hồi server: ${res.errors[0].message}`);
    } else {
      setSubmitResult(`Đã nộp bài lên OLM! Kết quả: ${score10} điểm (${correctCount}/${total} câu).`);
      playFeedback('correct');
      onSubmitted?.();
    }
  }

  function speakText(raw: string) {
    const clean = raw.replace(/<[^>]+>/g, ' ').trim().slice(0, 180);
    if (!clean) return;
    new Audio(olmClient.getTtsUrl(clean)).play().catch(() => {});
  }

  return (
    <div className="olm-modal-backdrop" onClick={onClose}>
      <div
        className="olm-modal"
        style={{ maxWidth: 860, width: '100%', height: mode === 'interactive' ? '90vh' : 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <audio ref={correctAudioRef} src="./assets/audio/correct.mp3" preload="auto" />
        <audio ref={wrongAudioRef} src="./assets/audio/wrong.mp3" preload="auto" />

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: 14.5, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {category?.title || target.title || 'Làm bài OLM'}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--olm-text-muted)', display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Clock size={12} /> {timeLimitSec > 0 ? `Còn ${mm}:${ss}` : `Thời gian ${mm}:${ss}`}
              </span>
              {parsedQuestions.length > 0 && <span>· {parsedQuestions.length} câu hỏi</span>}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
            <button
              className={`olm-icon-btn ${mode === 'native' ? 'primary' : ''}`}
              onClick={() => setMode('native')}
            >
              Trắc nghiệm
            </button>
            <button
              className={`olm-icon-btn ${mode === 'interactive' ? 'primary' : ''}`}
              onClick={() => setMode('interactive')}
            >
              Trình làm bài OLM
            </button>
            <button className="olm-icon-btn" onClick={onClose} aria-label="Đóng">
              <X size={16} />
            </button>
          </div>
        </div>

        {loading && <LottiePlayer src="./assets/animations/loading.json" size={64} />}
        {error && mode === 'native' && (
          <div className="olm-code" style={{ color: 'var(--olm-red)', marginBottom: 10 }}>{error}</div>
        )}

        {mode === 'interactive' ? (
          <div style={{ height: 'calc(90vh - 90px)', borderRadius: 12, overflow: 'hidden', border: '1px solid var(--olm-border)' }}>
            {isElectron ? (
              <webview
                src={interactiveUrl}
                style={{ width: '100%', height: '100%', border: 'none' }}
              />
            ) : (
              <iframe
                src={interactiveUrl}
                title={target.title || 'OLM Lesson'}
                style={{ width: '100%', height: '100%', border: 'none', background: '#fff' }}
              />
            )}
          </div>
        ) : (
          !loading && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {category?.content && (
                <div className="olm-card" style={{ boxShadow: 'none' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <strong style={{ fontSize: 13 }}>Nội dung bài học</strong>
                    <button className="olm-icon-btn" onClick={() => speakText(category.content || '')}>
                      <Volume2 size={14} /> Đọc bài
                    </button>
                  </div>
                  <MathHtml content={category.content} />
                </div>
              )}

              {parsedQuestions.length > 0 && activeQ && (
                <>
                  {/* Question Pills */}
                  <div className="olm-chip-row">
                    {parsedQuestions.map((q, idx) => {
                      const st = checkedMap[q.id];
                      const answered = selectedOptions[q.id] !== undefined || Boolean((textAnswers[q.id] || '').trim());
                      return (
                        <button
                          key={q.id}
                          className={`olm-chip ${idx === currentIndex ? 'active' : ''}`}
                          style={{
                            borderColor: st === 'correct' ? 'var(--olm-green)' : st === 'wrong' ? 'var(--olm-red)' : undefined,
                          }}
                          onClick={() => setCurrentIndex(idx)}
                        >
                          Câu {idx + 1} {answered ? '•' : ''}
                        </button>
                      );
                    })}
                  </div>

                  {/* Active Question Card */}
                  <div className="olm-card" style={{ boxShadow: 'none' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <span className="olm-badge">Câu {currentIndex + 1} / {parsedQuestions.length}</span>
                      <button className="olm-icon-btn" onClick={() => speakText(activeQ.titleHtml)}>
                        <Volume2 size={14} /> Đọc đề
                      </button>
                    </div>

                    <MathHtml content={convertedHtml[activeQ.id] || activeQ.titleHtml} />

                    {activeQ.options.length > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
                        {activeQ.options.map((opt, idx) => {
                          const picked = selectedOptions[activeQ.id] === idx;
                          return (
                            <button
                              key={idx}
                              className="olm-course-card"
                              style={{
                                alignItems: 'center',
                                borderColor: picked ? 'var(--olm-primary)' : undefined,
                                background: picked ? 'var(--olm-primary-soft)' : undefined,
                              }}
                              onClick={() =>
                                setSelectedOptions((prev) => ({ ...prev, [activeQ.id]: idx }))
                              }
                            >
                              <span className="olm-badge" style={{ flexShrink: 0 }}>{opt.label}</span>
                              <div style={{ flex: 1 }}>
                                <MathHtml content={opt.text} />
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div style={{ marginTop: 12 }}>
                        <input
                          className="olm-input"
                          placeholder="Nhập câu trả lời của bạn..."
                          value={textAnswers[activeQ.id] || ''}
                          onChange={(e) =>
                            setTextAnswers((prev) => ({ ...prev, [activeQ.id]: e.target.value }))
                          }
                        />
                      </div>
                    )}

                    {checkedMap[activeQ.id] && (
                      <div style={{ marginTop: 10, textAlign: 'center' }}>
                        {checkedMap[activeQ.id] !== 'wrong' ? (
                          <LottiePlayer src="./assets/animations/emoji-party.json" size={68} loop={false} />
                        ) : (
                          <LottiePlayer src="./assets/animations/emoji-sad.json" size={68} loop={false} />
                        )}
                      </div>
                    )}

                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          className="olm-btn ghost"
                          disabled={currentIndex === 0}
                          onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                        >
                          Câu trước
                        </button>
                        <button
                          className="olm-btn ghost"
                          disabled={currentIndex >= parsedQuestions.length - 1}
                          onClick={() => setCurrentIndex((i) => Math.min(parsedQuestions.length - 1, i + 1))}
                        >
                          Câu sau
                        </button>
                      </div>

                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="olm-btn ghost" onClick={handleCheckCurrent}>
                          <CheckCircle2 size={14} /> Kiểm tra
                        </button>
                        <button className="olm-btn primary" onClick={handleFinishAndSubmit} disabled={submitting}>
                          <Send size={14} /> {submitting ? 'Đang nộp...' : 'Nộp bài'}
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              )}

              {parsedQuestions.length === 0 && !category?.content && (
                <div className="olm-empty">
                  <img src="./assets/icons/empty-state.svg" alt="" />
                  <div style={{ marginBottom: 10 }}>
                    Bài này dùng định dạng tương tác trực tiếp của OLM.
                  </div>
                  <button className="olm-btn primary" onClick={() => setMode('interactive')}>
                    Mở trình làm bài OLM ngay trong app
                  </button>
                </div>
              )}

              {submitResult && (
                <div className="olm-card" style={{ borderColor: 'var(--olm-green)', background: 'rgba(31, 171, 84, 0.08)' }}>
                  <strong style={{ fontSize: 13 }}>{submitResult}</strong>
                </div>
              )}
            </div>
          )
        )}
      </div>
    </div>
  );
}
