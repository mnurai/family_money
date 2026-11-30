// UC-01 steps 4–6 (create a family) and UC-02 steps 5–7 (accept an invitation).

import { Fragment, useState, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { House, Mail, LogOut } from 'lucide-react';
import { api, type Invitation } from '../api';
import { LangSwitch } from '../components/LangSwitch';
import { ErrorAlert, Field, Skeleton, useToast } from '../components/ui';
import { useI18n, type Lang } from '../i18n';
import { useLoad, useSession } from '../state/session';

/** Replaces `{name}` placeholders in a translated sentence with React nodes, so word order follows the language. */
function richText(text: string, parts: Record<string, ReactNode>): ReactNode {
  return text.split(/(\{\w+\})/g).map((piece, i) => {
    const m = /^\{(\w+)\}$/.exec(piece);
    return <Fragment key={i}>{m && m[1] in parts ? parts[m[1]] : piece}</Fragment>;
  });
}

function dateLocale(lang: Lang): string | undefined {
  return lang === 'en' ? undefined : lang === 'kk' ? 'kk-KZ' : 'ru-RU';
}

export function WelcomePage() {
  const { t } = useI18n();
  const { me, refresh } = useSession();
  const navigate = useNavigate();
  const toast = useToast();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { data: invitations, loading } = useLoad(() => api.myInvitations());

  async function create() {
    setBusy(true);
    setError(null);
    try {
      await api.createFamily(name);
      await refresh();
      toast(t('onboarding.toastFamilyCreated'));
      navigate('/accounts?first=1');
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="center-page">
      <LangSwitch className="lang-corner" />
      <div className="narrow stack" style={{ gap: 18 }}>
        <div className="row-between">
          <div>
            <h1>{t('onboarding.welcome', { name: me?.user.fullName.split(' ')[0] ?? '' })}</h1>
            <p className="muted" style={{ marginTop: 4 }}>{t('onboarding.welcomeSubtitle')}</p>
          </div>
          <button
            className="icon-btn"
            aria-label={t('shell.logout')}
            onClick={async () => {
              await api.logout();
              await refresh();
              navigate('/login');
            }}
          >
            <LogOut size={18} />
          </button>
        </div>

        {loading ? (
          <Skeleton height={120} />
        ) : (
          invitations!.length > 0 && (
            <div className="card">
              <div className="card-head">
                <h2>{t('onboarding.invitedTitle')}</h2>
              </div>
              <div className="card-body stack">
                {invitations!.map((i) => (
                  <InvitationCard key={i.invitationId} invitation={i} />
                ))}
              </div>
            </div>
          )
        )}

        <div className="card card-pad stack">
          <div className="row">
            <span className="acc-icon"><House size={18} /></span>
            <div>
              <h2>{t('onboarding.createFamilyTitle')}</h2>
              <p className="muted small">{t('onboarding.becomeOwner')}</p>
            </div>
          </div>
          <Field label={t('onboarding.familyName')}>
            <input className="input" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} placeholder={t('onboarding.familyNamePlaceholder')} onKeyDown={(e) => e.key === 'Enter' && create()} />
          </Field>
          <p className="muted small">{t('onboarding.currencyNote')}</p>
          <ErrorAlert message={error} />
          <button className="btn btn-primary btn-block" onClick={create} disabled={busy}>{t('onboarding.createFamily')}</button>
        </div>

        {!loading && invitations!.length === 0 && (
          <div className="card card-pad row" style={{ alignItems: 'flex-start' }}>
            <span className="acc-icon"><Mail size={18} /></span>
            <div>
              <h3>{t('onboarding.waitingTitle')}</h3>
              <p className="muted small">{t('onboarding.waitingText', { email: me?.user.email ?? '' })}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function InvitationCard({ invitation }: { invitation: Invitation }) {
  const { t, lang } = useI18n();
  const { refresh } = useSession();
  const navigate = useNavigate();
  const toast = useToast();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function respond(accept: boolean) {
    setBusy(true);
    setError(null);
    try {
      await api.respondToInvitation(invitation.invitationId, accept);
      await refresh();
      toast(accept ? t('onboarding.toastJoined', { family: invitation.familyName }) : t('onboarding.toastDeclined'));
      if (accept) navigate('/');
      setBusy(false);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="stack" style={{ gap: 10 }}>
      <p>
        {richText(t('onboarding.invitedYou'), {
          inviter: <strong>{invitation.invitedByName}</strong>,
          family: <strong>{invitation.familyName}</strong>,
          role: <strong>{t(`onboarding.roleAs.${invitation.role}`)}</strong>,
        })}
      </p>
      <p className="muted small">{t('onboarding.validUntil', { date: new Date(invitation.expiresAt).toLocaleDateString(dateLocale(lang)) })}</p>
      <ErrorAlert message={error} />
      <div className="row">
        <button className="btn btn-primary" disabled={busy} onClick={() => respond(true)}>{t('onboarding.accept')}</button>
        <button className="btn" disabled={busy} onClick={() => respond(false)}>{t('onboarding.decline')}</button>
      </div>
    </div>
  );
}

/** /invite/:token — the link the owner copied (doc 10 §5). */
export function InviteLinkPage() {
  const { t } = useI18n();
  const { token = '' } = useParams();
  const { me } = useSession();
  const navigate = useNavigate();
  const { data, error, loading } = useLoad(() => api.invitationByToken(token), [token]);

  return (
    <div className="center-page">
      <LangSwitch className="lang-corner" />
      <div className="narrow card card-pad stack">
        <h1>{t('onboarding.invitationTitle')}</h1>
        {loading && <Skeleton height={80} />}
        {error && <ErrorAlert message={error} />}
        {data && (me?.member ? <ErrorAlert message={t('onboarding.alreadyMember')} /> : <InvitationCard invitation={data} />)}
        <button className="btn" onClick={() => navigate('/')}>{t('onboarding.goToApp')}</button>
      </div>
    </div>
  );
}
