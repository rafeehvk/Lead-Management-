import React from 'react';
import {
  UserPlus,
  UserCheck,
  CalendarCheck,
  FilePlus,
  RefreshCw,
  Clock,
  Printer,
  Zap,
} from 'lucide-react';

interface QuickActionsBarProps {
  onCreateLead: () => void;
  onAddEmployee: () => void;
  onMarkAttendance: () => void;
  onCreateLeaveRequest: () => void;
  onUploadDocument: () => void;
  onRenewDocument: () => void;
  onScheduleFollowUp: () => void;
  onGenerateReport: () => void;
  onAllocateTask?: () => void;
}

export const QuickActionsBar: React.FC<QuickActionsBarProps> = ({
  onCreateLead,
  onAddEmployee,
  onMarkAttendance,
  onCreateLeaveRequest,
  onUploadDocument,
  onRenewDocument,
  onScheduleFollowUp,
  onGenerateReport,
  onAllocateTask,
}) => {
  const actions = [
    {
      id: 'allocate-task',
      label: 'Allocate Task',
      icon: CalendarCheck,
      variant: 'primary',
      onClick: onAllocateTask || onAddEmployee,
    },
    {
      id: 'create-lead',
      label: 'Create Lead',
      icon: UserPlus,
      variant: 'deep',
      onClick: onCreateLead,
    },
    {
      id: 'add-employee',
      label: 'Add Employee',
      icon: UserPlus,
      variant: 'mint',
      onClick: onAddEmployee,
    },
    {
      id: 'mark-attendance',
      label: 'Mark Attendance',
      icon: UserCheck,
      variant: 'mint',
      onClick: onMarkAttendance,
    },
    {
      id: 'create-leave',
      label: 'Apply Leave',
      icon: CalendarCheck,
      variant: 'mint',
      onClick: onCreateLeaveRequest,
    },
    {
      id: 'upload-doc',
      label: 'Upload Document',
      icon: FilePlus,
      variant: 'mint',
      onClick: onUploadDocument,
    },
    {
      id: 'renew-doc',
      label: 'Renew Document',
      icon: RefreshCw,
      variant: 'amber',
      onClick: onRenewDocument,
    },
    {
      id: 'schedule-followup',
      label: 'Schedule Follow-up',
      icon: Clock,
      variant: 'mint',
      onClick: onScheduleFollowUp,
    },
    {
      id: 'generate-report',
      label: 'Generate Report',
      icon: Printer,
      variant: 'ink',
      onClick: onGenerateReport,
    },
  ];

  const getVariantClasses = (variant: string) => {
    switch (variant) {
      case 'primary':
        return 'bg-[#19866E] text-white border border-[#19866E] hover:bg-[#136B58]';
      case 'deep':
        return 'bg-[#0E4D40] text-white border border-[#0E4D40] hover:bg-[#0B3E34]';
      case 'amber':
        return 'bg-[#FFF8EB] dark:bg-[#2B2213] text-[#8C5B0A] dark:text-[#F2A93B] border border-[#F2A93B]/60 hover:bg-[#F2A93B]/20';
      case 'ink':
        return 'bg-[#17211F] dark:bg-[#2A3B37] text-white border border-[#17211F] dark:border-[#3A4F4A] hover:bg-[#273632]';
      default:
        return 'bg-[#E6F4F0] dark:bg-[#17302A] text-[#0E4D40] dark:text-[#E6F4F0] border border-[#D5E2DE] dark:border-[#2A3B37] hover:bg-[#19866E] hover:text-white hover:border-[#19866E]';
    }
  };

  return (
    <div className="bg-white dark:bg-[#141A18] rounded-xl border border-[#D5E2DE] dark:border-[#2A3B37] shadow-2xs p-4 md:p-5 mb-4">
      <div className="flex items-center space-x-2 mb-3">
        <Zap className="w-4 h-4 text-[#F2A93B]" />
        <h3 className="text-xs font-extrabold text-[#17211F] dark:text-[#E6F4F0] uppercase tracking-wider">
          Executive Quick Action Shortcuts
        </h3>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-9 gap-2">
        {actions.map((act) => {
          const Icon = act.icon;
          return (
            <button
              key={act.id}
              type="button"
              onClick={act.onClick}
              className={`px-2.5 py-2.5 rounded-lg text-xs font-semibold flex flex-col items-center justify-center gap-1.5 transition-colors cursor-pointer ${getVariantClasses(
                act.variant
              )}`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="text-[11px] text-center leading-tight whitespace-nowrap">
                {act.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
