import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Calculator, Plus, User, Calendar, ClipboardList } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAccountingSessions, AccountingSession } from '@/hooks/useAccountingSessions';
import CreateSessionDialog from '@/components/accounting/CreateSessionDialog';
import SessionDetailsDialog from '@/components/accounting/SessionDetailsDialog';
import { format } from 'date-fns';

const AccountingSessions: React.FC = () => {
  const { t } = useLanguage();
  const [statusFilter, setStatusFilter] = useState('all');
  const [showCreate, setShowCreate] = useState(false);
  const [selectedSession, setSelectedSession] = useState<AccountingSession | null>(null);

  const { data: sessions, isLoading } = useAccountingSessions({ status: statusFilter });

  const statusColor = (s: string) => {
    switch (s) {
      case 'open': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400';
      case 'completed': return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
      case 'disputed': return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
      default: return '';
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <Calculator className="w-5 h-5 text-primary" />
          {t('accounting.title')}
        </h2>
        <Button size="sm" onClick={() => setShowCreate(true)}>
          <Plus className="w-4 h-4 ml-1" />
          {t('accounting.new_session')}
        </Button>
      </div>

      {/* Filter */}
      <Select value={statusFilter} onValueChange={setStatusFilter}>
        <SelectTrigger className="w-40">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{t('common.all')}</SelectItem>
          <SelectItem value="open">{t('accounting.status_open')}</SelectItem>
          <SelectItem value="completed">{t('accounting.status_completed')}</SelectItem>
          <SelectItem value="disputed">{t('accounting.status_disputed')}</SelectItem>
        </SelectContent>
      </Select>

      {/* Sessions List */}
      {!sessions || sessions.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <ClipboardList className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>{t('accounting.no_sessions')}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {sessions.map(session => (
            <Card
              key={session.id}
              className="cursor-pointer hover:shadow-md transition-shadow active:scale-[0.99]"
              onClick={() => setSelectedSession(session)}
            >
              <CardContent className="p-3">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-muted-foreground" />
                    <span className="font-bold">{session.worker?.full_name}</span>
                  </div>
                  <Badge className={statusColor(session.status)}>
                    {t(`accounting.status_${session.status}`)}
                  </Badge>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Calendar className="w-3 h-3" />
                  <span>{format(new Date(session.session_date), 'dd/MM/yyyy')}</span>
                  <span>•</span>
                  <span>{t('accounting.period')}: {session.period_start} → {session.period_end}</span>
                </div>
                {session.notes && (
                  <p className="text-xs text-muted-foreground mt-1 truncate">{session.notes}</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <CreateSessionDialog open={showCreate} onOpenChange={setShowCreate} />

      {selectedSession && (
        <SessionDetailsDialog
          open={!!selectedSession}
          onOpenChange={(open) => !open && setSelectedSession(null)}
          session={selectedSession}
        />
      )}
    </div>
  );
};

export default AccountingSessions;
