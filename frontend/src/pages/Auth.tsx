// UC-01 steps 1–3 (register), FR-02 (login), NFR-06 (lock-out), NFR-07 (privacy notice).

import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeftRight, Gauge, Lock, Mail, ShieldCheck, User, Wallet } from 'lucide-react';
import { api } from '../api';
import { DEMO_PASSWORD } from '../api/demoStore';
import { LangSwitch } from '../components/LangSwitch';
import { ErrorAlert, Field } from '../components/ui';
import { useI18n } from '../i18n';
import { useSession } from '../state/session';

// A message to show once on the login screen, e.g. when a demo user switch fails because the user is blocked (FR-39).
let loginNotice: string | null = null;
export function setLoginNotice(message: string) {
  loginNotice = message;
}
function takeLoginNotice(): string | null {
  const m = loginNotice;
  loginNotice = null;
  return m;
}

function AuthLayout({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  return (
    <div className="auth">
      <LangSwitch className="lang-corner" />
      <div className="auth-art">
        <div className="ring" style={{ width: 380, height: 380, right: -120, top: -120 }} />
        <div className="ring" style={{ width: 260, height: 260, left: -90, bottom: -60 }} />
        <div className="brand" style={{ padding: 0, position: 'relative', zIndex: 1 }}>
          <span className="brand-mark"><Wallet size={18} /></span>
          {t('app.title')}
        </div>
        <div style={{ position: 'relative', zIndex: 1 }}>
          <h2>{t('auth.tagline')}</h2>
          <p>{t('auth.taglineSub')}</p>
        </div>
        <div className="auth-points">
          <div className="auth-point"><span><ArrowLeftRight size={16} /></span>{t('auth.pointTransfers')}</div>
          <div className="auth-point"><span><Gauge size={16} /></span>{t('auth.pointBudgets')}</div>
          <div className="auth-point"><span><ShieldCheck size={16} /></span>{t('auth.pointChildren')}</div>
        </div>
      </div>
      <div className="auth-form">
        <div className="auth-box">{children}</div>
      </div>
    </div>
  );
}

export function LoginPage() {
  const { t } = useI18n();
  const { refresh } = useSession();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(takeLoginNotice);
  const [busy, setBusy] = useState(false);

  async function login(e: string, p: string) {
    setBusy(true);
    setError(null);
    try {
      await api.login(e, p);
      await refresh();
      navigate('/');
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  /** Demo chips use the shared "demo.<first name>" labels; unknown accounts keep the label from the demo API. */
  function demoLabel(a: { email: string; label: string }) {
    const key = `demo.${a.email.split('@')[0]}`;
    const text = t(key);
    return text === key ? a.label : text;
  }

  return (
    <AuthLayout>
      <div>
        <h1>{t('auth.welcomeBack')}</h1>
        <p className="muted" style={{ marginTop: 4 }}>{t('auth.loginSubtitle')}</p>
      </div>
      <form
        className="stack"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          void login(email, password);
        }}
      >
        <Field label={t('auth.email')}>
          <div className="input-wrap">
            <Mail size={16} className="prefix" />
            <input className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@mail.kz" />
          </div>
        </Field>
        <Field label={t('auth.password')}>
          <div className="input-wrap">
            <Lock size={16} className="prefix" />
            <input className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
        </Field>
        <ErrorAlert message={error} />
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? t('auth.loggingIn') : t('auth.login')}</button>
      </form>
      <p className="muted small">{t('auth.forgotPassword')}</p>
      <p className="small">
        {t('auth.newHere')} <Link to="/register" style={{ fontWeight: 600 }}>{t('auth.createAccountLink')}</Link>
      </p>

      {api.isDemo && (
        <div className="demo-box stack" style={{ gap: 10 }}>
          <div>
            <h3>{t('auth.tryDemo')}</h3>
            <p className="muted small">{t('auth.demoHint')} <code>{DEMO_PASSWORD}</code></p>
          </div>
          <div className="chips">
            {api.demoAccounts().map((a) => (
              <button key={a.email} className="chip" disabled={busy} onClick={() => login(a.email, DEMO_PASSWORD)}>
                {demoLabel(a)}
              </button>
            ))}
          </div>
        </div>
      )}
    </AuthLayout>
  );
}

export function RegisterPage() {
  const { t } = useI18n();
  const { refresh } = useSession();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [privacy, setPrivacy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const strong = password.length >= 8 && /[A-Za-zА-Яа-яЁё]/.test(password) && /\d/.test(password);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.register(fullName, email, password, privacy);
      await refresh();
      navigate('/welcome');
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <AuthLayout>
      <div>
        <h1>{t('auth.registerTitle')}</h1>
        <p className="muted" style={{ marginTop: 4 }}>{t('auth.registerSubtitle')}</p>
      </div>
      <form className="stack" onSubmit={submit}>
        <Field label={t('auth.fullName')}>
          <div className="input-wrap">
            <User size={16} className="prefix" />
            <input className="input" required maxLength={100} value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder={t('auth.fullNamePlaceholder')} />
          </div>
        </Field>
        <Field label={t('auth.email')}>
          <div className="input-wrap">
            <Mail size={16} className="prefix" />
            <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@mail.kz" />
          </div>
        </Field>
        <Field label={t('auth.password')}>
          <div className="input-wrap">
            <Lock size={16} className="prefix" />
            <input className="input" type="password" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <span className={`small ${password && !strong ? 'error-text' : 'muted'}`}>{t('auth.passwordHint')}</span>
        </Field>
        <label className="checkbox">
          <input type="checkbox" checked={privacy} onChange={(e) => setPrivacy(e.target.checked)} />
          <span>{t('auth.privacyConsent')}</span>
        </label>
        <ErrorAlert message={error} />
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? t('auth.creating') : t('auth.createAccount')}</button>
      </form>
      <p className="small">
        {t('auth.haveAccount')} <Link to="/login" style={{ fontWeight: 600 }}>{t('auth.login')}</Link>
      </p>
    </AuthLayout>
  );
}

/** FR-03: the user opens the one-time link from the administrator and sets a new password (UC-12 2b). */
export function ResetPasswordPage() {
  const { t } = useI18n();
  const { token = '' } = useParams();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.resetPassword(token, password);
      setDone(true);
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy(false);
  }

  return (
    <AuthLayout>
      {done ? (
        <>
          <div>
            <h1>{t('reset.doneTitle')}</h1>
            <p className="muted" style={{ marginTop: 4 }}>{t('reset.doneText')}</p>
          </div>
          <Link to="/login" className="btn btn-primary btn-block">{t('reset.toLogin')}</Link>
        </>
      ) : (
        <>
          <div>
            <h1>{t('reset.title')}</h1>
            <p className="muted" style={{ marginTop: 4 }}>{t('reset.subtitle')}</p>
          </div>
          <form className="stack" onSubmit={submit}>
            <Field label={t('reset.newPassword')} hint={t('auth.passwordHint')}>
              <div className="input-wrap">
                <Lock size={16} className="prefix" />
                <input className="input" type="password" autoComplete="new-password" required autoFocus value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
            </Field>
            <ErrorAlert message={error} />
            <button className="btn btn-primary btn-block" disabled={busy}>{busy ? t('reset.saving') : t('reset.save')}</button>
          </form>
          <p className="small"><Link to="/login">{t('reset.toLogin')}</Link></p>
        </>
      )}
    </AuthLayout>
  );
}
