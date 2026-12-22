import { useId } from 'react';
import { Check } from 'lucide-react';
import { useTelegram } from '../../context/TelegramContext';
import { useTranslation } from '../../stores/settingsStore';

type Mode = 'system' | 'light' | 'dark';

function Scene({ night }: { night: boolean }) {
  const page = night ? '#121219' : '#ffffff';
  const block = night ? '#2c2c3b' : '#e8eaf4';
  return (
    <>
      <rect width="100" height="116" fill={page} />
      <rect width="100" height="58" fill={night ? '#2a2468' : '#2f74f8'} />
      <circle cx="72" cy="22" r="13" fill={night ? '#dfe3fb' : '#ffcb37'} />
      {night && (
        <g fill="#fff" opacity="0.8">
          <circle cx="16" cy="13" r="1.2" />
          <circle cx="36" cy="22" r="1" />
          <circle cx="50" cy="9" r="1.2" />
          <circle cx="92" cy="40" r="1" />
        </g>
      )}
      <rect x="12" y="28" width="34" height="8" rx="4" fill="#fff" />
      <path d="M0 59V52c6-6 16-6 21 0 7-10 22-10 28 0 8-6 17-4 21 1 8-8 22-8 30-1v7z" fill={page} />
      <rect x="10" y="68" width="80" height="15" rx="6" fill={block} />
      <rect x="10" y="89" width="37" height="18" rx="6" fill={night ? '#163d2c' : '#c6f4da'} />
      <rect x="53" y="89" width="37" height="18" rx="6" fill={night ? '#4a202b' : '#ffdce2'} />
    </>
  );
}

export function ThemePicker() {
  const { themeMode, setThemeMode, haptic } = useTelegram();
  const { t } = useTranslation();
  const clip = useId().replace(/:/g, '');
  const options: Array<{ id: Mode; label: string }> = [
    { id: 'system', label: t('theme_system') },
    { id: 'light', label: t('theme_day') },
    { id: 'dark', label: t('theme_night') },
  ];
  return (
    <div className="grid grid-cols-3 gap-3" role="radiogroup" aria-label={t('theme_title')}>
      {options.map(({ id, label }) => {
        const active = themeMode === id;
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={active}
            className="theme-card"
            onClick={() => {
              haptic.selection();
              setThemeMode(id);
            }}
          >
            <svg viewBox="0 0 100 116" aria-hidden="true">
              <Scene night={id === 'dark'} />
              {id === 'system' && (
                <>
                  <clipPath id={clip}>
                    <path d="M62 0h38v116H38z" />
                  </clipPath>
                  <g clipPath={`url(#${clip})`}>
                    <Scene night />
                  </g>
                </>
              )}
            </svg>
            <span
              className={`flex min-h-11 items-center justify-center gap-1 text-[13px] font-bold ${active ? 'text-accent' : 'text-ink'}`}
            >
              {active && <Check size={14} strokeWidth={3} />}
              {label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
