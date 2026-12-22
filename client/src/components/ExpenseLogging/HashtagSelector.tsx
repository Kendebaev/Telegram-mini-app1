import React from 'react';
import { useTransactionStore } from '../../stores/transactionStore';
import { useTranslation } from '../../stores/settingsStore';
import { useTelegram } from '../../context/TelegramContext';
import { Chip } from '../ui/Chip';

interface HashtagSelectorProps {
  note: string;
  onChangeNote: (note: string) => void;
  tags: string[];
  onChangeTags: (tags: string[]) => void;
  onFocusChange?: (focused: boolean) => void;
}

export const HashtagSelector: React.FC<HashtagSelectorProps> = ({
  note,
  onChangeNote,
  tags,
  onChangeTags,
  onFocusChange,
}) => {
  const { hashtagSuggestions } = useTransactionStore();
  const { t } = useTranslation();
  const { haptic } = useTelegram();

  const toggleTag = (tag: string) => {
    haptic.impact('light');
    const clean = tag.replace(/^#/, '').toLowerCase();
    onChangeTags(tags.includes(clean) ? tags.filter((x) => x !== clean) : [...tags, clean]);
  };

  // Chosen tags first, then suggestions, in a single swipeable row
  const visible = [...tags, ...hashtagSuggestions.filter((tag) => !tags.includes(tag)).slice(0, 10)];

  return (
    <div className="space-y-2">
      <input
        type="text"
        value={note}
        onChange={(e) => onChangeNote(e.target.value)}
        onFocus={() => onFocusChange?.(true)}
        onBlur={() => onFocusChange?.(false)}
        enterKeyHint="done"
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur();
        }}
        placeholder={t('note_short')}
        aria-label={t('note_label')}
        className="h-12 w-full rounded-2xl bg-panel-inset px-4 text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent"
      />
      {visible.length > 0 && (
        <div className="no-scrollbar -mx-5 flex gap-1.5 overflow-x-auto px-5">
          {visible.map((tag) => (
            <Chip
              key={tag}
              size="sm"
              active={tags.includes(tag)}
              aria-pressed={tags.includes(tag)}
              onClick={() => toggleTag(tag)}
            >
              #{tag}
            </Chip>
          ))}
        </div>
      )}
    </div>
  );
};
