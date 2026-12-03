import { Fragment, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftRight, ChevronRight, Plus, Target, Wallet } from 'lucide-react';
import { api } from '../api';
import { useAddTransaction } from '../components/Layout';
import { TxRow } from '../components/TxRow';
import { AccountIcon, budgetTone, Empty, Money, Progress, Skeleton } from '../components/ui';
import { categoryLabel, useI18n } from '../i18n';
import { currentMonth, formatMonth, monthRange } from '../lib/dates';
import { useLoad, useMember } from '../state/session';
import { useRefData } from '../state/refdata';
import { BadgeIcon, badgeDescription, badgeTitle, levelName } from '../components/Achievements';
import { MyChallenge } from '../components/Challenges';
import { levelOf } from '../lib/achievements';
import type { Achievement } from '../api';

/** Puts React nodes (e.g. <Money />) into a translated template such as "{spent} of {total}", so word order can differ per language. */
function fill(template: string, parts: Record<string, ReactNode>): ReactNode {
  return template.split(/(\{\w+\})/).map((seg, i) => {
    const m = /^\{(\w+)\}$/.exec(seg);
    return <Fragment key={i}>{m && m[1] in parts ? parts[m[1]] : seg}</Fragment>;
  });
}

/** FR-43: earned count, the badges earned so far and the closest one to earn next. */
function AchievementsCard({ badges }: { badges: Achievement[] }) {
  const { t } = useI18n();
  const earned = badges.filter((b) => b.earned);
  const next = badges
    .filter((b) => !b.earned)
    .sort((a, b) => b.progress.current / b.progress.target - a.progress.current / a.progress.target)[0];
  return (
    <div className="card">
      <div className="card-head">
        <h2>{t('nav.achievements')}</h2>
        <Link to="/achievements" className="btn btn-ghost btn-sm">{t('common.all')} <ChevronRight size={14} /></Link>
      </div>
      <div className="card-body stack">
        <div className="row-between">
          <strong>{t('dashboard.level', { level: levelOf(badges).level, name: levelName(levelOf(badges).level) })}</strong>
          <span className="muted small num">{t('dashboard.levelStats', { points: levelOf(badges).points, earned: earned.length, count: badges.length })}</span>
        </div>
        <div className="row wrap" style={{ gap: 8 }}>
          {earned.map((b) => (
            <span key={b.id} title={badgeTitle(b)}>
              <BadgeIcon badge={b} size="sm" />
            </span>
          ))}
          {earned.length === 0 && <span className="muted small">{t('dashboard.noBadges')}</span>}
        </div>
        {next && (
          <div className="stack" style={{ gap: 6 }}>
            <span className="small">
              {t('dashboard.nextBadge')} <strong>{badgeTitle(next)}</strong> <span className="muted">· {badgeDescription(next)}</span>
            </span>
            {next.progress.target > 1 && <Progress percent={(next.progress.current * 100) / next.progress.target} tone="goal" />}
          </div>
        )}
      </div>
    </div>
  );
}

export function DashboardPage() {
  const { t } = useI18n();
  const { member, isGrownUp } = useMember();
  const addTx = useAddTransaction();
  const refData = useRefData();
  const month = currentMonth();
  const { from, to } = monthRange(month);

  const { data } = useLoad(async () => {
    const [summary, recent, budgets, goals, total, badges] = await Promise.all([
      api.summary(from, to),
      isGrownUp ? api.transactions({}) : Promise.resolve([]),
      isGrownUp ? api.budgets(month) : Promise.resolve([]),
      isGrownUp ? api.goals() : Promise.resolve([]),
      isGrownUp ? api.familyTotal() : Promise.resolve(null), // BR-13: never for a child
      api.achievements(),
    ]);
    return { summary, recent: recent.slice(0, 6), budgets, goals, total, badges };
  }, [month, isGrownUp]);

  const accounts = refData.accounts.filter((a) => !a.isArchived);
  const firstName = member.fullName.split(' ')[0];
  const monthName = t('date.months').split(',')[Number(month.slice(5, 7)) - 1];
  const [noBudgetsBefore, noBudgetsLink, noBudgetsAfter] = t('dashboard.noBudgets').split(/\[(.+?)\]/);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t('dashboard.hi', { name: firstName })}</h1>
          <p>{t('dashboard.atAGlance', { month: formatMonth(month) })}</p>
        </div>
        <div className="row hide-mobile">
          {isGrownUp && (
            <button className="btn" onClick={() => addTx({ type: 'TRANSFER' })}>
              <ArrowLeftRight size={16} /> {t('type.TRANSFER')}
            </button>
          )}
          <button className="btn btn-primary" onClick={() => addTx()}>
            <Plus size={16} /> {t('shell.addTransaction')}
          </button>
        </div>
      </div>

      <div className="grid grid-main">
        <div className="stack" style={{ gap: 16 }}>
          <div className="hero">
            <div className="hero-label">{isGrownUp ? t('dashboard.familyTotal', { count: accounts.length }) : t('dashboard.myAccounts')}</div>
            <div className="hero-amount num">
              {data ? <Money value={isGrownUp ? data.total ?? 0 : accounts.reduce((s, a) => s + a.balance, 0)} /> : '…'}
            </div>
            <div className="hero-stats">
              <div className="hero-stat">
                <span>{t('dashboard.incomeMonth', { month: monthName })}</span>
                <strong>{data ? <Money value={data.summary.income} sign /> : '…'}</strong>
              </div>
              <div className="hero-stat">
                <span>{t('dashboard.expenses')}</span>
                <strong>{data ? <Money value={-data.summary.expenses} /> : '…'}</strong>
              </div>
              <div className="hero-stat">
                <span>{t('dashboard.net')}</span>
                <strong>{data ? <Money value={data.summary.net} sign /> : '…'}</strong>
              </div>
            </div>
          </div>

          <div>
            <div className="section-head">
              <h2>{t('nav.accounts')}</h2>
              <Link to="/accounts" className="btn btn-ghost btn-sm">{t('common.all')} <ChevronRight size={14} /></Link>
            </div>
            {refData.loading ? (
              <Skeleton height={132} />
            ) : accounts.length === 0 ? (
              <div className="card">
                <Empty icon={<Wallet size={22} />} title={t('dashboard.noAccounts')} text={isGrownUp ? t('dashboard.noAccountsAdult') : t('dashboard.noAccountsChild')} action={isGrownUp && <Link to="/accounts" className="btn btn-primary">{t('dashboard.addAccount')}</Link>} />
              </div>
            ) : (
              <div className="grid grid-3">
                {accounts.slice(0, 6).map((a) => (
                  <Link key={a.accountId} to={`/transactions?account=${a.accountId}`} className="card acc-card" style={{ textDecoration: 'none' }}>
                    <AccountIcon type={a.type} />
                    <div>
                      <div className="muted small">{a.name}</div>
                      <div className="acc-balance num"><Money value={a.balance} /></div>
                    </div>
                    <span className="muted small" style={{ marginTop: 'auto' }}>{t(`accountType.${a.type}`)}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {isGrownUp && <div className="card">
            <div className="card-head">
              <h2>{t('dashboard.recent')}</h2>
              <Link to="/transactions" className="btn btn-ghost btn-sm">{t('dashboard.allTransactions')} <ChevronRight size={14} /></Link>
            </div>
            <div className="list" style={{ marginTop: 8 }}>
              {!data ? (
                <div className="card-body stack"><Skeleton /><Skeleton /><Skeleton /></div>
              ) : data.recent.length === 0 ? (
                <Empty icon={<Plus size={22} />} title={t('dashboard.noTransactions')} text={t('dashboard.noTransactionsText')} action={<button className="btn btn-primary" onClick={() => addTx()}>{t('shell.addTransaction')}</button>} />
              ) : (
                data.recent.map((tx) => <TxRow key={tx.transactionId} tx={tx} refData={refData} />)
              )}
            </div>
          </div>}
        </div>

        <div className="stack" style={{ gap: 16 }}>
          {!isGrownUp && <MyChallenge />}

          {isGrownUp && (
            <div className="card">
              <div className="card-head">
                <h2>{t('dashboard.budgets', { month: monthName })}</h2>
                <Link to="/budgets" className="btn btn-ghost btn-sm">{t('dashboard.manage')}</Link>
              </div>
              <div className="card-body stack" style={{ gap: 16 }}>
                {!data ? (
                  <Skeleton height={60} />
                ) : data.budgets.length === 0 ? (
                  <p className="muted small">{noBudgetsBefore}<Link to="/budgets">{noBudgetsLink}</Link>{noBudgetsAfter}</p>
                ) : (
                  [...data.budgets]
                    .sort((a, b) => b.percentUsed - a.percentUsed)
                    .map((b) => (
                      <div key={b.budgetId} className="stack" style={{ gap: 6 }}>
                        <div className="row-between">
                          <strong>{refData.categoryName(b.categoryId)}</strong>
                          <span className={`small num ${b.percentUsed >= 100 ? 'error-text' : 'muted'}`}>{b.percentUsed} %</span>
                        </div>
                        <Progress percent={b.percentUsed} tone={budgetTone(b.percentUsed)} />
                        <span className="muted small num">
                          {fill(t('dashboard.amountOf'), { spent: <Money value={b.spent} />, total: <Money value={b.limitAmount} /> })}
                        </span>
                      </div>
                    ))
                )}
              </div>
            </div>
          )}

          {isGrownUp && data && data.goals.length > 0 && (
            <div className="card">
              <div className="card-head">
                <h2>{t('nav.goals')}</h2>
                <Link to="/goals" className="btn btn-ghost btn-sm">{t('common.all')}</Link>
              </div>
              <div className="card-body stack">
                {data.goals.map((g) => {
                  const pct = Math.floor((g.saved * 100) / g.targetAmount);
                  return (
                    <div key={g.goalId} className="stack" style={{ gap: 6 }}>
                      <div className="row-between">
                        <span className="row" style={{ gap: 8 }}><Target size={16} className="muted" /> <strong>{g.name}</strong></span>
                        <span className="small muted num">{Math.min(pct, 100)} %</span>
                      </div>
                      <Progress percent={pct} tone="goal" />
                      <span className="muted small num">{fill(t('dashboard.amountOf'), { spent: <Money value={g.saved} />, total: <Money value={g.targetAmount} /> })}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {data && data.badges.length > 0 && <AchievementsCard badges={data.badges} />}

          {data && data.summary.byCategory.length > 0 && (
            <div className="card">
              <div className="card-head">
                <h2>{t('dashboard.topSpending')}</h2>
                <Link to="/reports" className="btn btn-ghost btn-sm">{t('nav.reports')}</Link>
              </div>
              <div className="card-body">
                {data.summary.byCategory.slice(0, 5).map((c) => (
                  <div key={c.categoryId} className="row-between" style={{ padding: '6px 0' }}>
                    <span>{categoryLabel(c.name)}</span>
                    <strong className="num"><Money value={c.amount} /></strong>
                  </div>
                ))}
                <p className="muted small" style={{ marginTop: 8 }}>{t('dashboard.transfersExcluded')}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
