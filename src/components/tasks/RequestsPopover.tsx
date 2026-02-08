import React, { useState } from 'react';
import { MessageSquareMore } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useTasks } from '@/hooks/useTasks';
import {
  Popover, PopoverContent, PopoverTrigger,
} from '@/components/ui/popover';
import StatusTabs from './StatusTabs';
import AddTaskDialog from './AddTaskDialog';

const RequestsPopover: React.FC = () => {
  const { t } = useLanguage();
  const { tasks, incompleteTasks, updateTaskStatus, deleteTask } = useTasks('request');
  const [showAddDialog, setShowAddDialog] = useState(false);

  return (
    <>
      <Popover>
        <PopoverTrigger asChild>
          <button
            className="relative flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10 hover:bg-primary/20 transition-colors"
            title={t('requests.title')}
          >
            <MessageSquareMore className="w-5 h-5 text-primary" />
            {incompleteTasks.length > 0 && (
              <span className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground text-[10px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">
                {incompleteTasks.length}
              </span>
            )}
          </button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-80 p-0 max-h-[70vh] flex flex-col">
          <StatusTabs
            tasks={tasks}
            onStatusChange={(id, status) => updateTaskStatus.mutate({ id, status })}
            onDelete={(id) => deleteTask.mutate(id)}
            onAdd={() => setShowAddDialog(true)}
            t={t}
            title={t('requests.title')}
            translationPrefix="requests"
          />
        </PopoverContent>
      </Popover>
      <AddTaskDialog open={showAddDialog} onOpenChange={setShowAddDialog} taskType="request" />
    </>
  );
};

export default RequestsPopover;
