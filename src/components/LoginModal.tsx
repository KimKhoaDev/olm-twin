import { useState } from 'react';
import { ExternalLink, KeyRound, LogIn, ShieldAlert, X } from 'lucide-react';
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
      openLoginWindow: () => Promise<{ access_token?: string; cancelled?: boolean }>;
    };
  }
}

export function LoginModal({ open, onClose, onAuthenticated }: LoginModalProps) {
  const [token, setToken] = useState(olmClient.getAccessToken());
  const [userId, setUserId] = useState(olmClient.getUserId());
  const [status, setStatus] = useState<string>('');
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  async function verifyToken(candidateToken: string, candidateUid = userId) {
    if (!candidateToken.trim()) {
      setStatus('Nhập access_token từ phiên đăng nhập OLM trước khi xác thực.');
      return;
    }
    setBusy(true);
    setStatus('Đang kiểm tra token với https://beta.olm.vn/graphql...');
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
      setStatus(`Đã xác thực: ${u.name || u.username || u.id_user || 'OK'}`);
      onAuthenticated();
      onClose();
    } else {
      const msg = res.errors?.[0]?.message || 'Không lấy được thông tin user từ OLM.';
      setStatus(`Lỗi xác thực: ${msg}`);
    }
  }

  async function handleDesktopAccountLogin() {
    if (!window.olmDesktop?.openLoginWindow) return;
    setBusy(true);
    setStatus('Đang mở cửa sổ đăng nhập account.olm.vn...');
    const res = await window.olmDesktop.openLoginWindow();
    setBusy(false);
    if (res?.access_token) {
      setToken(res.access_token);
      await verifyToken(res.access_token, '');
    } else if (res?.cancelled) {
      setStatus('Đã đóng cửa sổ đăng nhập. Nếu đã đăng nhập xong mà token chưa tự bắt, hãy dán access_token bên dưới.');
    }
  }

  return (
    <div className="olm-modal-backdrop" onClick={onClose}>
      <div className="olm-modal" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <img src="./assets/icons/app/olm.svg" alt="OLM" style={{ height: 30 }} />
          <button className="olm-icon-btn" onClick={onClose} aria-label="Đóng">
            <X size={16} />
          </button>
        </div>

        <h3 style={{ margin: '0 0 6px', fontSize: 17 }}>Đăng nhập tài khoản OLM</h3>
        <p style={{ margin: '0 0 12px', fontSize: 12.5, color: 'var(--olm-text-muted)', lineHeight: 1.45 }}>
          Đăng nhập trực tiếp bằng tên đăng nhập / mật khẩu OLM qua cổng <code>account.olm.vn</code>, hoặc dán <code>access_token</code> thủ công.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
          {window.olmDesktop ? (
            <button className="olm-btn primary" onClick={handleDesktopAccountLogin} disabled={busy}>
              <LogIn size={15} />
              Đăng nhập bằng Tài khoản / Mật khẩu OLM
            </button>
          ) : (
            <a
              href={OLM_URLS.accountPortal}
              target="_blank"
              rel="noreferrer"
              className="olm-btn orange"
              style={{ textDecoration: 'none' }}
            >
              <ExternalLink size={15} />
              Mở account.olm.vn (SSO chính thức)
            </a>
          )}

          <a
            href={OLM_URLS.mainSite}
            target="_blank"
            rel="noreferrer"
            className="olm-btn ghost"
            style={{ textDecoration: 'none' }}
          >
            <img src="./assets/icons/csdl-nganh.png" alt="" style={{ width: 18, height: 18, borderRadius: 4 }} />
            Mở olm.vn / CSDL ngành trên trình duyệt
          </a>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <label style={{ fontSize: 12, fontWeight: 700 }}>Access Token (tự điền hoặc dán thủ công)</label>
          <textarea
            className="olm-textarea"
            rows={3}
            placeholder="Dán access_token lấy từ phiên đăng nhập OLM..."
            value={token}
            onChange={(e) => setToken(e.target.value)}
          />

          <label style={{ fontSize: 12, fontWeight: 700 }}>User ID (tùy chọn - iduser)</label>
          <input
            className="olm-input"
            placeholder="Để trống nếu token tự định danh"
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
          />

          <button className="olm-btn primary" onClick={() => verifyToken(token, userId)} disabled={busy}>
            <KeyRound size={15} />
            {busy ? 'Đang kiểm tra...' : 'Xác thực & Kết nối OLM'}
          </button>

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
