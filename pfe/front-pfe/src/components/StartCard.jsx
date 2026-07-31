import React from "react";

export default function StatCard({ title, value, icon, trend, color }) {
  return (
    <div className="card bg-base-100 border border-base-300 shadow-sm hover:shadow-md transition-all group">
      <div className="card-body p-6">
        <div className="flex justify-between items-start">
          <div className={`p-3 rounded-2xl bg-base-200 transition-colors group-hover:bg-primary/10 ${color}`}>
            {icon}
          </div>
          <span className="text-[10px] font-black px-2 py-1 bg-success/10 text-success rounded-lg">
            {trend}
          </span>
        </div>
        <div className="mt-4">
          <p className="text-2xl font-black tracking-tight">{value}</p>
          <p className="text-xs font-bold text-base-content/40 uppercase tracking-widest">{title}</p>
        </div>
      </div>
    </div>
  );
}