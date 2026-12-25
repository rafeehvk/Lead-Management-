import React, { useState, useMemo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Plus,
  Square,
  Trash2,
} from 'lucide-react';
import { AllocatedTask, TaskCategory, TaskPriority } from '../../types/tasks';
import { StaffMember, DepartmentMaster } from '../../types/hr';
import { User } from '../../types';
import { taskAllocationStorage } from '../../services/taskAllocationStorageService';

interface AllocateTaskPageProps {
  currentUser: User;
  staffList: StaffMember[];
  departments: DepartmentMaster[];
  existingTasks: AllocatedTask[];
  onBack: () => void;
  onTaskCreated: (task: AllocatedTask) => void;
}

const ERP_MODULE_OPTIONS: { label: string; category: TaskCategory }[] = [
  { label: 'HR • Payroll Cycle', category: 'Human Resources' },
  { label: 'HR • Onboarding', category: 'Human Resources' },
  { label: 'Finance • Purchase Bills', category: 'Finance & Accounts' },
  { label: 'Finance • Sales Order', category: 'Finance & Accounts' },
  { label: 'Marketing • Proposals', category: 'Sales & Pipeline' },
  { label: 'Implementation • Client Setup', category: 'Client Project' },
  { label: 'Assets • Annual Audit', category: 'Compliance & Audit' },
  { label: 'Operations • Assigned Task', category: 'Operational' },
];

const FALLBACK_DEPARTMENTS = [
  'Finance & Accounts',
  'People & HR Ops',
  'Enterprise Sales',
  'Product Engineering',
  'Campus Implementation',
];

function formatIsoDate(date: Date): string {
  return date.toISOString().split('T')[0];
}

function getDefaultDueDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 6);
  return formatIsoDate(d);
}

export const AllocateTaskPage: React.FC<AllocateTaskPageProps> = ({
  currentUser,
  staffList,
  departments,
  existingTasks,
  onBack,
  onTaskCreated,
}) => {
  const draftTaskId = useMemo(() => taskAllocationStorage.generateNextTaskId(), [existingTasks.length]);

  const departmentOptions = useMemo(() => {
    const names = new Set<string>();
    departments.forEach((d) => {
      if (d.departmentName?.trim()) names.add(d.departmentName.trim());
    });
    staffList.forEach((s) => {
      if (s.department?.trim()) names.add(s.department.trim());
    });
    if (names.size === 0) {
      FALLBACK_DEPARTMENTS.forEach((d) => names.add(d));
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [departments, staffList]);

  const activeTaskCountByStaff = useMemo(() => {
    const counts: Record<string, number> = {};
    existingTasks.forEach((t) => {
      if (t.status !== 'Completed' && t.status !== 'Cancelled') {
        counts[t.assignedToStaffId] = (counts[t.assignedToStaffId] || 0) + 1;
      }
    });
    return counts;
  }, [existingTasks]);

  const today = formatIsoDate(new Date());

  const [title, setTitle] = useState('');
  const [erpModule, setErpModule] = useState(ERP_MODULE_OPTIONS[0].label);
  const [referenceDoc, setReferenceDoc] = useState('');
  const [instructions, setInstructions] = useState('');
  const [subtaskInput, setSubtaskInput] = useState('');
  const [subtasks, setSubtasks] = useState<string[]>([
    'Verify supporting vouchers and GSTIN entries',
    'Cross-check department cost center allocation',
    'Submit final summary for manager sign-off',
  ]);

  const [selectedDept, setSelectedDept] = useState(departmentOptions[0] || '');
  const [selectedStaffId, setSelectedStaffId] = useState(staffList[0]?.id || '');
  const [priority, setPriority] = useState<TaskPriority>('Medium');
  const [estimatedHours, setEstimatedHours] = useState<number>(8);
  const [startDate, setStartDate] = useState(today);
  const [dueDate, setDueDate] = useState(getDefaultDueDate());
  const [notifyEmployee, setNotifyEmployee] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  const staffOptions = useMemo(() => {
    if (!selectedDept) return staffList;
    const inDept = staffList.filter(
      (s) => s.department?.toLowerCase() === selectedDept.toLowerCase()
    );
    return inDept.length > 0 ? inDept : staffList;
  }, [staffList, selectedDept]);

  const effectiveStaffId = useMemo(() => {
    if (staffOptions.some((s) => s.id === selectedStaffId)) return selectedStaffId;
    return staffOptions[0]?.id || '';
  }, [staffOptions, selectedStaffId]);

  const handleAddSubtask = () => {
    const val = subtaskInput.trim();
    if (!val) return;
    setSubtasks((prev) => [...prev, val]);
    setSubtaskInput('');
  };

  const handleRemoveSubtask = (idx: number) => {
    setSubtasks((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setErrorMsg('Please enter a task title.');
      return;
    }

    const assignedStaff = staffList.find((s) => s.id === effectiveStaffId);
    if (!assignedStaff) {
      setErrorMsg('Please add at least one staff member in Staff Directory before allocating tasks.');
      return;
    }

    if (!dueDate) {
      setErrorMsg('Please select a due date.');
      return;
    }

    const moduleMeta = ERP_MODULE_OPTIONS.find((m) => m.label === erpModule);
    const isDirector =
      currentUser.role === 'Admin' ||
      currentUser.accessLevel === 'Executive' ||
      /director|md|principal|ceo/i.test(currentUser.name || '');

    const deptName = selectedDept || assignedStaff.department || 'General';
    const deptObj = departments.find(
      (d) => d.departmentName.toLowerCase() === deptName.toLowerCase()
    );

    const created = taskAllocationStorage.allocateTask({
      title: trimmedTitle,
      description: instructions.trim(),
      category: moduleMeta?.category || 'Operational',
      department: deptName,
      departmentCode: deptObj?.departmentCode || assignedStaff.departmentCode,
      erpModule,
      referenceDoc: referenceDoc.trim() || undefined,
      notifyEmployee,
      priority,
      allocatorType: isDirector ? 'Director' : 'Department Manager',
      allocatedById: currentUser.id,
      allocatedByName: currentUser.name || 'Manager',
      allocatedByRole: currentUser.role || (isDirector ? 'Director' : 'Department Manager'),
      assignedToStaffId: assignedStaff.id,
      assignedToName: assignedStaff.fullName,
      assignedToRole: assignedStaff.position || 'Staff',
      assignedToDepartment: assignedStaff.department || deptName,
      assignedToEmail: assignedStaff.email,
      startDate: startDate || today,
      dueDate,
      estimatedHours: Number(estimatedHours) > 0 ? Number(estimatedHours) : 8,
      checklists: subtasks.map((s) => ({ title: s })),
      tags: erpModule.split('•').map((part) => part.trim()).filter(Boolean),
      actorName: currentUser.name || 'Manager',
      actorRole: currentUser.role || (isDirector ? 'Director' : 'Department Manager'),
      notes: referenceDoc.trim()
        ? `Ref: ${referenceDoc.trim()} • Module: ${erpModule}`
        : `Module: ${erpModule}`,
    });

    setSavedBanner(
      `Task "${created.title}" assigned to ${assignedStaff.fullName} (${assignedStaff.staffCode || assignedStaff.staffId || assignedStaff.id}) — Due ${created.dueDate}.`
    );
    setTitle('');
    setReferenceDoc('');
    setInstructions('');
    setSubtaskInput('');
    onTaskCreated(created);
  };

  return (
    <div className="max-w-7xl mx-auto w-full flex flex-col gap-6 pb-10">
      {/* Page Header & Back Link */}
      <section className="bg-white dark:bg-[#17211F] border border-[#D5E2DE] dark:border-[#2A3B37] rounded-xl p-6 flex flex-wrap items-center justify-between gap-4 shadow-2xs">
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#19866E] dark:text-[#95D4AC] hover:underline w-fit cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Staff Task Allocation</span>
          </button>
          <h2 className="text-xl font-extrabold text-[#0E4D40] dark:text-[#E6F4F0] tracking-tight">
            Allocate New Staff Task
          </h2>
          <p className="text-xs text-[#4D5C58] dark:text-[#9FB5AE]">
            Assign a deliverable, select the responsible staff member, and define schedule and checklist items.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#E6F4F0] dark:bg-[#1C2624] border border-[#D5E2DE] dark:border-[#2A3B37] font-mono text-xs tabular-nums text-[#0E4D40] dark:text-[#95D4AC] font-semibold">
          Draft • {draftTaskId}
        </span>
      </section>

      {/* Success Banner */}
      {savedBanner && (
        <div className="rounded-xl bg-[#E6F4F0] dark:bg-[#0E4D40] text-[#0E4D40] dark:text-[#E6F4F0] border border-[#19866E]/30 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4 text-[#19866E] dark:text-[#95D4AC] shrink-0" />
            <span>{savedBanner}</span>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#19866E] hover:bg-[#136B58] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <span>View Task Allocation List</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Validation Error */}
      {errorMsg && (
        <div className="rounded-xl bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900/60 px-4 py-3 text-xs font-semibold">
          {errorMsg}
        </div>
      )}

      {/* Allocation Form */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left 2 Columns: Task Details & Deliverable Checklist */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          <section className="bg-white dark:bg-[#17211F] border border-[#D5E2DE] dark:border-[#2A3B37] rounded-xl p-6 flex flex-col gap-5 shadow-2xs">
            <div className="border-b border-[#D5E2DE] dark:border-[#2A3B37] pb-3.5">
              <h3 className="text-base font-bold text-[#0E4D40] dark:text-[#E6F4F0]">
                Task Details
              </h3>
              <p className="text-xs text-[#4D5C58] dark:text-[#9FB5AE] mt-0.5">
                Core scope, linked ERP module, and execution instructions.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="md:col-span-2 flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-[#17211F] dark:text-[#E6F4F0]">
                  Task Title <span className="text-red-600">*</span>
                </span>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Q4 GST Reconciliation & Vendor Filing"
                  className="rounded-lg border border-[#D5E2DE] dark:border-[#2A3B37] bg-white dark:bg-[#1C2624] px-3 py-2 text-sm text-[#17211F] dark:text-[#E6F4F0] placeholder:text-[#8A9491] focus:outline-none focus:ring-2 focus:ring-[#19866E]/30 focus:border-[#19866E]"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-[#17211F] dark:text-[#E6F4F0]">
                  ERP Module
                </span>
                <select
                  value={erpModule}
                  onChange={(e) => setErpModule(e.target.value)}
                  className="rounded-lg border border-[#D5E2DE] dark:border-[#2A3B37] bg-white dark:bg-[#1C2624] px-3 py-2 text-sm text-[#17211F] dark:text-[#E6F4F0] focus:outline-none focus:ring-2 focus:ring-[#19866E]/30 focus:border-[#19866E]"
                >
                  {ERP_MODULE_OPTIONS.map((m) => (
                    <option key={m.label} value={m.label}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-[#17211F] dark:text-[#E6F4F0]">
                  Reference Document / ID
                </span>
                <input
                  type="text"
                  value={referenceDoc}
                  onChange={(e) => setReferenceDoc(e.target.value)}
                  placeholder="e.g., PO-2026-084 or PRJ-12"
                  className="rounded-lg border border-[#D5E2DE] dark:border-[#2A3B37] bg-white dark:bg-[#1C2624] px-3 py-2 font-mono text-sm text-[#17211F] dark:text-[#E6F4F0] placeholder:text-[#8A9491] focus:outline-none focus:ring-2 focus:ring-[#19866E]/30 focus:border-[#19866E]"
                />
              </label>

              <label className="md:col-span-2 flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-[#17211F] dark:text-[#E6F4F0]">
                  Instructions &amp; Acceptance Criteria
                </span>
                <textarea
                  rows={4}
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="Outline key deliverables, compliance checks, and handoff requirements..."
                  className="rounded-lg border border-[#D5E2DE] dark:border-[#2A3B37] bg-white dark:bg-[#1C2624] px-3 py-2 text-sm text-[#17211F] dark:text-[#E6F4F0] placeholder:text-[#8A9491] focus:outline-none focus:ring-2 focus:ring-[#19866E]/30 focus:border-[#19866E]"
                />
              </label>
            </div>
          </section>

          {/* Deliverable Checklist */}
          <section className="bg-white dark:bg-[#17211F] border border-[#D5E2DE] dark:border-[#2A3B37] rounded-xl p-6 flex flex-col gap-4 shadow-2xs">
            <div className="border-b border-[#D5E2DE] dark:border-[#2A3B37] pb-3.5">
              <h3 className="text-base font-bold text-[#0E4D40] dark:text-[#E6F4F0]">
                Deliverable Checklist
              </h3>
              <p className="text-xs text-[#4D5C58] dark:text-[#9FB5AE] mt-0.5">
                Optional subtasks for the assigned staff member to check off.
              </p>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={subtaskInput}
                onChange={(e) => setSubtaskInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSubtask();
                  }
                }}
                placeholder="Add a checklist step..."
                className="flex-1 rounded-lg border border-[#D5E2DE] dark:border-[#2A3B37] bg-white dark:bg-[#1C2624] px-3 py-2 text-sm text-[#17211F] dark:text-[#E6F4F0] placeholder:text-[#8A9491] focus:outline-none focus:ring-2 focus:ring-[#19866E]/30 focus:border-[#19866E]"
              />
              <button
                type="button"
                onClick={handleAddSubtask}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D5E2DE] dark:border-[#2A3B37] bg-[#F4F6F5] dark:bg-[#1C2624] text-[#17211F] dark:text-[#E6F4F0] text-xs font-semibold hover:bg-[#E6F4F0] dark:hover:bg-[#263430] whitespace-nowrap transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#19866E] dark:text-[#95D4AC]" />
                <span>Add Step</span>
              </button>
            </div>

            <ul className="divide-y divide-[#D5E2DE] dark:divide-[#2A3B37] border border-[#D5E2DE] dark:border-[#2A3B37] rounded-lg overflow-hidden">
              {subtasks.length === 0 ? (
                <li className="px-4 py-3 text-xs text-[#4D5C58] dark:text-[#9FB5AE]">
                  No checklist steps added yet.
                </li>
              ) : (
                subtasks.map((step, idx) => (
                  <li
                    key={`${step}-${idx}`}
                    className="px-3.5 py-2.5 flex items-center justify-between gap-3 bg-white dark:bg-[#17211F]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Square className="w-4 h-4 text-[#19866E] dark:text-[#95D4AC] shrink-0" />
                      <span className="text-xs text-[#17211F] dark:text-[#E6F4F0] truncate">
                        {step}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveSubtask(idx)}
                      aria-label="Remove step"
                      className="p-1 rounded-md text-[#8A9491] hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))
              )}
            </ul>
          </section>
        </div>

        {/* Right Column: Assignment & Schedule */}
        <div className="flex flex-col gap-6">
          <section className="bg-white dark:bg-[#17211F] border border-[#D5E2DE] dark:border-[#2A3B37] rounded-xl p-6 flex flex-col gap-4 shadow-2xs">
            <div className="border-b border-[#D5E2DE] dark:border-[#2A3B37] pb-3.5">
              <h3 className="text-base font-bold text-[#0E4D40] dark:text-[#E6F4F0]">
                Assignment &amp; Schedule
              </h3>
              <p className="text-xs text-[#4D5C58] dark:text-[#9FB5AE] mt-0.5">
                Select owner, priority, and target dates.
              </p>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-[#17211F] dark:text-[#E6F4F0]">
                Department
              </span>
              <select
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
                className="rounded-lg border border-[#D5E2DE] dark:border-[#2A3B37] bg-white dark:bg-[#1C2624] px-3 py-2 text-sm text-[#17211F] dark:text-[#E6F4F0] focus:outline-none focus:ring-2 focus:ring-[#19866E]/30 focus:border-[#19866E]"
              >
                {departmentOptions.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-[#17211F] dark:text-[#E6F4F0]">
                Assign To (Staff) <span className="text-red-600">*</span>
              </span>
              {staffOptions.length === 0 ? (
                <div className="rounded-lg border border-[#F2A93B]/60 bg-[#F2A93B]/15 px-3 py-2 text-xs font-medium text-[#17211F]">
                  No staff found yet. Add team members under Staff Directory first.
                </div>
              ) : (
                <select
                  value={effectiveStaffId}
                  onChange={(e) => setSelectedStaffId(e.target.value)}
                  className="rounded-lg border border-[#D5E2DE] dark:border-[#2A3B37] bg-white dark:bg-[#1C2624] px-3 py-2 text-sm text-[#17211F] dark:text-[#E6F4F0] focus:outline-none focus:ring-2 focus:ring-[#19866E]/30 focus:border-[#19866E]"
                >
                  {staffOptions.map((s) => {
                    const activeCount = activeTaskCountByStaff[s.id] || 0;
                    const code = s.staffCode || s.staffId || s.id;
                    return (
                      <option key={s.id} value={s.id}>
                        {s.fullName} ({code}) • {activeCount} active
                      </option>
                    );
                  })}
                </select>
              )}
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-[#17211F] dark:text-[#E6F4F0]">
                  Priority
                </span>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TaskPriority)}
                  className="rounded-lg border border-[#D5E2DE] dark:border-[#2A3B37] bg-white dark:bg-[#1C2624] px-3 py-2 text-sm text-[#17211F] dark:text-[#E6F4F0] focus:outline-none focus:ring-2 focus:ring-[#19866E]/30 focus:border-[#19866E]"
                >
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                  <option value="Urgent">Urgent</option>
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-[#17211F] dark:text-[#E6F4F0]">
                  Est. Hours
                </span>
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={estimatedHours}
                  onChange={(e) => setEstimatedHours(Number(e.target.value))}
                  className="rounded-lg border border-[#D5E2DE] dark:border-[#2A3B37] bg-white dark:bg-[#1C2624] px-3 py-2 font-mono text-sm tabular-nums text-[#17211F] dark:text-[#E6F4F0] focus:outline-none focus:ring-2 focus:ring-[#19866E]/30 focus:border-[#19866E]"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-[#17211F] dark:text-[#E6F4F0]">
                  Start Date
                </span>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="rounded-lg border border-[#D5E2DE] dark:border-[#2A3B37] bg-white dark:bg-[#1C2624] px-2.5 py-2 text-xs text-[#17211F] dark:text-[#E6F4F0] focus:outline-none focus:ring-2 focus:ring-[#19866E]/30 focus:border-[#19866E]"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-[#17211F] dark:text-[#E6F4F0]">
                  Due Date
                </span>
                <input
                  type="date"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="rounded-lg border border-[#D5E2DE] dark:border-[#2A3B37] bg-white dark:bg-[#1C2624] px-2.5 py-2 text-xs text-[#17211F] dark:text-[#E6F4F0] focus:outline-none focus:ring-2 focus:ring-[#19866E]/30 focus:border-[#19866E]"
                />
              </label>
            </div>

            <label className="flex items-center gap-2.5 pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={notifyEmployee}
                onChange={(e) => setNotifyEmployee(e.target.checked)}
                className="w-4 h-4 rounded border-[#D5E2DE] text-[#19866E] focus:ring-[#19866E]"
              />
              <span className="text-xs text-[#4D5C58] dark:text-[#9FB5AE]">
                Notify staff member on Employee Portal
              </span>
            </label>

            <div className="flex flex-col gap-2 pt-4 border-t border-[#D5E2DE] dark:border-[#2A3B37]">
              <button
                type="submit"
                disabled={staffOptions.length === 0}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#19866E] hover:bg-[#136B58] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <ClipboardCheck className="w-4 h-4" />
                <span>Assign Task</span>
              </button>
              <button
                type="button"
                onClick={onBack}
                className="w-full inline-flex items-center justify-center px-4 py-2 rounded-lg border border-[#D5E2DE] dark:border-[#2A3B37] text-[#17211F] dark:text-[#E6F4F0] text-xs font-semibold hover:bg-[#E6F4F0] dark:hover:bg-[#1C2624] transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </section>
        </div>
      </form>
    </div>
  );
};
