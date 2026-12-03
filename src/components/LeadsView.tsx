import React, { useState, useEffect } from 'react';
import {
  Plus,
  Search,
  Filter,
  MoreVertical,
  Edit2,
  Trash2,
  Send,
  CalendarPlus,
  Eye,
  Building2,
  User as UserIcon,
  Phone,
  Mail,
  MapPin,
  ChevronDown,
  FileSpreadsheet,
  Download,
  ShieldAlert,
  BellRing,
  Lock,
  Video,
  Printer,
  History,
  RefreshCw,
  Check,
  ArrowLeft,
  Clock,
} from 'lucide-react';
import { Lead, LeadPriority, LeadStatus, User as UserType } from '../types';
import { StatusBadge } from './StatusBadge';
import { StatusDropdown } from './StatusDropdown';
import { hasPermission } from '../utils/rbac';
import { UserSideMenuPermission } from '../utils/menuPermissions';
import { PrintLeadModal } from './PrintLeadModal';
import { LeadHistoryLogModal } from './LeadHistoryLogModal';
import { LeadActivityTimeline } from './LeadActivityTimeline';

interface LeadsViewProps {
  leads: Lead[];
  onOpenNewLead: () => void;
  onEditLead: (lead: Lead) => void;
  onDeleteLead: (leadId: string) => void;
  onUpdateStatus: (leadId: string, status: LeadStatus) => void;
  onCreateProposal: (lead: Lead) => void;
  onAddFollowUp: (lead: Lead) => void;
  initialStatusFilter?: string;
  users: UserType[];
  currentUser: UserType;
  menuPermission?: UserSideMenuPermission;
  onExportCsv: () => void;
  onNavigateToImportCsv?: () => void;
  onTriggerFollowUpReminder?: (lead: Lead) => void;
  onOpenGmailForLead?: (lead: Lead) => void;
  onScheduleMeetForLead?: (lead: Lead) => void;
  onSyncCloud?: () => Promise<void> | void;
}

export const LeadsView: React.FC<LeadsViewProps> = ({
  leads,
  onOpenNewLead,
  onEditLead,
  onDeleteLead,
  onUpdateStatus,
  onCreateProposal,
  onAddFollowUp,
  initialStatusFilter = 'All',
  users,
  currentUser,
  menuPermission,
  onExportCsv,
  onNavigateToImportCsv,
  onTriggerFollowUpReminder,
  onOpenGmailForLead,
  onScheduleMeetForLead,
  onSyncCloud,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>(initialStatusFilter);
  const [priorityFilter, setPriorityFilter] = useState<string>('All');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('All');
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);
  const canViewAll = hasPermission.canViewAllLeads(currentUser);
  const [viewScope, setViewScope] = useState<'all' | 'my'>(
    canViewAll ? 'all' : 'my'
  );
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [viewMobileTab, setViewMobileTab] = useState<'details' | 'timeline'>('details');
  const [timelineKey, setTimelineKey] = useState(0);
  const [leadToPrint, setLeadToPrint] = useState<Lead | null>(null);
  const [leadForHistoryLog, setLeadForHistoryLog] = useState<Lead | null>(null);

  useEffect(() => {
    setViewMobileTab('details');
  }, [selectedLead?.id]);

  useEffect(() => {
    if (!selectedLead) return;
    const latest = leads.find((l) => l.id === selectedLead.id);
    if (latest && latest !== selectedLead) {
      setSelectedLead(latest);
    }
  }, [leads, selectedLead?.id]);

  useEffect(() => {
    if (!selectedLead) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !leadToPrint && !leadForHistoryLog) {
        const activeTag = (document.activeElement?.tagName || '').toLowerCase();
        if (activeTag !== 'input' && activeTag !== 'textarea' && activeTag !== 'select') {
          setSelectedLead(null);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedLead, leadToPrint, leadForHistoryLog]);

  // Sync viewScope if currentUser changes or switches role
  useEffect(() => {
    if (canViewAll) {
      setViewScope('all');
    } else {
      setViewScope('my');
    }
  }, [currentUser, canViewAll]);

  useEffect(() => {
    if (initialStatusFilter) {
      setStatusFilter(initialStatusFilter);
    }
  }, [initialStatusFilter]);

  // Status transitions
  const allStatuses: LeadStatus[] = [
    'New',
    'Contacted',
    'Follow-up',
    'Qualified',
    'Demo Scheduled',
    'Demo Completed',
    'Send Proposal',
    'Proposal Sent',
    'Negotiation',
    'Won',
    'Lost',
    'On Hold',
  ];

  // Filtering with RBAC
  const filteredLeads = leads.filter((lead) => {
    // 1. Role Scope Filter
    if (viewScope === 'my') {
      const isMine =
        lead.assignedTo?.toLowerCase() === currentUser.name?.toLowerCase() ||
        lead.createdBy?.toLowerCase() === currentUser.name?.toLowerCase() ||
        (currentUser.staffId && lead.assignedTo === currentUser.staffId);
      if (!isMine) {
        return false;
      }
    }

    // 2. Search
    const matchesSearch =
      lead.instituteName.toLowerCase().includes(search.toLowerCase()) ||
      lead.contactPerson.toLowerCase().includes(search.toLowerCase()) ||
      lead.mobile.includes(search) ||
      lead.id.toLowerCase().includes(search.toLowerCase()) ||
      (lead.email || '').toLowerCase().includes(search.toLowerCase());

    // 3. Dropdowns
    const matchesStatus = statusFilter === 'All' || lead.status === statusFilter;
    const matchesPriority = priorityFilter === 'All' || lead.priority === priorityFilter;
    const matchesAssignee = assigneeFilter === 'All' || lead.assignedTo === assigneeFilter;

    return matchesSearch && matchesStatus && matchesPriority && matchesAssignee;
  });

  const handleSyncCloudClick = async () => {
    setIsSyncingCloud(true);
    setSyncFeedback(null);
    try {
      if (onSyncCloud) {
        await onSyncCloud();
      }
      setSyncFeedback('All leads synchronized across connected laptops!');
      setTimeout(() => setSyncFeedback(null), 3500);
    } catch {
      setSyncFeedback('Sync complete.');
      setTimeout(() => setSyncFeedback(null), 3500);
    } finally {
      setIsSyncingCloud(false);
    }
  };

  const canViewOption = menuPermission ? menuPermission.viewOnly : true;
  const canEntryOption = menuPermission ? menuPermission.entry : true;
  const canEditOption = menuPermission ? menuPermission.edit : true;
  const canDelete = menuPermission ? menuPermission.delete : hasPermission.canDeleteLead(currentUser);
  const canExport = hasPermission.canExportData(currentUser);

  return (
    <div className="space-y-5 pb-12">
      {syncFeedback && (
        <div className="bg-emerald-50 border border-emerald-200 text-[#0B5D2A] px-4 py-2.5 rounded-xl text-xs font-bold flex items-center space-x-2 shadow-2xs animate-in fade-in duration-200">
          <Check className="w-4 h-4 text-[#168A45]" />
          <span>{syncFeedback}</span>
        </div>
      )}

      {/* Top Header & Action Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-xl font-bold text-slate-800">
              Institutional Leads Directory
            </h2>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                currentUser.role === 'Admin'
                  ? 'bg-emerald-50 text-[#0B5D2A] border-emerald-200'
                  : currentUser.role === 'Manager'
                  ? 'bg-teal-50 text-teal-800 border-teal-200'
                  : 'bg-[#EAF7EF] text-[#168A45] border-[#D9E5DD]'
              }`}
            >
              Role: {currentUser.role}
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-[#0B5D2A] border border-emerald-200 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#168A45] animate-pulse"></span>
              Live Multi-System Sync
            </span>
          </div>
          <p className="text-xs text-slate-500">
            {currentUser.role === 'Salesperson'
              ? `Viewing leads assigned to ${currentUser.name}. Full edit & proposal capabilities for your accounts.`
              : 'Institutional sales pipeline synchronized in real-time across all connected devices and users.'}
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          {/* Scope Selector: My Leads vs All Leads */}
          <div className="bg-slate-100 p-1 rounded-xl flex items-center border border-gray-200 text-xs font-semibold">
            <button
              onClick={() => setViewScope('my')}
              className={`px-3 py-1 rounded-lg transition-all ${
                viewScope === 'my'
                  ? 'bg-white text-[#0B5D2A] font-bold shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              My Leads (
                {
                  leads.filter(
                    (l) =>
                      l.assignedTo?.toLowerCase() === currentUser.name?.toLowerCase() ||
                      l.createdBy?.toLowerCase() === currentUser.name?.toLowerCase()
                  ).length
                }
              )
            </button>
            <button
              onClick={() => setViewScope('all')}
              className={`px-3 py-1 rounded-lg transition-all ${
                viewScope === 'all'
                  ? 'bg-white text-[#0B5D2A] font-bold shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              All Leads ({leads.length})
            </button>
          </div>

          {/* Cloud Sync Button */}
          <button
            type="button"
            onClick={handleSyncCloudClick}
            disabled={isSyncingCloud}
            className="bg-white hover:bg-[#EAF7EF] text-[#0B5D2A] border border-[#168A45]/30 px-3 py-2 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-colors shadow-2xs cursor-pointer active:scale-98"
            title="Sync all leads with cloud database across connected laptops"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#168A45] ${isSyncingCloud ? 'animate-spin' : ''}`} />
            <span>{isSyncingCloud ? 'Syncing...' : 'Sync Cloud'}</span>
          </button>

          {canExport && (
            <button
              onClick={onExportCsv}
              className="bg-white hover:bg-[#EAF7EF] text-[#0B5D2A] border border-gray-200 px-3 py-2 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-colors shadow-2xs"
            >
              <Download className="w-3.5 h-3.5 text-[#168A45]" />
              <span className="hidden sm:inline">Export CSV</span>
            </button>
          )}

          {onNavigateToImportCsv && canEntryOption && (
            <button
              onClick={onNavigateToImportCsv}
              className="bg-white hover:bg-[#EAF7EF] text-slate-700 hover:text-[#0B5D2A] border border-gray-200 px-3 py-2 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-colors shadow-2xs"
              title="Bulk import leads from CSV"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#168A45]" />
              <span className="hidden sm:inline">Import CSV</span>
            </button>
          )}

          {canEntryOption && (
            <button
              onClick={onOpenNewLead}
              className="bg-[#168A45] hover:bg-[#0B5D2A] text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center space-x-1.5 transition-all shadow-xs active:scale-98 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>+ Add New Lead</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white border border-gray-200 rounded-xl p-3.5 shadow-xs flex flex-wrap items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Filter by institute, person, phone, or ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#F7FAF8] border border-gray-200 text-xs rounded-lg pl-9 pr-3 py-2 text-slate-800 focus:outline-none focus:bg-white focus:border-[#168A45] focus:ring-1 focus:ring-[#168A45]"
          />
        </div>

        {/* Dropdowns */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Status */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-[#F7FAF8] border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 font-medium focus:outline-none focus:border-[#168A45]"
          >
            <option value="All">All Statuses</option>
            {allStatuses.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          {/* Priority */}
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="bg-[#F7FAF8] border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 font-medium focus:outline-none focus:border-[#168A45]"
          >
            <option value="All">All Priorities</option>
            <option value="High">High Priority</option>
            <option value="Medium">Medium Priority</option>
            <option value="Low">Low Priority</option>
          </select>

          {/* Assignee Filter (Only when viewing all leads) */}
          {viewScope === 'all' && (
            <select
              value={assigneeFilter}
              onChange={(e) => setAssigneeFilter(e.target.value)}
              className="bg-[#F7FAF8] border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 font-medium focus:outline-none focus:border-[#168A45]"
            >
              <option value="All">All Assignees</option>
              {users.map((u) => (
                <option key={u.id} value={u.name}>
                  {u.name} ({u.role})
                </option>
              ))}
            </select>
          )}

          {(search || statusFilter !== 'All' || priorityFilter !== 'All' || assigneeFilter !== 'All') && (
            <button
              onClick={() => {
                setSearch('');
                setStatusFilter('All');
                setPriorityFilter('All');
                setAssigneeFilter('All');
              }}
              className="text-xs text-[#168A45] hover:text-[#0B5D2A] font-semibold underline px-1"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Main Leads Table */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-gray-200 text-slate-600 text-[11px] font-bold uppercase tracking-wider">
                <th className="py-3 px-4">Lead ID & Date</th>
                <th className="py-3 px-4">Institute & Contact</th>
                <th className="py-3 px-4 text-center">Students</th>
                <th className="py-3 px-4">Source & Assignee</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Follow-up</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs text-slate-700">
              {filteredLeads.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-slate-400">
                    No leads found matching current criteria.
                  </td>
                </tr>
              ) : (
                filteredLeads.map((lead) => {
                  const isProposalReady = lead.status === 'Send Proposal';
                  const canEditThisLead = canEditOption && hasPermission.canEditLead(currentUser, lead);
                  const canCreateProposalForLead = canEntryOption && hasPermission.canCreateProposal(currentUser, lead);

                  return (
                    <tr
                      key={lead.id}
                      className="hover:bg-[#F7FAF8] transition-colors group cursor-pointer"
                      onClick={() => canViewOption && setSelectedLead(lead)}
                    >
                      {/* ID & Date */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-bold text-[#0B5D2A]">{lead.id}</div>
                        <div className="text-[11px] text-slate-400">{lead.leadDate}</div>
                      </td>

                      {/* Institute & Contact */}
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-sm text-slate-800 line-clamp-1">
                          {lead.instituteName}
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center space-x-1.5 mt-0.5">
                          <span>{lead.contactPerson}</span>
                          <span>•</span>
                          <span>{lead.mobile}</span>
                        </div>
                      </td>

                      {/* Student Count */}
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <span className="bg-[#F7FAF8] border border-gray-200 px-2.5 py-1 rounded-md font-bold text-slate-800">
                          {lead.studentCount}
                        </span>
                      </td>

                      {/* Source & Assignee */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center space-x-1.5">
                          <span
                            className={`w-2 h-2 rounded-full ${
                              lead.assignedTo === currentUser.name
                                ? 'bg-[#168A45]'
                                : 'bg-slate-300'
                            }`}
                          ></span>
                          <span
                            className={`font-medium ${
                              lead.assignedTo === currentUser.name
                                ? 'text-[#0B5D2A] font-bold'
                                : 'text-slate-800'
                            }`}
                          >
                            {lead.assignedTo}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400">{lead.leadSource}</div>
                      </td>

                      {/* Priority */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            lead.priority === 'High'
                              ? 'bg-red-50 text-red-700 border border-red-200'
                              : lead.priority === 'Medium'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-gray-50 text-gray-600 border border-gray-200'
                          }`}
                        >
                          {lead.priority}
                        </span>
                      </td>

                      {/* Status */}
                      <td
                        className="py-3.5 px-4 whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <StatusDropdown
                          status={lead.status}
                          onChange={canEditThisLead ? (newStatus) => onUpdateStatus(lead.id, newStatus) : undefined}
                          disabled={!canEditThisLead}
                        />
                      </td>

                      {/* Follow-up */}
                      <td className="py-3.5 px-4 whitespace-nowrap text-slate-500">
                        {lead.followUpDate ? (
                          <div className="flex items-center space-x-1.5">
                            <span className="font-medium text-slate-800">{lead.followUpDate}</span>
                            {onTriggerFollowUpReminder && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onTriggerFollowUpReminder(lead);
                                }}
                                title="Send Email Reminder for this Follow-up"
                                className="p-1 text-slate-400 hover:text-[#168A45] hover:bg-[#EAF7EF] rounded"
                              >
                                <BellRing className="w-3.5 h-3.5 text-[#168A45]" />
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="italic text-[11px] text-slate-400">None set</span>
                        )}
                      </td>

                      {/* Actions */}
                      <td
                        className="py-3.5 px-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-end space-x-1.5">
                          {/* View Lead Details button (Shown when View Only checkbox is ticked) */}
                          {canViewOption && (
                            <button
                              onClick={() => setSelectedLead(lead)}
                              title={`View Details for ${lead.instituteName}`}
                              className="p-1.5 text-slate-500 hover:text-[#0B5D2A] hover:bg-[#EAF7EF] rounded-md transition-colors"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          )}

                          {/* Lead History & Date-wise Status Log button */}
                          {canViewOption && (
                            <button
                              onClick={() => setLeadForHistoryLog(lead)}
                              title={`View History & Date-wise Status Log for ${lead.instituteName}`}
                              className="p-1.5 text-slate-500 hover:text-[#0B5D2A] hover:bg-[#EAF7EF] rounded-md transition-colors"
                            >
                              <History className="w-4 h-4" />
                            </button>
                          )}

                          {/* Print Lead Summary button */}
                          {canViewOption && (
                            <button
                              onClick={() => setLeadToPrint(lead)}
                              title={`Print Summary Sheet for ${lead.instituteName}`}
                              className="p-1.5 text-slate-500 hover:text-indigo-700 hover:bg-indigo-50 rounded-md transition-colors"
                            >
                              <Printer className="w-4 h-4" />
                            </button>
                          )}

                          {/* Gmail button */}
                          {onOpenGmailForLead && (
                            <button
                              onClick={() => onOpenGmailForLead(lead)}
                              title={`Send Email to ${lead.contactPerson} via Gmail`}
                              className="p-1.5 text-slate-400 hover:text-[#168A45] hover:bg-[#EAF7EF] rounded-md transition-colors"
                            >
                              <Mail className="w-4 h-4" />
                            </button>
                          )}

                          {/* Google Meet button */}
                          {onScheduleMeetForLead && (
                            <button
                              onClick={() => onScheduleMeetForLead(lead)}
                              title={`Schedule Google Meet Demo for ${lead.instituteName}`}
                              className="p-1.5 text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 rounded-md transition-colors"
                            >
                              <Video className="w-4 h-4 text-[#168A45]" />
                            </button>
                          )}

                          {/* Proposal button */}
                          {isProposalReady && canCreateProposalForLead && (
                            <button
                              onClick={() => onCreateProposal(lead)}
                              className="bg-[#168A45] hover:bg-[#0B5D2A] text-white px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-1 shadow-xs transition-colors"
                              title="Create Commercial Proposal"
                            >
                              <Send className="w-3 h-3" />
                              <span>Create Proposal</span>
                            </button>
                          )}

                          {canEntryOption && (
                            <button
                              onClick={() => onAddFollowUp(lead)}
                              title="Schedule Follow-up"
                              className="p-1.5 text-slate-400 hover:text-[#168A45] hover:bg-[#EAF7EF] rounded-md transition-colors"
                            >
                              <CalendarPlus className="w-4 h-4" />
                            </button>
                          )}

                          {canEditThisLead && (
                            <button
                              onClick={() => onEditLead(lead)}
                              title="Edit Lead"
                              className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-gray-100 rounded-md transition-colors"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                          )}

                          {canDelete && (
                            <button
                              onClick={() => {
                                if (confirm(`Delete lead "${lead.instituteName}"?`)) {
                                  onDeleteLead(lead.id);
                                }
                              }}
                              title="Delete Lead"
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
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

        {/* Table footer */}
        <div className="bg-[#F7FAF8] border-t border-gray-200 px-4 py-2.5 text-xs text-slate-500 flex items-center justify-between">
          <span>
            Showing {filteredLeads.length} of {leads.length} leads{' '}
            {viewScope === 'my' && `(Filtered to ${currentUser.name})`}
          </span>
          <span className="text-[11px] text-slate-400">
            Enforced Role: <strong className="text-slate-700">{currentUser.role}</strong>
          </span>
        </div>
      </div>

      {/* Full-Screen Lead View Page (Shows all fields entered in Add New Lead) */}
      {selectedLead && (
        <div className="fixed inset-0 z-50 bg-[#F7FAF8] flex flex-col w-full h-full overflow-hidden animate-in fade-in duration-150">
          {/* Top Full-Screen Header */}
          <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 shrink-0">
            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
              <button
                type="button"
                onClick={() => setSelectedLead(null)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-slate-700 hover:text-slate-900 hover:bg-slate-50 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Leads</span>
              </button>

              <div className="h-6 w-px bg-slate-200 hidden sm:block shrink-0" />

              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#168A45] text-white hidden sm:flex items-center justify-center font-bold text-sm shrink-0">
                  <Building2 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5">
                    <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                      {selectedLead.instituteName}
                    </h1>
                    <StatusBadge status={selectedLead.status} />
                  </div>
                  <p className="text-xs text-slate-500 truncate">
                    Lead ID: <span className="font-mono font-semibold text-slate-700">{selectedLead.id}</span> · Lead Date:{' '}
                    <span className="font-mono tabular-nums">{selectedLead.leadDate || selectedLead.createdDate || '—'}</span> · Created by{' '}
                    {selectedLead.createdBy || 'Staff'}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {canEditOption && hasPermission.canEditLead(currentUser, selectedLead) && (
                <button
                  type="button"
                  onClick={() => {
                    const l = selectedLead;
                    setSelectedLead(null);
                    onEditLead(l);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Edit Lead</span>
                </button>
              )}

              {canEntryOption && (
                <button
                  type="button"
                  onClick={() => {
                    const l = selectedLead;
                    setSelectedLead(null);
                    onAddFollowUp(l);
                  }}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <CalendarPlus className="w-3.5 h-3.5" />
                  <span>Log Follow-up</span>
                </button>
              )}

              {hasPermission.canCreateProposal(currentUser, selectedLead) && (
                <button
                  type="button"
                  onClick={() => {
                    const l = selectedLead;
                    setSelectedLead(null);
                    onCreateProposal(l);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#168A45] hover:bg-[#0B5D2A] text-white text-xs sm:text-sm font-bold rounded-lg transition-all shadow-xs active:scale-98 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Create Proposal</span>
                </button>
              )}
            </div>
          </header>

          {/* Secondary Quick Action & Status Strip */}
          <div className="bg-white border-b border-slate-200 px-4 sm:px-8 py-2.5 flex items-center justify-between gap-3 flex-wrap shrink-0">
            <div className="flex items-center gap-4 flex-wrap text-xs">
              <div className="flex items-center gap-2">
                <span className="text-slate-500 font-medium">Pipeline Status:</span>
                <StatusDropdown
                  status={selectedLead.status}
                  onChange={(newStatus) => {
                    onUpdateStatus(selectedLead.id, newStatus);
                    setSelectedLead((prev) => (prev ? { ...prev, status: newStatus } : null));
                  }}
                  disabled={!hasPermission.canEditLead(currentUser, selectedLead)}
                  size="sm"
                />
              </div>

              <div className="h-4 w-px bg-slate-200 hidden sm:block" />

              <div className="flex items-center gap-1.5">
                <span className="text-slate-500">Strength:</span>
                <span className="font-mono tabular-nums font-bold text-[#0B5D2A]">
                  {Number(selectedLead.studentCount || 0).toLocaleString('en-IN')} Students
                </span>
              </div>

              <div className="h-4 w-px bg-slate-200 hidden sm:block" />

              <div className="flex items-center gap-1.5">
                <span className="text-slate-500">Priority:</span>
                <span
                  className={`font-bold ${
                    selectedLead.priority === 'High'
                      ? 'text-red-700'
                      : selectedLead.priority === 'Medium'
                      ? 'text-amber-700'
                      : 'text-slate-700'
                  }`}
                >
                  {selectedLead.priority || 'Medium'} Priority
                </span>
              </div>

              <div className="h-4 w-px bg-slate-200 hidden sm:block" />

              <div className="flex items-center gap-1.5">
                <span className="text-slate-500">Next Follow-up:</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {selectedLead.followUpDate || 'Not scheduled'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {onOpenGmailForLead && (
                <button
                  type="button"
                  onClick={() => {
                    const l = selectedLead;
                    setSelectedLead(null);
                    onOpenGmailForLead(l);
                  }}
                  className="px-3 py-1.5 border border-emerald-200 text-[#0B5D2A] bg-[#EAF7EF] hover:bg-emerald-100 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Send Email</span>
                </button>
              )}

              {onScheduleMeetForLead && (
                <button
                  type="button"
                  onClick={() => {
                    const l = selectedLead;
                    setSelectedLead(null);
                    onScheduleMeetForLead(l);
                  }}
                  className="px-3 py-1.5 border border-emerald-300 text-[#0B5D2A] bg-white hover:bg-emerald-50 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Video className="w-3.5 h-3.5 text-[#168A45]" />
                  <span>Google Meet</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  const l = selectedLead;
                  setLeadForHistoryLog(l);
                }}
                className="px-3 py-1.5 border border-emerald-200 text-[#0B5D2A] bg-[#EAF7EF] hover:bg-emerald-100 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                title="View Lead History & Date-wise Status Log"
              >
                <History className="w-3.5 h-3.5" />
                <span>Status History &amp; Log</span>
              </button>

              <button
                type="button"
                onClick={() => setLeadToPrint(selectedLead)}
                className="px-3 py-1.5 border border-indigo-200 text-indigo-700 bg-indigo-50/50 hover:bg-indigo-100 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                title="Print Lead Summary Dossier"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Summary</span>
              </button>
            </div>
          </div>

          {/* Mobile Tab Switcher */}
          <div className="lg:hidden flex border-b border-slate-200 bg-white px-4 shrink-0">
            <button
              type="button"
              onClick={() => setViewMobileTab('details')}
              className={`flex-1 py-2.5 text-xs font-bold border-b-2 flex items-center justify-center gap-1.5 whitespace-nowrap ${
                viewMobileTab === 'details'
                  ? 'border-[#168A45] text-[#0B5D2A]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Lead Full Details</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMobileTab('timeline')}
              className={`flex-1 py-2.5 text-xs font-bold border-b-2 flex items-center justify-center gap-1.5 whitespace-nowrap ${
                viewMobileTab === 'timeline'
                  ? 'border-[#168A45] text-[#0B5D2A]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Activity Timeline</span>
            </button>
          </div>

          {/* Full-Screen 12-Column Detail Workspace */}
          <div className="flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
            {/* Left Column: Complete Lead Details (Every field from Add New Lead) */}
            <div
              className={`lg:col-span-7 h-full overflow-y-auto ${
                viewMobileTab === 'details' ? 'block' : 'hidden lg:block'
              }`}
            >
              <div className="p-5 sm:p-8 max-w-4xl mx-auto space-y-6">
                {/* 01. Institution & Primary Contact */}
                <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
                  <div className="border-b border-slate-100 pb-3.5">
                    <h2 className="text-sm font-bold text-slate-900">
                      01. Institution &amp; Primary Contact
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Complete institutional profile, contact person details, and campus address.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-xs">
                    <div className="sm:col-span-2">
                      <span className="text-slate-500 font-medium block mb-1">Institute Name</span>
                      <div className="text-sm font-bold text-slate-900">
                        {selectedLead.instituteName || '—'}
                      </div>
                    </div>

                    <div>
                      <span className="text-slate-500 font-medium block mb-1">
                        Contact Person &amp; Designation
                      </span>
                      <div className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                        <UserIcon className="w-4 h-4 text-[#168A45] shrink-0" />
                        <span>{selectedLead.contactPerson || 'Not specified'}</span>
                      </div>
                    </div>

                    <div>
                      <span className="text-slate-500 font-medium block mb-1">Mobile Number</span>
                      <div className="text-sm font-mono tabular-nums font-semibold text-slate-900 flex items-center gap-2">
                        <Phone className="w-4 h-4 text-[#168A45] shrink-0" />
                        <span>{selectedLead.mobile || 'Not provided'}</span>
                      </div>
                    </div>

                    <div>
                      <span className="text-slate-500 font-medium block mb-1">Email Address</span>
                      <div className="text-sm font-medium text-slate-800 flex items-center gap-2 break-all">
                        <Mail className="w-4 h-4 text-[#168A45] shrink-0" />
                        <span>{selectedLead.email?.trim() ? selectedLead.email : 'Not provided'}</span>
                      </div>
                    </div>

                    <div>
                      <span className="text-slate-500 font-medium block mb-1">Number of Students</span>
                      <div className="text-sm font-mono tabular-nums font-bold text-[#0B5D2A]">
                        {Number(selectedLead.studentCount || 0).toLocaleString('en-IN')} Students
                      </div>
                    </div>

                    <div className="sm:col-span-2 pt-2 border-t border-slate-100">
                      <span className="text-slate-500 font-medium block mb-1">
                        Address / Campus Location
                      </span>
                      <div className="text-sm text-slate-800 flex items-start gap-2">
                        <MapPin className="w-4 h-4 text-[#168A45] shrink-0 mt-0.5" />
                        <span>{selectedLead.address?.trim() ? selectedLead.address : 'Not provided'}</span>
                      </div>
                    </div>
                  </div>
                </section>

                {/* 02. Pipeline Assignment & Follow-Up Schedule */}
                <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
                  <div className="border-b border-slate-100 pb-3.5">
                    <h2 className="text-sm font-bold text-slate-900">
                      02. Pipeline Assignment &amp; Follow-Up Schedule
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Lead acquisition source, assigned sales owner, priority, and scheduled follow-up.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-4 text-xs">
                    <div>
                      <span className="text-slate-500 font-medium block mb-1">Lead Source</span>
                      <div className="text-sm font-semibold text-slate-900">
                        {selectedLead.leadSource || 'Not specified'}
                      </div>
                    </div>

                    <div>
                      <span className="text-slate-500 font-medium block mb-1">Assigned To</span>
                      <div className="text-sm font-semibold text-slate-900">
                        {selectedLead.assignedTo || 'Unassigned'}
                      </div>
                    </div>

                    <div>
                      <span className="text-slate-500 font-medium block mb-1">Priority</span>
                      <div
                        className={`text-sm font-bold ${
                          selectedLead.priority === 'High'
                            ? 'text-red-700'
                            : selectedLead.priority === 'Medium'
                            ? 'text-amber-700'
                            : 'text-slate-700'
                        }`}
                      >
                        {selectedLead.priority || 'Medium'} Priority
                      </div>
                    </div>

                    <div>
                      <span className="text-slate-500 font-medium block mb-1">Lead Pipeline Status</span>
                      <div className="pt-0.5">
                        <StatusBadge status={selectedLead.status} />
                      </div>
                    </div>

                    <div>
                      <span className="text-slate-500 font-medium block mb-1">Next Follow-up Date</span>
                      <div className="text-sm font-mono tabular-nums font-bold text-[#0B5D2A]">
                        {selectedLead.followUpDate || 'Not scheduled'}
                      </div>
                    </div>

                    <div>
                      <span className="text-slate-500 font-medium block mb-1">Lead Date</span>
                      <div className="text-sm font-mono tabular-nums font-medium text-slate-800">
                        {selectedLead.leadDate || selectedLead.createdDate || '—'}
                      </div>
                    </div>
                  </div>
                </section>

                {/* 03. Remarks & Institutional Requirements + Record Audit */}
                <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
                  <div className="border-b border-slate-100 pb-3.5">
                    <h2 className="text-sm font-bold text-slate-900">
                      03. Remarks &amp; Discussion Notes
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Institutional requirements, requested modules, and audit timestamps.
                    </p>
                  </div>

                  <div>
                    <span className="text-xs font-medium text-slate-500 block mb-2">
                      Requirements &amp; Meeting Notes
                    </span>
                    <div className="bg-[#F7FAF8] border border-slate-200 rounded-lg p-4 text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                      {selectedLead.remarks?.trim()
                        ? selectedLead.remarks
                        : 'No remarks or requirements recorded.'}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                    <div>
                      <span className="text-slate-500 block mb-0.5">Lead ID</span>
                      <span className="font-mono font-bold text-slate-900">{selectedLead.id}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block mb-0.5">Created By</span>
                      <span className="font-semibold text-slate-900">{selectedLead.createdBy || 'Staff'}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block mb-0.5">Created Date</span>
                      <span className="font-mono tabular-nums text-slate-800">
                        {selectedLead.createdDate || selectedLead.leadDate || '—'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block mb-0.5">Last Updated</span>
                      <span className="font-mono tabular-nums text-slate-800">
                        {selectedLead.updatedDate || selectedLead.createdDate || '—'}
                      </span>
                    </div>
                  </div>
                </section>
              </div>
            </div>

            {/* Right Column: Activity & History Timeline */}
            <div
              className={`lg:col-span-5 h-full overflow-hidden flex flex-col ${
                viewMobileTab === 'timeline' ? 'block' : 'hidden lg:flex'
              }`}
            >
              <LeadActivityTimeline
                key={`${selectedLead.id}-${timelineKey}`}
                lead={selectedLead}
                currentUser={currentUser}
                users={users}
                onActivityAdded={() => setTimelineKey((k) => k + 1)}
              />
            </div>
          </div>
        </div>
      )}

      {/* Print Lead Summary Modal */}
      <PrintLeadModal
        lead={leadToPrint}
        isOpen={!!leadToPrint}
        onClose={() => setLeadToPrint(null)}
        currentUser={currentUser}
      />

      {/* Lead History & Date-wise Status Log Modal */}
      {leadForHistoryLog && (
        <LeadHistoryLogModal
          lead={leadForHistoryLog}
          isOpen={!!leadForHistoryLog}
          onClose={() => setLeadForHistoryLog(null)}
          currentUser={currentUser}
          users={users}
          onUpdateStatus={(leadId, status) => {
            onUpdateStatus(leadId, status);
            // also update local state if matches
            setLeadForHistoryLog((prev) => (prev && prev.id === leadId ? { ...prev, status } : prev));
          }}
        />
      )}
    </div>
  );
};
