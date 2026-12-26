import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Lock, UserRound } from 'lucide-react';
import { api } from '../lib/api';

export default function LoginPage() {
  const [params] = useSearchParams();
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      const result = await api.login(String(form.get('username')).trim(), String(form.get('password')), true);
      if (result.ok) {
        const path = params.get('ReturnUrl') ?? params.get('returnUrl') ?? '/admin';
        const url = new URL(path, location.origin);
        location.assign(path.startsWith('/') && url.origin === location.origin ? url.href : '/admin');
      } else {
        setError(result.error ?? '登录失败，请重试。');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '登录失败，请稍后重试。');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page shore-scene">
      <div className="shore-pane">
        <p className="shore-label">ACCOUNT</p>
        <h1>管理登录</h1>
        <form onSubmit={submit}>
          <div>
            <label htmlFor="account-name">账号</label>
            <div className="shore-field">
              <UserRound />
              <input id="account-name" name="username" placeholder="输入登录名" autoComplete="username" required />
            </div>
          </div>
          <div>
            <label htmlFor="account-pass">密码</label>
            <div className="shore-field">
              <Lock />
              <input id="account-pass" type={visible ? 'text' : 'password'} name="password" placeholder="输入密码" autoComplete="current-password" required />
              <button type="button" className="shore-eye" aria-label={visible ? '隐藏密码' : '显示密码'} onClick={() => setVisible(!visible)}>
                {visible ? <EyeOff /> : <Eye />}
              </button>
            </div>
          </div>
          {error && <p className="shore-error" role="alert">{error}</p>}
          <button type="submit" className="shore-submit" disabled={busy}>{busy ? '正在登录…' : '登录'} <ArrowRight /></button>
        </form>
      </div>
    </div>
  );
}
