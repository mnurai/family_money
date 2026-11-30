// UC-02 invite by copyable link (FR-06, BR-19, no email D-3), FR-08 change role / remove.

import { Fragment, useState, type ReactNode } from 'react';
import { Check, Copy, Link2, UserMinus, UserPlus } from 'lucide-react';
import { api, type Member } from '../api';
import { Avatar, Confirm, ErrorAlert, Field, Modal, RoleBadge, Skeleton, useToast } from '../components/ui';
import { useI18n } from '../i18n';
import { useLoad, useMember } from '../state/session';

/** Replaces `{name}` placeholders in a translated sentence with React nodes, so word order follows the language. */
function richText(text: string, parts: Record<string, ReactNode>): ReactNode {
  return text.split(/(\{\w+\})/g).map((piece, i) => {
    const m = /^\{(\w+)\}$/.exec(piece);
    return <Fragment key={i}>{m && m[1] in parts ? parts[m[1]] : piece}</Fragment>;
  });
}

export function MembersPage() {
  const { t, lang } = useI18n();
  const { isOwner, member: me, family, changed } = useMember();
  const toast = useToast();
  const [inviting, setInviting] = useState(false);
  const [removing, setRemoving] = useState<Member | null>(null);
  const { data } = useLoad(async () => ({
    members: await api.members(),
    invitations: isOwner ? await api.familyInvitations() : [],
  }), [isOwner]);
  const dateLocale = lang === 'en' ? undefined : lang === 'kk' ? 'kk-KZ' : 'ru-RU';

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{family.name}</h1>
          <p>{t('members.subtitle')}</p>
        </div>
        {isOwner && <button className="btn btn-primary" onClick={() => setInviting(true)}><UserPlus size={16} /> {t('members.invite')}</button>}
      </div>

      <div className="card">
        {!data ? (
          <div className="card-body stack"><Skeleton /><Skeleton /></div>
        ) : (
          <div className="list">
            {data.members.map((m) => (
              <div key={m.memberId} className="list-item">
                <Avatar name={m.fullName} size="lg" />
                <div className="grow">
                  <div className="title">{m.fullName}{m.memberId === me.memberId && <span className="muted"> · {t('members.you')}</span>}</div>
                  <div className="sub">{m.email}</div>
                </div>
                {isOwner && m.role !== 'OWNER' ? (
                  <div className="row">
                    <select
                      className="select"
                      style={{ height: 34, width: 110 }}
                      value={m.role}
                      aria-label={t('members.roleOf', { name: m.fullName })}
                      onChange={async (e) => {
                        await api.changeRole(m.memberId, e.target.value as 'ADULT' | 'CHILD');
                        toast(t('members.toastRoleChanged'));
                        changed();
                      }}
                    >
                      <option value="ADULT">{t('role.ADULT')}</option>
                      <option value="CHILD">{t('role.CHILD')}</option>
                    </select>
                    <button className="icon-btn" onClick={() => setRemoving(m)} aria-label={t('members.removeAria', { name: m.fullName })}><UserMinus size={16} /></button>
                  </div>
                ) : (
                  <RoleBadge role={m.role} />
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {isOwner && data && data.invitations.length > 0 && (
        <div className="section">
          <div className="section-head"><h2>{t('members.pendingTitle')}</h2></div>
          <div className="card list">
            {data.invitations.map((i) => (
              <div key={i.invitationId} className="list-item">
                <span className="acc-icon"><Link2 size={16} /></span>
                <div className="grow">
                  <div className="title">{i.email}</div>
                  <div className="sub">{t('members.pendingSub', { role: t(i.role === 'ADULT' ? 'role.ADULT' : 'role.CHILD'), date: new Date(i.expiresAt).toLocaleDateString(dateLocale) })}</div>
                </div>
                <span className="badge warn">{t('members.pendingBadge')}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="section card card-pad">
        <h3>{t('members.whoCanDoWhat')}</h3>
        <div className="grid grid-3" style={{ marginTop: 12 }}>
          <div><RoleBadge role="OWNER" /><p className="muted small" style={{ marginTop: 6 }}>{t('members.perm.OWNER')}</p></div>
          <div><RoleBadge role="ADULT" /><p className="muted small" style={{ marginTop: 6 }}>{t('members.perm.ADULT')}</p></div>
          <div><RoleBadge role="CHILD" /><p className="muted small" style={{ marginTop: 6 }}>{t('members.perm.CHILD')}</p></div>
        </div>
      </div>

      {inviting && <InviteDialog onClose={() => setInviting(false)} />}
      {removing && (
        <Confirm
          title={t('members.removeTitle', { name: removing.fullName })}
          text={t('members.removeText')}
          confirmLabel={t('common.remove')}
          danger
          onClose={() => setRemoving(null)}
          onConfirm={async () => {
            await api.removeMember(removing.memberId);
            toast(t('members.toastRemoved'));
            changed();
          }}
        />
      )}
    </>
  );
}

function InviteDialog({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const { changed } = useMember();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'ADULT' | 'CHILD'>('ADULT');
  const [link, setLink] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingExists, setPendingExists] = useState(false);
  const [copied, setCopied] = useState(false);

  async function create(replace = false) {
    setError(null);
    try {
      const r = await api.invite(email, role, replace);
      setLink(r.link);
      setPendingExists(false);
      changed();
    } catch (e) {
      const err = e as Error & { status?: number };
      if (err.status === 409) setPendingExists(true);
      setError(err.message);
    }
  }

  return (
    <Modal
      title={t('members.inviteTitle')}
      onClose={onClose}
      footer={
        link ? (
          <button className="btn btn-primary" onClick={onClose}>{t('members.done')}</button>
        ) : (
          <>
            <button className="btn" onClick={onClose}>{t('common.cancel')}</button>
            {pendingExists ? (
              <button className="btn btn-primary" onClick={() => create(true)}>{t('members.createNewLink')}</button>
            ) : (
              <button className="btn btn-primary" onClick={() => create()}>{t('members.createInvitation')}</button>
            )}
          </>
        )
      }
    >
      {link ? (
        <>
          <p>{richText(t('members.sendLink'), { email: <strong>{email}</strong> })}</p>
          <div className="link-box">
            <span style={{ flex: 1 }}>{link}</span>
            <button
              className="btn btn-sm"
              onClick={async () => {
                await navigator.clipboard.writeText(link);
                setCopied(true);
              }}
            >
              {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? t('members.copied') : t('members.copyLink')}
            </button>
          </div>
          <p className="muted small">{t('members.linkShownOnce')}</p>
        </>
      ) : (
        <>
          <Field label={t('auth.email')}>
            <input className="input" type="email" autoFocus value={email} onChange={(e) => { setEmail(e.target.value); setPendingExists(false); setError(null); }} placeholder="daulet@mail.kz" />
          </Field>
          <Field label={t('members.role')}>
            <div className="segmented">
              <button className={role === 'ADULT' ? 'on' : ''} onClick={() => setRole('ADULT')}>{t('role.ADULT')}</button>
              <button className={role === 'CHILD' ? 'on' : ''} onClick={() => setRole('CHILD')}>{t('role.CHILD')}</button>
            </div>
          </Field>
          <p className="muted small">{t('members.noEmailNote')}</p>
          {pendingExists ? <div className="alert alert-warn">{t('members.pendingExists')}</div> : <ErrorAlert message={error} />}
        </>
      )}
    </Modal>
  );
}
