import React, { useEffect, useMemo, useState } from 'react';
import {
  LifeBuoy,
  Plus,
  Search,
  Eye,
  Trash2,
  X,
  CheckCircle2,
  AlertCircle,
  Clock,
  Send,
  KeyRound,
  Laptop,
  AppWindow,
  Wifi,
  Ticket,
} from 'lucide-react';
import { User } from '../types';
import { UserSideMenuPermission } from '../utils/menuPermissions';
import {
  ItSupportRequestType,
  ItSupportStatus,
  ItSupportTicket,
  RequestPriority,
} from '../types/requests';
import {
  subscribeItSupportTickets,
  createItSupportTicket,
  updateItSupportTicket,
  deleteItSupportTicket,
  generateItSupportRef,
} from '../services/requestService';

interface ItSupportViewProps {
  currentUser: User;
  permissions: UserSideMenuPermission;
  initialCreateType?: ItSupportRequestType | null;
  initialCreateQuery?: string;
  initialCreateNonce?: number;
  onInitialCreateHandled?: () => void;
}

const STATUS_OPTIONS: ItSupportStatus[] = ['Open', 'In Progress', 'Resolved', 'Closed'];
const CATEGORY_FILTERS = ['All', 'Account', 'Hardware', 'Software', 'Network', 'General IT'] as const;
type CategoryFilter = (typeof CATEGORY_FILTERS)[number];

const REQUEST_TYPE_TABS: Array<{
  key: ItSupportRequestType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'ticket', label: 'General Ticket', icon: Ticket },
  { key: 'reset', label: 'Password Reset', icon: KeyRound },
  { key: 'hardware', label: 'Laptop / Phone', icon: Laptop },
  { key: 'software', label: 'App Access', icon: AppWindow },
  { key: 'network', label: 'Wi-Fi / Network', icon: Wifi },
];

function getStatusBadgeClass(status: ItSupportStatus): string {
  switch (status) {
    case 'Resolved':
      return 'bg-[#E6F4F0] text-[#0E4D40] border-[#B8D8C6]';
    case 'In Progress':
      return 'bg-sky-50 text-sky-800 border-sky-200';
    case 'Open':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'Closed':
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

function getPriorityBadgeClass(priority: RequestPriority): string {
  switch (priority) {
    case 'Urgent':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    case 'High':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'Normal':
      return 'bg-[#E6F4F0] text-[#0E4D40] border-[#D5E2DE]';
    case 'Low':
    default:
      return 'bg-slate-50 text-slate-600 border-slate-200';
  }
}

function isSameMonth(dateStr: string): boolean {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return false;
  const now = new Date();
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
}

function matchesCategoryFilter(row: ItSupportTicket, filter: CategoryFilter): boolean {
  if (filter === 'All') return true;
  if (filter === 'Account') return row.requestType === 'reset' || row.category.toLowerCase().includes('account');
  if (filter === 'Hardware') return row.requestType === 'hardware' || row.category.toLowerCase().includes('hardware');
  if (filter === 'Software') return row.requestType === 'software' || row.category.toLowerCase().includes('software');
  if (filter === 'Network') return row.requestType === 'network' || row.category.toLowerCase().includes('network');
  return row.requestType === 'ticket';
}

export const ItSupportView: React.FC<ItSupportViewProps> = ({
  currentUser,
  permissions,
  initialCreateType,
  initialCreateQuery,
  initialCreateNonce,
  onInitialCreateHandled,
}) => {
  const [tickets, setTickets] = useState<ItSupportTicket[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [filterTab, setFilterTab] = useState<CategoryFilter>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Create modal state
  const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false);
  const [requestType, setRequestType] = useState<ItSupportRequestType>('ticket');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  // View & Delete modals
  const [viewTicket, setViewTicket] = useState<ItSupportTicket | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ItSupportTicket | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  // General IT Ticket form state
  const [ticketIssueType, setTicketIssueType] = useState('');
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketDescription, setTicketDescription] = useState('');
  const [ticketUrgency, setTicketUrgency] = useState<'Low' | 'Normal' | 'Urgent'>('Normal');
  const [ticketFileName, setTicketFileName] = useState('');

  // Reset password form state
  const [resetEmpId, setResetEmpId] = useState(currentUser.staffId || '');
  const [resetAccount, setResetAccount] = useState('');
  const [resetReason, setResetReason] = useState<'Forgot it' | 'Expired' | 'Locked out'>('Forgot it');

  // Hardware issue form state
  const [hwDevice, setHwDevice] = useState<'Laptop' | 'Phone' | 'Tablet'>('Laptop');
  const [hwModel, setHwModel] = useState('');
  const [hwAssetTag, setHwAssetTag] = useState('');
  const [hwDescription, setHwDescription] = useState('');

  // Software access form state
  const [swApp, setSwApp] = useState('');
  const [swAccess, setSwAccess] = useState<'View' | 'Edit' | 'Admin'>('View');
  const [swManager, setSwManager] = useState('');
  const [swReason, setSwReason] = useState('');

  // Network issue form state
  const [netLocation, setNetLocation] = useState('');
  const [netConn, setNetConn] = useState<'Wi-Fi' | 'Cable' | 'VPN'>('Wi-Fi');
  const [netServices, setNetServices] = useState('');
  const [netScope, setNetScope] = useState<'Just me' | 'My team' | 'Everyone'>('Just me');

  const canCreate = permissions.entry || currentUser.role === 'Admin';
  const canEdit = permissions.edit || currentUser.role === 'Admin';
  const canDelete = permissions.delete || currentUser.role === 'Admin';

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3500);
  };

  useEffect(() => {
    setIsLoading(true);
    setSyncError(null);
    const unsubscribe = subscribeItSupportTickets(
      (rows) => {
        setTickets(rows);
        setIsLoading(false);
      },
      (msg) => {
        setSyncError(msg);
        setIsLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!initialCreateType || !initialCreateNonce) return;
    setFormError(null);
    setRequestType(initialCreateType);
    setResetEmpId(currentUser.staffId || '');
    if (initialCreateQuery && initialCreateQuery.trim()) {
      const q = initialCreateQuery.trim();
      if (initialCreateType === 'ticket') setTicketSubject(q);
      else if (initialCreateType === 'hardware') setHwDescription(q);
      else if (initialCreateType === 'software') setSwApp(q);
      else if (initialCreateType === 'network') setNetServices(q);
    }
    setIsCreateOpen(true);
    if (onInitialCreateHandled) onInitialCreateHandled();
  }, [initialCreateType, initialCreateQuery, initialCreateNonce, currentUser.staffId, onInitialCreateHandled]);

  const kpiCards = useMemo(() => {
    const openCount = tickets.filter((t) => t.status === 'Open').length;
    const inProgressCount = tickets.filter((t) => t.status === 'In Progress').length;
    const resolvedMonth = tickets.filter(
      (t) => (t.status === 'Resolved' || t.status === 'Closed') && isSameMonth(t.updatedAt || t.createdAt)
    ).length;
    const urgentHigh = tickets.filter(
      (t) => (t.priority === 'Urgent' || t.priority === 'High') && t.status !== 'Closed' && t.status !== 'Resolved'
    ).length;
    return [
      { label: 'Open Tickets', value: String(openCount), helper: 'Awaiting review' },
      { label: 'In Progress', value: String(inProgressCount), helper: 'Being worked on' },
      { label: 'Resolved (Month)', value: String(resolvedMonth), helper: 'Completed this month' },
      { label: 'Urgent / High', value: String(urgentHigh), helper: 'Active priority' },
    ];
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tickets.filter((t) => {
      if (!matchesCategoryFilter(t, filterTab)) return false;
      if (!q) return true;
      return (
        t.ticketRef.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.summary.toLowerCase().includes(q) ||
        t.requester.toLowerCase().includes(q) ||
        t.priority.toLowerCase().includes(q) ||
        t.status.toLowerCase().includes(q)
      );
    });
  }, [tickets, filterTab, searchQuery]);

  const openCreateModal = () => {
    setFormError(null);
    setRequestType('ticket');
    setResetEmpId(currentUser.staffId || '');
    setIsCreateOpen(true);
  };

  const resetAllForms = () => {
    setTicketIssueType('');
    setTicketSubject('');
    setTicketDescription('');
    setTicketUrgency('Normal');
    setTicketFileName('');
    setResetAccount('');
    setResetReason('Forgot it');
    setHwDevice('Laptop');
    setHwModel('');
    setHwAssetTag('');
    setHwDescription('');
    setSwApp('');
    setSwAccess('View');
    setSwManager('');
    setSwReason('');
    setNetLocation('');
    setNetConn('Wi-Fi');
    setNetServices('');
    setNetScope('Just me');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    let prefix = 'TKT';
    let category = '';
    let summary = '';
    let priority: RequestPriority = 'Normal';
    let details: Record<string, string> = {};

    if (requestType === 'ticket') {
      if (!ticketIssueType || !ticketSubject.trim() || !ticketDescription.trim()) {
        setFormError('Issue type, subject, and description are required.');
        return;
      }
      prefix = 'TKT';
      category = ticketIssueType;
      summary = ticketSubject.trim();
      priority = ticketUrgency;
      details = {
        issueType: ticketIssueType,
        urgency: ticketUrgency,
        description: ticketDescription.trim(),
        ...(ticketFileName ? { attachment: ticketFileName } : {}),
      };
    } else if (requestType === 'reset') {
      if (!resetEmpId.trim() || !resetAccount.trim()) {
        setFormError('Employee ID and account name are required.');
        return;
      }
      prefix = 'ACC';
      category = 'Account & Password';
      summary = `${resetAccount.trim()} (${resetEmpId.trim().toUpperCase()})`;
      priority = resetReason === 'Locked out' ? 'High' : 'Normal';
      details = {
        employeeId: resetEmpId.trim().toUpperCase(),
        account: resetAccount.trim(),
        reason: resetReason,
      };
    } else if (requestType === 'hardware') {
      if (!hwModel.trim() || !hwAssetTag.trim() || !hwDescription.trim()) {
        setFormError('Make & model, asset tag, and issue description are required.');
        return;
      }
      prefix = 'HW';
      category = `Hardware · ${hwDevice}`;
      summary = `${hwModel.trim()} (${hwAssetTag.trim()})`;
      priority = 'Normal';
      details = {
        deviceType: hwDevice,
        model: hwModel.trim(),
        assetTag: hwAssetTag.trim(),
        description: hwDescription.trim(),
      };
    } else if (requestType === 'software') {
      if (!swApp.trim() || !swManager.trim() || !swReason.trim()) {
        setFormError('App name, manager, and business reason are required.');
        return;
      }
      prefix = 'SW';
      category = 'Software & App Access';
      summary = `${swApp.trim()} — ${swAccess} access`;
      priority = swAccess === 'Admin' ? 'High' : 'Normal';
      details = {
        app: swApp.trim(),
        accessLevel: swAccess,
        manager: swManager.trim(),
        reason: swReason.trim(),
      };
    } else {
      if (!netLocation.trim() || !netServices.trim()) {
        setFormError('Location and affected services are required.');
        return;
      }
      prefix = 'NET';
      category = 'Network & Wi-Fi';
      summary = `${netConn} at ${netLocation.trim()}`;
      priority = netScope === 'Everyone' ? 'Urgent' : netScope === 'My team' ? 'High' : 'Normal';
      details = {
        location: netLocation.trim(),
        connection: netConn,
        affectedServices: netServices.trim(),
        scope: netScope,
      };
    }

    try {
      setIsSaving(true);
      const ref = generateItSupportRef(
        prefix,
        tickets.map((t) => t.ticketRef)
      );
      const nowIso = new Date().toISOString();
      await createItSupportTicket({
        id: `${ref.toLowerCase()}-${Date.now()}`,
        ticketRef: ref,
        requestType,
        category,
        summary,
        requester: currentUser.name || 'Employee',
        requesterId: currentUser.id,
        department: currentUser.department || '',
        priority,
        status: 'Open',
        details,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
      resetAllForms();
      setIsCreateOpen(false);
      showToast('success', `IT request ${ref} submitted.`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to submit request.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleStatusChange = async (id: string, status: ItSupportStatus) => {
    try {
      await updateItSupportTicket(id, { status });
      showToast('success', `Ticket status updated to ${status}.`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to update status.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setIsDeleting(true);
      await deleteItSupportTicket(deleteTarget.id);
      showToast('success', `${deleteTarget.ticketRef} deleted.`);
      setDeleteTarget(null);
      if (viewTicket?.id === deleteTarget.id) setViewTicket(null);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to delete ticket.');
    } finally {
      setIsDeleting(false);
    }
  };

  const renderSegmentedOption = <T extends string>(
    options: T[],
    selected: T,
    onSelect: (val: T) => void
  ) => (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => {
        const active = selected === opt;
        return (
          <button
            key={opt}
            type="button"
            aria-pressed={active}
            onClick={() => onSelect(opt)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
              active
                ? 'bg-[#0E4D40] text-white border-[#0E4D40]'
                : 'bg-white text-[#17211F] border-[#D5E2DE] hover:bg-[#E6F4F0]'
            }`}
          >
            {opt}
          </button>
        );
      })}
    </div>
  );

  const inputCls =
    'w-full px-3 py-2 text-sm rounded-lg border border-[#D5E2DE] bg-white text-[#17211F] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0E4D40]/20 focus:border-[#0E4D40]';

  return (
    <div className="space-y-5 max-w-[1440px] mx-auto">
      {/* Inline Toast */}
      {toast && (
        <div
          className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-sm font-medium ${
            toast.type === 'success'
              ? 'bg-[#E6F4F0] border-[#B8D8C6] text-[#0E4D40]'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="p-0.5 rounded hover:bg-black/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Sync error banner */}
      {syncError && (
        <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl border border-amber-200 bg-amber-50 text-amber-900 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>Unable to sync IT support tickets right now: {syncError}</span>
        </div>
      )}

      {/* Header card */}
      <div className="bg-white rounded-2xl border border-[#D5E2DE]/80 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-2xs">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#E6F4F0] border border-[#D5E2DE] flex items-center justify-center shrink-0">
            <LifeBuoy className="w-5 h-5 text-[#0E4D40]" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#17211F] tracking-tight">IT Support</h1>
            <p className="text-sm text-[#4D5C58] mt-0.5">
              Track and manage password resets, hardware issues, app access, Wi-Fi tickets, and general IT requests.
            </p>
          </div>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0E4D40] hover:bg-[#0B3E33] text-white text-sm font-semibold transition-colors cursor-pointer shrink-0 shadow-2xs"
          >
            <Plus className="w-4 h-4" />
            <span>Raise a Ticket</span>
          </button>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((card) => (
          <div
            key={card.label}
            className="bg-white rounded-2xl border border-[#D5E2DE]/80 p-4 shadow-2xs flex flex-col justify-between"
          >
            <span className="text-xs font-semibold text-[#4D5C58] uppercase tracking-wider">
              {card.label}
            </span>
            <div className="mt-2.5 flex items-baseline justify-between gap-2">
              <span className="text-2xl font-bold text-[#17211F] tabular-nums">{card.value}</span>
              <span className="text-xs text-slate-500">{card.helper}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-2xl border border-[#D5E2DE]/80 shadow-2xs overflow-hidden">
        {/* Filter Bar & Search */}
        <div className="p-4 border-b border-[#D5E2DE]/70 flex flex-col md:flex-row md:items-center md:justify-between gap-3 bg-[#F4F6F5]">
          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORY_FILTERS.map((tab) => {
              const active = filterTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilterTab(tab)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer border ${
                    active
                      ? 'bg-[#0E4D40] text-white border-[#0E4D40]'
                      : 'bg-white text-[#4D5C58] border-[#D5E2DE] hover:bg-[#E6F4F0]'
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search IT support tickets..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[#D5E2DE] bg-white text-[#17211F] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0E4D40]/20 focus:border-[#0E4D40]"
            />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="p-12 text-center text-sm text-[#4D5C58]">Loading tickets...</div>
          ) : filteredTickets.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <div className="w-12 h-12 mx-auto rounded-xl bg-[#E6F4F0] border border-[#D5E2DE] flex items-center justify-center">
                <LifeBuoy className="w-6 h-6 text-[#0E4D40]" />
              </div>
              <div className="text-base font-semibold text-[#17211F]">No requests found</div>
              <p className="text-sm text-[#4D5C58] max-w-md mx-auto">
                {searchQuery || filterTab !== 'All'
                  ? 'Try adjusting your search or filter selection.'
                  : 'No IT support requests have been submitted yet.'}
              </p>
              {canCreate && !searchQuery && filterTab === 'All' && (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0E4D40] hover:bg-[#0B3E33] text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Raise a Ticket</span>
                </button>
              )}
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#E6F4F0] border-b border-[#D5E2DE] text-[11px] font-bold text-[#4D5C58] uppercase tracking-wider">
                  <th className="py-3 px-4">Reference</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Summary</th>
                  <th className="py-3 px-4">Requester</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredTickets.map((row) => (
                  <tr key={row.id} className="hover:bg-[#F4F6F5] transition-colors">
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-[#0E4D40] tabular-nums whitespace-nowrap">
                      {row.ticketRef}
                    </td>
                    <td className="py-3 px-4 text-[#4D5C58] whitespace-nowrap">{row.category}</td>
                    <td className="py-3 px-4 font-medium text-[#17211F] max-w-xs truncate">
                      {row.summary}
                    </td>
                    <td className="py-3 px-4 text-[#17211F] whitespace-nowrap">{row.requester}</td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block text-xs font-semibold px-2 py-0.5 rounded-md border ${getPriorityBadgeClass(
                          row.priority
                        )}`}
                      >
                        {row.priority}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#4D5C58] tabular-nums whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                          {new Date(row.createdAt).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {canEdit ? (
                        <select
                          value={row.status}
                          onChange={(e) =>
                            handleStatusChange(row.id, e.target.value as ItSupportStatus)
                          }
                          className={`text-xs font-semibold px-2.5 py-1 rounded-md border cursor-pointer focus:outline-none ${getStatusBadgeClass(
                            row.status
                          )}`}
                        >
                          {STATUS_OPTIONS.map((s) => (
                            <option key={s} value={s} className="bg-white text-slate-900">
                              {s}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span
                          className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-md border ${getStatusBadgeClass(
                            row.status
                          )}`}
                        >
                          {row.status}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setViewTicket(row)}
                          title="View details"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-[#0E4D40] hover:bg-[#E6F4F0] cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(row)}
                            title="Delete ticket"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Create IT Support Request Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-[#D5E2DE] shadow-xl w-full max-w-2xl overflow-hidden my-auto">
            <div className="px-5 py-4 border-b border-[#D5E2DE]/70 bg-[#E6F4F0] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <LifeBuoy className="w-5 h-5 text-[#0E4D40]" />
                <h2 className="text-base font-bold text-[#17211F]">New IT Support Request</h2>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="p-1 rounded-lg hover:bg-black/5 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {/* Request Type Selector */}
              <div>
                <label className="block text-xs font-semibold text-[#4D5C58] mb-2">
                  Request Type
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {REQUEST_TYPE_TABS.map((tab) => {
                    const Icon = tab.icon;
                    const active = requestType === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => {
                          setRequestType(tab.key);
                          setFormError(null);
                        }}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#0E4D40] text-white border-[#0E4D40]'
                            : 'bg-white text-[#4D5C58] border-[#D5E2DE] hover:bg-[#E6F4F0]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {formError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {requestType === 'ticket' && (
                <div className="space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                        Issue Type *
                      </label>
                      <select
                        required
                        value={ticketIssueType}
                        onChange={(e) => setTicketIssueType(e.target.value)}
                        className={inputCls}
                      >
                        <option value="">Choose the closest issue</option>
                        <option>Account &amp; Password</option>
                        <option>Hardware &amp; Device</option>
                        <option>Software &amp; App Access</option>
                        <option>Network &amp; Wi-Fi</option>
                        <option>Other IT Issue</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                        Subject *
                      </label>
                      <input
                        type="text"
                        required
                        value={ticketSubject}
                        onChange={(e) => setTicketSubject(e.target.value)}
                        placeholder="Short summary of the problem"
                        className={inputCls}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                      Description *
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={ticketDescription}
                      onChange={(e) => setTicketDescription(e.target.value)}
                      placeholder="What happened, and what did you expect?"
                      className={inputCls}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start">
                    <div>
                      <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                        Urgency
                      </label>
                      {renderSegmentedOption(['Low', 'Normal', 'Urgent'], ticketUrgency, setTicketUrgency)}
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                        Screenshot (Optional)
                      </label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => setTicketFileName(e.target.files?.[0]?.name || '')}
                        className="w-full rounded-lg border border-[#D5E2DE] bg-white px-2.5 py-1.5 text-xs text-[#4D5C58] file:mr-2 file:rounded file:border-0 file:bg-[#E6F4F0] file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-[#0E4D40]"
                      />
                    </div>
                  </div>
                </div>
              )}

              {requestType === 'reset' && (
                <div className="space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                        Employee ID *
                      </label>
                      <input
                        type="text"
                        required
                        value={resetEmpId}
                        onChange={(e) => setResetEmpId(e.target.value)}
                        placeholder="Found on your badge"
                        className={`${inputCls} font-mono`}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                        Account *
                      </label>
                      <input
                        type="text"
                        required
                        value={resetAccount}
                        onChange={(e) => setResetAccount(e.target.value)}
                        placeholder="Work email, VPN or ERP"
                        className={inputCls}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                      Reason
                    </label>
                    {renderSegmentedOption(['Forgot it', 'Expired', 'Locked out'], resetReason, setResetReason)}
                  </div>
                  <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                    Never enter your password in this form. IT will never ask for it.
                  </p>
                </div>
              )}

              {requestType === 'hardware' && (
                <div className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                      Device Type
                    </label>
                    {renderSegmentedOption(['Laptop', 'Phone', 'Tablet'], hwDevice, setHwDevice)}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                        Make and Model *
                      </label>
                      <input
                        type="text"
                        required
                        value={hwModel}
                        onChange={(e) => setHwModel(e.target.value)}
                        placeholder="e.g., 14-inch Laptop"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                        Asset Tag *
                      </label>
                      <input
                        type="text"
                        required
                        value={hwAssetTag}
                        onChange={(e) => setHwAssetTag(e.target.value)}
                        placeholder="Sticker on back"
                        className={`${inputCls} font-mono`}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                      What&apos;s Happening *
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={hwDescription}
                      onChange={(e) => setHwDescription(e.target.value)}
                      placeholder="Describe the issue and when it started..."
                      className={inputCls}
                    />
                  </div>
                </div>
              )}

              {requestType === 'software' && (
                <div className="space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                        App or Tool *
                      </label>
                      <input
                        type="text"
                        required
                        value={swApp}
                        onChange={(e) => setSwApp(e.target.value)}
                        placeholder="e.g., Analytics or design software"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                        Manager *
                      </label>
                      <input
                        type="text"
                        required
                        value={swManager}
                        onChange={(e) => setSwManager(e.target.value)}
                        placeholder="Approver name or email"
                        className={inputCls}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                      Access Level
                    </label>
                    {renderSegmentedOption(['View', 'Edit', 'Admin'], swAccess, setSwAccess)}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                      Business Reason *
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={swReason}
                      onChange={(e) => setSwReason(e.target.value)}
                      placeholder="Why you need access for your work..."
                      className={inputCls}
                    />
                  </div>
                </div>
              )}

              {requestType === 'network' && (
                <div className="space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                        Location *
                      </label>
                      <input
                        type="text"
                        required
                        value={netLocation}
                        onChange={(e) => setNetLocation(e.target.value)}
                        placeholder="Office, floor or desk"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                        Affected Services *
                      </label>
                      <input
                        type="text"
                        required
                        value={netServices}
                        onChange={(e) => setNetServices(e.target.value)}
                        placeholder="Internet, shared drives, printers"
                        className={inputCls}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                        Connection
                      </label>
                      {renderSegmentedOption(['Wi-Fi', 'Cable', 'VPN'], netConn, setNetConn)}
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                        Who Else Is Affected
                      </label>
                      {renderSegmentedOption(['Just me', 'My team', 'Everyone'], netScope, setNetScope)}
                    </div>
                  </div>
                </div>
              )}

              <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#D5E2DE] text-sm font-semibold text-[#4D5C58] hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#0E4D40] hover:bg-[#0B3E33] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
                >
                  <span>{isSaving ? 'Submitting...' : 'Submit Request'}</span>
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Ticket Detail Modal */}
      {viewTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4">
          <div className="bg-white rounded-2xl border border-[#D5E2DE] shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-[#D5E2DE]/70 bg-[#E6F4F0] flex items-center justify-between">
              <div>
                <span className="font-mono text-xs font-bold text-[#0E4D40]">
                  {viewTicket.ticketRef}
                </span>
                <h3 className="text-base font-bold text-[#17211F]">{viewTicket.category}</h3>
              </div>
              <button
                type="button"
                onClick={() => setViewTicket(null)}
                className="p-1 rounded-lg hover:bg-black/5 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-sm">
              <div>
                <div className="text-xs font-semibold text-[#4D5C58] uppercase">Summary</div>
                <div className="font-semibold text-[#17211F] mt-0.5">{viewTicket.summary}</div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-500 block">Requester</span>
                  <span className="font-semibold text-[#17211F]">{viewTicket.requester}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Priority / Status</span>
                  <span className="font-semibold text-[#17211F]">
                    {viewTicket.priority} · {viewTicket.status}
                  </span>
                </div>
              </div>
              <div className="bg-[#F4F6F5] rounded-xl border border-[#D5E2DE]/70 p-4 space-y-2">
                {Object.entries(viewTicket.details || {}).map(([key, val]) => (
                  <div key={key} className="text-xs">
                    <span className="font-semibold text-[#4D5C58] capitalize">
                      {key.replace(/([A-Z])/g, ' $1')}:
                    </span>{' '}
                    <span className="text-[#17211F]">{val}</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setViewTicket(null)}
                  className="px-4 py-2 rounded-lg bg-[#0E4D40] text-white text-xs font-semibold hover:bg-[#0B3E34] cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4">
          <div className="bg-white rounded-2xl border border-[#D5E2DE] shadow-xl w-full max-w-sm p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5 text-rose-600" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#17211F]">
                  Delete {deleteTarget.ticketRef}?
                </h3>
                <p className="text-sm text-[#4D5C58] mt-1">
                  This will permanently remove{' '}
                  <span className="font-semibold">{deleteTarget.summary}</span>.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-lg border border-[#D5E2DE] text-sm font-semibold text-[#4D5C58] hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
              >
                {isDeleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
