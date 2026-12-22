import { Check, Flame } from 'lucide-react';
import { useTranslation } from '../../stores/settingsStore';
import { useTransactionStore } from '../../stores/transactionStore';
import { dayKey, spendingStreak } from '../../utils/finance';
import { formatDayCount } from '../../utils/translations';

/** Days in a row with at least one entry, plus this week at a glance. */
export function StreakCard() {
  const transactions = useTransactionStore((s) => s.transactions);
  const { t, language } = useTranslation();
  const locale = language === 'ru' ? 'ru-RU' : 'en-US';
  const now = new Date();
  const today = dayKey(now);
  const logged = new Set(transactions.map((tx) => dayKey(new Date(tx.date))));
  const { current, best } = spendingStreak(transactions, now);
  const week = Array.from(
    { length: 7 },
    (_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7) + i),
  );

  return (
    <section className="streak-card">
      <div className="flex items-start gap-3">
        <Flame size={34} strokeWidth={2} fill="currentColor" className="shrink-0" />
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-extrabold leading-tight tracking-tight">
            {current > 0
              ? `${formatDayCount(current, language)} ${t('streak_days_row')}`
              : t('streak_start')}
          </h2>
          <p className="mt-0.5 text-sm leading-snug">
            {t(logged.has(today) ? 'streak_done' : 'streak_todo')}
          </p>
        </div>
        {best > current && (
          <span className="shrink-0 text-right text-[13px] leading-snug">
            {t('streak_best')}
            <strong className="block">{formatDayCount(best, language)}</strong>
          </span>
        )}
      </div>
      <div className="mt-4 grid grid-cols-7">
        {week.map((day) => {
          const key = dayKey(day);
          const done = logged.has(key) && key <= today;
          return (
            <span
              key={key}
              className={`streak-day ${done ? 'is-done' : ''} ${key === today ? 'is-today' : ''}`}
            >
              <i>{done && <Check size={17} strokeWidth={3.2} />}</i>
              {day.toLocaleDateString(locale, { weekday: 'short' })}
            </span>
          );
        })}
      </div>
    </section>
  );
}
