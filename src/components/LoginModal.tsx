import { useState } from 'react';
import { Eye, KeyRound, LogIn, ShieldAlert, UserPlus, X } from 'lucide-react';
import { OLM_QUERIES, OLM_URLS } from '../config/olmEndpoints';
import { olmClient } from '../api/olmClient';

interface LoginModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: () => void;
}

declare global {
  interface Window {
    olmDesktop?: {
      openLoginWindow: (opts?: { username?: string; password?: string; url?: string }) => Promise<{
        access_token?: string;
        cancelled?: boolean;
      }>;
    };
  }
}

type AuthMode = 'login' | 'signup' | 'forgot';

export function LoginModal({ open, onClose, onAuthenticated }: LoginModalProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [userCheckMsg, setUserCheckMsg] = useState('');

  const [token, setToken] = useState(olmClient.getAccessToken());
  const [userId, setUserId] = useState(olmClient.getUserId());
  const [showTokenBox, setShowTokenBox] = useState(false);
  const [status, setStatus] = useState<string>('');
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  async function verifyToken(candidateToken: string, candidateUid = userId) {
    if (!candidateToken.trim()) {
      setStatus('Vui lòng đăng nhập hoặc nhập access_token OLM.');
      return;
    }
    setBusy(true);
    setStatus('Đang xác thực tài khoản...');
    olmClient.setAccessToken(candidateToken.trim(), candidateUid.trim());

    const res = await olmClient.graphql<{ v2GetUser?: { _id?: string; id_user?: string; name?: string; username?: string } }>(
      OLM_QUERIES.v2GetUser,
      {
        access_token: candidateToken.trim(),
        ...(candidateUid.trim() ? { iduser: candidateUid.trim() } : {}),
      },
      { operationName: 'v2GetUser' }
    );

    setBusy(false);
    if (res.data?.v2GetUser) {
      const u = res.data.v2GetUser;
      if (u.id_user || u._id) {
        olmClient.setAccessToken(candidateToken.trim(), String(u.id_user || u._id));
      }
      setStatus(`Đã đăng nhập: ${u.name || u.username || 'OLM'}`);
      onAuthenticated();
      onClose();
    } else {
      const msg = res.errors?.[0]?.message || 'Không lấy được thông tin user từ OLM.';
      setStatus(`Lỗi xác thực: ${msg}`);
    }
  }

  async function handleLoginSubmit(targetUrl?: string) {
    if (window.olmDesktop?.openLoginWindow) {
      setBusy(true);
      setStatus('Đang kết nối cổng đăng nhập OLM...');
      const res = await window.olmDesktop.openLoginWindow({
        username: username.trim(),
        password,
        url: targetUrl || OLM_URLS.accountPortal,
      });
      setBusy(false);
      if (res?.access_token) {
        setToken(res.access_token);
        await verifyToken(res.access_token, '');
      } else if (res?.cancelled) {
        setStatus('Đã đóng cửa sổ đăng nhập. Nếu cần, bạn có thể nhập access_token thủ công bên dưới.');
      }
      return;
    }
    window.open(targetUrl || OLM_URLS.accountPortal, '_blank', 'noopener,noreferrer');
    setShowTokenBox(true);
    setStatus('Đã mở cổng đăng nhập OLM trên trình duyệt. Đăng nhập xong hãy dán access_token bên dưới.');
  }

  async function handleCheckUsername(val: string) {
    setUsername(val);
    if (mode !== 'signup' || val.trim().length < 3) {
      setUserCheckMsg('');
      return;
    }
    const res = await olmClient.graphql<{ checkUsernameExists?: boolean }>(
      OLM_QUERIES.checkUsernameExists,
      { username: val.trim() },
      { attachToken: false }
    );
    if (typeof res.data?.checkUsernameExists === 'boolean') {
      setUserCheckMsg(res.data.checkUsernameExists ? 'Tên đăng nhập đã tồn tại' : 'Tên đăng nhập hợp lệ');
    }
  }

  async function handleSignup() {
    if (!username.trim() || !password || !regName.trim()) {
      setStatus('Điền đầy đủ họ tên, tên đăng nhập và mật khẩu.');
      return;
    }
    setBusy(true);
    const res = await olmClient.graphql<{
      registerResult?: { status?: boolean; message?: string };
    }>(
      OLM_QUERIES.registerAccount,
      {
        data: {
          username: username.trim(),
          password,
          name: regName.trim(),
          ...(regEmail.trim() ? { email: regEmail.trim() } : {}),
        },
      },
      { attachToken: false }
    );
    setBusy(false);
    if (res.data?.registerResult?.status) {
      setStatus(res.data.registerResult.message || 'Đăng ký thành công! Chuyển sang Đăng nhập.');
      setMode('login');
    } else {
      setStatus(res.data?.registerResult?.message || res.errors?.[0]?.message || 'Không thể đăng ký.');
    }
  }

  async function handleForgot() {
    if (!username.trim() || !regEmail.trim()) {
      setStatus('Nhập tên đăng nhập và email đã đăng ký.');
      return;
    }
    setBusy(true);
    const res = await olmClient.graphql<{ sendMailForgetPassword?: { name?: string } }>(
      OLM_QUERIES.sendMailForgetPassword,
      { username: username.trim(), email: regEmail.trim() },
      { attachToken: false }
    );
    setBusy(false);
    if (res.data?.sendMailForgetPassword) {
      setStatus('Đã gửi email khôi phục mật khẩu từ hệ thống OLM!');
    } else {
      setStatus(res.errors?.[0]?.message || 'Không gửi được email khôi phục.');
    }
  }

  return (
    <div className="olm-modal-backdrop" onClick={onClose}>
      <div className="olm-modal" style={{ padding: 0, overflow: 'hidden' }} onClick={(e) => e.stopPropagation()}>
        {/* OLM Auth Header Banner */}
        <div
          style={{
            position: 'relative',
            padding: '18px 16px 14px',
            backgroundImage: `linear-gradient(135deg, rgba(82, 82, 255, 0.9), rgba(104, 91, 255, 0.85)), url('./assets/images/background.png')`,
            backgroundSize: 'cover',
            color: '#fff',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <img src="./assets/icons/app/olm.svg" alt="OLM" style={{ height: 32, background: '#fff', borderRadius: 10, padding: '2px 8px' }} />
            <button
              className="olm-icon-btn"
              style={{ background: 'rgba(255,255,255,0.2)', borderColor: 'transparent', color: '#fff' }}
              onClick={onClose}
              aria-label="Đóng"
            >
              <X size={16} />
            </button>
          </div>
          <h3 style={{ margin: '10px 0 2px', fontSize: 18 }}>
            {mode === 'login' ? 'Đăng nhập OLM' : mode === 'signup' ? 'Đăng ký tài khoản OLM' : 'Quên mật khẩu'}
          </h3>
          <div style={{ fontSize: 12, opacity: 0.92 }}>Học thông minh - Luyện tập hiệu quả</div>
        </div>

        <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {mode === 'login' && (
            <>
              <input
                className="olm-input"
                placeholder="Tên đăng nhập hoặc email"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
              <div style={{ position: 'relative' }}>
                <input
                  className="olm-input"
                  type={showPass ? 'text' : 'password'}
                  placeholder="Mật khẩu"
                  style={{ paddingRight: 38 }}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  style={{
                    position: 'absolute',
                    right: 8,
                    top: 7,
                    border: 'none',
                    background: 'transparent',
                    cursor: 'pointer',
                    padding: 4,
                  }}
                  title="Hiện / Ẩn mật khẩu"
                >
                  {showPass ? <Eye size={16} /> : <img src="./assets/icons/eye-slash.svg" alt="" style={{ width: 16, height: 16 }} />}
                </button>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                <button
                  type="button"
                  onClick={() => {
                    setStatus('');
                    setMode('signup');
                  }}
                  style={{ border: 'none', background: 'none', color: 'var(--olm-primary)', fontWeight: 600, cursor: 'pointer', padding: 0 }}
                >
                  Đăng ký mới
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStatus('');
                    setMode('forgot');
                  }}
                  style={{ border: 'none', background: 'none', color: 'var(--olm-text-muted)', fontWeight: 600, cursor: 'pointer', padding: 0 }}
                >
                  Quên mật khẩu?
                </button>
              </div>

              <button className="olm-btn primary" onClick={() => handleLoginSubmit()} disabled={busy}>
                <LogIn size={15} />
                {busy ? 'Đang xử lý...' : 'Đăng nhập'}
              </button>

              <div style={{ textAlign: 'center', fontSize: 11.5, color: 'var(--olm-text-muted)', margin: '2px 0' }}>
                Hoặc đăng nhập bằng
              </div>

              <button
                className="olm-btn ghost"
                onClick={() => handleLoginSubmit(`${OLM_URLS.accountPortal}/sso`)}
                disabled={busy}
              >
                <img src="./assets/icons/csdl-nganh.png" alt="" style={{ width: 18, height: 18, borderRadius: 4 }} />
                Đăng nhập bằng CSDL ngành
              </button>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button className="olm-btn ghost" onClick={() => handleLoginSubmit(OLM_URLS.accountPortal)} disabled={busy}>
                  <img src="./assets/icons/apple.png" alt="" style={{ width: 16, height: 16 }} />
                  Apple / Google
                </button>
                <button className="olm-btn ghost" onClick={() => setShowTokenBox((v) => !v)}>
                  <KeyRound size={15} />
                  Dùng Token
                </button>
              </div>
            </>
          )}

          {mode === 'signup' && (
            <>
              <input
                className="olm-input"
                placeholder="Họ và tên học sinh / giáo viên"
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
              />
              <div>
                <input
                  className="olm-input"
                  placeholder="Tên đăng nhập"
                  value={username}
                  onChange={(e) => handleCheckUsername(e.target.value)}
                />
                {userCheckMsg && (
                  <div style={{ fontSize: 11.5, marginTop: 4, color: userCheckMsg.includes('hợp lệ') ? 'var(--olm-green)' : 'var(--olm-red)' }}>
                    {userCheckMsg}
                  </div>
                )}
              </div>
              <input
                className="olm-input"
                placeholder="Email (tùy chọn)"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
              />
              <input
                className="olm-input"
                type="password"
                placeholder="Mật khẩu"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button className="olm-btn primary" onClick={handleSignup} disabled={busy}>
                <UserPlus size={15} />
                {busy ? 'Đang tạo tài khoản...' : 'Tạo tài khoản OLM'}
              </button>
              <button className="olm-btn ghost" onClick={() => setMode('login')}>
                Quay lại Đăng nhập
              </button>
            </>
          )}

          {mode === 'forgot' && (
            <>
              <input
                className="olm-input"
                placeholder="Tên đăng nhập"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
              <input
                className="olm-input"
                placeholder="Email đã đăng ký"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
              />
              <button className="olm-btn primary" onClick={handleForgot} disabled={busy}>
                Gửi mã khôi phục mật khẩu
              </button>
              <button className="olm-btn ghost" onClick={() => setMode('login')}>
                Quay lại Đăng nhập
              </button>
            </>
          )}

          {showTokenBox && mode === 'login' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 6, borderTop: '1px solid var(--olm-border)' }}>
              <textarea
                className="olm-textarea"
                rows={2}
                placeholder="Dán access_token OLM..."
                value={token}
                onChange={(e) => setToken(e.target.value)}
              />
              <input
                className="olm-input"
                placeholder="User ID (tùy chọn)"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
              />
              <button className="olm-btn primary" onClick={() => verifyToken(token, userId)} disabled={busy}>
                <KeyRound size={15} />
                Xác thực Token
              </button>
            </div>
          )}

          {status && (
            <div className="olm-code" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <ShieldAlert size={14} />
              <span>{status}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
