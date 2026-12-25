import React, { useState } from 'react';
import {
  Users,
  UserPlus,
  CalendarCheck,
  CheckCircle2,
  Trophy,
  XCircle,
  TrendingUp,
  UserCheck,
  Clock,
  AlertOctagon,
  FileText,
  ShieldCheck,
  AlertTriangle,
  FileClock,
  ArrowUpRight,
  UserX,
  History,
} from 'lucide-react';

interface ExecutiveKpiData {
  // Lead KPIs
  totalLeads: number;
  newLeads: number;
  followUpsRequired: number;
  qualifiedLeads: number;
  convertedLeads: number;
  lostLeads: number;
  leadConversionRate: number; // percentage
  pipelineValueFormatted: string;

  // HR KPIs
  totalEmployees: number;
  presentToday: number;
  absentToday: number;
  lateToday: number;
  onLeaveToday: number;
  pendingLeaves: number;
  attendanceRate: number; // percentage

  // Document KPIs
  totalDocuments: number;
  validDocuments: number;
  expiring7d: number;
  expiring30d: number;
  expiring90d: number;
  expiredDocuments: number;
  complianceRate: number; // percentage
}

interface ExecutiveKpiCardsProps {
  kpiData: ExecutiveKpiData;
  onCardClick: (module: 'leads' | 'hr' | 'documents', filterKey?: string) => void;
}

export const ExecutiveKpiCards: React.FC<ExecutiveKpiCardsProps> = ({
  kpiData,
  onCardClick,
}) => {
  const [activeKpiCategory, setActiveKpiCategory] = useState<'all' | 'leads' | 'hr' | 'documents'>('all');

  const leadCards = [
    {
      id: 'lead-total',
      title: 'Total Leads',
      value: kpiData.totalLeads,
      subtitle: `${kpiData.pipelineValueFormatted} pipeline volume`,
      icon: Users,
      badge: '+14% MoM',
      color: 'blue',
      module: 'leads' as const,
      filter: 'all',
    },
    {
      id: 'lead-new',
      title: 'New Inbound Leads',
      value: kpiData.newLeads,
      subtitle: 'Awaiting initial outreach',
      icon: UserPlus,
      badge: 'Uncontacted',
      color: 'sky',
      module: 'leads' as const,
      filter: 'New',
    },
    {
      id: 'lead-followup',
      title: 'Follow-ups Required',
      value: kpiData.followUpsRequired,
      subtitle: 'Active sales engagements',
      icon: CalendarCheck,
      badge: 'Action Needed',
      color: 'amber',
      module: 'leads' as const,
      filter: 'Follow-up',
    },
    {
      id: 'lead-qualified',
      title: 'Qualified Pipeline',
      value: kpiData.qualifiedLeads,
      subtitle: 'High probability leads',
      icon: CheckCircle2,
      badge: 'Verified',
      color: 'indigo',
      module: 'leads' as const,
      filter: 'Qualified',
    },
    {
      id: 'lead-won',
      title: 'Converted (Won)',
      value: kpiData.convertedLeads,
      subtitle: `${kpiData.leadConversionRate}% Win Rate`,
      icon: Trophy,
      badge: 'Revenue',
      color: 'emerald',
      module: 'leads' as const,
      filter: 'Won',
    },
    {
      id: 'lead-lost',
      title: 'Lost Leads',
      value: kpiData.lostLeads,
      subtitle: 'Archived / disqualified',
      icon: XCircle,
      badge: 'Disqualified',
      color: 'slate',
      module: 'leads' as const,
      filter: 'Lost',
    },
  ];

  const hrCards = [
    {
      id: 'hr-total',
      title: 'Total Employees',
      value: kpiData.totalEmployees,
      subtitle: 'Active staff headcount',
      icon: Users,
      badge: 'Staff Force',
      color: 'blue',
      module: 'hr' as const,
      filter: 'all',
    },
    {
      id: 'hr-present',
      title: 'Present Today',
      value: kpiData.presentToday,
      subtitle: `${kpiData.attendanceRate}% Attendance Rate`,
      icon: UserCheck,
      badge: 'Checked In',
      color: 'emerald',
      module: 'hr' as const,
      filter: 'present',
    },
    {
      id: 'hr-absent',
      title: 'Absent Today',
      value: kpiData.absentToday,
      subtitle: 'Unreported absences',
      icon: UserX,
      badge: kpiData.absentToday > 0 ? 'Alert' : 'Clean',
      color: 'red',
      module: 'hr' as const,
      filter: 'absent',
    },
    {
      id: 'hr-late',
      title: 'Late Today',
      value: kpiData.lateToday,
      subtitle: 'After reporting cut-off',
      icon: Clock,
      badge: 'Punctuality',
      color: 'amber',
      module: 'hr' as const,
      filter: 'late',
    },
    {
      id: 'hr-leave',
      title: 'On Leave Today',
      value: kpiData.onLeaveToday,
      subtitle: 'Approved leaves in effect',
      icon: CalendarCheck,
      badge: 'Planned',
      color: 'purple',
      module: 'hr' as const,
      filter: 'leave',
    },
    {
      id: 'hr-pending',
      title: 'Pending Leave Approvals',
      value: kpiData.pendingLeaves,
      subtitle: 'Awaiting manager sign-off',
      icon: AlertTriangle,
      badge: kpiData.pendingLeaves > 0 ? `${kpiData.pendingLeaves} Pending` : 'All Approved',
      color: kpiData.pendingLeaves > 0 ? 'amber' : 'emerald',
      module: 'hr' as const,
      filter: 'pending_leaves',
    },
  ];

  const docCards = [
    {
      id: 'doc-total',
      title: 'Total Documents',
      value: kpiData.totalDocuments,
      subtitle: `${kpiData.complianceRate}% Active Compliance`,
      icon: FileText,
      badge: 'Registry',
      color: 'blue',
      module: 'documents' as const,
      filter: 'all',
    },
    {
      id: 'doc-valid',
      title: 'Valid & Active Docs',
      value: kpiData.validDocuments,
      subtitle: 'Fully compliant terms',
      icon: ShieldCheck,
      badge: 'Compliant',
      color: 'emerald',
      module: 'documents' as const,
      filter: 'valid',
    },
    {
      id: 'doc-exp7',
      title: 'Expiring ≤ 7 Days',
      value: kpiData.expiring7d,
      subtitle: 'Immediate renewal window',
      icon: AlertTriangle,
      badge: 'High Priority',
      color: 'amber',
      module: 'documents' as const,
      filter: '7d',
    },
    {
      id: 'doc-exp30',
      title: 'Expiring ≤ 30 Days',
      value: kpiData.expiring30d,
      subtitle: 'Medium term renewal alert',
      icon: FileClock,
      badge: '30 Days Due',
      color: 'yellow',
      module: 'documents' as const,
      filter: '30d',
    },
    {
      id: 'doc-exp90',
      title: 'Expiring ≤ 90 Days',
      value: kpiData.expiring90d,
      subtitle: 'Quarterly upcoming review',
      icon: History,
      badge: 'Scheduled',
      color: 'indigo',
      module: 'documents' as const,
      filter: '90d',
    },
    {
      id: 'doc-expired',
      title: 'Expired Documents',
      value: kpiData.expiredDocuments,
      subtitle: 'Lapsed legal compliance',
      icon: AlertOctagon,
      badge: kpiData.expiredDocuments > 0 ? 'Critical' : 'Zero',
      color: 'red',
      module: 'documents' as const,
      filter: 'expired',
    },
  ];

  const colorStyles: Record<string, { bg: string; text: string; iconBg: string; border: string }> = {
    blue: {
      bg: 'bg-white dark:bg-[#141A18]',
      text: 'text-[#17211F] dark:text-[#E6F4F0]',
      iconBg: 'bg-[#E6F4F0] dark:bg-[#17302A] text-[#0E4D40] dark:text-[#6EE7C8]',
      border: 'border-[#D5E2DE] dark:border-[#2A3B37]',
    },
    sky: {
      bg: 'bg-white dark:bg-[#141A18]',
      text: 'text-[#17211F] dark:text-[#E6F4F0]',
      iconBg: 'bg-[#E6F4F0] dark:bg-[#17302A] text-[#19866E] dark:text-[#6EE7C8]',
      border: 'border-[#D5E2DE] dark:border-[#2A3B37]',
    },
    emerald: {
      bg: 'bg-[#E6F4F0]/60 dark:bg-[#17302A]/70',
      text: 'text-[#0E4D40] dark:text-[#6EE7C8]',
      iconBg: 'bg-[#19866E] text-white',
      border: 'border-[#19866E]/35 dark:border-[#19866E]/40',
    },
    amber: {
      bg: 'bg-[#FFF8EB] dark:bg-[#2B2213]/60',
      text: 'text-[#8C5B0A] dark:text-[#F2A93B]',
      iconBg: 'bg-[#F2A93B]/25 text-[#8C5B0A] dark:text-[#F2A93B]',
      border: 'border-[#F2A93B]/50 dark:border-[#F2A93B]/35',
    },
    yellow: {
      bg: 'bg-[#FFF8EB] dark:bg-[#2B2213]/50',
      text: 'text-[#8C5B0A] dark:text-[#F2A93B]',
      iconBg: 'bg-[#F2A93B]/20 text-[#8C5B0A] dark:text-[#F2A93B]',
      border: 'border-[#F2A93B]/40 dark:border-[#F2A93B]/30',
    },
    red: {
      bg: 'bg-red-50/70 dark:bg-red-950/25',
      text: 'text-red-800 dark:text-red-300',
      iconBg: 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300',
      border: 'border-red-200 dark:border-red-800/60',
    },
    indigo: {
      bg: 'bg-white dark:bg-[#141A18]',
      text: 'text-[#17211F] dark:text-[#E6F4F0]',
      iconBg: 'bg-[#E6F4F0] dark:bg-[#17302A] text-[#0E4D40] dark:text-[#6EE7C8]',
      border: 'border-[#D5E2DE] dark:border-[#2A3B37]',
    },
    purple: {
      bg: 'bg-white dark:bg-[#141A18]',
      text: 'text-[#17211F] dark:text-[#E6F4F0]',
      iconBg: 'bg-[#F4F6F5] dark:bg-[#1B2421] text-[#4D5C58] dark:text-[#9FB5AE]',
      border: 'border-[#D5E2DE] dark:border-[#2A3B37]',
    },
    slate: {
      bg: 'bg-[#F4F6F5] dark:bg-[#1B2421]',
      text: 'text-[#4D5C58] dark:text-[#9FB5AE]',
      iconBg: 'bg-white dark:bg-[#141A18] text-[#4D5C58] dark:text-[#9FB5AE] border border-[#D5E2DE] dark:border-[#2A3B37]',
      border: 'border-[#D5E2DE] dark:border-[#2A3B37]',
    },
  };

  const renderCardList = (
    cards: Array<{
      id: string;
      title: string;
      value: any;
      subtitle: string;
      icon: any;
      badge: string;
      color: string;
      module: 'leads' | 'hr' | 'documents';
      filter: string;
    }>,
    sectionTitle: string,
    sectionColor: string
  ) => (
    <div>
      <div className="flex items-center justify-between mb-2.5">
        <h3 className={`text-xs font-extrabold uppercase tracking-wider ${sectionColor}`}>
          {sectionTitle}
        </h3>
        <span className="text-[11px] text-[#8A9491] font-medium">Click card to drill down</span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {cards.map((card) => {
          const Icon = card.icon;
          const style = colorStyles[card.color] || colorStyles.blue;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => onCardClick(card.module, card.filter)}
              className={`text-left p-3.5 rounded-xl border ${style.border} ${style.bg} hover:border-[#19866E] hover:shadow-xs transition-all group cursor-pointer relative flex flex-col justify-between`}
            >
              <div className="flex items-center justify-between w-full mb-2 gap-1">
                <div className={`p-2 rounded-lg ${style.iconBg} shrink-0`}>
                  <Icon className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-[#F4F6F5] dark:bg-[#1B2421] border border-[#D5E2DE] dark:border-[#2A3B37] text-[#4D5C58] dark:text-[#9FB5AE] truncate">
                  {card.badge}
                </span>
              </div>

              <div>
                <div className="text-2xl font-black text-[#17211F] dark:text-[#E6F4F0] tracking-tight mb-0.5 tabular-nums">
                  {card.value}
                </div>
                <div className="text-xs font-bold text-[#17211F] dark:text-[#E6F4F0] line-clamp-1 group-hover:text-[#0E4D40] dark:group-hover:text-[#6EE7C8] transition-colors">
                  {card.title}
                </div>
                <div className="text-[10px] text-[#4D5C58] dark:text-[#9FB5AE] line-clamp-1 mt-0.5">
                  {card.subtitle}
                </div>
              </div>

              <div className="mt-2 pt-1.5 border-t border-[#D5E2DE]/60 dark:border-[#2A3B37] flex items-center justify-end text-[10px] font-bold text-[#8A9491] group-hover:text-[#19866E]">
                <ArrowUpRight className="w-3.5 h-3.5" />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="mx-4 md:mx-6 space-y-6 mb-8">
      {/* Category Tab Selector */}
      <div className="flex items-center justify-between flex-wrap gap-3 border-b border-[#D5E2DE] dark:border-[#2A3B37] pb-3">
        <div className="flex items-center flex-wrap gap-1 p-1 bg-[#E6F4F0] dark:bg-[#17302A] rounded-lg border border-[#D5E2DE] dark:border-[#2A3B37]">
          <button
            type="button"
            onClick={() => setActiveKpiCategory('all')}
            className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
              activeKpiCategory === 'all'
                ? 'bg-[#0E4D40] text-white'
                : 'text-[#4D5C58] dark:text-[#9FB5AE] hover:text-[#17211F] dark:hover:text-white'
            }`}
          >
            All Executive KPIs (18)
          </button>
          <button
            type="button"
            onClick={() => setActiveKpiCategory('leads')}
            className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
              activeKpiCategory === 'leads'
                ? 'bg-[#0E4D40] text-white'
                : 'text-[#4D5C58] dark:text-[#9FB5AE] hover:text-[#17211F] dark:hover:text-white'
            }`}
          >
            Lead KPIs (6)
          </button>
          <button
            type="button"
            onClick={() => setActiveKpiCategory('hr')}
            className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
              activeKpiCategory === 'hr'
                ? 'bg-[#0E4D40] text-white'
                : 'text-[#4D5C58] dark:text-[#9FB5AE] hover:text-[#17211F] dark:hover:text-white'
            }`}
          >
            HR KPIs (6)
          </button>
          <button
            type="button"
            onClick={() => setActiveKpiCategory('documents')}
            className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
              activeKpiCategory === 'documents'
                ? 'bg-[#0E4D40] text-white'
                : 'text-[#4D5C58] dark:text-[#9FB5AE] hover:text-[#17211F] dark:hover:text-white'
            }`}
          >
            Document Compliance KPIs (6)
          </button>
        </div>

        <div className="flex items-center space-x-2 text-xs text-[#4D5C58] dark:text-[#9FB5AE] font-medium">
          <span>Overall Health:</span>
          <span className="font-bold text-[#0E4D40] dark:text-[#6EE7C8] bg-[#E6F4F0] dark:bg-[#17302A] px-2 py-0.5 rounded-sm border border-[#D5E2DE] dark:border-[#2A3B37] tabular-nums">
            {kpiData.complianceRate}% Compliance
          </span>
        </div>
      </div>

      {/* Render KPI Groupings based on selected tab */}
      {(activeKpiCategory === 'all' || activeKpiCategory === 'leads') && (
        renderCardList(leadCards, '1. Lead Management Executive KPIs', 'text-[#0E4D40] dark:text-[#6EE7C8]')
      )}

      {(activeKpiCategory === 'all' || activeKpiCategory === 'hr') && (
        renderCardList(hrCards, '2. Human Resources & Attendance KPIs', 'text-[#0E4D40] dark:text-[#6EE7C8]')
      )}

      {(activeKpiCategory === 'all' || activeKpiCategory === 'documents') && (
        renderCardList(docCards, '3. Document Expiry & Legal Compliance KPIs', 'text-[#8C5B0A] dark:text-[#F2A93B]')
      )}
    </div>
  );
};
