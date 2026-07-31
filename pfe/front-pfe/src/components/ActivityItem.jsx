import React from "react";

export default function ActivityItem({ text, time }) {
  return (
    <li className="flex justify-between items-start gap-4">
      <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2 flex-shrink-0" />
      <div className="flex-grow">
        <p className="text-sm font-medium text-base-content/80">{text}</p>
        <p className="text-[10px] opacity-40 uppercase font-bold">{time}</p>
      </div>
    </li>
  );
}