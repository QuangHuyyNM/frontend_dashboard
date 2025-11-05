import React from 'react';

interface StatCardProps {
  icon: React.ElementType;
  label: string;
  value: string | number;
  color: string;
}

export const StatCard = ({ icon: Icon, label, value, color }: StatCardProps) => (
  <div className="flex items-center p-4 bg-white rounded-xl border border-gray-200">
    <div className={`p-3 rounded-lg ${color}`}>
      <Icon size={20} className="text-white"/>
    </div>
    <div className="ml-4">
      <p className="text-sm text-gray-600 font-medium">{label}</p>
      <p className="text-xl font-bold text-gray-900">{value}</p>
    </div>
  </div>
);
