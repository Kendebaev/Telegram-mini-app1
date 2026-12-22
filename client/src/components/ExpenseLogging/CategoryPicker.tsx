import React, { useEffect, useMemo, useRef } from 'react';
import { Plus } from 'lucide-react';
import { useCategoryStore } from '../../stores/categoryStore';
import { useTranslation } from '../../stores/settingsStore';
import { useTransactionStore } from '../../stores/transactionStore';
import { categoriesByUse } from '../../utils/finance';
import { getLocalizedCategoryName } from '../../utils/translations';
import { IconTile } from '../ui/IconTile';
import { useTelegram } from '../../context/TelegramContext';
import type { TransactionType } from '../../types/models';

interface CategoryPickerProps {
  selectedCategoryId: string | null;
  onSelectCategory: (id: string) => void;
  type: TransactionType;
  onOpenManageCategories?: () => void;
}

export const CategoryPicker: React.FC<CategoryPickerProps> = ({
  selectedCategoryId,
  onSelectCategory,
  type,
  onOpenManageCategories,
}) => {
  const allCategories = useCategoryStore((s) => s.categories);
  const transactions = useTransactionStore((s) => s.transactions);
  const { t, language } = useTranslation();
  const { haptic } = useTelegram();

  // Most used first, so the usual choice needs no scrolling
  const categories = useMemo(
    () => categoriesByUse(allCategories, transactions, type),
    [allCategories, transactions, type],
  );
  const selectedRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    selectedRef.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [selectedCategoryId]);
  const tile = 'flex w-[72px] shrink-0 flex-col items-center gap-1.5 rounded-[20px] px-1 py-2';

  return (
    <div
      className="no-scrollbar -mx-5 flex gap-1 overflow-x-auto px-4"
      role="group"
      aria-label={t('categories')}
    >
      {categories.map((cat) => {
        const selected = selectedCategoryId === cat.id;
        return (
          <button
            key={cat.id}
            type="button"
            aria-pressed={selected}
            ref={selected ? selectedRef : undefined}
            onClick={() => {
              haptic.selection();
              onSelectCategory(cat.id);
            }}
            className={`${tile} transition-colors`}
            style={
              selected
                ? { backgroundColor: `color-mix(in srgb, ${cat.color} 30%, var(--panel-strong))` }
                : undefined
            }
          >
            <IconTile icon={cat.icon} color={cat.color} size={48} />
            <span
              className={`w-full truncate text-center text-xs ${
                selected ? 'font-bold text-ink' : 'font-medium text-muted'
              }`}
            >
              {getLocalizedCategoryName(cat.name, language)}
            </span>
          </button>
        );
      })}
      {onOpenManageCategories && (
        <button type="button" onClick={onOpenManageCategories} className={tile}>
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-panel-inset text-ink">
            <Plus size={22} />
          </span>
          <span className="w-full truncate text-center text-xs font-medium text-muted">
            {t('manage')}
          </span>
        </button>
      )}
    </div>
  );
};
