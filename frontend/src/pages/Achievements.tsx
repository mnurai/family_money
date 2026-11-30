// FR-43, FR-45: achievement badges, points and levels. Personal badges for everyone, family badges for Owner and Adults (BR-30).
// FR-48, FR-49: the family leaderboard and the monthly family challenge.

import { api } from '../api';
import { BadgeCard, LevelCard, levelName } from '../components/Achievements';
import { FamilyChallengeSection, Leaderboard } from '../components/SaveTogether';
import { ErrorAlert, Skeleton } from '../components/ui';
import { useI18n } from '../i18n';
import { levelOf, LEVELS } from '../lib/achievements';
import { useLoad, useMember } from '../state/session';

export function AchievementsPage() {
  const { t } = useI18n();
  const { isGrownUp } = useMember();
  const { data, error } = useLoad(() => api.achievements());

  const earned = data?.filter((b) => b.earned).length ?? 0;
  const total = data?.length ?? 0;
  const personal = data?.filter((b) => b.scope === 'PERSONAL') ?? [];
  const family = data?.filter((b) => b.scope === 'FAMILY') ?? [];

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t('nav.achievements')}</h1>
          <p>{t('achievements.subtitle')}</p>
        </div>
      </div>

      <ErrorAlert message={error} />

      {!data ? (
        <Skeleton height={220} />
      ) : (
        <div className="stack" style={{ gap: 28 }}>
          <LevelCard level={levelOf(data)} earned={earned} total={total} />
          <div className="level-ladder">
            {LEVELS.map((l) => (
              <span key={l.level} className={levelOf(data).level >= l.level ? 'on' : ''}>
                <strong>{l.level}</strong> {levelName(l.level)} <em className="num">{t('achievements.pointsShort', { count: l.from })}</em>
              </span>
            ))}
          </div>

          <div className="grid grid-2 align-start">
            <FamilyChallengeSection />
            <Leaderboard />
          </div>

          <section>
            <div className="section-head">
              <h2>{t('achievements.myBadges')}</h2>
            </div>
            <div className="grid grid-2">
              {personal.map((b) => (
                <BadgeCard key={b.id} badge={b} />
              ))}
            </div>
          </section>

          {isGrownUp && (
            <section>
              <div className="section-head">
                <h2>{t('achievements.familyBadges')}</h2>
              </div>
              <div className="grid grid-2">
                {family.map((b) => (
                  <BadgeCard key={b.id} badge={b} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </>
  );
}
