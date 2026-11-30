// FR-21 list with filters, UC-06 edit / delete (BR-11), FR-34 CSV export.

import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, ListOrdered, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { api, type Transaction, type TransactionType } from '../api';
import { useAddTransaction } from '../components/Layout';
import { TxRow } from '../components/TxRow';
import { Confirm, Empty, Modal, MonthSwitch, Skeleton, useToast } from '../components/ui';
import { useI18n } from '../i18n';
import { currentMonth, formatDate, monthRange } from '../lib/dates';
import { formatMoney, toDecimalString } from '../lib/money';
import { useLoad, useMember } from '../state/session';
import { useRefData } from '../state/refdata';

export function TransactionsPage() {
  const { t } = useI18n();
  const { isGrownUp } = useMember();
  const addTx = useAddTransaction();
  const refData = useRefData();
  const [params, setParams] = useSearchParams();
  const [month, setMonth] = useState(params.get('month') ?? currentMonth());
  const [allTime, setAllTime] = useState(false);
  const [type, setType] = useState<TransactionType | ''>('');
  const accountId = Number(params.get('account')) || undefined;
  const [categoryId, setCategoryId] = useState<number | ''>('');
  const [memberId, setMemberId] = useState<number | ''>('');
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState<Transaction | null>(null);

  const range = allTime ? {} : monthRange(month);
  const filter = { ...range, type: type || undefined, accountId, categoryId: categoryId || undefined, memberId: memberId || undefined, search: search || undefined };
  const { data, loading } = useLoad(() => api.transactions(filter), [JSON.stringify(filter)]);

  const groups = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    for (const tx of data ?? []) map.set(tx.transactionDate, [...(map.get(tx.transactionDate) ?? []), tx]);
    return [...map.entries()];
  }, [data]);

  const totals = useMemo(() => {
    const txs = data ?? [];
    return {
      income: txs.filter((x) => x.type === 'INCOME').reduce((s, x) => s + x.amount, 0),
      expenses: txs.filter((x) => x.type === 'EXPENSE').reduce((s, x) => s + x.amount, 0),
      transfers: txs.filter((x) => x.type === 'TRANSFER').length,
    };
  }, [data]);

  function setAccount(id: number | '') {
    const p = new URLSearchParams(params);
    if (id) p.set('account', String(id));
    else p.delete('account');
    setParams(p, { replace: true });
  }

  function exportCsv() {
    const rows = [[
      t('transactions.csvDate'),
      t('transactions.csvType'),
      t('transactions.csvAmount'),
      t('transactions.csvFrom'),
      t('transactions.csvTo'),
      t('transactions.csvCategory'),
      t('transactions.csvDescription'),
      t('transactions.csvRecordedBy'),
    ]];
    for (const tx of data ?? []) {
      rows.push([
        tx.transactionDate,
        tx.type,
        toDecimalString(tx.amount),
        tx.sourceAccountId ? refData.accountName(tx.sourceAccountId) : '',
        tx.destinationAccountId ? refData.accountName(tx.destinationAccountId) : '',
        refData.categoryName(tx.categoryId),
        tx.description ?? '',
        refData.memberName(tx.createdBy),
      ]);
    }
    const csv = rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `transactions-${allTime ? 'all' : month}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const visibleCategories = refData.categories.filter((c) => !type || type === 'TRANSFER' || c.type === type);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t('nav.transactions')}</h1>
          <p>{t('transactions.subtitle')}</p>
        </div>
        <div className="row wrap">
          {!allTime && <MonthSwitch month={month} onChange={setMonth} max={currentMonth()} />}
          <button className={`chip ${allTime ? 'on' : ''}`} onClick={() => setAllTime((v) => !v)}>{t('transactions.allTime')}</button>
          {isGrownUp && (
            <button className="btn hide-mobile" onClick={exportCsv} disabled={!data?.length}>
              <Download size={16} /> CSV
            </button>
          )}
          <button className="btn btn-primary hide-mobile" onClick={() => addTx({ accountId })}>
            <Plus size={16} /> {t('common.add')}
          </button>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="filters">
          <div className="input-wrap">
            <Search size={16} className="prefix" />
            <input className="input" placeholder={t('transactions.searchPlaceholder')} value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="select" value={type} onChange={(e) => { setType(e.target.value as TransactionType | ''); setCategoryId(''); }} aria-label={t('transactions.type')}>
            <option value="">{t('transactions.allTypes')}</option>
            {(['INCOME', 'EXPENSE', 'TRANSFER'] as const).map((x) => <option key={x} value={x}>{t(`type.${x}`)}</option>)}
          </select>
          <select className="select" value={accountId ?? ''} onChange={(e) => setAccount(e.target.value ? Number(e.target.value) : '')} aria-label={t('common.account')}>
            <option value="">{t('transactions.allAccounts')}</option>
            {refData.accounts.map((a) => <option key={a.accountId} value={a.accountId}>{a.name}</option>)}
          </select>
          <select className="select" value={categoryId} disabled={type === 'TRANSFER'} onChange={(e) => setCategoryId(e.target.value ? Number(e.target.value) : '')} aria-label={t('transactions.category')}>
            <option value="">{t('transactions.allCategories')}</option>
            {visibleCategories.map((c) => <option key={c.categoryId} value={c.categoryId}>{c.name}</option>)}
          </select>
          <select className="select" value={memberId} onChange={(e) => setMemberId(e.target.value ? Number(e.target.value) : '')} aria-label={t('transactions.member')}>
            <option value="">{t('transactions.everyone')}</option>
            {refData.members.map((m) => <option key={m.memberId} value={m.memberId}>{m.removedAt ? t('transactions.memberLeft', { name: m.fullName }) : m.fullName}</option>)}
          </select>
        </div>
      </div>

      <div className="grid grid-3" style={{ marginBottom: 16 }}>
        <div className="card stat"><div className="stat-label">{t('transactions.income')}</div><div className="stat-value num" style={{ color: 'var(--income)' }}>{formatMoney(totals.income, { sign: true })}</div></div>
        <div className="card stat"><div className="stat-label">{t('transactions.expenses')}</div><div className="stat-value num">{formatMoney(-totals.expenses)}</div></div>
        <div className="card stat"><div className="stat-label">{t('transactions.transfers')}</div><div className="stat-value num" style={{ color: 'var(--transfer)' }}>{totals.transfers}</div><div className="muted small">{t('transactions.notCounted')}</div></div>
      </div>

      <div className="card">
        {loading && !data ? (
          <div className="card-body stack"><Skeleton /><Skeleton /><Skeleton /><Skeleton /></div>
        ) : groups.length === 0 ? (
          <Empty icon={<ListOrdered size={22} />} title={t('transactions.emptyTitle')} text={t('transactions.emptyText')} action={<button className="btn btn-primary" onClick={() => addTx({ accountId })}>{t('shell.addTransaction')}</button>} />
        ) : (
          <div className="list">
            {groups.map(([date, txs]) => (
              <div key={date}>
                <div className="list-group">{formatDate(date)}</div>
                {txs.map((tx) => <TxRow key={tx.transactionId} tx={tx} refData={refData} onClick={() => setOpen(tx)} />)}
              </div>
            ))}
          </div>
        )}
      </div>

      {open && <TxDetails tx={open} onClose={() => setOpen(null)} refData={refData} />}
    </>
  );
}

function TxDetails({ tx, onClose, refData }: { tx: Transaction; onClose: () => void; refData: ReturnType<typeof useRefData> }) {
  const { t } = useI18n();
  const { member, changed } = useMember();
  const addTx = useAddTransaction();
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const canModify = api.canModify(tx, member); // BR-11: hidden here, refused by the API too

  const rows: [string, string][] = [
    [t('transactions.type'), t(`type.${tx.type}`)],
    [t('transactions.amount'), formatMoney(tx.amount)],
    ...(tx.sourceAccountId ? [[t('transactions.from'), refData.accountName(tx.sourceAccountId)] as [string, string]] : []),
    ...(tx.destinationAccountId ? [[t('transactions.to'), refData.accountName(tx.destinationAccountId)] as [string, string]] : []),
    ...(tx.categoryId ? [[t('transactions.category'), refData.categoryName(tx.categoryId)] as [string, string]] : []),
    [t('transactions.date'), formatDate(tx.transactionDate)],
    [t('transactions.description'), tx.description || '—'],
    [t('transactions.recordedBy'), refData.memberName(tx.createdBy)],
  ];

  if (confirm) {
    return (
      <Confirm
        title={t('transactions.deleteTitle')}
        text={t('transactions.deleteText', { type: t(`type.${tx.type}`), amount: formatMoney(tx.amount) })}
        confirmLabel={t('common.delete')}
        danger
        onClose={onClose}
        onConfirm={async () => {
          await api.deleteTransaction(tx.transactionId);
          toast(t('transactions.deleted'));
          changed();
        }}
      />
    );
  }

  return (
    <Modal
      title={t('transactions.detailsTitle')}
      onClose={onClose}
      footer={
        canModify ? (
          <>
            <button className="btn btn-danger" onClick={() => setConfirm(true)}><Trash2 size={16} /> {t('common.delete')}</button>
            <button className="btn btn-primary" onClick={() => { onClose(); addTx({ tx }); }}><Pencil size={16} /> {t('common.edit')}</button>
          </>
        ) : undefined
      }
    >
      <div className="stack" style={{ gap: 0 }}>
        {rows.map(([k, v]) => (
          <div key={k} className="row-between" style={{ padding: '10px 0', borderTop: '1px solid var(--line)' }}>
            <span className="muted">{k}</span>
            <strong className="num" style={{ textAlign: 'right' }}>{v}</strong>
          </div>
        ))}
      </div>
      {!canModify && <p className="muted small">{member.role === 'CHILD' ? t('transactions.childCannotModify') : t('transactions.onlyAuthorOrOwner')}</p>}
    </Modal>
  );
}
