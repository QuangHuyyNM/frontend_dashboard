import React from "react";
import { Section } from "../common/Section";

interface DummyPageProps {
  title: string;
  icon: any; // React.ElementType
}

export const DummyPage = ({ title, icon: Icon }: DummyPageProps) => (
  <Section title={title} icon={Icon}>
    <div className="text-center p-8">Nội dung cho trang "{title}".</div>
  </Section>
);