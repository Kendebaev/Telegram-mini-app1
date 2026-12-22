import { useEffect } from 'react';
import { useTelegram } from '../context/TelegramContext';

/** Shows Telegram's native back button while `active`, closing the sheet on tap. */
export function useBackButton(active: boolean, onBack: () => void) {
  const { backButton } = useTelegram();
  useEffect(() => {
    if (!active) return;
    backButton.show();
    backButton.onClick(onBack);
    return () => {
      backButton.offClick(onBack);
      backButton.hide();
    };
  }, [active, backButton, onBack]);
}
