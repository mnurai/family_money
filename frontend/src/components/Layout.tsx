import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChartPie,
  ChevronsUpDown,
  History,
  House,
  ListOrdered,
  LogOut,
  Plus,
  RotateCcw,
  Send,
  Target,
  Trophy,
  Users,
  Wallet,
  Gauge,
} from 'lucide-react';
import { api } from '../api';
import { formatDate } from '../lib/dates';
import { useLoad, useMember, useSession } from '../state/session';
import { Celebrations, LevelChip, levelName, useLevel } from './Achievements';
import { TransactionForm, type TxDraft } from './TransactionForm';
import { translateApiMessage, useI18n } from '../i18n';
import { LangSwitch } from './LangSwitch';
import { setLoginNotice } from '../pages/Auth';
import { Avatar } from './ui';

const TxDialog = createContext<(draft?: TxDraft) => void>(() => {});
export const useAddTransaction = () => useContext(TxDialog);

export function Layout() {
  const { family, member, isGrownUp, isOwner } = useMember();
  const { t } = useI18n();
  const [draft, setDraft] = useState<TxDraft | null>(null);
  const location = useLocation();

  // Children see only what doc 02 §3 allows them.
  const nav = [
    { to: '/', label: t('nav.overview'), icon: House, show: true },
    { to: '/transactions', label: t('nav.transactions'), icon: ListOrdered, show: isGrownUp },
    { to: '/accounts', label: t('nav.accounts'), icon: Wallet, show: true },
    { to: '/budgets', label: t('nav.budgets'), icon: Gauge, show: isGrownUp },
    { to: '/goals', label: t('nav.goals'), icon: Target, show: isGrownUp },
    { to: '/reports', label: t('nav.reports'), icon: ChartPie, show: true },
    { to: '/achievements', label: t('nav.achievements'), icon: Trophy, show: true },
    { to: '/members', label: t('nav.family'), icon: Users, show: true },
    { to: '/audit', label: t('nav.audit'), icon: History, show: isOwner },
    { to: '/telegram', label: t('nav.telegram'), icon: Send, show: isOwner },
  ].filter((n) => n.show);
  const mobileNav = nav.filter((n) => ['/', '/transactions', '/accounts', isGrownUp ? '/budgets' : '/members', '/reports'].includes(n.to));
  const current = nav.find((n) => (n.to === '/' ? location.pathname === '/' : location.pathname.startsWith(n.to)));

  return (
    <TxDialog.Provider value={(d) => setDraft(d ?? {})}>
      {api.isDemo && <DemoBanner />}
      <div className="shell">
        <aside className="sidebar">
          <NavLink to="/" className="brand">
            <span className="brand-mark">
              <Wallet size={18} />
            </span>
            <span>
              {t('app.name')}
              <small>{family.name}</small>
            </span>
          </NavLink>
          {nav.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === '/'} className="nav-link">
              <n.icon size={18} />
              {n.label}
            </NavLink>
          ))}
          <div className="sidebar-foot">
            <button className="btn btn-primary" style={{ background: 'var(--accent)', borderColor: 'var(--accent)', color: 'var(--brand)' }} onClick={() => setDraft({})}>
              <Plus size={18} /> {t('shell.addTransaction')}
            </button>
            <UserMenu />
          </div>
        </aside>

        <div className="main">
          <header className="topbar">
            <span className="topbar-title">{current?.label ?? t('app.name')}</span>
            <div className="spacer" />
            <span className="muted small hide-mobile">
              {member.fullName} · {t(`role.${member.role}`)}
            </span>
            <LangSwitch className="hide-mobile" />
            <TopbarLevel />
            <Notifications />
            <MobileUser />
          </header>
          <main className="content">
            <Outlet />
          </main>
        </div>
      </div>

      <nav className="bottom-nav" aria-label={t('nav.main')}>
        {mobileNav.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.to === '/'}>
            <n.icon size={20} />
            {n.label}
          </NavLink>
        ))}
      </nav>
      <button className="fab" onClick={() => setDraft({})} aria-label={t('shell.addTransaction')}>
        <Plus size={24} />
      </button>

      {draft && <TransactionForm draft={draft} onClose={() => setDraft(null)} />}
      <Celebrations />
    </TxDialog.Provider>
  );
}

/** FR-45: the member's level next to their name. */
function TopbarLevel() {
  const level = useLevel();
  const { t } = useI18n();
  return (
    <NavLink to="/achievements" style={{ textDecoration: 'none' }} aria-label={level ? t('shell.levelAria', { level: level.level, name: levelName(level.level) }) : t('nav.achievements')}>
      <LevelChip level={level} />
    </NavLink>
  );
}

export function DemoBanner() {
  const { refresh } = useSession();
  const { t } = useI18n();
  return (
    <div className="demo-banner">
      {t('shell.demoBanner')}
      <button
        onClick={async () => {
          await api.resetDemo();
          await refresh();
        }}
      >
        {t('shell.resetDemo')}
      </button>
    </div>
  );
}

export function useOutside(ref: React.RefObject<HTMLElement | null>, onOutside: () => void, active: boolean) {
  useEffect(() => {
    if (!active) return;
    const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && onOutside();
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [ref, onOutside, active]);
}

function Notifications() {
  const { changed } = useMember();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useOutside(ref, () => setOpen(false), open);
  const { data } = useLoad(() => api.notifications());
  const unread = data?.filter((n) => !n.isRead).length ?? 0;

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button className="icon-btn" onClick={() => setOpen((o) => !o)} aria-label={unread ? t('shell.notificationsUnread', { count: unread }) : t('shell.notifications')}>
        <Bell size={18} />
        {unread > 0 && <span className="dot" />}
      </button>
      {open && (
        <div className="popover">
          <div className="popover-head">
            <h3>{t('shell.notifications')}</h3>
            {unread > 0 && (
              <button
                className="btn btn-ghost btn-sm"
                onClick={async () => {
                  await api.markAllRead();
                  changed();
                }}
              >
                {t('shell.markAllRead')}
              </button>
            )}
          </div>
          <div className="popover-list">
            {data?.length === 0 && <p className="muted small" style={{ padding: 16 }}>{t('shell.noNotifications')}</p>}
            {data?.map((n) => (
              <div key={n.notificationId} className={`notif ${n.isRead ? '' : 'unread'}`}>
                <span className="notif-dot" />
                <div>
                  <div>{translateApiMessage(n.message)}</div>
                  <div className="muted small">{formatDate(n.createdAt.slice(0, 10))}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** Demo user switch, language and logout. Needs only a logged-in user, so the admin shell uses it too. */
export function UserMenuItems({ onDone }: { onDone: () => void }) {
  const { refresh, me } = useSession();
  const user = me!.user;
  const { t } = useI18n();
  const navigate = useNavigate();

  async function switchTo(email: string) {
    await api.logout();
    try {
      await api.login(email, 'demo1234');
    } catch (e) {
      // For example a blocked demo user (FR-39): the login screen shows why.
      setLoginNotice((e as Error).message);
      await refresh();
      return;
    }
    await refresh();
    onDone();
    navigate('/');
  }

  return (
    <>
      {api.isDemo && (
        <>
          <div className="menu-label">{t('shell.switchDemoUser')}</div>
          {api
            .demoAccounts()
            .filter((a) => a.email !== user.email)
            .map((a) => (
              <button key={a.email} onClick={() => switchTo(a.email)}>
                <Avatar name={a.label} size="sm" /> {t(`demo.${a.email.split('@')[0]}`)}
              </button>
            ))}
          <button
            onClick={async () => {
              await api.resetDemo();
              await refresh();
              onDone();
            }}
          >
            <RotateCcw size={16} /> {t('shell.resetDemoData')}
          </button>
          <hr />
        </>
      )}
      <div className="menu-label">{t('lang.label')}</div>
      <div style={{ padding: '2px 10px 8px' }}>
        <LangSwitch />
      </div>
      <hr />
      <button
        onClick={async () => {
          await api.logout();
          await refresh();
          navigate('/login');
        }}
      >
        <LogOut size={16} /> {t('shell.logout')}
      </button>
    </>
  );
}

function UserMenu() {
  const { member } = useMember();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useOutside(ref, () => setOpen(false), open);
  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button className="user-chip" onClick={() => setOpen((o) => !o)}>
        <Avatar name={member.fullName} />
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: 'block', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{member.fullName}</span>
          <span style={{ display: 'block', fontSize: 12, color: '#aab3c5' }}>{t(`role.${member.role}`)}</span>
        </span>
        <ChevronsUpDown size={16} />
      </button>
      {open && (
        <div className="menu">
          <UserMenuItems onDone={() => setOpen(false)} />
        </div>
      )}
    </div>
  );
}

function MobileUser() {
  const { member } = useMember();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useOutside(ref, () => setOpen(false), open);
  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button className="icon-btn" style={{ padding: 0, border: 0, background: 'none' }} onClick={() => setOpen((o) => !o)} aria-label={t('shell.accountMenu')}>
        <Avatar name={member.fullName} />
      </button>
      {open && (
        <div className="menu" style={{ top: 'calc(100% + 8px)', bottom: 'auto', left: 'auto', right: 0, width: 260 }}>
          <UserMenuItems onDone={() => setOpen(false)} />
        </div>
      )}
    </div>
  );
}
