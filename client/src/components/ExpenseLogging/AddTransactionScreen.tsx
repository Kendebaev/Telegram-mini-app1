import React, { useEffect, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  CalendarDays,
  CreditCard,
  Plus,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useTelegram } from '../../context/TelegramContext';
import { useCategoryStore } from '../../stores/categoryStore';
import { useSettingsStore, useTranslation } from '../../stores/settingsStore';
import { useToastStore } from '../../stores/toastStore';
import { useTransactionStore } from '../../stores/transactionStore';
import { useUIStore } from '../../stores/uiStore';
import type { PaymentMethod, TransactionType } from '../../types/models';
import { CategoryPicker } from './CategoryPicker';
import { HashtagSelector } from './HashtagSelector';
import { TactileNumpad, evaluateSimpleExpression, formatExpression } from './TactileNumpad';
import { useBackButton } from '../../hooks/useBackButton';
import { categoriesByUse, spendingStreak } from '../../utils/finance';
import { formatInputDate } from '../../utils/date';
import { formatDayCount } from '../../utils/translations';
import { Segmented } from '../ui/Segmented';
import { Sheet } from '../ui/Sheet';
import { Chip } from '../ui/Chip';

export const AddTransactionScreen: React.FC = () => {
  const { addTransaction, updateTransaction } = useTransactionStore();
  const { categories, getCategoriesByType } = useCategoryStore();
  const { currencyConfig, formatAmount } = useSettingsStore();
  const { t, language } = useTranslation();
  const {
    isAddTransactionOpen,
    closeAddTransaction,
    preselectedTransactionType,
    editingTransaction,
    prefillTemplate,
    openManageCategories,
  } = useUIStore();
  const showToast = useToastStore((s) => s.show);
  const { haptic } = useTelegram();

  const [type, setType] = useState<TransactionType>('expense');
  const [rawAmount, setRawAmount] = useState('0');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [hashtags, setHashtags] = useState<string[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Card');
  const [dateOption, setDateOption] = useState<'today' | 'yesterday' | 'custom'>('today');
  const [customDate, setCustomDate] = useState(() => formatInputDate());
  const [isTyping, setIsTyping] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Same order as the picker, so the preselected category is always the first one in view
  const defaultCategoryId = (forType: TransactionType) =>
    categoriesByUse(
      useCategoryStore.getState().categories,
      useTransactionStore.getState().transactions,
      forType,
    )[0]?.id ?? null;

  useEffect(() => {
    if (!isAddTransactionOpen) return;

    const source = editingTransaction ?? prefillTemplate;
    const nextType = editingTransaction?.type ?? prefillTemplate?.type ?? preselectedTransactionType;
    setType(nextType);
    setRawAmount(source ? String(source.amount) : '0');
    setSelectedCategoryId(source?.category_id ?? defaultCategoryId(nextType));
    setNote(source?.note ?? '');
    setHashtags(source?.hashtags ?? []);
    setPaymentMethod(source?.payment_method ?? 'Card');
    setIsTyping(false);
    setCustomDate(
      editingTransaction
        ? formatInputDate(new Date(editingTransaction.date))
        : formatInputDate(),
    );
    setDateOption(editingTransaction ? 'custom' : 'today');
  }, [isAddTransactionOpen, editingTransaction, prefillTemplate, preselectedTransactionType]);

  useEffect(() => {
    const validCats = getCategoriesByType(type);
    if (!selectedCategoryId || !validCats.some((c) => c.id === selectedCategoryId)) {
      setSelectedCategoryId(defaultCategoryId(type));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, categories]);

  useBackButton(isAddTransactionOpen, closeAddTransaction);

  const amount = evaluateSimpleExpression(rawAmount);
  const isIncome = type === 'income';

  const handleSubmit = async (addAnother = false) => {
    if (isSubmitting) return;
    if (amount <= 0) {
      haptic.notification('error');
      showToast(t('enter_amount'), 'error');
      return;
    }

    let finalDate = new Date();
    if (dateOption === 'yesterday') finalDate.setDate(finalDate.getDate() - 1);
    else if (dateOption === 'custom') {
      const original = editingTransaction ? new Date(editingTransaction.date) : null;
      if (original && formatInputDate(original) === customDate) {
        // Day untouched: keep the original time of the entry
        finalDate = original;
      } else {
        const [year, month, day] = customDate.split('-').map(Number);
        finalDate.setFullYear(year, month - 1, day);
      }
    }

    setIsSubmitting(true);
    haptic.notification('success');

    try {
      if (editingTransaction) {
        await updateTransaction(editingTransaction.id, {
          type,
          amount,
          category_id: selectedCategoryId,
          note: note.trim() || null,
          hashtags,
          date: finalDate.toISOString(),
          payment_method: paymentMethod,
        });
        showToast(t('entry_updated'), 'success');
      } else {
        await addTransaction({
          type,
          amount,
          category_id: selectedCategoryId,
          note: note.trim() || null,
          hashtags,
          date: finalDate.toISOString(),
          payment_method: paymentMethod,
        });
        const { current } = spendingStreak(useTransactionStore.getState().transactions);
        const saved = isIncome ? t('income_added') : t('expense_done');
        showToast(
          current > 1
            ? `${saved}. ${formatDayCount(current, language)} ${t('streak_days_row')}!`
            : saved,
          'success',
        );

        if (isIncome) {
          confetti({
            particleCount: 90,
            spread: 72,
            origin: { y: 0.62 },
            colors: ['#FFCB37', '#1C55EE', '#34D399', '#F472B6'],
            disableForReducedMotion: true,
          });
        }
      }
      if (addAnother) {
        setRawAmount('0');
        setNote('');
        setHashtags([]);
      } else {
        closeAddTransaction();
      }
    } catch (err) {
      console.error('Save failed:', err);
      haptic.notification('error');
      showToast(t('save_failed'), 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const locale = language === 'ru' ? 'ru-RU' : 'en-US';
  const display = formatExpression(rawAmount, locale);
  const isExpression = /[+-]/.test(rawAmount);
  const dateChip = (option: 'today' | 'yesterday') => (
    <Chip
      size="sm"
      active={dateOption === option}
      aria-pressed={dateOption === option}
      onClick={() => {
        haptic.selection();
        setDateOption(option);
      }}
    >
      {t(option)}
    </Chip>
  );

  return (
    <Sheet
      open={isAddTransactionOpen}
      onClose={closeAddTransaction}
      title={editingTransaction ? t('edit_transaction_title') : t('new_transaction')}
      header={
        <Segmented
          className="flex-1"
          options={[
            { value: 'expense', label: t('expense'), icon: <ArrowUpRight size={17} strokeWidth={2.6} /> },
            { value: 'income', label: t('income'), icon: <ArrowDownLeft size={17} strokeWidth={2.6} /> },
          ]}
          value={type}
          onChange={(next) => {
            haptic.selection();
            setType(next);
          }}
          accent={isIncome ? 'var(--mint)' : 'var(--coral)'}
          ariaLabel={t('filter_type')}
        />
      }
      footer={
        // While a note is typed the system keyboard takes this place
        isTyping ? undefined : (
          <div className="space-y-3">
            <TactileNumpad value={rawAmount} onChange={setRawAmount} />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void handleSubmit()}
                disabled={amount <= 0 || isSubmitting}
                className="pressable min-h-14 min-w-0 flex-1 rounded-[20px] bg-sun px-3 text-base font-bold text-sun-ink disabled:opacity-50"
              >
                {isSubmitting
                  ? t('saving')
                  : editingTransaction
                    ? t('update_transaction')
                    : amount > 0
                      ? `${t('save')} ${formatAmount(amount)}`
                      : t('enter_amount')}
              </button>
              {!editingTransaction && (
                <button
                  type="button"
                  onClick={() => void handleSubmit(true)}
                  disabled={amount <= 0 || isSubmitting}
                  aria-label={t('save_and_more')}
                  title={t('save_and_more')}
                  className="pressable flex min-h-14 w-14 shrink-0 items-center justify-center rounded-[20px] bg-panel-inset text-ink disabled:opacity-50"
                >
                  <Plus size={24} strokeWidth={2.6} />
                </button>
              )}
            </div>
          </div>
        )
      }
    >
      <div className="space-y-3 pb-1">
        <div className="flex min-h-[72px] flex-col items-center justify-center text-center">
          <p
            className={`max-w-full break-words font-extrabold leading-none tracking-tight ${amount > 0 ? 'text-ink' : 'text-faint'}`}
            style={{ fontSize: display.length > 14 ? 28 : display.length > 9 ? 38 : 50 }}
            aria-live="polite"
            aria-label={`${t('amount')}: ${formatAmount(amount)}`}
          >
            {display}
            <span className="ml-1.5 text-[0.6em] text-muted">{currencyConfig.symbol}</span>
          </p>
          {isExpression && <p className="mt-1.5 text-sm text-muted">= {formatAmount(amount)}</p>}
        </div>

        <CategoryPicker
          selectedCategoryId={selectedCategoryId}
          onSelectCategory={setSelectedCategoryId}
          type={type}
          onOpenManageCategories={() => {
            haptic.impact('light');
            openManageCategories();
          }}
        />

        <div className="no-scrollbar -mx-5 flex gap-1.5 overflow-x-auto px-5">
          {dateChip('today')}
          {dateChip('yesterday')}
          <label
            className={`relative inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold ${
              dateOption === 'custom' ? 'bg-accent text-white' : 'bg-panel-inset text-ink-soft'
            }`}
          >
            <CalendarDays size={16} />
            {dateOption === 'custom'
              ? new Date(`${customDate}T12:00:00`).toLocaleDateString(locale, {
                  day: 'numeric',
                  month: 'short',
                })
              : t('date')}
            <input
              type="date"
              value={customDate}
              aria-label={t('date')}
              onClick={(e) => {
                try {
                  e.currentTarget.showPicker?.();
                } catch {
                  // The browser opens its own picker
                }
              }}
              onChange={(e) => {
                if (!e.target.value) return;
                setCustomDate(e.target.value);
                setDateOption('custom');
              }}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </label>
          {(['Card', 'Cash'] as const).map((method) => (
            <Chip
              key={method}
              size="sm"
              active={paymentMethod === method}
              aria-pressed={paymentMethod === method}
              icon={method === 'Card' ? <CreditCard size={16} /> : <Banknote size={16} />}
              onClick={() => {
                haptic.selection();
                setPaymentMethod(method);
              }}
              className={method === 'Card' ? 'ml-2' : ''}
            >
              {t(method === 'Card' ? 'card' : 'cash')}
            </Chip>
          ))}
        </div>

        <HashtagSelector
          note={note}
          onChangeNote={setNote}
          tags={hashtags}
          onChangeTags={setHashtags}
          onFocusChange={setIsTyping}
        />
      </div>
    </Sheet>
  );
};
