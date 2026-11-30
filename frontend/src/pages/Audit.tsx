// FR-38: the owner sees the family's audit log. It is append-only (BR-27): no edit or delete here.

import { History } from 'lucide-react';
import { api } from '../api';
import { Empty, Skeleton } from '../components/ui';
import { useI18n } from '../i18n';
import { useLoad } from '../state/session';

const ACTION_CLASS = { CREATE: 'ok', UPDATE: 'warn', DELETE: 'bad', BLOCK: 'bad', UNBLOCK: 'ok' } as const;

export function AuditPage() {
  const { t, lang } = useI18n();
  const { data } = useLoad(() => api.auditLog());
  // English keeps the browser's default locale; ru/kk format the timestamp in that language (NFR-16).
  const locale = lang === 'en' ? [] : lang === 'kk' ? 'kk-KZ' : 'ru-RU';
  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t('audit.title')}</h1>
          <p>{t('audit.subtitle')}</p>
        </div>
      </div>
      <div className="card" style={{ overflowX: 'auto' }}>
        {!data ? (
          <div className="card-body stack"><Skeleton /><Skeleton /><Skeleton /></div>
        ) : data.length === 0 ? (
          <Empty icon={<History size={22} />} title={t('audit.empty')} />
        ) : (
          <table className="table">
            <thead><tr><th>{t('audit.colWhen')}</th><th>{t('audit.colWho')}</th><th>{t('audit.colAction')}</th><th>{t('audit.colWhat')}</th></tr></thead>
            <tbody>
              {data.map((e) => (
                <tr key={e.logId}>
                  <td className="num muted" style={{ whiteSpace: 'nowrap' }}>{new Date(e.createdAt).toLocaleString(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>{e.actorName}</td>
                  <td><span className={`badge ${ACTION_CLASS[e.action]}`}>{t(`audit.action.${e.action}`)}</span> <span className="muted small">{t(`audit.entity.${e.entityType}`)}</span></td>
                  {/* The summary is stored audit data written when the change happened; it is shown as recorded. */}
                  <td>{e.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
