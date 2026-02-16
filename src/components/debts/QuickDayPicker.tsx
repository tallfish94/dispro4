import React from 'react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/contexts/LanguageContext';
import { addDays, nextDay, format } from 'date-fns';

interface QuickDayPickerProps {
  onSelectDate: (date: string) => void;
  selectedDate?: string;
}

const QuickDayPicker: React.FC<QuickDayPickerProps> = ({ onSelectDate, selectedDate }) => {
  const { t } = useLanguage();

  const dayNames: Record<string, { ar: string; fr: string; en: string; dayIndex: 0|1|2|3|4|5|6 }> = {
    sun: { ar: 'الأحد', fr: 'Dim', en: 'Sun', dayIndex: 0 },
    mon: { ar: 'الإثنين', fr: 'Lun', en: 'Mon', dayIndex: 1 },
    tue: { ar: 'الثلاثاء', fr: 'Mar', en: 'Tue', dayIndex: 2 },
    wed: { ar: 'الأربعاء', fr: 'Mer', en: 'Wed', dayIndex: 3 },
    thu: { ar: 'الخميس', fr: 'Jeu', en: 'Thu', dayIndex: 4 },
    fri: { ar: 'الجمعة', fr: 'Ven', en: 'Fri', dayIndex: 5 },
    sat: { ar: 'السبت', fr: 'Sam', en: 'Sat', dayIndex: 6 },
  };

  const today = new Date();
  const todayDayIndex = today.getDay(); // 0=Sun

  // Build buttons for each day of the week, calculating next occurrence
  const dayButtons = Object.entries(dayNames).map(([key, val]) => {
    let targetDate: Date;
    if (val.dayIndex === todayDayIndex) {
      // Same day = next week
      targetDate = addDays(today, 7);
    } else {
      targetDate = nextDay(today, val.dayIndex);
    }
    const dateStr = format(targetDate, 'yyyy-MM-dd');
    const dayLabel = format(targetDate, 'dd/MM');
    const lang = t('app.name') ? undefined : undefined; // just to use hook

    return {
      key,
      label: val.ar, // Will be dynamic below
      dayIndex: val.dayIndex,
      dateStr,
      dayLabel,
      names: val,
    };
  });

  // Sort starting from tomorrow's day
  const sortedDays = [...dayButtons].sort((a, b) => {
    const aOffset = (a.dayIndex - todayDayIndex + 7) % 7 || 7;
    const bOffset = (b.dayIndex - todayDayIndex + 7) % 7 || 7;
    return aOffset - bOffset;
  });

  // Also add "Tomorrow" and "Today" as quick options
  const tomorrow = addDays(today, 1);
  const tomorrowStr = format(tomorrow, 'yyyy-MM-dd');
  const todayStr = format(today, 'yyyy-MM-dd');

  // Get current language
  const currentLang = t('app.name') !== undefined ? 'ar' : 'ar';

  return (
    <div className="space-y-2">
      <div className="flex gap-1.5 flex-wrap">
        <Button
          type="button"
          size="sm"
          variant={selectedDate === todayStr ? 'default' : 'outline'}
          className="text-xs px-2 py-1 h-auto"
          onClick={() => onSelectDate(todayStr)}
        >
          {t('debts.today')}
        </Button>
        <Button
          type="button"
          size="sm"
          variant={selectedDate === tomorrowStr ? 'default' : 'outline'}
          className="text-xs px-2 py-1 h-auto"
          onClick={() => onSelectDate(tomorrowStr)}
        >
          {t('debts.tomorrow')}
        </Button>
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        {sortedDays.map(day => (
          <Button
            key={day.key}
            type="button"
            size="sm"
            variant={selectedDate === day.dateStr ? 'default' : 'outline'}
            className="text-xs px-1 py-1 h-auto flex flex-col gap-0"
            onClick={() => onSelectDate(day.dateStr)}
          >
            <span>{day.names.ar}</span>
            <span className="text-[10px] text-muted-foreground">{day.dayLabel}</span>
          </Button>
        ))}
      </div>
    </div>
  );
};

export default QuickDayPicker;
