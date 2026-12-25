import React, { useState, useEffect, useMemo } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Eye,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { AllocatedTask, TaskPriority, TaskStatus } from '../../types/tasks';
import { taskAllocationStorage } from '../../services/taskAllocationStorageService';
import { hrStorage } from '../../services/hrStorageService';
import { StaffMember, DepartmentMaster } from '../../types/hr';
import { User } from '../../types';
import { AllocateTaskPage } from './AllocateTaskPage';
import { TaskAllocationModal } from './TaskAllocationModal';
import { TaskDetailModal } from './TaskDetailModal';

interface TaskAllocationViewProps {
  currentUser: User;
  staffList?: StaffMember[];
  departments?: DepartmentMaster[];
  onNavigateToStaff?: () => void;
}

type StatusFilter = 'All' | 'Assigned' | 'In Progress' | 'In Review' | 'Completed' | 'Overdue';

const STATUS_TABS: StatusFilter[] = [
  'All',
  'Assigned',
  'In Progress',
  'In Review',
  'Completed',
  'Overdue',
];

function getInitials(name: string): string {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getDisplayStatus(task: AllocatedTask, today: string): StatusFilter {
  if (task.status === 'Completed') return 'Completed';
  if (task.status === 'Overdue') return 'Overdue';
  if (task.dueDate && task.dueDate < today && task.status !== 'Cancelled') {
    return 'Overdue';
  }
  if (task.status === 'Under Review') return 'In Review';
  if (task.status === 'In Progress' || task.status === 'Needs Revision') return 'In Progress';
  return 'Assigned';
}

function priorityBadgeClasses(priority: TaskPriority): string {
  if (priority === 'High' || priority === 'Urgent' || priority === 'Critical') {
    return 'bg-red-50 text-red-700 border border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900/60';
  }
  if (priority === 'Medium') {
    return 'bg-[#F2A93B]/20 text-[#17211F] border border-[#F2A93B]/45 dark:bg-[#F2A93B]/25 dark:text-[#FDE68A] dark:border-[#F2A93B]/40';
  }
  return 'bg-[#E6F4F0] text-[#0E4D40] border border-[#D5E2DE] dark:bg-[#0E4D40] dark:text-[#E6F4F0] dark:border-[#19866E]/50';
}

function statusBadgeClasses(status: StatusFilter): string {
  if (status === 'Completed') {
    return 'bg-[#E6F4F0] text-[#0E4D40] border border-[#19866E]/35 dark:bg-[#0E4D40] dark:text-[#E6F4F0] dark:border-[#19866E]/50';
  }
  if (status === 'Overdue') {
    return 'bg-red-50 text-red-700 border border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900/60';
  }
  if (status === 'In Review') {
    return 'bg-[#F2A93B]/20 text-[#17211F] border border-[#F2A93B]/45 dark:bg-[#F2A93B]/25 dark:text-[#FDE68A] dark:border-[#F2A93B]/40';
  }
  if (status === 'In Progress') {
    return 'bg-[#19866E]/12 text-[#0E4D40] border border-[#19866E]/30 dark:bg-[#19866E]/25 dark:text-[#95D4AC] dark:border-[#19866E]/40';
  }
  return 'bg-[#F4F6F5] text-[#17211F] border border-[#D5E2DE] dark:bg-[#1C2624] dark:text-[#E6F4F0] dark:border-[#2A3B37]';
}

export const TaskAllocationView: React.FC<TaskAllocationViewProps> = ({
  currentUser,
  staffList: propStaffList,
  departments: propDepartments,
  onNavigateToStaff,
}) => {
  const [mode, setMode] = useState<'list' | 'create'>('list');
  const [tasks, setTasks] = useState<AllocatedTask[]>(() => taskAllocationStorage.getTasks());
  const [departments, setDepartments] = useState<DepartmentMaster[]>(
    () => propDepartments || hrStorage.getDepartmentsMaster()
  );
  const [staffList, setStaffList] = useState<StaffMember[]>(
    () => propStaffList || hrStorage.getStaff()
  );

  const [activeStatus, setActiveStatus] = useState<StatusFilter>('All');
  const [activeDept, setActiveDept] = useState<string>('All Departments');
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Modals for rich edit / detail inspection
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [taskToEdit, setTaskToEdit] = useState<AllocatedTask | null>(null);
  const [selectedTaskForDetail, setSelectedTaskForDetail] = useState<AllocatedTask | null>(null);

  useEffect(() => {
    if (propStaffList) setStaffList(propStaffList);
  }, [propStaffList]);

  useEffect(() => {
    if (propDepartments) setDepartments(propDepartments);
  }, [propDepartments]);

  useEffect(() => {
    const handleUpdate = () => {
      setTasks(taskAllocationStorage.getTasks());
      setStaffList(hrStorage.getStaff());
      setDepartments(hrStorage.getDepartmentsMaster());
    };
    window.addEventListener('mysar_tasks_updated', handleUpdate);
    window.addEventListener('mysar_staff_updated', handleUpdate);
    window.addEventListener('mysar_hr_updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener('mysar_tasks_updated', handleUpdate);
      window.removeEventListener('mysar_staff_updated', handleUpdate);
      window.removeEventListener('mysar_hr_updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  const today = new Date().toISOString().split('T')[0];

  const departmentOptions = useMemo(() => {
    const set = new Set<string>();
    departments.forEach((d) => {
      if (d.departmentName?.trim()) set.add(d.departmentName.trim());
    });
    tasks.forEach((t) => {
      if (t.department?.trim()) set.add(t.department.trim());
    });
    return ['All Departments', ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [departments, tasks]);

  const deptCount = Math.max(departmentOptions.length - 1, 0);

  const staffMap = useMemo(() => {
    const m = new Map<string, StaffMember>();
    staffList.forEach((s) => m.set(s.id, s));
    return m;
  }, [staffList]);

  const kpis = useMemo(() => {
    const total = tasks.length;
    const inProgress = tasks.filter((t) => getDisplayStatus(t, today) === 'In Progress').length;
    const assignedOrReview = tasks.filter((t) => {
      const ds = getDisplayStatus(t, today);
      return ds === 'Assigned' || ds === 'In Review';
    }).length;
    const completed = tasks.filter((t) => getDisplayStatus(t, today) === 'Completed').length;
    return { total, inProgress, assignedOrReview, completed };
  }, [tasks, today]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((t) => {
      const displayStatus = getDisplayStatus(t, today);
      const matchesStatus = activeStatus === 'All' || displayStatus === activeStatus;
      const matchesDept =
        activeDept === 'All Departments' ||
        (t.department || '').toLowerCase() === activeDept.toLowerCase();
      const moduleLabel = t.erpModule || t.category || '';
      const staffObj = staffMap.get(t.assignedToStaffId);
      const empCode = staffObj?.staffCode || staffObj?.staffId || t.assignedToStaffId || '';
      const matchesQuery =
        !q ||
        [t.id, t.title, moduleLabel, t.referenceDoc || '', t.assignedToName, empCode, t.department]
          .some((val) => (val || '').toLowerCase().includes(q));
      return matchesStatus && matchesDept && matchesQuery;
    });
  }, [tasks, activeStatus, activeDept, searchQuery, today, staffMap]);

  const handleAdvanceStatus = (task: AllocatedTask) => {
    const order: TaskStatus[] = ['Assigned', 'In Progress', 'Under Review', 'Completed'];
    const currentIdx = order.indexOf(task.status);
    const nextStatus: TaskStatus =
      currentIdx === -1 ? 'In Progress' : order[(currentIdx + 1) % order.length];
    const nextProgress =
      nextStatus === 'Completed'
        ? 100
        : nextStatus === 'Under Review'
        ? Math.max(task.progress || 0, 90)
        : nextStatus === 'In Progress'
        ? Math.max(task.progress || 0, 25)
        : 0;

    const updated = taskAllocationStorage.updateTask(
      task.id,
      { status: nextStatus, progress: nextProgress },
      currentUser.name || 'Manager',
      currentUser.role || 'HR Manager',
      'Status Updated',
      `Status changed to ${nextStatus === 'Under Review' ? 'In Review' : nextStatus}.`
    );

    if (updated) {
      setTasks(taskAllocationStorage.getTasks());
      const label = nextStatus === 'Under Review' ? 'In Review' : nextStatus;
      setToastMsg(`${task.id} updated to "${label}".`);
    }
  };

  const handleConfirmDelete = (id: string) => {
    if (taskAllocationStorage.deleteTask(id)) {
      setTasks(taskAllocationStorage.getTasks());
      setToastMsg(`Task ${id} deleted.`);
    }
    setDeleteConfirmId(null);
  };

  if (mode === 'create') {
    return (
      <AllocateTaskPage
        currentUser={currentUser}
        staffList={staffList}
        departments={departments}
        existingTasks={tasks}
        onBack={() => setMode('list')}
        onTaskCreated={(created) => {
          setTasks(taskAllocationStorage.getTasks());
          setToastMsg(`Task "${created.title}" assigned to ${created.assignedToName}.`);
        }}
      />
    );
  }

  return (
    <div className="max-w-7xl mx-auto w-full flex flex-col gap-6 pb-10">
      {/* Page Header Card */}
      <section className="bg-white dark:bg-[#17211F] border border-[#D5E2DE] dark:border-[#2A3B37] rounded-xl p-6 flex flex-wrap items-center justify-between gap-4 shadow-2xs">
        <div>
          <h2 className="text-xl font-extrabold text-[#0E4D40] dark:text-[#E6F4F0] tracking-tight">
            Staff Task Allocation
          </h2>
          <p className="text-xs text-[#4D5C58] dark:text-[#9FB5AE] mt-1">
            Assign operational tasks, balance department workloads, and track due dates across Casbiro ERP.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setMode('create')}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#19866E] hover:bg-[#136B58] text-white text-xs font-semibold transition-colors cursor-pointer shadow-2xs"
        >
          <Plus className="w-4 h-4" />
          <span>Allocate Task</span>
        </button>
      </section>

      {/* Dismissible Status Banner */}
      {toastMsg && (
        <div className="rounded-xl bg-[#E6F4F0] dark:bg-[#0E4D40] text-[#0E4D40] dark:text-[#E6F4F0] border border-[#19866E]/30 px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4 text-[#19866E] dark:text-[#95D4AC] shrink-0" />
            <span>{toastMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMsg(null)}
            className="text-xs font-semibold underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 4 KPI Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#17211F] border border-[#D5E2DE] dark:border-[#2A3B37] rounded-xl p-4 flex flex-col gap-1 shadow-2xs">
          <div className="flex items-center justify-between text-[#4D5C58] dark:text-[#9FB5AE]">
            <span className="text-xs font-semibold">Total Tasks</span>
            <ClipboardList className="w-4 h-4 text-[#19866E] dark:text-[#95D4AC]" />
          </div>
          <div className="text-2xl font-extrabold text-[#17211F] dark:text-[#E6F4F0] tabular-nums">
            {kpis.total}
          </div>
          <div className="text-xs text-[#4D5C58] dark:text-[#9FB5AE]">
            Across {deptCount} {deptCount === 1 ? 'department' : 'departments'}
          </div>
        </div>

        <div className="bg-white dark:bg-[#17211F] border border-[#D5E2DE] dark:border-[#2A3B37] rounded-xl p-4 flex flex-col gap-1 shadow-2xs">
          <div className="flex items-center justify-between text-[#4D5C58] dark:text-[#9FB5AE]">
            <span className="text-xs font-semibold">In Progress</span>
            <Clock className="w-4 h-4 text-[#19866E] dark:text-[#95D4AC]" />
          </div>
          <div className="text-2xl font-extrabold text-[#17211F] dark:text-[#E6F4F0] tabular-nums">
            {kpis.inProgress}
          </div>
          <div className="text-xs text-[#4D5C58] dark:text-[#9FB5AE]">
            Active staff assignments
          </div>
        </div>

        <div className="bg-white dark:bg-[#17211F] border border-[#D5E2DE] dark:border-[#2A3B37] rounded-xl p-4 flex flex-col gap-1 shadow-2xs">
          <div className="flex items-center justify-between text-[#4D5C58] dark:text-[#9FB5AE]">
            <span className="text-xs font-semibold">Assigned / Review</span>
            <ClipboardCheck className="w-4 h-4 text-[#F2A93B]" />
          </div>
          <div className="text-2xl font-extrabold text-[#17211F] dark:text-[#E6F4F0] tabular-nums">
            {kpis.assignedOrReview}
          </div>
          <div className="text-xs text-[#4D5C58] dark:text-[#9FB5AE]">
            Queued or awaiting sign-off
          </div>
        </div>

        <div className="bg-white dark:bg-[#17211F] border border-[#D5E2DE] dark:border-[#2A3B37] rounded-xl p-4 flex flex-col gap-1 shadow-2xs">
          <div className="flex items-center justify-between text-[#4D5C58] dark:text-[#9FB5AE]">
            <span className="text-xs font-semibold">Completed</span>
            <CheckCircle2 className="w-4 h-4 text-[#19866E] dark:text-[#95D4AC]" />
          </div>
          <div className="text-2xl font-extrabold text-[#17211F] dark:text-[#E6F4F0] tabular-nums">
            {kpis.completed}
          </div>
          <div className="text-xs text-[#4D5C58] dark:text-[#9FB5AE]">
            Closed deliverables
          </div>
        </div>
      </section>

      {/* Filter Bar & Task Allocation Table */}
      <section className="bg-white dark:bg-[#17211F] border border-[#D5E2DE] dark:border-[#2A3B37] rounded-xl overflow-hidden shadow-2xs">
        <div className="p-4 border-b border-[#D5E2DE] dark:border-[#2A3B37] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {STATUS_TABS.map((tab) => {
              const isActive = activeStatus === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveStatus(tab)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#0E4D40] text-white dark:bg-[#19866E]'
                      : 'border border-[#D5E2DE] dark:border-[#2A3B37] text-[#4D5C58] dark:text-[#9FB5AE] hover:bg-[#E6F4F0] dark:hover:bg-[#1C2624]'
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={activeDept}
              onChange={(e) => setActiveDept(e.target.value)}
              aria-label="Filter by department"
              className="rounded-lg border border-[#D5E2DE] dark:border-[#2A3B37] bg-white dark:bg-[#1C2624] px-3 py-1.5 text-xs font-semibold text-[#17211F] dark:text-[#E6F4F0] focus:outline-none focus:ring-2 focus:ring-[#19866E]/30 focus:border-[#19866E]"
            >
              {departmentOptions.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-[#8A9491] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search task, staff, ID..."
                className="w-full rounded-lg border border-[#D5E2DE] dark:border-[#2A3B37] bg-transparent pl-9 pr-3 py-1.5 text-xs text-[#17211F] dark:text-[#E6F4F0] placeholder:text-[#8A9491] focus:outline-none focus:ring-2 focus:ring-[#19866E]/30 focus:border-[#19866E]"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-[#E6F4F0]/70 dark:bg-[#1C2624] border-b border-[#D5E2DE] dark:border-[#2A3B37]">
              <tr>
                <th className="px-4 py-3 text-xs font-semibold text-[#0E4D40] dark:text-[#9FB5AE] whitespace-nowrap">
                  Task ID
                </th>
                <th className="px-4 py-3 text-xs font-semibold text-[#0E4D40] dark:text-[#9FB5AE]">
                  Task &amp; Module
                </th>
                <th className="px-4 py-3 text-xs font-semibold text-[#0E4D40] dark:text-[#9FB5AE]">
                  Assigned Staff
                </th>
                <th className="px-4 py-3 text-xs font-semibold text-[#0E4D40] dark:text-[#9FB5AE] whitespace-nowrap">
                  Priority
                </th>
                <th className="px-4 py-3 text-xs font-semibold text-[#0E4D40] dark:text-[#9FB5AE] whitespace-nowrap">
                  Due Date
                </th>
                <th className="px-4 py-3 text-xs font-semibold text-[#0E4D40] dark:text-[#9FB5AE] whitespace-nowrap">
                  Status
                </th>
                <th className="px-4 py-3 text-xs font-semibold text-[#0E4D40] dark:text-[#9FB5AE] text-right whitespace-nowrap">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D5E2DE] dark:divide-[#2A3B37]">
              {filteredTasks.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center">
                    <div className="w-11 h-11 mx-auto rounded-xl bg-[#E6F4F0] dark:bg-[#1C2624] border border-[#D5E2DE] dark:border-[#2A3B37] flex items-center justify-center mb-3">
                      <ClipboardList className="w-5 h-5 text-[#19866E] dark:text-[#95D4AC]" />
                    </div>
                    <div className="text-sm font-bold text-[#17211F] dark:text-[#E6F4F0]">
                      {tasks.length === 0
                        ? 'No tasks allocated yet'
                        : 'No matching tasks found'}
                    </div>
                    <p className="text-xs text-[#4D5C58] dark:text-[#9FB5AE] mt-1 max-w-md mx-auto">
                      {tasks.length === 0
                        ? 'Click "Allocate Task" to assign deliverables, checklists, and target due dates to staff members.'
                        : 'Try adjusting the status tab, department filter, or search term.'}
                    </p>
                    {tasks.length === 0 && (
                      <div className="mt-4 flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => setMode('create')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#19866E] hover:bg-[#136B58] text-white text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Allocate First Task</span>
                        </button>
                        {staffList.length === 0 && onNavigateToStaff && (
                          <button
                            type="button"
                            onClick={onNavigateToStaff}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#D5E2DE] text-[#0E4D40] text-xs font-semibold hover:bg-[#E6F4F0] transition-colors cursor-pointer"
                          >
                            <span>Add Staff First</span>
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ) : (
                filteredTasks.map((task) => {
                  const displayStatus = getDisplayStatus(task, today);
                  const staffObj = staffMap.get(task.assignedToStaffId);
                  const empCode = staffObj?.staffCode || staffObj?.staffId || task.assignedToStaffId;
                  const initials = getInitials(task.assignedToName);
                  const moduleLabel = task.erpModule || task.category || 'Operations';

                  return (
                    <tr
                      key={task.id}
                      className="hover:bg-[#E6F4F0]/40 dark:hover:bg-[#1C2624]/60 transition-colors"
                    >
                      <td className="px-4 py-3.5 font-mono text-xs tabular-nums text-[#17211F] dark:text-[#E6F4F0] whitespace-nowrap">
                        {task.id}
                      </td>
                      <td className="px-4 py-3.5">
                        <button
                          type="button"
                          onClick={() => setSelectedTaskForDetail(task)}
                          className="text-left group cursor-pointer"
                        >
                          <div className="text-xs font-bold text-[#17211F] dark:text-[#E6F4F0] group-hover:text-[#19866E] transition-colors">
                            {task.title}
                          </div>
                          <div className="text-[11px] text-[#4D5C58] dark:text-[#9FB5AE] mt-0.5 flex flex-wrap items-center gap-1.5">
                            <span>{moduleLabel}</span>
                            {task.referenceDoc && (
                              <span className="font-mono px-1.5 py-0.5 rounded bg-[#F4F6F5] dark:bg-[#1C2624] border border-[#D5E2DE] dark:border-[#2A3B37] text-[10px]">
                                {task.referenceDoc}
                              </span>
                            )}
                          </div>
                        </button>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <span className="w-8 h-8 rounded-full bg-[#E6F4F0] dark:bg-[#0E4D40] text-[#0E4D40] dark:text-[#E6F4F0] border border-[#19866E]/25 flex items-center justify-center text-[11px] font-bold shrink-0">
                            {initials}
                          </span>
                          <div>
                            <div className="text-xs font-semibold text-[#17211F] dark:text-[#E6F4F0]">
                              {task.assignedToName}
                            </div>
                            <div className="text-[11px] text-[#4D5C58] dark:text-[#9FB5AE]">
                              {empCode} • {task.assignedToDepartment || task.department}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-semibold ${priorityBadgeClasses(
                            task.priority
                          )}`}
                        >
                          {task.priority}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs tabular-nums text-[#17211F] dark:text-[#E6F4F0] whitespace-nowrap">
                        {task.dueDate}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-semibold ${statusBadgeClasses(
                            displayStatus
                          )}`}
                        >
                          {displayStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleAdvanceStatus(task)}
                            className="px-2.5 py-1 rounded-lg border border-[#D5E2DE] dark:border-[#2A3B37] bg-white dark:bg-[#1C2624] text-[11px] font-semibold text-[#0E4D40] dark:text-[#E6F4F0] hover:bg-[#E6F4F0] dark:hover:bg-[#263430] transition-colors cursor-pointer"
                          >
                            Update Status
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedTaskForDetail(task)}
                            title="View task details & checklist"
                            className="p-1.5 rounded-lg border border-[#D5E2DE] dark:border-[#2A3B37] text-[#4D5C58] dark:text-[#9FB5AE] hover:text-[#19866E] hover:bg-[#E6F4F0] transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {deleteConfirmId === task.id ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleConfirmDelete(task.id)}
                                className="px-2 py-1 rounded-md bg-red-600 text-white text-[10px] font-semibold cursor-pointer"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteConfirmId(null)}
                                className="px-2 py-1 rounded-md border border-[#D5E2DE] text-[10px] font-semibold cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setDeleteConfirmId(task.id)}
                              title="Delete task"
                              className="p-1.5 rounded-lg border border-[#D5E2DE] dark:border-[#2A3B37] text-[#8A9491] hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Edit Modal (triggered from TaskDetailModal) */}
      <TaskAllocationModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setTaskToEdit(null);
        }}
        currentUser={currentUser}
        taskToEdit={taskToEdit}
        onTaskSaved={() => {
          setTasks(taskAllocationStorage.getTasks());
        }}
      />

      {/* Detail & Checklist Modal */}
      {selectedTaskForDetail && (
        <TaskDetailModal
          task={selectedTaskForDetail}
          isOpen={Boolean(selectedTaskForDetail)}
          onClose={() => setSelectedTaskForDetail(null)}
          currentUser={currentUser}
          onTaskUpdated={(updated) => {
            setSelectedTaskForDetail(updated);
            setTasks(taskAllocationStorage.getTasks());
          }}
          onEditRequested={(task) => {
            setSelectedTaskForDetail(null);
            setTaskToEdit(task);
            setIsEditModalOpen(true);
          }}
        />
      )}
    </div>
  );
};
