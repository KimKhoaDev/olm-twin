import { useCallback, useEffect, useMemo, useState } from 'react';
import { Bell, Bookmark, KeyRound, LogIn, LogOut, MessageCircle, Moon, Plus, RefreshCw, Search, ShieldCheck, Sun, Terminal, Users } from 'lucide-react';
import { OLM_QUERIES, OLM_URLS } from './config/olmEndpoints';
import { olmClient, type TransportMode } from './api/olmClient';
import type {
  AppTab,
  OlmClassCourseware,
  OlmClassGroup,
  OlmCourse,
  OlmDiscussPost,
  OlmFriend,
  OlmNewsPost,
  OlmRecentStat,
  OlmSubject,
  OlmUser,
  OlmVipPackage,
} from './types/olm';

function formatOlmDate(raw?: string | number | null): string {
  if (raw === undefined || raw === null || raw === '') return '';
  const num = Number(raw);
  let ms = NaN;
  if (!Number.isNaN(num) && num > 100000000) {
    ms = num < 10000000000 ? num * 1000 : num;
  } else {
    const parsed = Date.parse(String(raw));
    if (!Number.isNaN(parsed)) ms = parsed;
  }
  if (Number.isNaN(ms)) return String(raw);
  return new Date(ms).toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
import { LottiePlayer } from './components/LottiePlayer';
import { MathHtml } from './components/MathHtml';
import { LoginModal } from './components/LoginModal';
import { CourseViewerModal } from './components/CourseViewerModal';
import { InspectorDrawer } from './components/InspectorDrawer';
import { NotificationsModal } from './components/NotificationsModal';
import { QaDetailModal } from './components/QaDetailModal';
import { ClassDetailModal } from './components/ClassDetailModal';
import { LessonPlayerModal, type LessonTarget } from './components/LessonPlayerModal';
import { MessagesModal } from './components/MessagesModal';
import { CollectionsModal } from './components/CollectionsModal';

const NAV_TABS: Array<{ id: AppTab; label: string; icon: string; activeIcon: string }> = [
  { id: 'dashboard', label: 'Tổng quan', icon: './assets/icons/app/dashboard.svg', activeIcon: './assets/icons/app/dashboard-selected.svg' },
  { id: 'assignments', label: 'Bài tập', icon: './assets/icons/app/assignment.svg', activeIcon: './assets/icons/app/assignment-selected.svg' },
  { id: 'room', label: 'Lớp học', icon: './assets/icons/app/room.svg', activeIcon: './assets/icons/app/room-selected.svg' },
  { id: 'courses', label: 'Khóa học', icon: './assets/icons/app/course.svg', activeIcon: './assets/icons/app/course-selected.svg' },
  { id: 'materials', label: 'Học liệu', icon: './assets/icons/app/learning-materials.svg', activeIcon: './assets/icons/app/learning-materials-selected.svg' },
  { id: 'qa', label: 'Hỏi đáp', icon: './assets/icons/app/question.svg', activeIcon: './assets/icons/app/question-selected.svg' },
  { id: 'profile', label: 'Cá nhân', icon: './assets/icons/app/profile.svg', activeIcon: './assets/icons/app/profile-selected.svg' },
];

const RANK_BADGES = [
  { key: 'preschool', label: 'Mầm non', img: './assets/icons/achievement/rank-preschool.png', minStars: 0 },
  { key: 'newbie', label: 'Tân binh', img: './assets/icons/achievement/rank-newbie.png', minStars: 50 },
  { key: 'diligent', label: 'Chăm chỉ', img: './assets/icons/achievement/rank-diligent.png', minStars: 200 },
  { key: 'wise', label: 'Thông thái', img: './assets/icons/achievement/rank-wise.png', minStars: 600 },
  { key: 'master', label: 'Cao thủ', img: './assets/icons/achievement/rank-master.png', minStars: 1500 },
  { key: 'grandmaster', label: 'Đại kiện tướng', img: './assets/icons/achievement/rank-grandmaster.png', minStars: 4000 },
  { key: 'champion', label: 'Quán quân', img: './assets/icons/achievement/rank-champion.png', minStars: 10000 },
];

export function App() {
  const [tab, setTab] = useState<AppTab>('dashboard');
  const [theme, setTheme] = useState<'light' | 'dark'>(() =>
    localStorage.getItem('olm_twin_theme') === 'dark' ? 'dark' : 'light'
  );
  const [transport, setTransport] = useState<TransportMode>(() => olmClient.getTransportMode());
  const [selectedGrade, setSelectedGrade] = useState<number>(8);
  const [selectedSubjectId, setSelectedSubjectId] = useState<number | null>(null);
  const [courseSearch, setCourseSearch] = useState('');

  const [subjects, setSubjects] = useState<OlmSubject[]>([]);
  const [courses, setCourses] = useState<OlmCourse[]>([]);
  const [myCourses, setMyCourses] = useState<OlmCourse[]>([]);
  const [newsPosts, setNewsPosts] = useState<OlmNewsPost[]>([]);
  const [vipPackages, setVipPackages] = useState<OlmVipPackage[]>([]);
  const [user, setUser] = useState<OlmUser | null>(null);
  const [friends, setFriends] = useState<OlmFriend[]>([]);
  const [recentStats, setRecentStats] = useState<OlmRecentStat[]>([]);
  const [assignedCoursewares, setAssignedCoursewares] = useState<OlmClassCourseware[]>([]);
  const [assignmentFilter, setAssignmentFilter] = useState<'all' | 'todo' | 'done' | 'expired'>('all');
  const [groups, setGroups] = useState<OlmClassGroup[]>([]);
  const [discussPosts, setDiscussPosts] = useState<OlmDiscussPost[]>([]);
  const [notiCount, setNotiCount] = useState<number>(0);

  const [loadingPublic, setLoadingPublic] = useState(false);
  const [loadingPrivate, setLoadingPrivate] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [notiOpen, setNotiOpen] = useState(false);
  const [messagesOpen, setMessagesOpen] = useState(false);
  const [collectionsOpen, setCollectionsOpen] = useState(false);
  const [changePassOpen, setChangePassOpen] = useState(false);
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [passStatus, setPassStatus] = useState('');
  const [activeCourse, setActiveCourse] = useState<OlmCourse | null>(null);
  const [activeLesson, setActiveLesson] = useState<LessonTarget | null>(null);
  const [activeQaPost, setActiveQaPost] = useState<OlmDiscussPost | null>(null);
  const [qaComposeOpen, setQaComposeOpen] = useState(false);
  const [activeGroup, setActiveGroup] = useState<OlmClassGroup | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('olm_twin_theme', theme);
  }, [theme]);

  const loadPublicData = useCallback(async (grade: number) => {
    setLoadingPublic(true);
    const [subjRes, recRes, newsRes, vipRes] = await Promise.all([
      olmClient.graphql<{ listSubject?: OlmSubject[] }>(OLM_QUERIES.listSubject, { grade }),
      olmClient.graphql<{ recommendCourses?: OlmCourse[] }>(OLM_QUERIES.recommendCourses, {
        grades: [grade],
        featured: 1,
      }),
      olmClient.graphql<{ listPost?: OlmNewsPost[] }>(OLM_QUERIES.listPost, { filter: {} }),
      olmClient.graphql<{ v2getListDetailPackageVip?: OlmVipPackage[] }>(
        OLM_QUERIES.v2getListDetailPackageVip,
        { durations: ['1_month', '3_months', '6_months', '1_year'] }
      ),
    ]);

    if (subjRes.data?.listSubject) setSubjects(subjRes.data.listSubject);
    if (recRes.data?.recommendCourses) setCourses(recRes.data.recommendCourses);
    if (newsRes.data?.listPost) setNewsPosts(newsRes.data.listPost);
    if (vipRes.data?.v2getListDetailPackageVip) setVipPackages(vipRes.data.v2getListDetailPackageVip);
    setLoadingPublic(false);
  }, []);

  const loadAuthenticatedData = useCallback(async () => {
    const token = olmClient.getAccessToken();
    if (!token) {
      setUser(null);
      setMyCourses([]);
      setRecentStats([]);
      setAssignedCoursewares([]);
      setGroups([]);
      setDiscussPosts([]);
      setFriends([]);
      setNotiCount(0);
      return;
    }

    setLoadingPrivate(true);
    const uid = olmClient.getUserId();
    const [userRes, myCourseRes, statsRes, groupRes, discussRes, notiRes, friendRes] = await Promise.all([
      olmClient.graphql<{ v2GetUser?: OlmUser }>(OLM_QUERIES.v2GetUser, {
        access_token: token,
        ...(uid ? { iduser: uid } : {}),
      }),
      olmClient.graphql<{ myCourses?: { edges?: Array<{ node?: { course?: OlmCourse } }> } }>(
        OLM_QUERIES.getListMyCourse,
        { access_token: token, filter: {}, first: 12 }
      ),
      olmClient.graphql<{ listRecentStatistics?: OlmRecentStat[] }>(
        OLM_QUERIES.listRecentStatistics,
        { access_token: token }
      ),
      olmClient.graphql<{ listGroupOfStudent?: OlmClassGroup[] }>(
        OLM_QUERIES.listGroupOfStudent,
        { access_token: token }
      ),
      olmClient.graphql<{ listDiscussPost?: { edges?: Array<{ node?: OlmDiscussPost }> } }>(
        OLM_QUERIES.listDiscussPost,
        { access_token: token, filter: {}, first: 15 }
      ),
      olmClient.graphql<{ countNoti?: number }>(OLM_QUERIES.countNoti, {
        access_token: token,
        status: 0,
      }),
      olmClient.graphql<{ fetchListFriend?: { edges?: Array<{ node?: OlmFriend }> } }>(
        OLM_QUERIES.fetchListFriend,
        { access_token: token, filter: {}, first: 15 }
      ),
    ]);

    if (userRes.data?.v2GetUser) setUser(userRes.data.v2GetUser);
    if (myCourseRes.data?.myCourses?.edges) {
      setMyCourses(
        myCourseRes.data.myCourses.edges.map((e) => e.node?.course).filter((c): c is OlmCourse => Boolean(c))
      );
    }
    if (statsRes.data?.listRecentStatistics) setRecentStats(statsRes.data.listRecentStatistics);
    if (groupRes.data?.listGroupOfStudent) {
      const groupList = groupRes.data.listGroupOfStudent;
      setGroups(groupList);
      // Fetch assigned homework across all classes of the user
      if (groupList.length > 0) {
        const cwResponses = await Promise.all(
          groupList.map((g) =>
            olmClient.graphql<{ coursewares?: { edges?: Array<{ node?: OlmClassCourseware }> } }>(
              OLM_QUERIES.listClassesCourseware,
              { access_token: token, filter: { id_group: Number(g._id) }, first: 40 }
            )
          )
        );
        const byId = new Map<string, OlmClassCourseware>();
        for (const r of cwResponses) {
          for (const edge of r.data?.coursewares?.edges || []) {
            const node = edge.node;
            if (node) {
              const key = String(node._id || `${node.id_group}-${node.id_skill}-${node.title || ''}`);
              if (!byId.has(key)) byId.set(key, node);
            }
          }
        }
        setAssignedCoursewares(Array.from(byId.values()));
      } else {
        setAssignedCoursewares([]);
      }
    }
    if (discussRes.data?.listDiscussPost?.edges) {
      setDiscussPosts(
        discussRes.data.listDiscussPost.edges.map((e) => e.node).filter((p): p is OlmDiscussPost => Boolean(p))
      );
    }
    if (typeof notiRes.data?.countNoti === 'number') setNotiCount(notiRes.data.countNoti);
    if (friendRes.data?.fetchListFriend?.edges) {
      setFriends(
        friendRes.data.fetchListFriend.edges.map((e) => e.node).filter((f): f is OlmFriend => Boolean(f))
      );
    }

    setLoadingPrivate(false);
  }, []);

  useEffect(() => {
    loadPublicData(selectedGrade);
  }, [selectedGrade, loadPublicData]);

  useEffect(() => {
    loadAuthenticatedData();
  }, [loadAuthenticatedData]);

  const filteredCourses = useMemo(() => {
    const source = myCourses.length > 0 && tab === 'dashboard' ? myCourses : courses;
    return source.filter((c) => {
      const matchSubj = !selectedSubjectId || c.subject_details?.id === selectedSubjectId;
      const matchQuery = !courseSearch.trim() || c.name.toLowerCase().includes(courseSearch.trim().toLowerCase());
      return matchSubj && matchQuery;
    });
  }, [courses, myCourses, selectedSubjectId, courseSearch, tab]);

  const isLoggedIn = Boolean(user || olmClient.getAccessToken());
  const displayName = user?.name || user?.username || (isLoggedIn ? 'Thành viên OLM' : 'Khách');
  const filteredAssignments = useMemo(() => {
    const now = Date.now();
    return assignedCoursewares.filter((cw) => {
      const done = Boolean(cw.static?.score !== undefined || cw.static?.score_10 !== undefined || cw.static?.labelStatic);
      const expNum = Number(cw.expired);
      const expMs = !Number.isNaN(expNum) && expNum > 100000000 ? (expNum < 10000000000 ? expNum * 1000 : expNum) : Date.parse(String(cw.expired || ''));
      const isExpired = !Number.isNaN(expMs) && expMs < now && !done;
      if (assignmentFilter === 'done') return done;
      if (assignmentFilter === 'expired') return isExpired;
      if (assignmentFilter === 'todo') return !done && !isExpired;
      return true;
    });
  }, [assignedCoursewares, assignmentFilter]);

  const currentRank = useMemo(() => {
    const stars = user?.starAllYearOfUser ?? 0;
    let chosen = RANK_BADGES[0];
    for (const r of RANK_BADGES) {
      if (stars >= r.minStars) chosen = r;
    }
    return chosen;
  }, [user]);

  function toggleTransport() {
    const next: TransportMode = transport === 'direct' ? 'proxy' : 'direct';
    olmClient.setTransportMode(next);
    setTransport(next);
    loadPublicData(selectedGrade);
    loadAuthenticatedData();
  }

  function handleLogout() {
    olmClient.setAccessToken('', '');
    loadAuthenticatedData();
  }

  return (
    <div className="olm-viewport">
      <div className="olm-shell">
        <header className="olm-topbar">
          <div className="olm-topbar-brand">
            <img src="./assets/icons/app/olm.svg" alt="OLM" className="olm-topbar-logo" />
          </div>
          <div className="olm-topbar-actions">
            <button
              className="olm-icon-btn"
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              title="Đổi giao diện Sáng / Tối"
            >
              {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
            </button>

            <button
              className="olm-icon-btn"
              onClick={() => {
                loadPublicData(selectedGrade);
                loadAuthenticatedData();
              }}
              title="Tải lại từ server OLM"
            >
              <RefreshCw size={15} />
            </button>

            {isLoggedIn ? (
              <>
                <button className="olm-icon-btn" onClick={() => setMessagesOpen(true)} title="Tin nhắn OLM">
                  <MessageCircle size={15} />
                </button>
                <button className="olm-icon-btn primary" onClick={() => setNotiOpen(true)} title="Thông báo">
                  <Bell size={14} />
                  <span>{notiCount}</span>
                </button>
              </>
            ) : (
              <button className="olm-icon-btn primary" onClick={() => setLoginOpen(true)}>
                <LogIn size={14} />
                <span>Đăng nhập</span>
              </button>
            )}
          </div>
        </header>

        <main className="olm-main">
          {tab === 'dashboard' && (
            <>
              <section className="olm-card olm-hero">
                <div>
                  <h2>{`Chào ${displayName}!`}</h2>
                  <p>
                    {isLoggedIn
                      ? `${user?.starAllYearOfUser ?? 0} sao · ${user?.statUser?.total_score ?? 0} điểm · Hạng ${currentRank.label}`
                      : 'Nền tảng học trực tuyến OLM · Học thông minh, luyện tập hiệu quả'}
                  </p>
                </div>
                <div style={{ flexShrink: 0 }}>
                  <LottiePlayer
                    src={isLoggedIn ? './assets/animations/emoji-face-star.json' : './assets/animations/emoji-wink.json'}
                    size={54}
                  />
                </div>
              </section>

              <section className="olm-quick-grid">
                <button className="olm-quick-tile" onClick={() => setTab('assignments')}>
                  <img src="./assets/icons/app/assigned-homework.svg" alt="" />
                  <span>Bài tập</span>
                </button>
                <button className="olm-quick-tile" onClick={() => setTab('room')}>
                  <img src="./assets/icons/app/room-selected.svg" alt="" />
                  <span>Lớp học</span>
                </button>
                <button className="olm-quick-tile" onClick={() => (isLoggedIn ? setMessagesOpen(true) : setLoginOpen(true))}>
                  <img src="./assets/icons/conversation.svg" alt="" />
                  <span>Tin nhắn</span>
                </button>
                <button className="olm-quick-tile" onClick={() => (isLoggedIn ? setCollectionsOpen(true) : setLoginOpen(true))}>
                  <img src="./assets/icons/book.svg" alt="" />
                  <span>Bộ sưu tập</span>
                </button>
              </section>

              <section className="olm-card">
                <div className="olm-section-header">
                  <h3 className="olm-section-title">Chọn khối lớp</h3>
                  <span className="olm-badge orange">Lớp {selectedGrade}</span>
                </div>
                <div className="olm-chip-row">
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((g) => (
                    <button
                      key={g}
                      className={`olm-chip ${selectedGrade === g ? 'active' : ''}`}
                      onClick={() => {
                        setSelectedGrade(g);
                        setSelectedSubjectId(null);
                      }}
                    >
                      Lớp {g}
                    </button>
                  ))}
                </div>
              </section>

              <section className="olm-card">
                <div className="olm-section-header">
                  <h3 className="olm-section-title">Khóa học nổi bật ({filteredCourses.length})</h3>
                  <button className="olm-icon-btn" onClick={() => setTab('courses')}>
                    Xem tất cả
                  </button>
                </div>
                {loadingPublic ? (
                  <LottiePlayer src="./assets/animations/loading.json" size={76} />
                ) : filteredCourses.length > 0 ? (
                  <div className="olm-course-grid">
                    {filteredCourses.slice(0, 6).map((c) => (
                      <button key={c.id} className="olm-course-card" onClick={() => setActiveCourse(c)}>
                        <img
                          className="olm-course-thumb"
                          src={c.image || './icon.png'}
                          alt={c.name}
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = './icon.png';
                          }}
                        />
                        <div style={{ flex: 1 }}>
                          <h4 className="olm-course-title">{c.name}</h4>
                          <div className="olm-course-meta">
                            <span>Lớp {c.grade}</span>
                            {c.subject_details?.title && <span>· {c.subject_details.title}</span>}
                            {c.countCate !== undefined && <span>· {c.countCate} bài</span>}
                          </div>
                          {typeof c.progressCourse === 'number' && (
                            <div className="olm-progress-bar">
                              <div
                                className="olm-progress-fill"
                                style={{ width: `${Math.max(4, Math.min(100, Math.round(c.progressCourse)))}%` }}
                              />
                            </div>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="olm-empty">
                    <img src="./assets/icons/empty-state.svg" alt="" />
                    <div>Không có khóa học cho khối lớp này.</div>
                  </div>
                )}
              </section>

              {newsPosts.length > 0 && (
                <section className="olm-card">
                  <div className="olm-section-header">
                    <h3 className="olm-section-title">Tin tức OLM</h3>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {newsPosts.slice(0, 4).map((post) => (
                      <div key={post.id} style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                        {post.image && (
                          <img
                            src={post.image}
                            alt=""
                            style={{ width: 64, height: 48, borderRadius: 8, objectFit: 'cover' }}
                          />
                        )}
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 700 }}>{post.title}</div>
                          {post.des && (
                            <div style={{ fontSize: 11.5, color: 'var(--olm-text-muted)' }}>
                              {post.des.slice(0, 80)}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}

          {tab === 'courses' && (
            <>
              <section className="olm-card">
                <div className="olm-section-header">
                  <h3 className="olm-section-title">Khóa học Lớp {selectedGrade}</h3>
                  <span className="olm-badge">{filteredCourses.length} khóa</span>
                </div>
                <div style={{ position: 'relative', marginBottom: 10 }}>
                  <Search size={15} style={{ position: 'absolute', left: 10, top: 11, color: 'var(--olm-text-muted)' }} />
                  <input
                    className="olm-input"
                    style={{ paddingLeft: 32 }}
                    placeholder="Tìm tên khóa học..."
                    value={courseSearch}
                    onChange={(e) => setCourseSearch(e.target.value)}
                  />
                </div>
                <div className="olm-chip-row" style={{ marginBottom: 8 }}>
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((g) => (
                    <button
                      key={g}
                      className={`olm-chip ${selectedGrade === g ? 'active' : ''}`}
                      onClick={() => {
                        setSelectedGrade(g);
                        setSelectedSubjectId(null);
                      }}
                    >
                      Lớp {g}
                    </button>
                  ))}
                </div>
                <div className="olm-chip-row">
                  <button
                    className={`olm-chip ${selectedSubjectId === null ? 'active' : ''}`}
                    onClick={() => setSelectedSubjectId(null)}
                  >
                    Tất cả môn
                  </button>
                  {subjects.map((s) => (
                    <button
                      key={s.id}
                      className={`olm-chip ${selectedSubjectId === s.id ? 'active' : ''}`}
                      onClick={() => setSelectedSubjectId(s.id)}
                    >
                      {s.title}
                    </button>
                  ))}
                </div>
              </section>

              <div className="olm-course-grid">
                {loadingPublic ? (
                  <div className="olm-card">
                    <LottiePlayer src="./assets/animations/loading.json" size={76} />
                  </div>
                ) : (
                  filteredCourses.map((c) => (
                    <button key={c.id} className="olm-course-card" onClick={() => setActiveCourse(c)}>
                      <img
                        className="olm-course-thumb"
                        src={c.image || './icon.png'}
                        alt={c.name}
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = './icon.png';
                        }}
                      />
                      <div>
                        <h4 className="olm-course-title">{c.name}</h4>
                        <div className="olm-course-meta">
                          <span>Lớp {c.grade}</span>
                          {c.subject_details?.title && <span>· {c.subject_details.title}</span>}
                          {c.totalContest !== undefined && <span>· {c.totalContest} bài tập</span>}
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </>
          )}

          {tab === 'materials' && (
            <section className="olm-card">
              <div className="olm-section-header">
                <h3 className="olm-section-title">Học liệu theo môn (Lớp {selectedGrade})</h3>
                <span className="olm-badge green">{subjects.length} môn</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                {subjects.map((s) => (
                  <button
                    key={s.id}
                    className="olm-card"
                    style={{ padding: 12, textAlign: 'left', cursor: 'pointer', boxShadow: 'none' }}
                    onClick={() => {
                      setSelectedSubjectId(s.id);
                      setTab('courses');
                    }}
                  >
                    <div style={{ fontSize: 13.5, fontWeight: 700, marginBottom: 4 }}>{s.title}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--olm-text-muted)' }}>
                      Môn ID #{s.id} · Khối {selectedGrade}
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {tab === 'assignments' && (
            <>
              <section className="olm-card">
                <div className="olm-section-header">
                  <h3 className="olm-section-title">Bài tập được giao ({filteredAssignments.length})</h3>
                  <img src="./assets/icons/app/assigned-homework.svg" alt="" style={{ width: 24, height: 24 }} />
                </div>
                {!isLoggedIn ? (
                  <div className="olm-empty">
                    <img src="./assets/icons/empty-state.svg" alt="" />
                    <div style={{ marginBottom: 10 }}>Đăng nhập tài khoản OLM để tải toàn bộ bài tập được giao từ lớp học.</div>
                    <button className="olm-btn primary" onClick={() => setLoginOpen(true)}>
                      Đăng nhập ngay
                    </button>
                  </div>
                ) : loadingPrivate ? (
                  <LottiePlayer src="./assets/animations/loading.json" size={76} />
                ) : (
                  <>
                    <div className="olm-chip-row" style={{ marginBottom: 10 }}>
                      {[
                        { id: 'all', label: `Tất cả (${assignedCoursewares.length})`, dot: '' },
                        { id: 'todo', label: 'Chưa hoàn thành', dot: '#5252ff' },
                        { id: 'done', label: 'Đã hoàn thành', dot: '#1fab54' },
                        { id: 'expired', label: 'Hết hạn', dot: '#e84d39' },
                      ].map((f) => (
                        <button
                          key={f.id}
                          className={`olm-chip ${assignmentFilter === f.id ? 'active' : ''}`}
                          onClick={() => setAssignmentFilter(f.id as typeof assignmentFilter)}
                        >
                          {f.dot && (
                            <span
                              className="olm-status-dot"
                              style={{ background: assignmentFilter === f.id ? '#fff' : f.dot }}
                            />
                          )}
                          {f.label}
                        </button>
                      ))}
                    </div>
                    {filteredAssignments.length > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {filteredAssignments.map((cw, idx) => {
                          const scoreVal = cw.static?.score_10 ?? cw.static?.score;
                          const isDone = scoreVal !== undefined || Boolean(cw.static?.labelStatic);
                          const expNum = Number(cw.expired);
                          const expMs = !Number.isNaN(expNum) && expNum > 100000000 ? (expNum < 10000000000 ? expNum * 1000 : expNum) : Date.parse(String(cw.expired || ''));
                          const isExpired = !isDone && !Number.isNaN(expMs) && expMs < Date.now();
                          const targetUrl = cw._url || cw.url;
                          return (
                            <div key={cw._id || idx} className="olm-card" style={{ padding: 12, boxShadow: 'none' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'flex-start' }}>
                                <strong style={{ fontSize: 13.5 }}>
                                  {cw.title || cw.cate?.title || cw.heading || `Bài tập #${cw.id_skill || cw._id}`}
                                </strong>
                                <span className={`olm-badge ${isDone ? 'green' : isExpired ? 'red' : ''}`}>
                                  {isDone ? (scoreVal !== undefined ? `${scoreVal} điểm` : cw.static?.labelStatic || 'Đã hoàn thành') : isExpired ? 'Hết hạn' : 'Chưa hoàn thành'}
                                </span>
                              </div>
                              <div style={{ fontSize: 11.5, color: 'var(--olm-text-muted)', marginTop: 6, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                                {cw.group?.name && <span>Lớp: {cw.group.name}</span>}
                                {cw.subject_detail?.title && <span>· {cw.subject_detail.title}</span>}
                                {cw.expired && (
                                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                    <img src="./assets/icons/clock.svg" alt="" style={{ width: 13, height: 13 }} />
                                    Hạn nộp {formatOlmDate(cw.expired)}
                                  </span>
                                )}
                              </div>
                              <div style={{ marginTop: 8 }}>
                                <button
                                  className={`olm-btn ${isDone ? 'ghost' : 'primary'}`}
                                  style={{ padding: '6px 12px', fontSize: 12 }}
                                  onClick={() =>
                                    setActiveLesson({
                                      categoryId: cw.cate?.id || cw.id_skill || 0,
                                      coursewareId: cw._id ? Number(cw._id) : undefined,
                                      title: cw.title || cw.cate?.title || cw.heading || 'Bài tập OLM',
                                      url: targetUrl,
                                    })
                                  }
                                >
                                  {isDone ? 'Xem lại / Làm lại' : 'Làm bài ngay'}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="olm-empty">
                        <img src="./assets/icons/empty-state.svg" alt="" />
                        <div>Không có bài tập nào trong mục này.</div>
                      </div>
                    )}
                  </>
                )}
              </section>

              {isLoggedIn && recentStats.length > 0 && (
                <section className="olm-card">
                  <div className="olm-section-header">
                    <h3 className="olm-section-title">Lịch sử làm bài gần đây ({recentStats.length})</h3>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {recentStats.map((st, idx) => (
                      <button
                        key={idx}
                        className="olm-card"
                        style={{ padding: 12, boxShadow: 'none', textAlign: 'left', cursor: 'pointer', width: '100%' }}
                        onClick={() =>
                          st.cate?.id &&
                          setActiveLesson({
                            categoryId: st.cate.id,
                            coursewareId: st.cate.courseware?._id ? Number(st.cate.courseware._id) : undefined,
                            title: st.cate.title,
                          })
                        }
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                          <strong style={{ fontSize: 13 }}>{st.cate?.title || 'Bài luyện tập'}</strong>
                          <span className="olm-badge green">
                            {st.score_10 !== undefined ? `${st.score_10} điểm` : 'Đã làm'}
                          </span>
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--olm-text-muted)', marginTop: 4 }}>
                          Lớp {st.cate?.grade ?? '?'}
                          {st.cate?.static?.time_init ? ` · ${formatOlmDate(st.cate.static.time_init)}` : ''}
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}

          {tab === 'qa' && (
            <section className="olm-card">
              <div className="olm-section-header">
                <h3 className="olm-section-title">Hỏi đáp cộng đồng OLM</h3>
                {isLoggedIn ? (
                  <button className="olm-icon-btn primary" onClick={() => setQaComposeOpen(true)}>
                    <Plus size={14} /> Đặt câu hỏi
                  </button>
                ) : (
                  <span className="olm-badge">KaTeX Math</span>
                )}
              </div>
              {!isLoggedIn ? (
                <div className="olm-empty">
                  <img src="./assets/icons/empty-state.svg" alt="" />
                  <div style={{ marginBottom: 10 }}>Query <code>listDiscussPost</code> yêu cầu <code>access_token</code> của tài khoản OLM.</div>
                  <button className="olm-btn primary" onClick={() => setLoginOpen(true)}>
                    Nhập access_token
                  </button>
                </div>
              ) : loadingPrivate ? (
                <LottiePlayer src="./assets/animations/loading.json" size={76} />
              ) : discussPosts.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {discussPosts.map((p) => (
                    <button
                      key={p._id}
                      className="olm-card"
                      style={{ padding: 12, boxShadow: 'none', textAlign: 'left', cursor: 'pointer', width: '100%' }}
                      onClick={() => setActiveQaPost(p)}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
                        <strong>{p.user?.name || p.user?.username || 'Thành viên OLM'}</strong>
                        <span style={{ color: 'var(--olm-text-muted)' }}>
                          {p.answers ?? 0} trả lời · {p.like ?? 0} thích
                        </span>
                      </div>
                      {p.title && <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 4 }}>{p.title}</div>}
                      <MathHtml content={p.json_content || ''} />
                    </button>
                  ))}
                </div>
              ) : (
                <div className="olm-empty">
                  <img src="./assets/icons/empty-state.svg" alt="" />
                  <div>Không có bài hỏi đáp nào.</div>
                </div>
              )}
            </section>
          )}

          {tab === 'room' && (
            <section className="olm-card">
              <div className="olm-section-header">
                <h3 className="olm-section-title">Lớp học của tôi</h3>
                <span className="olm-badge">{groups.length} lớp</span>
              </div>
              {!isLoggedIn ? (
                <div className="olm-empty">
                  <img src="./assets/icons/class/empty-state.svg" alt="" />
                  <div style={{ marginBottom: 10 }}>Đăng nhập OLM để xem danh sách lớp học, giáo viên, học liệu lớp và chat lớp.</div>
                  <button className="olm-btn primary" onClick={() => setLoginOpen(true)}>
                    Đăng nhập OLM
                  </button>
                </div>
              ) : groups.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {groups.map((g) => (
                    <div
                      key={g._id}
                      className="olm-card"
                      style={{ padding: 12, boxShadow: 'none', cursor: 'pointer' }}
                      onClick={() => setActiveGroup(g)}
                    >
                      <div style={{ fontSize: 14, fontWeight: 700 }}>{g.name || g.group_name}</div>
                      <div style={{ fontSize: 12, color: 'var(--olm-text-muted)', marginTop: 4 }}>
                        Khối {g.grade ?? '?'} · {g.countStudent ?? 0} học sinh · GV: {g.user?.name || '—'}
                      </div>
                      {(g.zoom || g.meet) && (
                        <div style={{ display: 'flex', gap: 8, marginTop: 8 }} onClick={(e) => e.stopPropagation()}>
                          {g.zoom && (
                            <a className="olm-btn ghost" href={g.zoom} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
                              <img src="./assets/icons/class/zoom.svg" alt="" style={{ width: 16, height: 16 }} /> Zoom
                            </a>
                          )}
                          {g.meet && (
                            <a className="olm-btn ghost" href={g.meet} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
                              <img src="./assets/icons/class/google-meet.svg" alt="" style={{ width: 16, height: 16 }} /> Meet
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="olm-empty">
                  <img src="./assets/icons/class/empty-state.svg" alt="" />
                  <div>Bạn chưa tham gia lớp học nào.</div>
                </div>
              )}
            </section>
          )}

          {tab === 'profile' && (
            <>
              <section
                className="olm-card"
                style={{
                  backgroundImage: `linear-gradient(135deg, rgba(255,255,255,0.88), rgba(255,255,255,0.78)), url('${user?.iVIP ? './assets/images/bg-profile-vip.png' : './assets/images/bg-profile.png'}')`,
                  backgroundSize: 'cover',
                  color: '#1b1f2a',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <img
                    src={user?.avatarInfo?.image || './assets/images/avatar-0.png'}
                    alt=""
                    style={{ width: 58, height: 58, borderRadius: '50%', objectFit: 'cover', border: '2px solid #fff' }}
                  />
                  <div style={{ flex: 1 }}>
                    <h3 style={{ margin: '0 0 2px', fontSize: 16 }}>
                      {isLoggedIn ? displayName : 'Khách (Chưa đăng nhập)'}
                    </h3>
                    <div style={{ fontSize: 12, color: '#495060' }}>
                      {user?.username
                        ? `@${user.username}`
                        : isLoggedIn
                          ? 'Đã kết nối OLM'
                          : 'Đăng nhập để đồng bộ tài khoản'}
                      {user?.school?.title ? ` · ${user.school.title}` : ''}
                    </div>
                  </div>
                  {user?.iVIP ? (
                    <img src="./assets/images/vip.png" alt="VIP" style={{ height: 26 }} />
                  ) : null}
                </div>
              </section>

              <section className="olm-card">
                <div className="olm-section-header">
                  <h3 className="olm-section-title">Hệ thống Danh hiệu OLM</h3>
                  <span className="olm-badge">{currentRank.label}</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
                  {RANK_BADGES.map((b) => (
                    <div
                      key={b.key}
                      style={{
                        textAlign: 'center',
                        padding: 8,
                        borderRadius: 12,
                        border: `1px solid ${currentRank.key === b.key ? 'var(--olm-primary)' : 'var(--olm-border)'}`,
                        background: currentRank.key === b.key ? 'var(--olm-primary-soft)' : 'transparent',
                      }}
                    >
                      <img src={b.img} alt={b.label} style={{ width: 34, height: 34 }} />
                      <div style={{ fontSize: 10.5, fontWeight: 600, marginTop: 4 }}>{b.label}</div>
                    </div>
                  ))}
                </div>
              </section>

              {friends.length > 0 && (
                <section className="olm-card">
                  <div className="olm-section-header">
                    <h3 className="olm-section-title">Bạn bè ({friends.length})</h3>
                    <Users size={16} color="#5252FF" />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {friends.slice(0, 6).map((f) => (
                      <div key={f._id} style={{ fontSize: 12.5, display: 'flex', justifyContent: 'space-between' }}>
                        <strong>{f.friendTmp?.name || f.friend_name || f.friend_username}</strong>
                        <span style={{ color: 'var(--olm-text-muted)' }}>@{f.friendTmp?.username || f.friend_username}</span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {vipPackages.length > 0 && (
                <section
                  className="olm-card"
                  style={{
                    backgroundImage: `linear-gradient(135deg, rgba(255,248,235,0.92), rgba(255,240,220,0.88)), url('./assets/images/bg-vip.png')`,
                    backgroundSize: 'cover',
                    color: '#1b1f2a',
                  }}
                >
                  <div className="olm-section-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <img src="./assets/images/vip.png" alt="VIP" style={{ height: 22 }} />
                      <h3 className="olm-section-title">Gói VIP OLM</h3>
                    </div>
                    <span className="olm-badge orange">Ưu đãi</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {vipPackages.map((pkg) => (
                      <div key={pkg._id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
                        <span>{pkg.name || `Gói ${pkg.duration}`}</span>
                        <strong>{(pkg.promotion_price || pkg.price || 0).toLocaleString('vi-VN')} đ</strong>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <section className="olm-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <h3 className="olm-section-title">Tiện ích & Cài đặt</h3>
                {isLoggedIn && (
                  <>
                    <button className="olm-btn ghost" onClick={() => setCollectionsOpen(true)} style={{ justifyContent: 'space-between' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Bookmark size={15} /> Bộ sưu tập của tôi
                      </span>
                      <span className="olm-badge">Mở</span>
                    </button>
                    <button className="olm-btn ghost" onClick={() => setMessagesOpen(true)} style={{ justifyContent: 'space-between' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <MessageCircle size={15} /> Tin nhắn OLM
                      </span>
                      <span className="olm-badge">Mở</span>
                    </button>
                    <button className="olm-btn ghost" onClick={() => setChangePassOpen((v) => !v)} style={{ justifyContent: 'space-between' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <KeyRound size={15} /> Đổi mật khẩu
                      </span>
                      <span className="olm-badge">{changePassOpen ? 'Ẩn' : 'Mở'}</span>
                    </button>
                    {changePassOpen && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 10, borderRadius: 10, background: 'var(--olm-surface-2)' }}>
                        <input
                          className="olm-input"
                          type="password"
                          placeholder="Mật khẩu hiện tại"
                          value={oldPass}
                          onChange={(e) => setOldPass(e.target.value)}
                        />
                        <input
                          className="olm-input"
                          type="password"
                          placeholder="Mật khẩu mới"
                          value={newPass}
                          onChange={(e) => setNewPass(e.target.value)}
                        />
                        <button
                          className="olm-btn primary"
                          onClick={async () => {
                            const token = olmClient.getAccessToken();
                            if (!token || !oldPass || !newPass) {
                              setPassStatus('Nhập đầy đủ mật khẩu cũ và mới.');
                              return;
                            }
                            const r = await olmClient.graphql(OLM_QUERIES.updatePassword, {
                              access_token: token,
                              formUpdatePassword: { old_password: oldPass, new_password: newPass },
                            });
                            setPassStatus(r.errors?.[0]?.message || 'Đã cập nhật mật khẩu!');
                            if (!r.errors?.length) {
                              setOldPass('');
                              setNewPass('');
                            }
                          }}
                        >
                          Lưu mật khẩu mới
                        </button>
                        {passStatus && <div className="olm-code">{passStatus}</div>}
                      </div>
                    )}
                  </>
                )}

                <button className="olm-btn ghost" onClick={toggleTransport} style={{ justifyContent: 'space-between' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <ShieldCheck size={15} /> Chế độ kết nối máy chủ
                  </span>
                  <span className="olm-badge">{transport === 'direct' ? 'Trực tiếp OLM' : 'Local Proxy :3001'}</span>
                </button>

                <button className="olm-btn primary" onClick={() => setLoginOpen(true)}>
                  <LogIn size={15} /> {isLoggedIn ? 'Đổi tài khoản / access_token' : 'Đăng nhập tài khoản OLM'}
                </button>

                <button className="olm-btn ghost" onClick={() => setInspectorOpen(true)} style={{ justifyContent: 'space-between' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Terminal size={15} /> Công cụ nâng cao (Network Inspector)
                  </span>
                  <span className="olm-badge">Mở</span>
                </button>

                {isLoggedIn && (
                  <button className="olm-btn ghost" onClick={handleLogout} style={{ color: 'var(--olm-red)' }}>
                    <LogOut size={15} /> Đăng xuất
                  </button>
                )}

                <div style={{ display: 'flex', gap: 8, fontSize: 12 }}>
                  <a href={OLM_URLS.supportUrl} target="_blank" rel="noreferrer">Hỗ trợ OLM</a>
                  <span>·</span>
                  <a href={OLM_URLS.privacyUrl} target="_blank" rel="noreferrer">Chính sách riêng tư</a>
                </div>
              </section>
            </>
          )}
        </main>

        <nav className="olm-bottom-nav" aria-label="Điều hướng chính">
          {NAV_TABS.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                className={`olm-nav-item ${active ? 'active' : ''}`}
                onClick={() => setTab(item.id)}
              >
                <img src={active ? item.activeIcon : item.icon} alt="" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <LoginModal
          open={loginOpen}
          onClose={() => setLoginOpen(false)}
          onAuthenticated={loadAuthenticatedData}
        />

        <NotificationsModal
          open={notiOpen}
          onClose={() => setNotiOpen(false)}
          onCountChange={setNotiCount}
        />

        <CourseViewerModal
          course={activeCourse}
          onClose={() => setActiveCourse(null)}
          onOpenLesson={setActiveLesson}
        />

        <LessonPlayerModal
          target={activeLesson}
          onClose={() => setActiveLesson(null)}
          onSubmitted={loadAuthenticatedData}
        />

        <QaDetailModal
          post={activeQaPost}
          composeMode={qaComposeOpen}
          grade={selectedGrade}
          onClose={() => {
            setActiveQaPost(null);
            setQaComposeOpen(false);
          }}
          onCreated={loadAuthenticatedData}
        />

        <ClassDetailModal
          group={activeGroup}
          onClose={() => setActiveGroup(null)}
          onOpenLesson={setActiveLesson}
        />

        <MessagesModal
          open={messagesOpen}
          onClose={() => setMessagesOpen(false)}
        />

        <CollectionsModal
          open={collectionsOpen}
          onClose={() => setCollectionsOpen(false)}
          onOpenLesson={setActiveLesson}
        />

        <InspectorDrawer
          open={inspectorOpen}
          onClose={() => setInspectorOpen(false)}
        />
      </div>
    </div>
  );
}
export default App;
