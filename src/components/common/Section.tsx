import React from "react";

interface SectionProps {
  title: string;
  icon: any;
  children: React.ReactNode;
  actions?: React.ReactNode;
}

export const Section = ({ title, icon: Icon, children, actions }: SectionProps) => (
  <section className="rounded-2xl bg-white/50 border border-green-200 p-5 animate-fade-in-up">
    <div className="flex items-center justify-between text-green-900">
      <h2 className="flex items-center gap-3 text-lg font-semibold"><Icon size={18} /> {title}</h2>
      <div className="flex items-center gap-2">{actions}</div>
    </div>
    <div className="mt-4 text-green-800">{children}</div>
  </section>
);
