import React from 'react';
import { LeaveRequest } from '../../types';

interface LeaveRequestStatusBadgeProps {
  status: LeaveRequest['status'];
}

export const LeaveRequestStatusBadge = ({ status }: LeaveRequestStatusBadgeProps) => {
  const styles = {
    'Chờ duyệt': 'bg-yellow-100 text-yellow-800',
    'Đã duyệt': 'bg-green-100 text-green-800',
    'Bị từ chối': 'bg-red-100 text-red-800',
  };
  return <span className={`px-2 py-1 text-xs font-semibold rounded-full ${styles[status]}`}>{status}</span>;
};

