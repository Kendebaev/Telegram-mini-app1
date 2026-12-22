import type { ReactNode } from 'react';
import { Moon, Settings2, Sun } from 'lucide-react';
import { useTelegram } from '../../context/TelegramContext';
import { useTranslation } from '../../stores/settingsStore';
import { useUIStore } from '../../stores/uiStore';

// x, y in percent of the sky, radius in px. They stay in the strip above the text:
// next to a number a star reads as a decimal point.
const STARS: Array<[number, number, number]> = [
  [3, 6, 1.2], [28, 4, 1.1], [44, 8, 1.6], [47, 18, 1], [51, 3, 1.1], [55, 13, 1.5],
  [60, 6, 1], [64, 19, 1.2], [79, 3, 1.3], [91, 4, 1], [97, 11, 1.6], [98, 22, 1],
];

function greetingKey(hour: number) {
  if (hour >= 5 && hour < 12) return 'greeting_morning' as const;
  if (hour >= 12 && hour < 18) return 'greeting_afternoon' as const;
  if (hour >= 18 && hour < 23) return 'greeting_evening' as const;
  return 'greeting_night' as const;
}

/** The sky behind the top of every screen: blue by day, violet with stars at night. */
export function Sky({ compact = false, children }: { compact?: boolean; children: ReactNode }) {
  const { user, haptic, colorScheme } = useTelegram();
  const { openSettings, setThemeOpen } = useUIStore();
  const { t } = useTranslation();
  const open = (action: () => void) => () => {
    haptic.selection();
    action();
  };

  return (
    <header className={`sky safe-top ${compact ? 'is-compact' : ''}`}>
      <svg className="sky-stars" aria-hidden="true">
        {STARS.map(([x, y, r]) => (
          <circle key={`${x}-${y}`} cx={`${x}%`} cy={`${y}%`} r={r} fill="#fff" opacity={0.75} />
        ))}
      </svg>
      <div className="sky-inner">
        <div className="relative z-20 flex items-center gap-2">
          <button
            type="button"
            onClick={open(openSettings)}
            className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white text-[15px] font-bold text-[#1c55ee]">
              {user.photo_url ? (
                <img src={user.photo_url} alt="" className="h-full w-full object-cover" />
              ) : (
                `${user.first_name?.[0] ?? 'V'}${user.last_name?.[0] ?? ''}`
              )}
            </span>
            <span className="min-w-0">
              <span className="block text-[13px] text-hero-muted">
                {t(greetingKey(new Date().getHours()))}
              </span>
              <span className="block truncate text-[15px] font-bold">{user.first_name}</span>
            </span>
          </button>
          <button
            type="button"
            className="sky-button pressable"
            aria-label={t('theme_title')}
            onClick={open(() => setThemeOpen(true))}
          >
            {colorScheme === 'dark' ? <Moon size={20} /> : <Sun size={20} />}
          </button>
          <button
            type="button"
            className="sky-button pressable"
            aria-label={t('settings')}
            onClick={open(openSettings)}
          >
            <Settings2 size={20} />
          </button>
        </div>
        {children}
      </div>
      <div className="sky-clouds" aria-hidden="true">
        <svg viewBox="0 0 480 84" preserveAspectRatio="none">
          <path
            className="back"
            fill="var(--cloud-back)"
            d="M-30 84V52c16-22 48-24 66-6 14-26 58-30 76-2 20-16 50-10 60 10 18-14 42-10 52 6 16-32 66-34 84-4 16-14 42-10 52 6 20-20 58-14 68 10 16-10 34-6 42 6l50-6v28z"
          />
          <path
            fill="var(--canvas)"
            d="M0 84V66c14-14 40-12 52 2 14-22 52-24 68 0 18-12 40-8 50 6 24-8 48-6 62 0 14-18 46-20 60-2 18-24 60-24 76 2 16-10 36-8 46 4 18-16 46-16 66 0v6z"
          />
        </svg>
      </div>
    </header>
  );
}
