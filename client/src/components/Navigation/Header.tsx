import { useMemo } from 'react';
import { useTranslation } from '../../stores/settingsStore';
import { useTransactionStore } from '../../stores/transactionStore';
import { useUIStore } from '../../stores/uiStore';
import { formatTransactionCount } from '../../utils/translations';
import { BalanceHero } from '../Balance/BalanceHero';
import { MonthSwitcher } from '../ui/MonthSwitcher';
import { Sky } from './Sky';

export function Header() {
  const activeTab = useUIStore((s) => s.activeTab);
  const viewMonth = useUIStore((s) => s.viewMonth);
  const setViewMonth = useUIStore((s) => s.setViewMonth);
  const filters = useUIStore((s) => s.filters);
  const transactions = useTransactionStore((s) => s.transactions);
  const getFilteredTransactions = useTransactionStore((s) => s.getFilteredTransactions);
  const { t, language } = useTranslation();
  const historyCount = useMemo(
    () => (activeTab === 'history' ? getFilteredTransactions(filters).length : 0),
    // transactions is included so the count refreshes when the store changes
    [activeTab, filters, transactions, getFilteredTransactions],
  );

  if (activeTab === 'history' || activeTab === 'plan' || activeTab === 'analytics') {
    return (
      <Sky compact>
        <h1 className="sky-title mt-6">
          {t(
            activeTab === 'history'
              ? 'all_activity'
              : activeTab === 'plan'
                ? 'plan'
                : 'analytics',
          )}
        </h1>
        {activeTab === 'analytics' ? (
          <MonthSwitcher
            value={viewMonth}
            onChange={setViewMonth}
            language={language}
            tone="dark"
            className="mt-3"
          />
        ) : (
          <p className="mt-2 text-[15px] leading-snug text-hero-muted">
            {activeTab === 'history' ? formatTransactionCount(historyCount, language) : t('plan_sub')}
          </p>
        )}
      </Sky>
    );
  }
  return (
    <Sky>
      <BalanceHero />
    </Sky>
  );
}
