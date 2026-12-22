import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';
import type {
  TelegramWebApp,
  TelegramWebAppUser,
  TelegramThemeParams,
} from '../types/telegram';

interface TelegramContextValue {
  webApp: TelegramWebApp | null;
  user: TelegramWebAppUser;
  isInsideTelegram: boolean;
  colorScheme: 'light' | 'dark';
  themeParams: TelegramThemeParams;
  haptic: {
    impact: (style?: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft') => void;
    notification: (type?: 'error' | 'success' | 'warning') => void;
    selection: () => void;
  };
  mainButton: {
    setText: (text: string) => void;
    show: () => void;
    hide: () => void;
    enable: () => void;
    disable: () => void;
    showProgress: (leaveActive?: boolean) => void;
    hideProgress: () => void;
    onClick: (cb: () => void) => void;
    offClick: (cb: () => void) => void;
    state: {
      text: string;
      isVisible: boolean;
      isActive: boolean;
      isLoading: boolean;
    };
  };
  backButton: {
    show: () => void;
    hide: () => void;
    onClick: (cb: () => void) => void;
    offClick: (cb: () => void) => void;
    isVisible: boolean;
  };
  themeMode: 'dark' | 'light' | 'system';
  setThemeMode: (mode: 'dark' | 'light' | 'system') => void;
  toggleTheme: () => void;
  closeApp: () => void;
}

const DEFAULT_MOCK_USER: TelegramWebAppUser = {
  id: 987654321,
  first_name: 'Alex',
  last_name: 'Tracker',
  username: 'alex_tg_user',
};

const TelegramContext = createContext<TelegramContextValue | undefined>(undefined);

export const TelegramProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isInsideTelegram, setIsInsideTelegram] = useState(false);
  const [themeMode, setThemeModeState] = useState<'dark' | 'light' | 'system'>(() => {
    const stored = localStorage.getItem('vault_theme_mode');
    if (stored === 'light' || stored === 'dark' || stored === 'system') return stored;
    const legacy = localStorage.getItem('vault_theme');
    return legacy === 'light' || legacy === 'dark' ? legacy : 'system';
  });
  const [colorScheme, setColorScheme] = useState<'light' | 'dark'>(() =>
    document.documentElement.classList.contains('dark') ? 'dark' : 'light',
  );
  const [themeParams, setThemeParams] = useState<TelegramThemeParams>({});
  const [user, setUser] = useState<TelegramWebAppUser>(DEFAULT_MOCK_USER);

  // Simulated button states for browser dev mode
  const [simulatedMainButton, setSimulatedMainButton] = useState({
    text: 'Save Expense',
    isVisible: false,
    isActive: true,
    isLoading: false,
  });
  const [mainButtonClickHandlers, setMainButtonClickHandlers] = useState<Array<() => void>>([]);

  const [simulatedBackButtonVisible, setSimulatedBackButtonVisible] = useState(false);
  const [backButtonClickHandlers, setBackButtonClickHandlers] = useState<Array<() => void>>([]);

  // Determine effective theme ('light' or 'dark') based on themeMode
  const resolveEffectiveScheme = (mode: 'dark' | 'light' | 'system'): 'light' | 'dark' => {
    if (mode === 'dark') return 'dark';
    if (mode === 'light') return 'light';
    const tg = window.Telegram?.WebApp;
    // Outside Telegram the SDK always reports "light", so only trust it inside a real client
    const insideTelegram = Boolean(tg?.initData || (tg?.platform && tg.platform !== 'unknown'));
    if (insideTelegram && tg?.colorScheme) return tg.colorScheme;
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'dark';
  };

  const syncTelegramNativeHeader = (isDark: boolean) => {
    const tg = window.Telegram?.WebApp;
    // The header continues the sky; the background continues the page below it
    const headerHex = isDark ? '#17164a' : '#1652f0';
    const backgroundHex = isDark ? '#121219' : '#ffffff';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', headerHex);
    try {
      if (tg?.setHeaderColor) {
        tg.setHeaderColor(headerHex);
      }
      if (tg?.setBackgroundColor) {
        tg.setBackgroundColor(backgroundHex);
      }
    } catch (e) {
      // Ignored if older version
    }
  };

  const applyThemeParamsToCSSVars = (params?: TelegramThemeParams) => {
    if (!params || typeof document === 'undefined') return;
    const root = document.documentElement;
    if (params.bg_color) root.style.setProperty('--tg-theme-bg-color', params.bg_color);
    if (params.secondary_bg_color) root.style.setProperty('--tg-theme-secondary-bg-color', params.secondary_bg_color);
    if (params.text_color) root.style.setProperty('--tg-theme-text-color', params.text_color);
    if (params.hint_color) root.style.setProperty('--tg-theme-hint-color', params.hint_color);
    if (params.link_color) root.style.setProperty('--tg-theme-link-color', params.link_color);
    if (params.button_color) root.style.setProperty('--tg-theme-button-color', params.button_color);
    if (params.button_text_color) root.style.setProperty('--tg-theme-button-text-color', params.button_text_color);
  };

  useEffect(() => {
    const tg = window.Telegram?.WebApp;

    if (tg) {
      // Trigger Telegram WebApp ready and expand lifecycle hooks
      try {
        tg.ready();
        tg.expand();
      } catch (e) {
        console.warn('Telegram expand/ready error:', e);
      }

      // Detect if app is running inside Telegram
      const hasInitData = Boolean(tg.initData && tg.initData.length > 0);
      const isTgClient = Boolean(tg.platform && tg.platform !== 'unknown');
      setIsInsideTelegram(hasInitData || isTgClient);

      if (tg.themeParams) {
        setThemeParams(tg.themeParams);
        applyThemeParamsToCSSVars(tg.themeParams);
      }
      if (tg.initDataUnsafe?.user) {
        setUser(tg.initDataUnsafe.user);
      }

      const handleThemeChange = () => {
        if (tg.themeParams) {
          setThemeParams(tg.themeParams);
          applyThemeParamsToCSSVars(tg.themeParams);
        }
        if (themeMode === 'system') {
          const effective = resolveEffectiveScheme('system');
          setColorScheme(effective);
          document.documentElement.classList.toggle('dark', effective === 'dark');
          syncTelegramNativeHeader(effective === 'dark');
        }
      };

      tg.onEvent('themeChanged', handleThemeChange);
      return () => {
        tg.offEvent('themeChanged', handleThemeChange);
      };
    }
  }, [themeMode]);

  // Update colorScheme whenever themeMode changes
  useEffect(() => {
    const effective = resolveEffectiveScheme(themeMode);
    setColorScheme(effective);

    if (effective === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    syncTelegramNativeHeader(effective === 'dark');
    if (themeMode !== 'system' || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemChange = () => {
      const scheme = resolveEffectiveScheme('system');
      setColorScheme(scheme);
      document.documentElement.classList.toggle('dark', scheme === 'dark');
      syncTelegramNativeHeader(scheme === 'dark');
    };
    media.addEventListener('change', handleSystemChange);
    return () => media.removeEventListener('change', handleSystemChange);
  }, [themeMode]);

  const setThemeMode = (mode: 'dark' | 'light' | 'system') => {
    localStorage.setItem('vault_theme_mode', mode);
    setThemeModeState(mode);
  };

  const toggleTheme = () => {
    const next = colorScheme === 'dark' ? 'light' : 'dark';
    setThemeMode(next);
  };

  const closeApp = () => {
    if (window.Telegram?.WebApp) {
      window.Telegram.WebApp.close();
    } else {
      console.log('Telegram WebApp close() called');
    }
  };

  // Haptic feedback bridge
  const haptic = useMemo(
    () => ({
      impact: (style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft' = 'medium') => {
        if (window.Telegram?.WebApp?.HapticFeedback) {
          window.Telegram.WebApp.HapticFeedback.impactOccurred(style);
        } else if ('vibrate' in navigator) {
          try {
            navigator.vibrate(style === 'heavy' ? 40 : 20);
          } catch {
            // Ignore if vibration fails
          }
        }
      },
      notification: (type: 'error' | 'success' | 'warning' = 'success') => {
        if (window.Telegram?.WebApp?.HapticFeedback) {
          window.Telegram.WebApp.HapticFeedback.notificationOccurred(type);
        } else if ('vibrate' in navigator) {
          try {
            if (type === 'error') navigator.vibrate([30, 40, 30]);
            else navigator.vibrate(25);
          } catch {
            // Ignore
          }
        }
      },
      selection: () => {
        if (window.Telegram?.WebApp?.HapticFeedback) {
          window.Telegram.WebApp.HapticFeedback.selectionChanged();
        } else if ('vibrate' in navigator) {
          try {
            navigator.vibrate(10);
          } catch {
            // Ignore
          }
        }
      },
    }),
    []
  );

  // MainButton controls
  const mainButton = useMemo(() => {
    const tg = window.Telegram?.WebApp;

    return {
      setText: (text: string) => {
        if (tg?.MainButton) {
          tg.MainButton.setText(text);
        }
        setSimulatedMainButton((prev) => ({ ...prev, text }));
      },
      show: () => {
        if (tg?.MainButton) {
          tg.MainButton.show();
        }
        setSimulatedMainButton((prev) => ({ ...prev, isVisible: true }));
      },
      hide: () => {
        if (tg?.MainButton) {
          tg.MainButton.hide();
        }
        setSimulatedMainButton((prev) => ({ ...prev, isVisible: false }));
      },
      enable: () => {
        if (tg?.MainButton) {
          tg.MainButton.enable();
        }
        setSimulatedMainButton((prev) => ({ ...prev, isActive: true }));
      },
      disable: () => {
        if (tg?.MainButton) {
          tg.MainButton.disable();
        }
        setSimulatedMainButton((prev) => ({ ...prev, isActive: false }));
      },
      showProgress: (leaveActive = false) => {
        if (tg?.MainButton) {
          tg.MainButton.showProgress(leaveActive);
        }
        setSimulatedMainButton((prev) => ({ ...prev, isLoading: true }));
      },
      hideProgress: () => {
        if (tg?.MainButton) {
          tg.MainButton.hideProgress();
        }
        setSimulatedMainButton((prev) => ({ ...prev, isLoading: false }));
      },
      onClick: (cb: () => void) => {
        if (tg?.MainButton) {
          tg.MainButton.onClick(cb);
        }
        setMainButtonClickHandlers((prev) => [...prev, cb]);
      },
      offClick: (cb: () => void) => {
        if (tg?.MainButton) {
          tg.MainButton.offClick(cb);
        }
        setMainButtonClickHandlers((prev) => prev.filter((fn) => fn !== cb));
      },
      state: simulatedMainButton,
    };
  }, [simulatedMainButton]);

  // BackButton controls
  const backButton = useMemo(() => {
    const tg = window.Telegram?.WebApp;

    return {
      show: () => {
        if (tg?.BackButton) {
          tg.BackButton.show();
        }
        setSimulatedBackButtonVisible(true);
      },
      hide: () => {
        if (tg?.BackButton) {
          tg.BackButton.hide();
        }
        setSimulatedBackButtonVisible(false);
      },
      onClick: (cb: () => void) => {
        if (tg?.BackButton) {
          tg.BackButton.onClick(cb);
        }
        setBackButtonClickHandlers((prev) => [...prev, cb]);
      },
      offClick: (cb: () => void) => {
        if (tg?.BackButton) {
          tg.BackButton.offClick(cb);
        }
        setBackButtonClickHandlers((prev) => prev.filter((fn) => fn !== cb));
      },
      isVisible: simulatedBackButtonVisible,
    };
  }, [simulatedBackButtonVisible]);

  return (
    <TelegramContext.Provider
      value={{
        webApp: window.Telegram?.WebApp || null,
        user,
        isInsideTelegram,
        colorScheme,
        themeParams,
        haptic,
        mainButton,
        backButton,
        themeMode,
        setThemeMode,
        toggleTheme,
        closeApp,
      }}
    >
      {children}

      {/* Simulated Telegram Native Main Button for browser testing when outside Telegram */}
      {!isInsideTelegram && import.meta.env.DEV && new URLSearchParams(window.location.search).has('dev') && simulatedMainButton.isVisible && (
        <div className="fixed bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-tg-bg via-tg-bg/95 to-transparent z-40 max-w-lg mx-auto">
          <button
            type="button"
            disabled={!simulatedMainButton.isActive || simulatedMainButton.isLoading}
            onClick={() => {
              haptic.impact('medium');
              mainButtonClickHandlers.forEach((handler) => handler());
            }}
            className={`w-full py-3.5 px-6 rounded-xl font-semibold text-[16px] text-tg-button-text bg-tg-button shadow-lg active:scale-[0.98] transition-all flex items-center justify-center space-x-2 ${
              !simulatedMainButton.isActive ? 'opacity-50 cursor-not-allowed' : 'hover:brightness-105'
            }`}
          >
            {simulatedMainButton.isLoading ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <span>{simulatedMainButton.text}</span>
            )}
          </button>
        </div>
      )}

      {/* Simulated Telegram Native Back Button */}
      {!isInsideTelegram && import.meta.env.DEV && new URLSearchParams(window.location.search).has('dev') && simulatedBackButtonVisible && (
        <button
          type="button"
          onClick={() => {
            haptic.impact('light');
            backButtonClickHandlers.forEach((handler) => handler());
          }}
          className="fixed top-12 left-4 z-50 p-2 rounded-full bg-tg-secondary-bg/95 backdrop-blur-md shadow-md text-tg-text border border-tg-secondary-bg active:scale-95 transition-all"
          title="Simulated Telegram Back Button"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
      )}
    </TelegramContext.Provider>
  );
};

export const useTelegram = () => {
  const context = useContext(TelegramContext);
  if (!context) {
    throw new Error('useTelegram must be used within a TelegramProvider');
  }
  return context;
};
