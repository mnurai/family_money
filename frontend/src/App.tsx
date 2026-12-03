import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useEffect, type ReactNode } from 'react';
import { Layout } from './components/Layout';
import { AccountsPage } from './pages/Accounts';
import { AdminLayout, AdminPage } from './pages/Admin';
import { AchievementsPage } from './pages/Achievements';
import { AuditPage } from './pages/Audit';
import { LoginPage, RegisterPage, ResetPasswordPage } from './pages/Auth';
import { BudgetsPage } from './pages/Budgets';
import { DashboardPage } from './pages/Dashboard';
import { GoalsPage } from './pages/Goals';
import { MembersPage } from './pages/Members';
import { InviteLinkPage, WelcomePage } from './pages/Onboarding';
import { ReportsPage } from './pages/Reports';
import { TelegramPage } from './pages/Telegram';
import { TransactionsPage } from './pages/Transactions';
import { useI18n } from './i18n';
import { useSession } from './state/session';
import type { MemberRole } from './api';

function Splash() {
  return <div className="center-page"><span className="brand-mark" style={{ width: 44, height: 44 }} /></div>;
}

/** Needs a logged-in user; sends people without a family to the welcome screen. */
function RequireFamily({ children }: { children: ReactNode }) {
  const { me } = useSession();
  const location = useLocation();
  if (!me) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (me.user.isSystemAdmin) return <Navigate to="/admin" replace />; // the administrator has no family (doc 02 §2.4)
  if (!me.member) return <Navigate to="/welcome" replace />;
  return <>{children}</>;
}

/** Only the system administrator (FR-39, doc 02 §3). The API refuses everyone else anyway (NFR-02). */
function RequireAdmin({ children }: { children: ReactNode }) {
  const { me } = useSession();
  const location = useLocation();
  if (!me) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return me.user.isSystemAdmin ? <>{children}</> : <Navigate to="/" replace />;
}

/** Screens a role may not open (doc 02 §3). The API refuses these requests anyway. */
function RequireRole({ roles, children }: { roles: MemberRole[]; children: ReactNode }) {
  const { me } = useSession();
  return me?.member && roles.includes(me.member.role) ? <>{children}</> : <Navigate to="/" replace />;
}

export function App() {
  const { me, loading } = useSession();
  // Subscribing here re-renders every screen when the interface language changes (NFR-16).
  const { lang, t } = useI18n();
  useEffect(() => {
    document.title = t('app.title');
  }, [lang, t]);
  if (loading) return <Splash />;

  return (
    <Routes>
      <Route path="/login" element={me ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route path="/register" element={me ? <Navigate to="/" replace /> : <RegisterPage />} />
      <Route path="/welcome" element={!me ? <Navigate to="/login" replace /> : me.member || me.user.isSystemAdmin ? <Navigate to="/" replace /> : <WelcomePage />} />
      <Route path="/invite/:token" element={me ? <InviteLinkPage /> : <Navigate to="/login" replace />} />
      <Route path="/reset/:token" element={<ResetPasswordPage />} />
      <Route path="/admin" element={<RequireAdmin><AdminLayout /></RequireAdmin>}>
        <Route index element={<AdminPage />} />
      </Route>
      <Route element={<RequireFamily><Layout /></RequireFamily>}>
        <Route index element={<DashboardPage />} />
        <Route path="transactions" element={<RequireRole roles={['OWNER', 'ADULT']}><TransactionsPage /></RequireRole>} />
        <Route path="accounts" element={<AccountsPage />} />
        <Route path="budgets" element={<RequireRole roles={['OWNER', 'ADULT']}><BudgetsPage /></RequireRole>} />
        <Route path="goals" element={<RequireRole roles={['OWNER', 'ADULT']}><GoalsPage /></RequireRole>} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="achievements" element={<AchievementsPage />} />
        <Route path="members" element={<MembersPage />} />
        <Route path="audit" element={<RequireRole roles={['OWNER']}><AuditPage /></RequireRole>} />
        <Route path="telegram" element={<RequireRole roles={['OWNER']}><TelegramPage /></RequireRole>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
