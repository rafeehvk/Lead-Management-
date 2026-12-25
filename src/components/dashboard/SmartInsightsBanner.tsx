import React from 'react';
import {
  AlertTriangle,
  AlertOctagon,
  Sparkles,
  CalendarClock,
  UserCheck,
  FileCheck2,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';
import { SmartAlert } from './dashboardTypes';

interface SmartInsightsBannerProps {
  alerts: SmartAlert[];
  onActionClick: (alert: SmartAlert) => void;
}

export const SmartInsightsBanner: React.FC<SmartInsightsBannerProps> = ({
  alerts,
  onActionClick,
}) => {
  if (alerts.length === 0) return null;

  return (
    <div className="mx-4 md:mx-6 bg-white dark:bg-[#141A18] border border-[#D5E2DE] dark:border-[#2A3B37] rounded-xl p-4 mb-6 shadow-2xs">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center space-x-2">
          <div className="p-1.5 rounded-lg bg-[#FFF8EB] dark:bg-[#2B2213] text-[#D98A16] dark:text-[#F2A93B] border border-[#F2A93B]/40">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs md:text-sm font-bold text-[#17211F] dark:text-[#E6F4F0] flex items-center gap-1.5 flex-wrap">
              <span>Actionable Insights &amp; Priority Alerts</span>
              <span className="text-[10px] font-bold px-2 py-0.5 bg-[#FFF8EB] dark:bg-[#2B2213] text-[#8C5B0A] dark:text-[#F2A93B] rounded-sm border border-[#F2A93B]/50 tabular-nums">
                {alerts.length} Items
              </span>
            </h3>
            <p className="text-[11px] text-[#4D5C58] dark:text-[#9FB5AE]">
              Operational risks and pending approvals across modules.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        {alerts.slice(0, 4).map((alert) => {
          const isCritical = alert.urgency === 'critical';
          const isHigh = alert.urgency === 'high';

          let borderClass =
            'border-[#D5E2DE] dark:border-[#2A3B37] bg-[#F4F6F5] dark:bg-[#1B2421]';
          let iconBg = 'bg-[#E6F4F0] dark:bg-[#17302A] text-[#0E4D40] dark:text-[#6EE7C8]';
          let Icon = TrendingUp;

          if (isCritical) {
            borderClass =
              'border-red-300 dark:border-red-800/70 bg-red-50/70 dark:bg-red-950/25';
            iconBg = 'bg-red-600 text-white';
            Icon = AlertOctagon;
          } else if (isHigh) {
            borderClass =
              'border-[#F2A93B]/60 dark:border-[#F2A93B]/40 bg-[#FFF8EB] dark:bg-[#2B2213]/60';
            iconBg = 'bg-[#F2A93B] text-[#17211F]';
            Icon = AlertTriangle;
          } else if (alert.module === 'hr') {
            Icon = UserCheck;
          } else if (alert.module === 'lead') {
            Icon = CalendarClock;
          }

          return (
            <div
              key={alert.id}
              className={`rounded-lg border p-3 flex flex-col justify-between transition-colors ${borderClass}`}
            >
              <div>
                <div className="flex items-center justify-between gap-1.5 mb-1.5">
                  <div className="flex items-center space-x-1.5">
                    <span className={`p-1 rounded-md ${iconBg}`}>
                      <Icon className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#4D5C58] dark:text-[#9FB5AE]">
                      {alert.module}
                    </span>
                  </div>
                  <span
                    className={`text-[9px] font-bold px-1.5 py-0.5 rounded-sm uppercase ${
                      isCritical
                        ? 'bg-red-600 text-white'
                        : isHigh
                        ? 'bg-[#F2A93B]/25 text-[#8C5B0A] dark:text-[#F2A93B]'
                        : 'bg-[#E6F4F0] dark:bg-[#17302A] text-[#0E4D40] dark:text-[#6EE7C8]'
                    }`}
                  >
                    {alert.urgency}
                  </span>
                </div>
                <h4 className="text-xs font-bold text-[#17211F] dark:text-[#E6F4F0] line-clamp-1">
                  {alert.title}
                </h4>
                <p className="text-[11px] text-[#4D5C58] dark:text-[#9FB5AE] mt-0.5 line-clamp-2">
                  {alert.description}
                </p>
              </div>

              <div className="mt-2 pt-2 border-t border-[#D5E2DE]/70 dark:border-[#2A3B37] flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => onActionClick(alert)}
                  className="text-[11px] font-bold text-[#0E4D40] dark:text-[#6EE7C8] hover:text-[#19866E] flex items-center space-x-1 cursor-pointer"
                >
                  <span>{alert.actionLabel || 'Review & Resolve'}</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
