import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Search, User, AlertTriangle, CheckCircle } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

interface WorkerOption {
  id: string;
  full_name: string;
  username: string;
}

interface WorkerPickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workers: WorkerOption[];
  selectedWorkerId: string;
  onSelect: (workerId: string) => void;
  stockAlerts?: { worker_id: string; deficit: number }[];
}

const WorkerPickerDialog: React.FC<WorkerPickerDialogProps> = ({
  open,
  onOpenChange,
  workers,
  selectedWorkerId,
  onSelect,
  stockAlerts = [],
}) => {
  const { t } = useLanguage();
  const [search, setSearch] = useState('');

  const filtered = workers.filter(w =>
    w.full_name.toLowerCase().includes(search.toLowerCase()) ||
    w.username.toLowerCase().includes(search.toLowerCase())
  );

  const getWorkerDeficit = (workerId: string) => {
    return stockAlerts
      .filter(a => a.worker_id === workerId)
      .reduce((sum, a) => sum + a.deficit, 0);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="w-5 h-5 text-primary" />
            {t('stock.select_worker')}
          </DialogTitle>
        </DialogHeader>
        <div className="relative">
          <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder={t('common.search')}
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="ps-9"
          />
        </div>
        <div className="max-h-[50vh] overflow-y-auto space-y-2">
          {filtered.map(w => {
            const deficit = getWorkerDeficit(w.id);
            const isSelected = w.id === selectedWorkerId;
            return (
              <Button
                key={w.id}
                variant={isSelected ? 'default' : 'outline'}
                className="w-full justify-between h-auto py-3 px-4"
                onClick={() => {
                  onSelect(w.id);
                  onOpenChange(false);
                  setSearch('');
                }}
              >
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <User className="w-4 h-4 text-primary" />
                  </div>
                  <div className="text-start">
                    <div className="font-semibold text-sm">{w.full_name}</div>
                    <div className="text-xs text-muted-foreground">@{w.username}</div>
                  </div>
                </div>
                {deficit > 0 ? (
                  <Badge variant="destructive" className="text-xs">
                    <AlertTriangle className="w-3 h-3 me-1" />
                    {deficit}
                  </Badge>
                ) : (
                  <CheckCircle className="w-4 h-4 text-green-600" />
                )}
              </Button>
            );
          })}
          {filtered.length === 0 && (
            <div className="text-center text-sm text-muted-foreground py-4">
              {t('common.no_results')}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default WorkerPickerDialog;
