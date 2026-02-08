import React, { useState } from 'react';
import { ClipboardList, Plus, Trash2, Calendar } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useTasks, Task, TaskStatus } from '@/hooks/useTasks';
import { cn } from '@/lib/utils';
import {
  Popover, PopoverContent, PopoverTrigger,
} from '@/components/ui/popover';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import AddTaskDialog from './AddTaskDialog';

const priorityColors: Record<string, string> = {
  low: 'bg-muted text-muted-foreground',
  medium: 'bg-blue-100 text-blue-800',
  high: 'bg-orange-100 text-orange-800',
  urgent: 'bg-destructive/20 text-destructive',
};

const statusTabs: TaskStatus[] = ['todo', 'doing', 'done'];

const TaskCard: React.FC<{
  task: Task;
  onStatusChange: (id: string, status: TaskStatus) => void;
  onDelete: (id: string) => void;
  t: (key: string) => string;
}> = ({ task, onStatusChange, onDelete, t }) => {
  const nextStatus: Record<TaskStatus, TaskStatus> = { todo: 'doing', doing: 'done', done: 'todo' };

  return (
    <div className="p-3 rounded-lg border bg-card space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm leading-tight">{task.title}</p>
          {task.description && (
            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{task.description}</p>
          )}
        </div>
        <Badge className={cn('text-[10px] shrink-0', priorityColors[task.priority])}>
          {t(`tasks.priority_${task.priority}`)}
        </Badge>
      </div>
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          {task.due_date && (
            <span className="flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              {task.due_date}
            </span>
          )}
          {task.assigned_worker && (
            <span>← {task.assigned_worker.full_name}</span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <Button
            size="sm"
            variant="ghost"
            className="h-6 px-2 text-xs"
            onClick={() => onStatusChange(task.id, nextStatus[task.status])}
          >
            {t(`tasks.move_to_${nextStatus[task.status]}`)}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="h-6 w-6 p-0 text-destructive hover:text-destructive"
            onClick={() => onDelete(task.id)}
          >
            <Trash2 className="w-3 h-3" />
          </Button>
        </div>
      </div>
    </div>
  );
};

const TasksPopover: React.FC = () => {
  const { t } = useLanguage();
  const { tasks, incompleteTasks, updateTaskStatus, deleteTask } = useTasks();
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [activeTab, setActiveTab] = useState<string>('todo');

  const handleStatusChange = (id: string, status: TaskStatus) => {
    updateTaskStatus.mutate({ id, status });
  };

  const filteredTasks = tasks.filter(t => t.status === activeTab);

  return (
    <>
      <Popover>
        <PopoverTrigger asChild>
          <button
            className="relative flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10 hover:bg-primary/20 transition-colors"
            title={t('tasks.title')}
          >
            <ClipboardList className="w-5 h-5 text-primary" />
            {incompleteTasks.length > 0 && (
              <span className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground text-[10px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">
                {incompleteTasks.length}
              </span>
            )}
          </button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-80 p-0 max-h-[70vh] flex flex-col">
          <div className="flex items-center justify-between px-4 py-3 border-b">
            <h3 className="font-bold text-sm">{t('tasks.title')}</h3>
            <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => setShowAddDialog(true)}>
              <Plus className="w-4 h-4 mr-1" />
              {t('tasks.add')}
            </Button>
          </div>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
            <TabsList className="w-full grid grid-cols-3 rounded-none border-b">
              {statusTabs.map(s => (
                <TabsTrigger key={s} value={s} className="text-xs">
                  {t(`tasks.status_${s}`)}
                  <span className="ml-1 text-muted-foreground">
                    ({tasks.filter(t => t.status === s).length})
                  </span>
                </TabsTrigger>
              ))}
            </TabsList>
            {statusTabs.map(s => (
              <TabsContent key={s} value={s} className="flex-1 overflow-auto p-3 space-y-2 m-0">
                {filteredTasks.length === 0 ? (
                  <p className="text-center text-sm text-muted-foreground py-6">{t('tasks.no_tasks')}</p>
                ) : (
                  filteredTasks.map(task => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      onStatusChange={handleStatusChange}
                      onDelete={(id) => deleteTask.mutate(id)}
                      t={t}
                    />
                  ))
                )}
              </TabsContent>
            ))}
          </Tabs>
        </PopoverContent>
      </Popover>
      <AddTaskDialog open={showAddDialog} onOpenChange={setShowAddDialog} />
    </>
  );
};

export default TasksPopover;
