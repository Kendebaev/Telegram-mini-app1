import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { useTelegram } from '../../context/TelegramContext';
import { useBackButton } from '../../hooks/useBackButton';
import { useCategoryStore } from '../../stores/categoryStore';
import { useSettingsStore, useTranslation } from '../../stores/settingsStore';
import { useToastStore } from '../../stores/toastStore';
import { useTransactionStore } from '../../stores/transactionStore';
import { useUIStore } from '../../stores/uiStore';
import { balanceSteps, parseAmountInput, startingBalanceForTarget } from '../../utils/balance';
import { round2 } from '../../utils/finance';
import { Sheet } from '../ui/Sheet';

const close = () => useUIStore.getState().setBalanceOpen(false);

export function BalanceSheet() {
  const open = useUIStore((s) => s.isBalanceOpen);
  const { haptic } = useTelegram();
  const { formatAmount, currencyConfig, setStartingBalance } = useSettingsStore();
  const { transactions, addTransaction, getCurrentBalance } = useTransactionStore();
  const categories = useCategoryStore((s) => s.categories);
  const showToast = useToastStore((s) => s.show);
  const { t, language } = useTranslation();

  const inputRef = useRef<HTMLInputElement>(null);
  const [current, setCurrent] = useState(0);
  const [text, setText] = useState('0');
  const [focused, setFocused] = useState(false);
  const [step, setStep] = useState(1);
  const [logDifference, setLogDifference] = useState(false);
  const [saving, setSaving] = useState(false);

  useBackButton(open, close);

  useEffect(() => {
    if (!open) return;
    const balance = getCurrentBalance();
    setCurrent(balance);
    setText(String(balance));
    setStep(balanceSteps(balance)[1]);
    setLogDifference(false);
    setFocused(false);
    // Only a fresh opening resets the form; a background sync must not wipe what is being typed
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Focusing swaps "1 235 290" for the raw "1235290", which drops the selection. Select again
  // before the next keystroke, so typing replaces the old sum instead of adding digits to it.
  useLayoutEffect(() => {
    if (focused) inputRef.current?.select();
  }, [focused]);

  const target = parseAmountInput(text);
  const difference = target === null ? 0 : round2(target - current);
  const locale = language === 'ru' ? 'ru-RU' : 'en-US';
  const shown =
    focused || target === null
      ? text
      : target.toLocaleString(locale, { maximumFractionDigits: 2 });

  const shift = (direction: 1 | -1) => {
    haptic.impact('light');
    setText(String(round2((target ?? current) + direction * step)));
  };

  const save = async () => {
    if (target === null) {
      haptic.notification('error');
      showToast(t('invalid_amount'), 'error');
      return;
    }
    if (saving) return;
    setSaving(true);
    try {
      // Measured again at save time: the history may have synced while the sheet was open
      const delta = round2(target - getCurrentBalance());
      if (delta !== 0) {
        if (logDifference) {
          const type = delta > 0 ? 'income' : 'expense';
          const other = categories.find(
            (c) => c.type === type && c.name === (delta > 0 ? 'Other Income' : 'Other Expense'),
          );
          await addTransaction({
            type,
            amount: Math.abs(delta),
            category_id: other?.id ?? null,
            note: t('balance_adjustment'),
            hashtags: [],
            date: new Date().toISOString(),
          });
        } else {
          await setStartingBalance(startingBalanceForTarget(target, transactions));
        }
      }
      haptic.notification('success');
      showToast(`${t('balance_saved')}: ${formatAmount(target)}`, 'success');
      close();
    } finally {
      setSaving(false);
    }
  };

  const signButton =
    'pressable flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-accent text-white';

  return (
    <Sheet
      open={open}
      onClose={close}
      title={t('change_balance')}
      subtitle={t('change_balance_sub')}
      zIndex={85}
      footer={
        <button
          type="button"
          onClick={() => void save()}
          disabled={target === null || saving}
          className="pressable w-full rounded-[20px] bg-accent py-4 text-base font-bold text-white disabled:opacity-40"
        >
          {saving ? t('saving') : t('save')}
        </button>
      }
    >
      <form
        className="space-y-5 pb-2"
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <div className="flex items-center gap-2 pt-2">
          <button type="button" className={signButton} aria-label={t('decrease')} onClick={() => shift(-1)}>
            <Minus size={24} strokeWidth={2.8} />
          </button>
          <label className="min-w-0 flex-1 text-center">
            <span className="text-[13px] text-muted">
              {t('balance_now')}, {currencyConfig.symbol}
            </span>
            {/* Inputs inherit their size (never under 16px, or iOS zooms in) */}
            <span
              className="block leading-[1.4]"
              style={{ fontSize: shown.length > 13 ? 23 : shown.length > 10 ? 28 : 34 }}
            >
              <input
                id="balance-input"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={shown}
                ref={inputRef}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                onChange={(event) => setText(event.target.value)}
                aria-invalid={target === null}
                className="block w-full bg-transparent text-center font-extrabold tracking-tight text-ink outline-none"
              />
            </span>
          </label>
          <button type="button" className={signButton} aria-label={t('increase')} onClick={() => shift(1)}>
            <Plus size={24} strokeWidth={2.8} />
          </button>
        </div>

        <p className="text-center text-sm text-muted" aria-live="polite">
          {target === null ? (
            <span className="text-coral">{t('invalid_amount')}</span>
          ) : difference === 0 ? (
            t('balance_same')
          ) : (
            <>
              {t('balance_was')} {formatAmount(current)},{' '}
              <strong className={difference > 0 ? 'text-mint' : 'text-coral'}>
                {formatAmount(difference, true)}
              </strong>
            </>
          )}
        </p>

        <div className="flex items-center gap-2">
          <span className="text-sm text-muted">{t('step_label')}</span>
          {balanceSteps(current).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={step === value}
              onClick={() => {
                haptic.selection();
                setStep(value);
              }}
              className={`pressable min-h-11 min-w-0 flex-1 rounded-2xl px-1 text-sm font-bold tabular-nums ${
                step === value ? 'bg-accent-soft text-accent' : 'bg-panel-inset text-muted'
              }`}
            >
              {value.toLocaleString(locale)}
            </button>
          ))}
          <button
            type="button"
            aria-label={t('toggle_sign')}
            onClick={() => {
              haptic.selection();
              if (target !== null) setText(String(target === 0 ? 0 : -target));
            }}
            className="pressable min-h-11 w-12 shrink-0 rounded-2xl bg-panel-inset text-lg font-bold text-muted"
          >
            ±
          </button>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={logDifference}
          onClick={() => {
            haptic.selection();
            setLogDifference(!logDifference);
          }}
          className="flex w-full items-center gap-3 rounded-[20px] bg-panel-inset p-4 text-left"
        >
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-bold text-ink">{t('log_difference')}</span>
            <span className="mt-0.5 block text-[13px] text-muted">
              {logDifference && difference !== 0
                ? t(difference > 0 ? 'log_difference_income' : 'log_difference_expense').replace(
                    '{n}',
                    formatAmount(Math.abs(difference)),
                  )
                : t('log_difference_off')}
            </span>
          </span>
          <span
            className={`flex h-8 w-[52px] shrink-0 items-center rounded-full p-1 transition-colors ${logDifference ? 'justify-end bg-accent' : 'justify-start bg-line-strong'}`}
          >
            <span className="h-6 w-6 rounded-full bg-white" />
          </span>
        </button>
      </form>
    </Sheet>
  );
}
