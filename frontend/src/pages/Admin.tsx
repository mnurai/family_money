// System administrator (doc 02 §2.4): find users, block / unblock them (FR-39, UC-12) and create
// one-time password-reset links (FR-03). Account data only: no family money here (US-20.3).
// The API checks everything again; this screen only shows what the administrator may do (NFR-02).

import { useRef, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { Check, ChevronsUpDown, Copy, KeyRound, Lock, LockOpen, Search, ShieldCheck, Users, Wallet } from 'lucide-react';
import { api, type AdminUser, type ResetLink } from '../api';
import { DemoBanner, UserMenuItems, useOutside } from '../components/Layout';
import { LangSwitch } from '../components/LangSwitch';
import { Avatar, Confirm, Empty, ErrorAlert, Field, Modal, Skeleton, useToast } from '../components/ui';
import { useI18n } from '../i18n';
import { useLoad, useSession } from '../state/session';

/** Shell for the administrator: no family, so no family menu, balance or "add transaction". */
export function AdminLayout() {
  const { t } = useI18n();
  return (
    <>
      {api.isDemo && <DemoBanner />}
      <div className="shell">
        <aside className="sidebar">
          <NavLink to="/admin" className="brand">
            <span className="brand-mark"><Wallet size={18} /></span>
            <span>
              {t('app.name')}
              <small>{t('admin.shellTitle')}</small>
            </span>
          </NavLink>
          <NavLink to="/admin" end className="nav-link">
            <Users size={18} />
            {t('admin.title')}
          </NavLink>
          <div className="sidebar-foot">
            <AdminUserMenu />
          </div>
        </aside>
        <div className="main">
          <header className="topbar">
            <span className="topbar-title">{t('admin.shellTitle')}</span>
            <div className="spacer" />
            <LangSwitch className="hide-mobile" />
            <AdminUserMenu compact />
          </header>
          <main className="content">
            <Outlet />
          </main>
        </div>
      </div>
    </>
  );
}

function AdminUserMenu({ compact }: { compact?: boolean }) {
  const { me } = useSession();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useOutside(ref, () => setOpen(false), open);
  const name = me?.user.fullName ?? '';
  return (
    <div ref={ref} style={{ position: 'relative' }}>
      {compact ? (
        <button className="icon-btn" style={{ padding: 0, border: 0, background: 'none' }} onClick={() => setOpen((o) => !o)} aria-label={t('shell.accountMenu')}>
          <Avatar name={name} />
        </button>
      ) : (
        <button className="user-chip" onClick={() => setOpen((o) => !o)}>
          <Avatar name={name} />
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: 'block', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</span>
            <span style={{ display: 'block', fontSize: 12, color: '#aab3c5' }}>{t('admin.adminBadge')}</span>
          </span>
          <ChevronsUpDown size={16} />
        </button>
      )}
      {open && (
        <div className="menu" style={compact ? { top: 'calc(100% + 8px)', bottom: 'auto', left: 'auto', right: 0, width: 260 } : undefined}>
          <UserMenuItems onDone={() => setOpen(false)} />
        </div>
      )}
    </div>
  );
}

export function AdminPage() {
  const { t, lang } = useI18n();
  const { changed } = useSession();
  const toast = useToast();
  const [query, setQuery] = useState('');
  const { data: users, error } = useLoad(() => api.adminUsers(query), [query]);
  const { data: history } = useLoad(() => api.adminAuditLog());
  const [blocking, setBlocking] = useState<AdminUser | null>(null);
  const [unblocking, setUnblocking] = useState<AdminUser | null>(null);
  const [resetting, setResetting] = useState<AdminUser | null>(null);
  const locale = lang === 'en' ? [] : lang === 'kk' ? 'kk-KZ' : 'ru-RU';
  const when = (iso: string) => new Date(iso).toLocaleString(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t('admin.title')}</h1>
          <p>{t('admin.subtitle')}</p>
        </div>
      </div>

      <div className="alert alert-info" style={{ marginBottom: 16 }}>
        <ShieldCheck size={16} />
        <span>{t('admin.privacyNote')}</span>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-body">
          <div className="input-wrap" style={{ maxWidth: 360 }}>
            <Search size={16} className="prefix" />
            <input className="input" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('admin.search')} aria-label={t('admin.search')} />
          </div>
        </div>
        <ErrorAlert message={error} />
        <div style={{ overflowX: 'auto' }}>
          {!users ? (
            <div className="card-body stack"><Skeleton /><Skeleton /><Skeleton /></div>
          ) : users.length === 0 ? (
            <Empty icon={<Users size={22} />} title={t('admin.noUsers')} />
          ) : (
            <table className="table">
              <thead><tr><th>{t('admin.colUser')}</th><th>{t('admin.colStatus')}</th><th style={{ textAlign: 'right' }}>{t('admin.colActions')}</th></tr></thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.userId}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <Avatar name={u.fullName} size="sm" />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 600 }}>{u.fullName}</div>
                          <div className="muted small">{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {u.isSystemAdmin ? (
                        <span className="badge">{t('admin.adminBadge')}</span>
                      ) : (
                        <span className={`badge ${u.isActive ? 'ok' : 'bad'}`}>{u.isActive ? t('admin.active') : t('admin.blocked')}</span>
                      )}
                    </td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      {!u.isSystemAdmin && (
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          {u.isActive ? (
                            <button className="btn btn-sm btn-danger" onClick={() => setBlocking(u)}><Lock size={14} /> {t('admin.block')}</button>
                          ) : (
                            <button className="btn btn-sm" onClick={() => setUnblocking(u)}><LockOpen size={14} /> {t('admin.unblock')}</button>
                          )}
                          <button className="btn btn-sm" onClick={() => setResetting(u)}><KeyRound size={14} /> {t('admin.resetLink')}</button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-head"><h2>{t('admin.historyTitle')}</h2></div>
        <div className="card-body">
          {!history ? (
            <Skeleton />
          ) : history.length === 0 ? (
            <p className="muted small">{t('admin.historyEmpty')}</p>
          ) : (
            <div className="stack" style={{ gap: 8 }}>
              {history.slice(0, 20).map((h) => (
                <div key={h.logId} style={{ display: 'flex', gap: 12, alignItems: 'baseline' }}>
                  <span className="num muted small" style={{ whiteSpace: 'nowrap' }}>{when(h.createdAt)}</span>
                  <span>
                    {t(`admin.event.${h.event}`, { actor: h.actorName, email: h.userEmail })}
                    {h.reason && <span className="muted"> — {h.reason}</span>}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {blocking && (
        <BlockDialog
          user={blocking}
          onClose={() => setBlocking(null)}
          onDone={() => {
            toast(t('admin.toastBlocked', { email: blocking.email }));
            changed();
          }}
        />
      )}
      {unblocking && (
        <Confirm
          title={t('admin.unblockTitle', { email: unblocking.email })}
          text={t('admin.unblockText')}
          confirmLabel={t('admin.unblock')}
          onClose={() => setUnblocking(null)}
          onConfirm={async () => {
            await api.unblockUser(unblocking.userId);
            toast(t('admin.toastUnblocked', { email: unblocking.email }));
            changed();
          }}
        />
      )}
      {resetting && <ResetLinkDialog user={resetting} onClose={() => { setResetting(null); changed(); }} />}
    </>
  );
}

/** UC-12 steps 2–3: a reason is required and is kept in the audit log. */
function BlockDialog({ user, onClose, onDone }: { user: AdminUser; onClose: () => void; onDone: () => void }) {
  const { t } = useI18n();
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function block() {
    setBusy(true);
    setError(null);
    try {
      await api.blockUser(user.userId, reason);
      onDone();
      onClose();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <Modal
      title={t('admin.blockTitle', { email: user.email })}
      onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={onClose}>{t('common.cancel')}</button>
          <button className="btn btn-danger-solid" disabled={busy} onClick={block}>{t('admin.block')}</button>
        </>
      }
    >
      <p className="muted">{t('admin.blockText')}</p>
      <Field label={t('admin.reason')}>
        <textarea className="input" rows={3} maxLength={500} autoFocus value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t('admin.reasonPlaceholder')} />
      </Field>
      <ErrorAlert message={error} />
    </Modal>
  );
}

/** UC-12 alternative flow 2b / FR-03: the link is shown once; the admin passes it on outside the system. */
function ResetLinkDialog({ user, onClose }: { user: AdminUser; onClose: () => void }) {
  const { t, lang } = useI18n();
  const [link, setLink] = useState<ResetLink | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const locale = lang === 'en' ? [] : lang === 'kk' ? 'kk-KZ' : 'ru-RU';

  async function create() {
    setBusy(true);
    setError(null);
    try {
      setLink(await api.createResetLink(user.userId));
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  }

  return (
    <Modal
      title={t('admin.resetTitle')}
      onClose={onClose}
      footer={
        link ? (
          <button className="btn btn-primary" onClick={onClose}>{t('admin.done')}</button>
        ) : (
          <>
            <button className="btn" onClick={onClose}>{t('common.cancel')}</button>
            <button className="btn btn-primary" disabled={busy} onClick={create}>{t('admin.resetCreate')}</button>
          </>
        )
      }
    >
      {link ? (
        <>
          <p>{t('admin.resetGive', { email: user.email })}</p>
          <div className="link-box">
            <span style={{ flex: 1, wordBreak: 'break-all' }}>{link.link}</span>
            <button
              className="btn btn-sm"
              onClick={async () => {
                await navigator.clipboard.writeText(link.link);
                setCopied(true);
              }}
            >
              {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? t('members.copied') : t('members.copyLink')}
            </button>
          </div>
          <p className="muted small">
            {t('admin.resetExpires', { time: new Date(link.expiresAt).toLocaleString(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) })}{' '}
            {t('admin.linkShownOnce')}
          </p>
        </>
      ) : (
        <>
          <p className="muted">{t('admin.resetCreateText', { email: user.email })}</p>
          <ErrorAlert message={error} />
        </>
      )}
    </Modal>
  );
}
