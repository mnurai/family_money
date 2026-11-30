// UC-10: savings goals linked to one savings account (BR-25). Money is added by a transfer.

import { Fragment, useState, type ReactNode } from 'react';
import { ArrowLeftRight, CheckCircle2, Plus, Target } from 'lucide-react';
import { MilestoneBar, NextMilestone } from '../components/Achievements';
import { KidsChallenges } from '../components/Challenges';
import { GoalShares } from '../components/SaveTogether';
import { api } from '../api';
import { useAddTransaction } from '../components/Layout';
import { Confirm, Empty, ErrorAlert, Field, Modal, Money, Skeleton, useToast } from '../components/ui';
import { formatMonth, today } from '../lib/dates';
import { formatMoney, parseAmount } from '../lib/money';
import { useLoad, useMember } from '../state/session';
import { useRefData } from '../state/refdata';
import { useI18n } from '../i18n';

/** Puts React nodes (e.g. <Money />) into a translated text in place of its `{name}` placeholders. */
function withNodes(text: string, nodes: Record<string, ReactNode>): ReactNode[] {
  return text.split(/(\{\w+\})/).map((part, i) => {
    const key = /^\{(\w+)\}$/.exec(part)?.[1];
    return key && key in nodes ? <Fragment key={i}>{nodes[key]}</Fragment> : part;
  });
}

export function GoalsPage() {
  const { t } = useI18n();
  const { changed } = useMember();
  const addTx = useAddTransaction();
  const refData = useRefData();
  const [adding, setAdding] = useState(false);
  const [cancelling, setCancelling] = useState<number | null>(null);
  const { data, loading } = useLoad(() => api.goals());

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t('goals.title')}</h1>
          <p>{t('goals.subtitle')}</p>
        </div>
        <button className="btn btn-primary" onClick={() => setAdding(true)}><Plus size={16} /> {t('goals.new')}</button>
      </div>

      {loading && !data ? (
        <Skeleton height={160} />
      ) : data!.length === 0 ? (
        <div className="card"><Empty icon={<Target size={22} />} title={t('goals.emptyTitle')} text={t('goals.emptyText')} action={<button className="btn btn-primary" onClick={() => setAdding(true)}>{t('goals.new')}</button>} /></div>
      ) : (
        <div className="grid grid-2">
          {data!.map((g) => {
            const pct = Math.floor((g.saved * 100) / g.targetAmount);
            const left = g.targetAmount - g.saved;
            const achieved = g.status === 'ACHIEVED';
            const monthsLeft = g.targetDate ? monthsBetween(today(), g.targetDate) : null;
            return (
              <div key={g.goalId} className="card card-pad stack">
                <div className="row-between">
                  <div className="row">
                    <span className="acc-icon SAVINGS"><Target size={18} /></span>
                    <div>
                      <h2>{g.name}</h2>
                      <span className="muted small">{refData.accountName(g.accountId)}{g.targetDate ? ` · ${t('goals.by', { date: formatMonth(g.targetDate) })}` : ''}</span>
                    </div>
                  </div>
                  {achieved && <span className="badge ok"><CheckCircle2 size={13} /> {t('goals.achieved')}</span>}
                </div>
                <div>
                  <span className="stat-value num"><Money value={g.saved} /></span>
                  <span className="muted"> {withNodes(t('goals.ofTarget'), { target: <Money value={g.targetAmount} /> })}</span>
                </div>
                <MilestoneBar saved={g.saved} target={g.targetAmount} />
                <div className="row-between small muted">
                  <span className="num">{Math.min(pct, 100)} %</span>
                  {!achieved && left > 0 && (
                    <span className="num">
                      {t('goals.toGo', { amount: formatMoney(left) })}{monthsLeft && monthsLeft > 0 ? ` · ${t('goals.perMonth', { amount: formatMoney(Math.ceil(left / monthsLeft / 100) * 100) })}` : ''}
                    </span>
                  )}
                </div>
                {!achieved && <NextMilestone saved={g.saved} target={g.targetAmount} />}
                <GoalShares goal={g} />
                <div className="row">
                  {!achieved && (
                    <button className="btn" onClick={() => addTx({ type: 'TRANSFER', toAccountId: g.accountId })}>
                      <ArrowLeftRight size={16} /> {t('goals.addMoney')}
                    </button>
                  )}
                  <button className="btn btn-ghost" onClick={() => setCancelling(g.goalId)}>{t('goals.cancel')}</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <KidsChallenges />

      {adding && <GoalForm onClose={() => setAdding(false)} />}
      {cancelling !== null && (
        <Confirm title={t('goals.cancelTitle')} text={t('goals.cancelText')} confirmLabel={t('goals.cancel')} danger onClose={() => setCancelling(null)} onConfirm={async () => { await api.cancelGoal(cancelling); changed(); }} />
      )}
    </>
  );
}

function monthsBetween(from: string, to: string): number {
  const [y1, m1] = from.split('-').map(Number);
  const [y2, m2] = to.split('-').map(Number);
  return (y2 - y1) * 12 + (m2 - m1);
}

function GoalForm({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const { changed } = useMember();
  const refData = useRefData();
  const toast = useToast();
  const { data: goals } = useLoad(() => api.goals());
  const taken = new Set((goals ?? []).map((g) => g.accountId));
  const savings = refData.accounts.filter((a) => a.type === 'SAVINGS' && !a.isArchived && !taken.has(a.accountId));
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [date, setDate] = useState('');
  const [accountId, setAccountId] = useState<number | ''>(savings[0]?.accountId ?? '');
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setError(null);
    const amount = parseAmount(target);
    if (!amount.ok) return setError(amount.error === 'Amount must be greater than 0' ? 'Target amount must be greater than 0' : amount.error);
    try {
      let account = accountId;
      if (account === '') {
        // UC-10 step 2: "selects (or creates) a Savings account"
        const created = await api.createAccount({ name: t('goals.accountName', { name: name.trim() || t('goals.defaultName') }), type: 'SAVINGS', openingBalance: 0, creditLimit: null });
        account = created.accountId;
      }
      await api.createGoal({ name, targetAmount: amount.value, targetDate: date || null, accountId: account });
      toast(t('goals.created'));
      changed();
      onClose();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <Modal title={t('goals.formTitle')} onClose={onClose} footer={<><button className="btn" onClick={onClose}>{t('common.cancel')}</button><button className="btn btn-primary" onClick={save}>{t('goals.create')}</button></>}>
      <Field label={t('goals.name')}><input className="input" autoFocus maxLength={100} value={name} onChange={(e) => setName(e.target.value)} placeholder={t('goals.namePlaceholder')} /></Field>
      <div className="grid grid-2" style={{ gap: 12 }}>
        <Field label={t('goals.targetAmount')}>
          <div className="input-wrap"><input className="input" inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="600000" /><span className="suffix">₸</span></div>
        </Field>
        <Field label={t('goals.targetDate')} hint={t('common.optional')}><input className="input" type="date" min={today()} value={date} onChange={(e) => setDate(e.target.value)} /></Field>
      </div>
      <Field label={t('goals.savingsAccount')}>
        <select className="select" value={accountId} onChange={(e) => setAccountId(e.target.value ? Number(e.target.value) : '')}>
          {savings.map((a) => <option key={a.accountId} value={a.accountId}>{a.name} · {formatMoney(a.balance)}</option>)}
          <option value="">{t('goals.createAccount')}</option>
        </select>
      </Field>
      <p className="muted small">{t('goals.oneGoalPerAccount')}</p>
      <ErrorAlert message={error} />
    </Modal>
  );
}
