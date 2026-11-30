// UC-03: create, edit, archive (BR-21), share with a child (FR-13).

import { useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Archive, ArrowLeftRight, MoreHorizontal, Pencil, Plus, Share2, Wallet } from 'lucide-react';
import { api, type Account, type AccountType } from '../api';
import { useAddTransaction } from '../components/Layout';
import { AccountIcon, Avatar, Empty, ErrorAlert, Field, Modal, Money, Progress, Skeleton, useToast } from '../components/ui';
import { formatMoney, parseAmount, parseSignedAmount, toInputAmount } from '../lib/money';
import { useMember } from '../state/session';
import { useRefData } from '../state/refdata';
import { translateApiMessage, useI18n } from '../i18n';

export function AccountsPage() {
  const { t } = useI18n();
  const { isGrownUp, isOwner, isChild } = useMember();
  const refData = useRefData();
  const addTx = useAddTransaction();
  const [params, setParams] = useSearchParams();
  const [adding, setAdding] = useState(params.get('first') === '1');
  const [editing, setEditing] = useState<Account | null>(null);
  const [sharing, setSharing] = useState<Account | null>(null);
  const [archiving, setArchiving] = useState<Account | null>(null);
  const [showArchived, setShowArchived] = useState(false);

  const active = refData.accounts.filter((a) => !a.isArchived);
  const archived = refData.accounts.filter((a) => a.isArchived);
  const list = showArchived ? archived : active;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t('nav.accounts')}</h1>
          <p>{isChild ? t('accounts.subtitleChild') : t('accounts.subtitle')}</p>
        </div>
        <div className="row">
          {archived.length > 0 && (
            <button className={`chip ${showArchived ? 'on' : ''}`} onClick={() => setShowArchived((v) => !v)}>
              {t('accounts.archivedCount', { count: archived.length })}
            </button>
          )}
          {isGrownUp && (
            <button className="btn btn-primary" onClick={() => setAdding(true)}>
              <Plus size={16} /> {t('accounts.add')}
            </button>
          )}
        </div>
      </div>

      {refData.loading ? (
        <div className="grid grid-3"><Skeleton height={180} /><Skeleton height={180} /><Skeleton height={180} /></div>
      ) : list.length === 0 ? (
        <div className="card">
          <Empty icon={<Wallet size={22} />} title={showArchived ? t('accounts.emptyArchived') : t('accounts.empty')} text={isChild ? t('accounts.emptyChild') : t('accounts.emptyText')} action={isGrownUp && !showArchived && <button className="btn btn-primary" onClick={() => setAdding(true)}>{t('accounts.add')}</button>} />
        </div>
      ) : (
        <div className="grid grid-3">
          {list.map((a) => (
            <AccountCard
              key={a.accountId}
              account={a}
              childNames={a.sharedWith.map((id) => refData.memberName(id))}
              actions={{
                transfer: isGrownUp && !a.isArchived && active.length > 1 ? () => addTx({ type: 'TRANSFER', accountId: a.accountId }) : undefined,
                edit: isGrownUp && !a.isArchived ? () => setEditing(a) : undefined,
                share: isOwner && !a.isArchived ? () => setSharing(a) : undefined,
                archive: isOwner && !a.isArchived ? () => setArchiving(a) : undefined,
              }}
            />
          ))}
        </div>
      )}

      {isGrownUp && active.length > 0 && (
        <p className="muted small" style={{ marginTop: 16 }}>
          {t('accounts.balanceHint')}
        </p>
      )}

      {adding && <AccountForm onClose={() => { setAdding(false); if (params.has('first')) setParams({}, { replace: true }); }} />}
      {editing && <AccountForm account={editing} onClose={() => setEditing(null)} />}
      {sharing && <ShareDialog account={sharing} onClose={() => setSharing(null)} />}
      {archiving && <ArchiveDialog account={archiving} onClose={() => setArchiving(null)} />}
    </>
  );
}

function AccountCard({ account: a, childNames, actions }: { account: Account; childNames: string[]; actions: Record<'transfer' | 'edit' | 'share' | 'archive', (() => void) | undefined> }) {
  const { t } = useI18n();
  const [menu, setMenu] = useState(false);
  const isCredit = a.type === 'CREDIT_CARD';
  const used = isCredit && a.creditLimit ? Math.max(0, -a.balance) : 0;
  const hasMenu = actions.edit || actions.share || actions.archive;

  return (
    <div className={`card acc-card ${a.isArchived ? 'archived' : ''}`}>
      <div className="row-between">
        <AccountIcon type={a.type} />
        <div className="row" style={{ gap: 4, position: 'relative' }}>
          {actions.transfer && (
            <button className="btn btn-ghost btn-sm" onClick={actions.transfer} title={t('accounts.transferFrom')}>
              <ArrowLeftRight size={14} /> {t('accounts.transfer')}
            </button>
          )}
          {hasMenu && (
            <>
              <button className="icon-btn" style={{ width: 32, height: 32, border: 0 }} onClick={() => setMenu((m) => !m)} aria-label={t('accounts.actionsAria', { name: a.name })}>
                <MoreHorizontal size={16} />
              </button>
              {menu && (
                <div className="menu" style={{ top: 36, bottom: 'auto', left: 'auto', right: 0, width: 200 }} onMouseLeave={() => setMenu(false)}>
                  {actions.edit && <button onClick={() => { setMenu(false); actions.edit!(); }}><Pencil size={15} /> {t('common.edit')}</button>}
                  {actions.share && <button onClick={() => { setMenu(false); actions.share!(); }}><Share2 size={15} /> {t('accounts.shareWithChild')}</button>}
                  {actions.archive && <button onClick={() => { setMenu(false); actions.archive!(); }} style={{ color: 'var(--danger)' }}><Archive size={15} /> {t('accounts.archive')}</button>}
                </div>
              )}
            </>
          )}
        </div>
      </div>
      <div>
        <div className="muted small">{a.name}</div>
        <div className="acc-balance num"><Money value={a.balance} /></div>
      </div>
      {isCredit && a.creditLimit !== null && (
        <div className="stack" style={{ gap: 6 }}>
          <Progress percent={a.creditLimit ? (used * 100) / a.creditLimit : 0} tone={used > a.creditLimit * 0.8 ? 'warn' : ''} />
          <span className="muted small num">{t('accounts.available', { available: formatMoney(a.creditLimit + a.balance), limit: formatMoney(a.creditLimit) })}</span>
        </div>
      )}
      <div className="row-between" style={{ marginTop: 'auto' }}>
        <span className="badge">{a.isArchived ? t('accounts.archived') : t(`accountType.${a.type}`)}</span>
        <div className="row" style={{ gap: 6 }}>
          {childNames.map((n) => <span key={n} title={t('accounts.sharedWith', { name: n })}><Avatar name={n} size="sm" /></span>)}
          <Link to={`/transactions?account=${a.accountId}`} className="small" style={{ fontWeight: 600 }}>{t('accounts.history')}</Link>
        </div>
      </div>
    </div>
  );
}

/** Field error text inside "Opening balance: …" / "Credit limit: …"; lowercased only in English, as before. */
function errorPart(message: string, lang: string): string {
  const text = translateApiMessage(message);
  return lang === 'en' ? text.toLowerCase() : text;
}

const TYPES: AccountType[] = ['BANK_CARD', 'CASH', 'SAVINGS', 'CREDIT_CARD'];

function AccountForm({ account, onClose }: { account?: Account; onClose: () => void }) {
  const { t, lang } = useI18n();
  const { changed } = useMember();
  const toast = useToast();
  const [name, setName] = useState(account?.name ?? '');
  const [type, setType] = useState<AccountType>(account?.type ?? 'BANK_CARD');
  const [opening, setOpening] = useState(account ? toInputAmount(account.openingBalance) : '0');
  const [limit, setLimit] = useState(account?.creditLimit != null ? toInputAmount(account.creditLimit) : '');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    setError(null);
    let creditLimit: number | null = null;
    if (type === 'CREDIT_CARD') {
      const l = limit.trim() === '0' ? { ok: true as const, value: 0 } : parseAmount(limit);
      if (!l.ok) return setError(t('accounts.creditLimitError', { error: errorPart(l.error, lang) }));
      creditLimit = l.value;
    }
    setBusy(true);
    try {
      if (account) {
        await api.updateAccount(account.accountId, { name, creditLimit });
        toast(t('accounts.updated'));
      } else {
        const o = parseSignedAmount(opening || '0');
        if (!o.ok) throw new Error(t('accounts.openingBalanceError', { error: errorPart(o.error, lang) }));
        await api.createAccount({ name, type, openingBalance: o.value, creditLimit });
        toast(t('accounts.added'));
      }
      changed();
      onClose();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <Modal
      title={account ? t('accounts.edit') : t('accounts.add')}
      onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>{t('common.cancel')}</button><button className="btn btn-primary" onClick={save} disabled={busy}>{t('common.save')}</button></>}
    >
      <Field label={t('accounts.name')}>
        <input className="input" autoFocus maxLength={60} value={name} onChange={(e) => setName(e.target.value)} placeholder={t('accounts.namePlaceholder')} />
      </Field>
      {!account && (
        <Field label={t('accounts.type')}>
          <div className="chips">
            {TYPES.map((ty) => (
              <button key={ty} className={`chip ${type === ty ? 'on' : ''}`} onClick={() => setType(ty)}>{t(`accountType.${ty}`)}</button>
            ))}
          </div>
        </Field>
      )}
      {!account && (
        <Field label={t('accounts.openingBalance')} hint={type === 'CREDIT_CARD' ? t('accounts.openingHintCredit') : t('accounts.openingHint')}>
          <div className="input-wrap">
            <input className="input" inputMode="decimal" value={opening} onChange={(e) => setOpening(e.target.value)} />
            <span className="suffix">₸</span>
          </div>
        </Field>
      )}
      {type === 'CREDIT_CARD' && (
        <Field label={t('accounts.creditLimit')}>
          <div className="input-wrap">
            <input className="input" inputMode="decimal" value={limit} onChange={(e) => setLimit(e.target.value)} placeholder="300000" />
            <span className="suffix">₸</span>
          </div>
        </Field>
      )}
      {account && <p className="muted small">{t('accounts.cannotChange')}</p>}
      <ErrorAlert message={error} />
    </Modal>
  );
}

function ShareDialog({ account, onClose }: { account: Account; onClose: () => void }) {
  const { t } = useI18n();
  const { changed } = useMember();
  const refData = useRefData();
  const toast = useToast();
  const children = refData.members.filter((m) => m.role === 'CHILD' && !m.removedAt);
  const [selected, setSelected] = useState<number[]>(account.sharedWith);
  const [error, setError] = useState<string | null>(null);

  return (
    <Modal
      title={t('accounts.shareTitle', { name: account.name })}
      onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={onClose}>{t('common.cancel')}</button>
          <button
            className="btn btn-primary"
            disabled={children.length === 0}
            onClick={async () => {
              try {
                await api.setSharing(account.accountId, selected);
                toast(t('accounts.sharingUpdated'));
                changed();
                onClose();
              } catch (e) {
                setError((e as Error).message);
              }
            }}
          >
            {t('common.save')}
          </button>
        </>
      }
    >
      <p className="muted small">{t('accounts.shareInfo')}</p>
      {children.length === 0 ? (
        <p className="muted">{t('accounts.noChildren')}</p>
      ) : (
        <div className="stack" style={{ gap: 8 }}>
          {children.map((c) => (
            <label key={c.memberId} className="checkbox" style={{ alignItems: 'center' }}>
              <input type="checkbox" checked={selected.includes(c.memberId)} onChange={(e) => setSelected((s) => (e.target.checked ? [...s, c.memberId] : s.filter((x) => x !== c.memberId)))} />
              <Avatar name={c.fullName} size="sm" /> {c.fullName}
            </label>
          ))}
        </div>
      )}
      <ErrorAlert message={error} />
    </Modal>
  );
}

function ArchiveDialog({ account, onClose }: { account: Account; onClose: () => void }) {
  const { t } = useI18n();
  const { changed } = useMember();
  const addTx = useAddTransaction();
  const toast = useToast();
  const [error, setError] = useState<string | null>(null);
  const hasMoney = account.balance !== 0;

  return (
    <Modal
      title={t('accounts.archiveTitle', { name: account.name })}
      onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={onClose}>{t('common.cancel')}</button>
          {hasMoney && account.balance > 0 ? (
            <button className="btn btn-primary" onClick={() => { onClose(); addTx({ type: 'TRANSFER', accountId: account.accountId }); }}>
              <ArrowLeftRight size={16} /> {t('accounts.transferMoney')}
            </button>
          ) : (
            <button
              className="btn btn-danger-solid"
              onClick={async () => {
                try {
                  await api.archiveAccount(account.accountId);
                  toast(t('accounts.archivedToast'));
                  changed();
                  onClose();
                } catch (e) {
                  setError((e as Error).message);
                }
              }}
            >
              {t('accounts.archive')}
            </button>
          )}
        </>
      }
    >
      {hasMoney ? (
        <div className="alert alert-warn">
          <span>{t('accounts.moveMoneyFirst', { balance: formatMoney(account.balance) })}</span>
        </div>
      ) : (
        <p className="muted">{t('accounts.archiveInfo')}</p>
      )}
      <ErrorAlert message={error} />
    </Modal>
  );
}
