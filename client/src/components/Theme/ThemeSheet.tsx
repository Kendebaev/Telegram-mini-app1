import { useBackButton } from '../../hooks/useBackButton';
import { useTranslation } from '../../stores/settingsStore';
import { useUIStore } from '../../stores/uiStore';
import { Sheet } from '../ui/Sheet';
import { ThemePicker } from './ThemePicker';

const close = () => useUIStore.getState().setThemeOpen(false);

export function ThemeSheet() {
  const open = useUIStore((s) => s.isThemeOpen);
  const { t } = useTranslation();
  useBackButton(open, close);
  return (
    <Sheet open={open} onClose={close} title={t('theme_title')} subtitle={t('theme_sub')}>
      <div className="p-1 pb-4">
        <ThemePicker />
      </div>
    </Sheet>
  );
}
