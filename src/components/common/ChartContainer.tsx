import React from 'react';

interface ChartContainerProps {
  title: string;
  children: React.ReactNode;
}

export const ChartContainer = ({ title, children }: ChartContainerProps) => (
  <div className="bg-white p-5 rounded-xl border border-gray-200 h-[350px] flex flex-col">
    <h3 className="font-semibold text-gray-800 mb-4">{title}</h3>
    <div className="flex-grow">{children}</div>
  </div>
);

