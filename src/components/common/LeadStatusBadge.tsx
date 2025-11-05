import React from "react";
import { Lead } from "../../types";

interface LeadStatusBadgeProps {
  status: Lead["status"];
}

export const LeadStatusBadge = ({ status }: LeadStatusBadgeProps) => {
  const colorClasses = {
    Mới: "bg-blue-100 text-blue-800",
    "Đã liên hệ": "bg-purple-100 text-purple-800",
    "Hẹn test": "bg-yellow-100 text-yellow-800",
    "Đã chốt": "bg-green-100 text-green-800",
    "Không tiềm năng": "bg-gray-100 text-gray-800",
  };
  return (
    <span
      className={`px-2 py-1 text-xs font-semibold rounded-full ${colorClasses[status]}`}
    >
      {status}
    </span>
  );
};


