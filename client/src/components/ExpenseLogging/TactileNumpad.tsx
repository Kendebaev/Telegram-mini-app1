import React, { useRef } from 'react';
import { Delete, Equal } from 'lucide-react';
import { useTelegram } from '../../context/TelegramContext';
import { useTranslation } from '../../stores/settingsStore';

interface TactileNumpadProps {
  value: string;
  onChange: (newValue: string) => void;
}

export const TactileNumpad: React.FC<TactileNumpadProps> = ({ value, onChange }) => {
  const { haptic } = useTelegram();
  const { t, language } = useTranslation();
  const deleteTimerRef = useRef<number | null>(null);

  const handleKeyPress = (char: string) => {
    haptic.impact('light');

    if (char === '+' || char === '-') {
      if (!value || value === '0') return;
      if (['+', '-'].includes(value.slice(-1))) {
        onChange(value.slice(0, -1) + char);
        return;
      }
      const evaluated = evaluateSimpleExpression(value);
      onChange(`${evaluated}${char}`);
      return;
    }

    if (char === '.') {
      const parts = value.split(/[+-]/);
      const currentSegment = parts[parts.length - 1];
      if (currentSegment.includes('.')) return;
      if (!currentSegment) {
        onChange(value + '0.');
        return;
      }
      onChange(value + '.');
      return;
    }

    const parts = value.split(/[+-]/);
    const currentSegment = parts[parts.length - 1];

    if (currentSegment && currentSegment.includes('.')) {
      const decimals = currentSegment.split('.')[1];
      if (decimals && decimals.length >= 2) return;
    }

    if (value === '0' || !value) {
      onChange(char);
    } else {
      onChange(value + char);
    }
  };

  const handleThousand = () => {
    const segment = value.split(/[+-]/).pop() ?? '';
    // Nothing to multiply yet, or already typing the cents
    if (!Number(segment) || segment.includes('.') || segment.length > 9) return;
    haptic.impact('light');
    onChange(`${value}000`);
  };

  const handleDelete = () => {
    haptic.impact('medium');
    if (!value || value === '0') return;
    if (value.length <= 1) onChange('0');
    else onChange(value.slice(0, -1));
  };

  const handleClearAll = () => {
    haptic.notification('warning');
    onChange('0');
  };

  const startHold = () => {
    deleteTimerRef.current = window.setTimeout(() => {
      handleClearAll();
    }, 600);
  };

  const endHold = () => {
    if (deleteTimerRef.current) {
      window.clearTimeout(deleteTimerRef.current);
      deleteTimerRef.current = null;
    }
  };

  const handleEvaluate = () => {
    haptic.impact('medium');
    onChange(evaluateSimpleExpression(value).toString());
  };

  const isExpression = value.includes('+') || value.includes('-');
  const digit = (n: string) => (
    <button key={n} type="button" onClick={() => handleKeyPress(n)}>
      {n}
    </button>
  );
  const operator = (char: '+' | '-', label: string) => (
    <button type="button" className="is-op" onClick={() => handleKeyPress(char)}>
      {label}
    </button>
  );

  return (
    <div className="pad">
      {['1', '2', '3'].map(digit)}
      <button
        type="button"
        onClick={handleDelete}
        onTouchStart={startHold}
        onTouchEnd={endHold}
        onMouseDown={startHold}
        onMouseUp={endHold}
        onMouseLeave={endHold}
        aria-label={t('erase')}
      >
        <Delete size={24} />
      </button>
      {['4', '5', '6'].map(digit)}
      {operator('+', '+')}
      {['7', '8', '9'].map(digit)}
      {operator('-', '−')}
      <button type="button" onClick={() => handleKeyPress('.')}>
        {language === 'ru' ? ',' : '.'}
      </button>
      {digit('0')}
      <button type="button" onClick={handleThousand}>
        000
      </button>
      {isExpression ? (
        <button type="button" className="is-op" onClick={handleEvaluate} aria-label={t('calculate')}>
          <Equal size={24} strokeWidth={2.6} />
        </button>
      ) : (
        <button type="button" onClick={handleClearAll} aria-label={t('clear_amount')}>
          C
        </button>
      )}
    </div>
  );
};

/** "12500+300.5" as "12 500 + 300,5" for display. */
export function formatExpression(expr: string, locale: string): string {
  return expr.replace(/\d+(\.\d*)?/g, (number) => {
    const [whole, fraction] = number.split('.');
    const decimal = locale.startsWith('ru') ? ',' : '.';
    const grouped = Number(whole).toLocaleString(locale);
    return fraction === undefined ? grouped : `${grouped}${decimal}${fraction}`;
  }).replace(/([+-])(?=.)|([+-])$/g, (sign) => ` ${sign === '-' ? '−' : '+'} `).trimEnd();
}

export function evaluateSimpleExpression(expr: string): number {
  if (!expr) return 0;
  const sanitized = expr.replace(/[+-]$/, '');
  try {
    if (!/^[0-9.+-\s]+$/.test(sanitized)) return parseFloat(sanitized) || 0;
    const tokens = sanitized.match(/([+-]?[0-9.]+)/g);
    if (!tokens) return 0;
    const sum = tokens.reduce((acc, curr) => acc + parseFloat(curr), 0);
    return Math.round(sum * 100) / 100;
  } catch {
    return parseFloat(sanitized) || 0;
  }
}
