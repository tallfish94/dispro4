import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import WorkerHome from './WorkerHome';
import Stats from './admin/Stats';

const Index: React.FC = () => {
  const { role } = useAuth();

  // Admin and branch_admin see stats overview, worker sees product grid
  if (role === 'admin' || role === 'branch_admin') {
    return <Stats />;
  }

  return <WorkerHome />;
};

export default Index;
