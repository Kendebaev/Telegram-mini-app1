import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowDownLeft, ArrowUpRight, Eye, EyeOff, Pencil } from 'lucide-react';
import { useTelegram } from '../../context/TelegramContext';
import { useSettingsStore, useTranslation } from '../../stores/settingsStore';
import { useTransactionStore } from '../../stores/transactionStore';
import { useUIStore } from '../../stores/uiStore';
import { totalsOf } from '../../utils/finance';
import { CoinArt } from '../Theme/CoinArt';

/** Long sums shrink instead of wrapping or running into the coin. */
function balanceFontSize(length: number) {
  const px = length <= 9 ? 46 : length <= 11 ? 40 : length <= 13 ? 35 : length <= 15 ? 30 : 25;
  return `min(${px}px, ${(px / 3.9).toFixed(2)}vw)`;
}

export function BalanceHero() {
  const { haptic, colorScheme, toggleTheme } = useTelegram();
  const { startingBalance, formatAmount, currencyConfig } = useSettingsStore();
  const transactions = useTransactionStore((s) => s.transactions);
  const { openAddTransaction, setBalanceOpen } = useUIStore();
  const { t } = useTranslation();
  const [hidden, setHidden] = useState(
    () => localStorage.getItem('vault_balance_hidden') === 'true',
  );
  const night = colorScheme === 'dark';
  const text = formatAmount(startingBalance + totalsOf(transactions).net);
  const edit = () => {
    haptic.selection();
    setBalanceOpen(true);
  };

  return (
    <section className="relative mt-5" aria-label={t('my_balance')}>
      <button
        type="button"
        className="coin-slot"
        aria-label={t(night ? 'theme_switch_to_day' : 'theme_switch_to_night')}
        onClick={() => {
          haptic.impact('light');
          toggleTheme();
        }}
      >
        <motion.span
          key={colorScheme}
          initial={{ y: 70, rotate: -50, opacity: 0 }}
          animate={{ y: 0, rotate: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 150, damping: 17 }}
        >
          <CoinArt night={night} symbol={currencyConfig.symbol} />
        </motion.span>
      </button>

      <div className="relative z-10 flex h-11 w-fit items-center gap-1 text-[15px] font-medium text-hero-muted">
        {t('my_balance')}
        <button
          type="button"
          className="flex h-11 w-11 items-center justify-center rounded-full"
          aria-label={t(hidden ? 'show_balance' : 'hide_balance')}
          aria-pressed={hidden}
          onClick={() => {
            setHidden(!hidden);
            localStorage.setItem('vault_balance_hidden', String(!hidden));
          }}
        >
          {hidden ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
      <button
        type="button"
        onClick={edit}
        aria-label={hidden ? t('change_balance') : `${text}. ${t('change_balance')}`}
        className="balance-button"
      >
        <span className="balance-value" style={{ fontSize: balanceFontSize(text.length) }}>
          {hidden ? '••••••' : text}
        </span>
      </button>
      <button
        type="button"
        onClick={edit}
        className="pressable flex min-h-10 items-center gap-2 rounded-full bg-white/20 px-4 text-sm font-semibold"
      >
        <Pencil size={15} />
        {t('change_amount')}
      </button>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <button
          type="button"
          className="balance-action is-sun pressable"
          onClick={() => {
            haptic.impact('light');
            openAddTransaction('expense');
          }}
        >
          <ArrowUpRight size={20} strokeWidth={2.6} />
          {t('expense')}
        </button>
        <button
          type="button"
          className="balance-action pressable"
          onClick={() => {
            haptic.impact('light');
            openAddTransaction('income');
          }}
        >
          <ArrowDownLeft size={20} strokeWidth={2.6} />
          {t('income')}
        </button>
      </div>
    </section>
  );
}
