import { useMemo } from 'react';
import { LayoutGrid } from 'lucide-react';
import { useTelegram } from '../../context/TelegramContext';
import { useCategoryStore } from '../../stores/categoryStore';
import { useTranslation } from '../../stores/settingsStore';
import { useTransactionStore } from '../../stores/transactionStore';
import { useUIStore } from '../../stores/uiStore';
import { categoriesByUse } from '../../utils/finance';
import { getLocalizedCategoryName } from '../../utils/translations';
import { IconTile } from '../ui/IconTile';

/** One tap on a category opens the keypad with it already chosen. */
export function QuickCategories() {
  const { haptic } = useTelegram();
  const categories = useCategoryStore((s) => s.categories);
  const transactions = useTransactionStore((s) => s.transactions);
  const openAddTransaction = useUIStore((s) => s.openAddTransaction);
  const { t, language } = useTranslation();
  const top = useMemo(
    () => categoriesByUse(categories, transactions, 'expense').slice(0, 7),
    [categories, transactions],
  );

  return (
    <section>
      <h2 className="text-[21px] font-extrabold tracking-tight">{t('what_spent')}</h2>
      <p className="mb-4 mt-0.5 text-sm text-muted">{t('what_spent_sub')}</p>
      <div className="quick-grid">
        {top.map((cat) => (
          <button
            key={cat.id}
            type="button"
            className="quick-tile pressable"
            onClick={() => {
              haptic.impact('light');
              openAddTransaction('expense', undefined, {
                id: cat.id,
                type: 'expense',
                amount: 0,
                category_id: cat.id,
                note: '',
                hashtags: [],
                payment_method: 'Card',
              });
            }}
          >
            <IconTile icon={cat.icon} color={cat.color} size={60} iconSize={27} />
            <span>{getLocalizedCategoryName(cat.name, language)}</span>
          </button>
        ))}
        <button
          type="button"
          className="quick-tile pressable"
          onClick={() => {
            haptic.impact('light');
            openAddTransaction('expense');
          }}
        >
          <span className="flex h-[60px] w-[60px] items-center justify-center rounded-[20px] bg-panel-inset text-ink">
            <LayoutGrid size={25} />
          </span>
          <span>{t('all_short')}</span>
        </button>
      </div>
    </section>
  );
}
