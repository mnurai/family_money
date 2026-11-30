// Owner-only, read-only: what the Telegram bot did for the family (transfers, sign-ins, balance
// checks, alerts). Data comes from the bot's bridge, see src/api/telegramFeed.ts.

import { useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import { fetchTelegramActivity, type TelegramEvent } from '../api/telegramFeed';
import { Empty, ErrorAlert, Skeleton } from '../components/ui';
import { useI18n } from '../i18n';
import { useMember } from '../state/session';

// Badge colour per bot action; the label is `telegram.kind.<KIND>` (NFR-16).
const TONE: Record<string, string> = {
  TRANSFER: 'ok',
  TRANSFER_FAILED: 'bad',
  AUTHORIZE: 'ok',
  SIGN_OUT: 'warn',
  BALANCE: '',
  INFO: '',
  ALERT_BIG: 'warn',
  ALERT_LOW: 'warn',
};

export function TelegramPage() {
  const { family } = useMember();
  const { lang, t } = useI18n();
  const [events, setEvents] = useState<TelegramEvent[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const load = () =>
      fetchTelegramActivity(family.familyId)
        .then((rows) => {
          if (!alive) return;
          setEvents(rows);
          setError(null);
        })
        .catch((e: Error) => {
          if (alive) setError(e.message);
        });
    void load();
    const timer = window.setInterval(() => void load(), 5000);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [family.familyId]);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t('telegram.title')}</h1>
          <p>{t('telegram.subtitle')}</p>
        </div>
      </div>
      <ErrorAlert message={error} />
      <div className="card" style={{ overflowX: 'auto' }}>
        {!events ? (
          <div className="card-body stack"><Skeleton /><Skeleton /><Skeleton /></div>
        ) : events.length === 0 ? (
          <Empty icon={<Send size={22} />} title={t('telegram.emptyTitle')} text={t('telegram.emptyText')} />
        ) : (
          <table className="table">
            <thead><tr><th>{t('telegram.when')}</th><th>{t('telegram.who')}</th><th>{t('telegram.action')}</th><th>{t('telegram.what')}</th></tr></thead>
            <tbody>
              {events.map((e) => {
                const kind = { label: e.kind in TONE ? t(`telegram.kind.${e.kind}`) : e.kind.toLowerCase(), tone: TONE[e.kind] ?? '' };
                return (
                  <tr key={e.id}>
                    <td className="num muted" style={{ whiteSpace: 'nowrap' }}>{new Date(e.createdAt).toLocaleString(lang === 'en' ? [] : lang === 'ru' ? 'ru-RU' : 'kk-KZ', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>{e.actorName}</td>
                    <td><span className={`badge ${kind.tone}`}>{kind.label}</span></td>
                    <td>{e.summary}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
