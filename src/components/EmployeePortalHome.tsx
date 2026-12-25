import React, { useEffect, useMemo, useState } from 'react';
import {
  Landmark,
  LayoutDashboard,
  Moon,
  Sun,
  LogOut,
  Search,
  ArrowRight,
  Laptop,
  ClipboardCheck,
  Check,
  CheckCircle2,
  Package,
  Calendar,
  ChevronRight,
  Smartphone,
  BadgeCheck,
  RotateCcw,
  Wrench,
  AppWindow,
  Wifi,
  HardDrive,
} from 'lucide-react';
import { User, Settings } from '../types';
import { LeaveRequest } from '../types/hr';
import { Asset } from '../types/asset';
import { AllocatedTask } from '../types/tasks';
import {
  ItSupportRequestType,
  ItSupportTicket,
  TransportationRequest,
  MaintenanceRequest,
  AssetRequest,
} from '../types/requests';
import { NavTab } from './Sidebar';
import { taskAllocationStorage } from '../services/taskAllocationStorageService';
import { assetStorage } from '../services/assetStorageService';
import { subscribeItSupportTickets, subscribeRequests } from '../services/requestService';

interface EmployeePortalHomeProps {
  currentUser: User;
  settings: Settings;
  hrLeaveRequests: LeaveRequest[];
  onOpenErp: (targetTab?: NavTab) => void;
  onOpenSupportAction: (requestType: ItSupportRequestType, initialQuery?: string) => void;
  onLogout: () => void;
}

interface UnifiedRequestItem {
  id: string;
  ref: string;
  title: string;
  dateLabel: string;
  createdAtMs: number;
  status: string;
  tab: NavTab;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function getInitials(name: string): string {
  const parts = (name || 'U').trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatShortDate(dateStr?: string): string {
  if (!dateStr) return 'Recently';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  const diffMs = Date.now() - d.getTime();
  const diffHours = Math.floor(diffMs / 3600000);
  if (diffHours >= 0 && diffHours < 1) return 'Just now';
  if (diffHours >= 1 && diffHours < 24) return `${diffHours}h ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function getStatusPillClass(status: string): string {
  const s = status.toLowerCase();
  if (s === 'approved' || s === 'resolved' || s === 'completed' || s === 'issued' || s === 'active') {
    return 'bg-[#DCFCE7] text-[#14532D]';
  }
  if (s === 'in progress' || s === 'dispatched') {
    return 'bg-[#FEF3C7] text-[#78350F]';
  }
  if (s === 'rejected' || s === 'cancelled') {
    return 'bg-[#FFDAD6] text-[#93000A]';
  }
  return 'bg-[#EAEFEB] dark:bg-[#313633] text-[#4D5C58] dark:text-[#D5E2DE]';
}

function getAssetIcon(category?: string) {
  const c = (category || '').toLowerCase();
  if (c.includes('mobile') || c.includes('phone') || c.includes('tablet')) return Smartphone;
  if (c.includes('badge') || c.includes('card') || c.includes('access')) return BadgeCheck;
  if (c.includes('laptop') || c.includes('desktop') || c.includes('monitor')) return Laptop;
  return HardDrive;
}

export const EmployeePortalHome: React.FC<EmployeePortalHomeProps> = ({
  currentUser,
  settings,
  hrLeaveRequests,
  onOpenErp,
  onOpenSupportAction,
  onLogout,
}) => {
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('complete_erp_theme');
      return saved === 'dark';
    } catch {
      return false;
    }
  });

  const [quickAskInput, setQuickAskInput] = useState('');
  const [quickAskDraft, setQuickAskDraft] = useState<string | null>(null);
  const [tasksVersion, setTasksVersion] = useState(0);
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());

  // Live Firestore requests
  const [itTickets, setItTickets] = useState<ItSupportTicket[]>([]);
  const [transportReqs, setTransportReqs] = useState<TransportationRequest[]>([]);
  const [maintenanceReqs, setMaintenanceReqs] = useState<MaintenanceRequest[]>([]);
  const [assetReqs, setAssetReqs] = useState<AssetRequest[]>([]);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem('complete_erp_theme', isDark ? 'dark' : 'light');
    } catch {}
  }, [isDark]);

  // Subscribe to task updates
  useEffect(() => {
    const onTasksUpdated = () => setTasksVersion((v) => v + 1);
    window.addEventListener('mysar_tasks_updated', onTasksUpdated);
    return () => window.removeEventListener('mysar_tasks_updated', onTasksUpdated);
  }, []);

  // Subscribe to real Firestore request collections
  useEffect(() => {
    const unsubIt = subscribeItSupportTickets(setItTickets, () => {});
    const unsubTr = subscribeRequests<TransportationRequest>('transportation', setTransportReqs, () => {});
    const unsubMt = subscribeRequests<MaintenanceRequest>('maintenance', setMaintenanceReqs, () => {});
    const unsubAs = subscribeRequests<AssetRequest>('asset', setAssetReqs, () => {});
    return () => {
      unsubIt();
      unsubTr();
      unsubMt();
      unsubAs();
    };
  }, []);

  const userNameLower = (currentUser.name || '').trim().toLowerCase();
  const userEmailLower = (currentUser.email || '').trim().toLowerCase();
  const userStaffIdLower = (currentUser.staffId || currentUser.userId || currentUser.id || '').trim().toLowerCase();
  const isAdminOrManager =
    currentUser.role === 'Admin' ||
    currentUser.role === 'Manager' ||
    currentUser.accessLevel === 'Super Admin' ||
    currentUser.accessLevel === 'Administrator' ||
    currentUser.accessLevel === 'Manager';

  // Real pending tasks assigned to this user (plus pending leave approvals for Admin/Manager)
  const myTasks = useMemo(() => {
    const allTasks: AllocatedTask[] = taskAllocationStorage.getTasks();
    const pendingTasks = allTasks.filter((t) => {
      if (t.status === 'Completed' || t.status === 'Cancelled') return false;
      const matchesUser =
        (userStaffIdLower && (t.assignedToStaffId || '').toLowerCase() === userStaffIdLower) ||
        (userNameLower && (t.assignedToName || '').toLowerCase() === userNameLower) ||
        (userEmailLower && (t.assignedToEmail || '').toLowerCase() === userEmailLower);
      return matchesUser || (isAdminOrManager && t.status === 'Under Review');
    });

    const mappedTasks = pendingTasks.slice(0, 5).map((t) => ({
      id: t.id,
      kind: 'task' as const,
      title: t.title,
      code: t.id,
      category: t.category || 'Task',
      dueLabel: t.dueDate ? `Due ${t.dueDate}` : 'Active',
      isUrgent: t.priority === 'Urgent' || t.priority === 'High',
      actionType: 'confirm' as const,
      targetTab: 'task-allocation' as NavTab,
    }));

    const pendingLeaves = isAdminOrManager
      ? (hrLeaveRequests || [])
          .filter((l) => l.status === 'Pending')
          .slice(0, Math.max(0, 5 - mappedTasks.length))
          .map((l) => ({
            id: `leave-${l.id}`,
            kind: 'leave' as const,
            title: `Approve leave request for ${l.staffName}`,
            code: l.id,
            category: `${l.leaveType} • ${l.totalDays} day(s)`,
            dueLabel: l.startDate,
            isUrgent: false,
            actionType: 'review' as const,
            targetTab: 'hr-attendance' as NavTab,
          }))
      : [];

    return [...mappedTasks, ...pendingLeaves];
  }, [hrLeaveRequests, isAdminOrManager, userEmailLower, userNameLower, userStaffIdLower, tasksVersion]);

  const activePendingTasksCount = useMemo(
    () => myTasks.filter((t) => !completedIds.has(t.id)).length,
    [myTasks, completedIds]
  );

  // Unified real requests from Firestore
  const allUnifiedRequests = useMemo<UnifiedRequestItem[]>(() => {
    const items: UnifiedRequestItem[] = [];

    itTickets.forEach((t) => {
      items.push({
        id: `it-${t.id}`,
        ref: t.ticketRef,
        title: t.summary,
        dateLabel: formatShortDate(t.createdAt),
        createdAtMs: new Date(t.createdAt || 0).getTime() || 0,
        status: t.status,
        tab: 'request-it-support',
      });
    });

    transportReqs.forEach((r) => {
      items.push({
        id: `tr-${r.id}`,
        ref: r.tripId,
        title: `${r.purpose}: ${r.route}`,
        dateLabel: formatShortDate(r.createdAt),
        createdAtMs: new Date(r.createdAt || 0).getTime() || 0,
        status: r.status,
        tab: 'request-transportation',
      });
    });

    maintenanceReqs.forEach((m) => {
      items.push({
        id: `mt-${m.id}`,
        ref: m.ticketId,
        title: `${m.category} — ${m.locationAsset}`,
        dateLabel: formatShortDate(m.createdAt),
        createdAtMs: new Date(m.createdAt || 0).getTime() || 0,
        status: m.status,
        tab: 'request-maintenance',
      });
    });

    assetReqs.forEach((a) => {
      items.push({
        id: `as-${a.id}`,
        ref: a.requestId,
        title: a.requestedItem,
        dateLabel: formatShortDate(a.createdAt),
        createdAtMs: new Date(a.createdAt || 0).getTime() || 0,
        status: a.status,
        tab: 'request-asset',
      });
    });

    return items.sort((a, b) => b.createdAtMs - a.createdAtMs);
  }, [itTickets, transportReqs, maintenanceReqs, assetReqs]);

  const myOpenRequestsCount = useMemo(
    () =>
      allUnifiedRequests.filter(
        (r) => !['resolved', 'closed', 'completed', 'cancelled', 'rejected'].includes(r.status.toLowerCase())
      ).length,
    [allUnifiedRequests]
  );

  // Real assigned assets
  const myAssets = useMemo<Asset[]>(() => {
    const all = assetStorage.getAssets();
    const matched = all.filter((asset) => {
      const a = asset.currentAssignment;
      if (!a) return false;
      const empId = (a.employeeId || '').toLowerCase();
      const empName = (a.employeeName || '').toLowerCase();
      return (
        (userStaffIdLower && empId === userStaffIdLower) ||
        (userNameLower && empName === userNameLower)
      );
    });
    if (matched.length > 0) return matched;
    // For Admin view with no personal match, show recently allocated company assets
    if (isAdminOrManager) {
      return all.filter((asset) => asset.status === 'Allocated' && asset.currentAssignment).slice(0, 3);
    }
    return [];
  }, [userStaffIdLower, userNameLower, isAdminOrManager]);

  const handleQuickAsk = (e: React.FormEvent) => {
    e.preventDefault();
    const q = quickAskInput.trim();
    setQuickAskDraft(q);
  };

  const handleCompleteTask = (taskId: string) => {
    try {
      taskAllocationStorage.updateProgress(
        taskId,
        100,
        currentUser.name,
        currentUser.role,
        'Confirmed from Employee Portal'
      );
    } catch {
      // ignore if task is read-only
    }
    setCompletedIds((prev) => {
      const next = new Set(prev);
      next.add(taskId);
      return next;
    });
    setTasksVersion((v) => v + 1);
  };

  const firstName = (currentUser.name || 'User').trim().split(/\s+/)[0];
  const roleLabel = currentUser.role || 'Employee';
  const staffTag = currentUser.staffId || currentUser.userId || currentUser.id;
  const companyName = settings.companyName || 'Casbiro Solutions Private Limited';

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6F5] dark:bg-[#0F1412] text-[#17211F] dark:text-[#DFE4E0] transition-colors">
      {/* Top Header */}
      <header className="sticky top-0 z-20 bg-[#0E4D40] dark:bg-[#17211F] text-white dark:text-[#DFE4E0] border-b border-[#0E4D40] dark:border-[#4D5C58] px-5 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-white text-[#0E4D40] dark:bg-[#95D4AC] dark:text-[#003920] flex items-center justify-center shrink-0">
            <Landmark className="w-5 h-5" />
          </div>
          <div>
            <div className="text-base font-bold leading-tight">Casbiro ERP</div>
            <div className="text-xs text-white/80 dark:text-[#D5E2DE] leading-tight">Employee Portal</div>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => onOpenErp('dashboard')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/25 dark:border-[#4D5C58] bg-white/10 dark:bg-[#1C211F] text-white dark:text-[#DFE4E0] text-xs font-semibold hover:bg-white/20 dark:hover:bg-[#262B29] transition-colors whitespace-nowrap cursor-pointer"
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>Open ERP</span>
          </button>

          <button
            type="button"
            onClick={() => setIsDark((prev) => !prev)}
            aria-label="Toggle light or dark theme"
            title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-white/25 dark:border-[#4D5C58] bg-white/10 dark:bg-[#1C211F] text-white dark:text-[#D5E2DE] hover:bg-white/20 dark:hover:bg-[#262B29] transition-colors cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full border border-white/25 dark:border-[#4D5C58] bg-white/10 dark:bg-[#1C211F]">
            <span className="w-7 h-7 rounded-full bg-white text-[#0E4D40] dark:bg-[#95D4AC] dark:text-[#003920] flex items-center justify-center text-xs font-bold shrink-0">
              {getInitials(currentUser.name)}
            </span>
            <div className="flex flex-col leading-tight">
              <span className="text-xs font-semibold text-white dark:text-[#DFE4E0] whitespace-nowrap">
                {currentUser.name}
              </span>
              <span className="text-[11px] text-white/80 dark:text-[#D5E2DE] whitespace-nowrap">
                {roleLabel}
                {staffTag ? ` • ${staffTag}` : ''}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            aria-label="Sign out"
            title="Sign out"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-white/25 dark:border-[#4D5C58] bg-white/10 dark:bg-[#1C211F] text-white dark:text-[#D5E2DE] hover:bg-white/20 dark:hover:bg-[#262B29] transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full px-5 sm:px-6 lg:px-8 py-5 sm:py-6 flex flex-col gap-5 sm:gap-6">
        {/* Hero Banner */}
        <section className="bg-[#0E4D40] text-white dark:text-[#DDF7E3] rounded-xl p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <h1 className="text-2xl font-bold tracking-tight">
                {getGreeting()}, {firstName}
              </h1>
              <p className="text-sm text-white/85 dark:text-[#DDF7E3]/90">
                {activePendingTasksCount > 0
                  ? `${activePendingTasksCount} ${activePendingTasksCount === 1 ? 'task needs' : 'tasks need'} your action today. Ask for help or check your requests and assigned assets below.`
                  : 'You are all caught up on tasks today. Ask for help or check your requests and assigned assets below.'}
              </p>
            </div>

            <form
              onSubmit={handleQuickAsk}
              className="flex items-center gap-2 bg-white dark:bg-[#17211F] rounded-full p-1 pl-4 max-w-2xl border border-[#D5E2DE] dark:border-[#4D5C58]"
            >
              <Search className="w-4 h-4 text-[#4D5C58] dark:text-[#D5E2DE] shrink-0" />
              <input
                type="text"
                value={quickAskInput}
                onChange={(e) => setQuickAskInput(e.target.value)}
                placeholder='Tell us in your own words — e.g. "AC not cooling", "need a laptop"'
                className="w-full border-0 bg-transparent p-0 text-sm text-[#17211F] dark:text-[#DFE4E0] placeholder:text-[#4D5C58] dark:placeholder:text-[#D5E2DE] focus:outline-none focus:ring-0"
              />
              <button
                type="submit"
                aria-label="Submit quick request"
                className="w-9 h-9 rounded-full bg-[#0E4D40] dark:bg-[#95D4AC] text-white dark:text-[#003920] flex items-center justify-center shrink-0 hover:bg-[#0A3A30] dark:hover:bg-[#7fc498] transition-colors cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {quickAskDraft !== null && (
              <div className="rounded-lg bg-white/15 border border-white/25 px-3 py-2 text-xs text-white flex items-center justify-between gap-3 max-w-2xl">
                <span>
                  {quickAskDraft
                    ? `Drafted request for "${quickAskDraft}". Continue in the ticket form.`
                    : 'Type what you need or pick a Support action below.'}
                </span>
                <button
                  type="button"
                  onClick={() => onOpenSupportAction('ticket', quickAskDraft)}
                  className="font-semibold underline whitespace-nowrap cursor-pointer"
                >
                  Open ticket form
                </button>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 grid grid-cols-3 gap-3 items-stretch">
            <div className="bg-white/10 dark:bg-[#0F1412]/30 border border-white/20 dark:border-[#4D5C58] rounded-xl p-4 flex flex-col justify-between gap-1">
              <span className="text-2xl font-bold tabular-nums">{activePendingTasksCount}</span>
              <div className="flex flex-col">
                <span className="text-xs font-semibold">My Tasks</span>
                <span className="text-[11px] text-white/80 dark:text-[#DDF7E3]/80">need your action</span>
              </div>
            </div>

            <div className="bg-white/10 dark:bg-[#0F1412]/30 border border-white/20 dark:border-[#4D5C58] rounded-xl p-4 flex flex-col justify-between gap-1">
              <span className="text-2xl font-bold tabular-nums">{myOpenRequestsCount}</span>
              <div className="flex flex-col">
                <span className="text-xs font-semibold">My Requests</span>
                <span className="text-[11px] text-white/80 dark:text-[#DDF7E3]/80">open requests</span>
              </div>
            </div>

            <div className="bg-white/10 dark:bg-[#0F1412]/30 border border-white/20 dark:border-[#4D5C58] rounded-xl p-4 flex flex-col justify-between gap-1">
              <span className="text-2xl font-bold tabular-nums">{myAssets.length}</span>
              <div className="flex flex-col">
                <span className="text-xs font-semibold">My Assets</span>
                <span className="text-[11px] text-white/80 dark:text-[#DDF7E3]/80">items assigned</span>
              </div>
            </div>
          </div>
        </section>

        {/* Middle Two-Column Dashboard */}
        <section className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-stretch">
          {/* Left Column: My Tasks + My Modules */}
          <div className="lg:col-span-8 flex flex-col gap-5 sm:gap-6">
            {/* 1. My Tasks */}
            <div className="flex-1 flex flex-col bg-white dark:bg-[#17211F] border border-[#D5E2DE] dark:border-[#4D5C58] rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-[#D5E2DE] dark:border-[#4D5C58] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-[#17211F] dark:text-[#DFE4E0]">My Tasks</h2>
                  <p className="text-xs text-[#4D5C58] dark:text-[#D5E2DE]">
                    Only what you must do yourself — approvals, confirmations, and assigned actions.
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${
                    activePendingTasksCount > 0
                      ? 'bg-[#FEF3C7] text-[#78350F]'
                      : 'bg-[#DCFCE7] text-[#14532D]'
                  }`}
                >
                  {activePendingTasksCount} pending
                </span>
              </div>

              {myTasks.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-2">
                  <CheckCircle2 className="w-8 h-8 text-[#15803D] mx-auto opacity-80" />
                  <p className="text-sm font-semibold text-[#17211F] dark:text-[#DFE4E0]">
                    All caught up!
                  </p>
                  <p className="text-xs text-[#4D5C58] dark:text-[#D5E2DE]">
                    No pending tasks or approvals require your action right now.
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenErp('task-allocation')}
                    className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D5E2DE] dark:border-[#4D5C58] text-xs font-semibold text-[#0E4D40] dark:text-[#95D4AC] hover:bg-[#E6F4F0] dark:hover:bg-[#1C211F] transition-colors cursor-pointer"
                  >
                    <span>Open Task Allocation</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-[#D5E2DE] dark:divide-[#4D5C58]">
                  {myTasks.map((task) => {
                    const isDone = completedIds.has(task.id);
                    const TaskIcon = task.kind === 'leave' ? ClipboardCheck : Laptop;
                    return (
                      <div
                        key={task.id}
                        className={`px-6 py-4 flex flex-wrap items-center justify-between gap-3 hover:bg-[#E6F4F0] dark:hover:bg-[#1C211F] transition-colors ${
                          isDone ? 'opacity-75' : ''
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="w-10 h-10 rounded-lg bg-[#CCE6D2] dark:bg-[#354C3D] text-[#1F3527] dark:text-[#CFE9D5] flex items-center justify-center shrink-0">
                            <TaskIcon className="w-5 h-5" />
                          </div>
                          <div className="flex flex-col gap-0.5">
                            <span className="text-sm font-semibold text-[#17211F] dark:text-[#DFE4E0]">
                              {task.title}
                            </span>
                            <div className="flex flex-wrap items-center gap-2 text-xs text-[#4D5C58] dark:text-[#D5E2DE]">
                              <span className="font-mono tabular-nums">{task.code}</span>
                              <span>•</span>
                              <span>{task.category}</span>
                              <span>•</span>
                              <span className={task.isUrgent ? 'text-[#B45309] font-semibold' : ''}>
                                {task.dueLabel}
                              </span>
                            </div>
                          </div>
                        </div>

                        {isDone ? (
                          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#DCFCE7] text-[#14532D] text-xs font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Done</span>
                          </span>
                        ) : task.actionType === 'review' ? (
                          <button
                            type="button"
                            onClick={() => onOpenErp(task.targetTab)}
                            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg border border-[#D5E2DE] dark:border-[#4D5C58] bg-white dark:bg-[#1C211F] text-[#17211F] dark:text-[#DFE4E0] text-xs font-semibold hover:bg-[#EAEFEB] dark:hover:bg-[#262B29] transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <span>Review</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleCompleteTask(task.id)}
                            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#0E4D40] dark:bg-[#95D4AC] text-white dark:text-[#003920] text-xs font-semibold hover:bg-[#0A3A30] dark:hover:bg-[#7fc498] transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Confirm</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* My Modules */}
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-base font-semibold text-[#17211F] dark:text-[#DFE4E0]">My modules</h2>
                <span className="text-xs text-[#4D5C58] dark:text-[#D5E2DE]">
                  Open a module to see what waits there
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-stretch">
                <button
                  type="button"
                  onClick={() => onOpenErp('dashboard')}
                  className="bg-white dark:bg-[#17211F] border border-[#D5E2DE] dark:border-[#4D5C58] rounded-xl p-4 flex items-center justify-between gap-3 hover:bg-[#E6F4F0] dark:hover:bg-[#1C211F] transition-colors text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#0E4D40] dark:bg-[#95D4AC] text-white dark:text-[#003920] flex items-center justify-center shrink-0">
                      <Package className="w-5 h-5" />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-sm font-semibold text-[#17211F] dark:text-[#DFE4E0]">
                        Casbiro ERP
                      </span>
                      <span className="text-xs text-[#4D5C58] dark:text-[#D5E2DE]">
                        Finance, Sales, Purchase, HR &amp; Inventory
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#4D5C58] dark:text-[#D5E2DE] shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => onOpenErp('hr-attendance')}
                  className="bg-white dark:bg-[#17211F] border border-[#D5E2DE] dark:border-[#4D5C58] rounded-xl p-4 flex items-center justify-between gap-3 hover:bg-[#E6F4F0] dark:hover:bg-[#1C211F] transition-colors text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#CCE6D2] dark:bg-[#354C3D] text-[#1F3527] dark:text-[#CFE9D5] flex items-center justify-center shrink-0">
                      <Calendar className="w-5 h-5" />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-sm font-semibold text-[#17211F] dark:text-[#DFE4E0]">
                        Attendance &amp; Leave
                      </span>
                      <span className="text-xs text-[#4D5C58] dark:text-[#D5E2DE]">
                        Daily check-in, shifts &amp; leave balance
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#4D5C58] dark:text-[#D5E2DE] shrink-0" />
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: My Requests + My Assets */}
          <div className="lg:col-span-4 flex flex-col gap-5 sm:gap-6">
            {/* 2. My Requests */}
            <div className="flex-1 flex flex-col bg-white dark:bg-[#17211F] border border-[#D5E2DE] dark:border-[#4D5C58] rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-[#D5E2DE] dark:border-[#4D5C58] flex items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-[#17211F] dark:text-[#DFE4E0]">My Requests</h2>
                <button
                  type="button"
                  onClick={() => onOpenErp('request-it-support')}
                  className="text-xs font-semibold text-[#0E4D40] dark:text-[#95D4AC] hover:underline whitespace-nowrap cursor-pointer"
                >
                  See all
                </button>
              </div>

              {allUnifiedRequests.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#4D5C58] dark:text-[#D5E2DE]">
                  No requests submitted yet. Use the Support buttons below to raise one.
                </div>
              ) : (
                <div className="divide-y divide-[#D5E2DE] dark:divide-[#4D5C58]">
                  {allUnifiedRequests.slice(0, 4).map((req) => (
                    <button
                      key={req.id}
                      type="button"
                      onClick={() => onOpenErp(req.tab)}
                      className="w-full text-left px-5 py-3 flex items-center justify-between gap-3 hover:bg-[#E6F4F0] dark:hover:bg-[#1C211F] transition-colors cursor-pointer"
                    >
                      <div className="flex flex-col min-w-0">
                        <span className="text-xs font-semibold text-[#17211F] dark:text-[#DFE4E0] truncate">
                          {req.title}
                        </span>
                        <span className="font-mono text-[11px] tabular-nums text-[#4D5C58] dark:text-[#D5E2DE] truncate">
                          #{req.ref} • {req.dateLabel}
                        </span>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 ${getStatusPillClass(
                          req.status
                        )}`}
                      >
                        {req.status}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 3. My Assets */}
            <div className="flex-1 flex flex-col bg-white dark:bg-[#17211F] border border-[#D5E2DE] dark:border-[#4D5C58] rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-[#D5E2DE] dark:border-[#4D5C58] flex items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-[#17211F] dark:text-[#DFE4E0]">My Assets</h2>
                <span className="text-xs font-semibold text-[#0E4D40] dark:text-[#95D4AC]">
                  {myAssets.length} assigned
                </span>
              </div>

              {myAssets.length === 0 ? (
                <div className="p-6 text-center space-y-2">
                  <p className="text-xs text-[#4D5C58] dark:text-[#D5E2DE]">
                    No assets currently assigned to your account.
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenErp('request-asset')}
                    className="text-xs font-semibold text-[#0E4D40] dark:text-[#95D4AC] hover:underline cursor-pointer"
                  >
                    Request an asset
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-[#D5E2DE] dark:divide-[#4D5C58]">
                  {myAssets.slice(0, 4).map((asset) => {
                    const AssetIcon = getAssetIcon(asset.category);
                    return (
                      <button
                        key={asset.id}
                        type="button"
                        onClick={() => onOpenErp('asset-registry')}
                        className="w-full text-left px-5 py-3 flex items-center justify-between gap-3 hover:bg-[#E6F4F0] dark:hover:bg-[#1C211F] transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <AssetIcon className="w-5 h-5 text-[#0E4D40] dark:text-[#95D4AC] shrink-0" />
                          <div className="flex flex-col min-w-0">
                            <span className="text-xs font-semibold text-[#17211F] dark:text-[#DFE4E0] truncate">
                              {asset.name}
                            </span>
                            <span className="font-mono text-[11px] tabular-nums text-[#4D5C58] dark:text-[#D5E2DE] truncate">
                              {asset.id} • {asset.category}
                            </span>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-[#CCE6D2] dark:bg-[#354C3D] text-[#1F3527] dark:text-[#CFE9D5] text-[11px] font-semibold whitespace-nowrap shrink-0">
                          {asset.status === 'Allocated' ? 'Assigned' : asset.status}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 4. Support Action Buttons */}
        <section className="flex flex-col gap-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-base font-semibold text-[#17211F] dark:text-[#DFE4E0]">Support</h2>
            <button
              type="button"
              onClick={() => onOpenErp('request-it-support')}
              className="text-xs font-semibold text-[#0E4D40] dark:text-[#95D4AC] hover:underline cursor-pointer"
            >
              Open full IT Support hub
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-stretch">
            <button
              type="button"
              onClick={() => onOpenSupportAction('reset')}
              className="bg-[#0E4D40] text-white dark:text-[#DDF7E3] rounded-xl p-5 flex items-center justify-between gap-3 hover:bg-[#0A3A30] dark:hover:bg-[#354C3D] transition-colors text-left cursor-pointer"
            >
              <div className="flex items-start gap-3">
                <RotateCcw className="w-5 h-5 shrink-0 mt-0.5" />
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-semibold">Reset Password</span>
                  <span className="text-xs text-white/80 dark:text-[#DDF7E3]/80">
                    Locked out or password expired
                  </span>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onOpenSupportAction('hardware')}
              className="bg-[#0E4D40] text-white dark:text-[#DDF7E3] rounded-xl p-5 flex items-center justify-between gap-3 hover:bg-[#0A3A30] dark:hover:bg-[#354C3D] transition-colors text-left cursor-pointer"
            >
              <div className="flex items-start gap-3">
                <Wrench className="w-5 h-5 shrink-0 mt-0.5" />
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-semibold">Service issue</span>
                  <span className="text-xs text-white/80 dark:text-[#DDF7E3]/80">
                    Laptop, phone, or device repair
                  </span>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onOpenSupportAction('software')}
              className="bg-[#0E4D40] text-white dark:text-[#DDF7E3] rounded-xl p-5 flex items-center justify-between gap-3 hover:bg-[#0A3A30] dark:hover:bg-[#354C3D] transition-colors text-left cursor-pointer"
            >
              <div className="flex items-start gap-3">
                <AppWindow className="w-5 h-5 shrink-0 mt-0.5" />
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-semibold">Software access</span>
                  <span className="text-xs text-white/80 dark:text-[#DDF7E3]/80">
                    Request an app or permission
                  </span>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onOpenSupportAction('network')}
              className="bg-[#0E4D40] text-white dark:text-[#DDF7E3] rounded-xl p-5 flex items-center justify-between gap-3 hover:bg-[#0A3A30] dark:hover:bg-[#354C3D] transition-colors text-left cursor-pointer"
            >
              <div className="flex items-start gap-3">
                <Wifi className="w-5 h-5 shrink-0 mt-0.5" />
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-semibold">Network</span>
                  <span className="text-xs text-white/80 dark:text-[#DDF7E3]/80">
                    Wi-Fi, VPN, or shared drives
                  </span>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#D5E2DE] dark:border-[#4D5C58] px-5 sm:px-6 lg:px-8 py-3 text-center text-xs text-[#4D5C58] dark:text-[#D5E2DE]">
        Casbiro ERP • {companyName} • Never share your password, not even with IT.
      </footer>
    </div>
  );
};
