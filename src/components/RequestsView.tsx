import React, { useEffect, useMemo, useState } from 'react';
import {
  Truck,
  Wrench,
  Laptop,
  Plus,
  Search,
  Edit3,
  Trash2,
  X,
  CheckCircle2,
  AlertCircle,
  Calendar,
  MapPin,
  Package,
} from 'lucide-react';
import { User } from '../types';
import { UserSideMenuPermission } from '../utils/menuPermissions';
import {
  RequestModuleType,
  TransportationRequest,
  TransportationPurpose,
  TransportationStatus,
  MaintenanceRequest,
  MaintenanceCategory,
  MaintenanceStatus,
  AssetRequest,
  AssetRequestStatus,
  RequestPriority,
} from '../types/requests';
import {
  subscribeRequests,
  createRequest,
  updateRequest,
  deleteRequest,
  generateRequestCode,
} from '../services/requestService';

interface RequestsViewProps {
  activeType: RequestModuleType;
  currentUser: User;
  permissions: UserSideMenuPermission;
}

const TRANSPORTATION_PURPOSES: TransportationPurpose[] = ['Client Visit', 'Airport', 'Logistics'];
const TRANSPORTATION_STATUSES: TransportationStatus[] = [
  'Pending',
  'Approved',
  'Dispatched',
  'Completed',
  'Cancelled',
];

const MAINTENANCE_CATEGORIES: MaintenanceCategory[] = ['Electrical', 'HVAC', 'Facility'];
const MAINTENANCE_STATUSES: MaintenanceStatus[] = ['Open', 'In Progress', 'Resolved', 'Closed'];

const ASSET_STATUSES: AssetRequestStatus[] = ['Pending', 'Approved', 'Issued', 'Rejected'];
const PRIORITIES: RequestPriority[] = ['Low', 'Normal', 'High', 'Urgent'];

function getStatusBadgeClass(status: string): string {
  switch (status) {
    case 'Approved':
    case 'Completed':
    case 'Resolved':
    case 'Issued':
      return 'bg-[#E6F4F0] text-[#0E4D40] border-[#B8D8C6]';
    case 'Dispatched':
    case 'In Progress':
      return 'bg-sky-50 text-sky-800 border-sky-200';
    case 'Pending':
    case 'Open':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'Cancelled':
    case 'Rejected':
      return 'bg-rose-50 text-rose-800 border-rose-200';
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

function isToday(dateStr: string): boolean {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return false;
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

function formatDateTime(value: string): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDateOnly(value: string): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatCurrency(value?: number): string {
  if (value === undefined || value === null || Number.isNaN(value)) return '₹0';
  return `₹${Number(value).toLocaleString('en-IN')}`;
}

function defaultDateTimeInput(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 16);
}

function defaultDateInput(daysAhead = 7): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}

export const RequestsView: React.FC<RequestsViewProps> = ({
  activeType,
  currentUser,
  permissions,
}) => {
  const [transportRows, setTransportRows] = useState<TransportationRequest[]>([]);
  const [maintenanceRows, setMaintenanceRows] = useState<MaintenanceRequest[]>([]);
  const [assetRows, setAssetRows] = useState<AssetRequest[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [filterTab, setFilterTab] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Delete modal state
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; code: string; label: string } | null>(
    null
  );
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  // Transportation form state
  const [tRequester, setTRequester] = useState('');
  const [tPurpose, setTPurpose] = useState<TransportationPurpose>('Client Visit');
  const [tRoute, setTRoute] = useState('');
  const [tDateTime, setTDateTime] = useState(defaultDateTimeInput());
  const [tVehicle, setTVehicle] = useState('');
  const [tStatus, setTStatus] = useState<TransportationStatus>('Pending');
  const [tNotes, setTNotes] = useState('');

  // Maintenance form state
  const [mLocationAsset, setMLocationAsset] = useState('');
  const [mCategory, setMCategory] = useState<MaintenanceCategory>('Facility');
  const [mReportedBy, setMReportedBy] = useState('');
  const [mPriority, setMPriority] = useState<RequestPriority>('Normal');
  const [mEstimatedCost, setMEstimatedCost] = useState('');
  const [mStatus, setMStatus] = useState<MaintenanceStatus>('Open');
  const [mNotes, setMNotes] = useState('');

  // Asset form state
  const [aRequester, setARequester] = useState('');
  const [aRequestedItem, setARequestedItem] = useState('');
  const [aPriority, setAPriority] = useState<RequestPriority>('Normal');
  const [aNeededBy, setANeededBy] = useState(defaultDateInput(7));
  const [aEstimatedValue, setAEstimatedValue] = useState('');
  const [aStatus, setAStatus] = useState<AssetRequestStatus>('Pending');
  const [aNotes, setANotes] = useState('');

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3500);
  };

  // Reset filters when switching sub-menu
  useEffect(() => {
    setFilterTab('All');
    setSearchQuery('');
    setIsModalOpen(false);
    setDeleteTarget(null);
    setFormError(null);
    setSyncError(null);
  }, [activeType]);

  // Real-time Firestore subscription for the active request type
  useEffect(() => {
    setIsLoading(true);
    setSyncError(null);

    if (activeType === 'transportation') {
      const unsubscribe = subscribeRequests<TransportationRequest>(
        'transportation',
        (rows) => {
          setTransportRows(rows);
          setIsLoading(false);
        },
        (msg) => {
          setSyncError(msg);
          setIsLoading(false);
        }
      );
      return () => unsubscribe();
    }

    if (activeType === 'maintenance') {
      const unsubscribe = subscribeRequests<MaintenanceRequest>(
        'maintenance',
        (rows) => {
          setMaintenanceRows(rows);
          setIsLoading(false);
        },
        (msg) => {
          setSyncError(msg);
          setIsLoading(false);
        }
      );
      return () => unsubscribe();
    }

    const unsubscribe = subscribeRequests<AssetRequest>(
      'asset',
      (rows) => {
        setAssetRows(rows);
        setIsLoading(false);
      },
      (msg) => {
        setSyncError(msg);
        setIsLoading(false);
      }
    );
    return () => unsubscribe();
  }, [activeType]);

  const canCreate = permissions.entry || currentUser.role === 'Admin';
  const canEdit = permissions.edit || currentUser.role === 'Admin';
  const canDelete = permissions.delete || currentUser.role === 'Admin';

  // Header metadata
  const headerConfig = useMemo(() => {
    if (activeType === 'transportation') {
      return {
        title: 'Transportation Request',
        subtitle: 'Coordinate client visits, airport transfers, and logistics vehicle bookings.',
        buttonLabel: 'Book Transport',
        icon: Truck,
        filters: ['All', ...TRANSPORTATION_PURPOSES],
      };
    }
    if (activeType === 'maintenance') {
      return {
        title: 'Maintenance Request',
        subtitle: 'Track electrical, HVAC, and facility repair tickets across all branches.',
        buttonLabel: 'New Maintenance Request',
        icon: Wrench,
        filters: ['All', ...MAINTENANCE_CATEGORIES],
      };
    }
    return {
      title: 'Asset Request',
      subtitle: 'Submit and approve employee hardware, equipment, and workplace asset requests.',
      buttonLabel: 'New Asset Request',
      icon: Laptop,
      filters: ['All', 'Pending', 'Approved', 'Issued'],
    };
  }, [activeType]);

  const HeaderIcon = headerConfig.icon;

  // KPI cards computed from live Firestore data
  const kpiCards = useMemo(() => {
    if (activeType === 'transportation') {
      const tripsToday = transportRows.filter((r) => isToday(r.dateTime)).length;
      const pendingApproval = transportRows.filter((r) => r.status === 'Pending').length;
      const completedMonth = transportRows.filter(
        (r) => r.status === 'Completed' && isSameMonth(r.dateTime || r.updatedAt)
      ).length;
      const activeDispatched = transportRows.filter(
        (r) => r.status === 'Approved' || r.status === 'Dispatched'
      ).length;
      return [
        { label: 'Trips Today', value: String(tripsToday), helper: 'Scheduled for today' },
        { label: 'Pending Approval', value: String(pendingApproval), helper: 'Awaiting review' },
        { label: 'Completed (Month)', value: String(completedMonth), helper: 'Trips finished' },
        { label: 'Active Bookings', value: String(activeDispatched), helper: 'Approved / dispatched' },
      ];
    }
    if (activeType === 'maintenance') {
      const openTickets = maintenanceRows.filter((r) => r.status === 'Open').length;
      const inProgress = maintenanceRows.filter((r) => r.status === 'In Progress').length;
      const resolvedMonth = maintenanceRows.filter(
        (r) =>
          (r.status === 'Resolved' || r.status === 'Closed') &&
          isSameMonth(r.updatedAt || r.createdAt)
      ).length;
      const monthlySpend = maintenanceRows
        .filter((r) => isSameMonth(r.createdAt))
        .reduce((sum, r) => sum + (Number(r.estimatedCost) || 0), 0);
      return [
        { label: 'Open Tickets', value: String(openTickets), helper: 'Needs assignment' },
        { label: 'In Progress', value: String(inProgress), helper: 'Work underway' },
        { label: 'Resolved (Month)', value: String(resolvedMonth), helper: 'Tickets closed' },
        { label: 'Monthly Spend', value: formatCurrency(monthlySpend), helper: 'Estimated total' },
      ];
    }
    const openRequests = assetRows.filter((r) => r.status === 'Pending').length;
    const approvedMonth = assetRows.filter(
      (r) => r.status === 'Approved' && isSameMonth(r.updatedAt || r.createdAt)
    ).length;
    const issuedCount = assetRows.filter((r) => r.status === 'Issued').length;
    const estValue = assetRows
      .filter((r) => r.status !== 'Rejected')
      .reduce((sum, r) => sum + (Number(r.estimatedValue) || 0), 0);
    return [
      { label: 'Open Requests', value: String(openRequests), helper: 'Pending approval' },
      { label: 'Approved (Month)', value: String(approvedMonth), helper: 'Ready for issue' },
      { label: 'Issued', value: String(issuedCount), helper: 'Delivered to staff' },
      { label: 'Total Est. Value', value: formatCurrency(estValue), helper: 'Active pipeline' },
    ];
  }, [activeType, transportRows, maintenanceRows, assetRows]);

  // Filtered lists
  const filteredTransport = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transportRows.filter((r) => {
      if (filterTab !== 'All' && r.purpose !== filterTab) return false;
      if (!q) return true;
      return (
        r.tripId.toLowerCase().includes(q) ||
        r.requester.toLowerCase().includes(q) ||
        r.route.toLowerCase().includes(q) ||
        r.purpose.toLowerCase().includes(q) ||
        r.status.toLowerCase().includes(q) ||
        (r.vehicle || '').toLowerCase().includes(q)
      );
    });
  }, [transportRows, filterTab, searchQuery]);

  const filteredMaintenance = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return maintenanceRows.filter((r) => {
      if (filterTab !== 'All' && r.category !== filterTab) return false;
      if (!q) return true;
      return (
        r.ticketId.toLowerCase().includes(q) ||
        r.locationAsset.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.reportedBy.toLowerCase().includes(q) ||
        r.priority.toLowerCase().includes(q) ||
        r.status.toLowerCase().includes(q)
      );
    });
  }, [maintenanceRows, filterTab, searchQuery]);

  const filteredAssets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return assetRows.filter((r) => {
      if (filterTab !== 'All' && r.status !== filterTab) return false;
      if (!q) return true;
      return (
        r.requestId.toLowerCase().includes(q) ||
        r.requester.toLowerCase().includes(q) ||
        r.requestedItem.toLowerCase().includes(q) ||
        r.priority.toLowerCase().includes(q) ||
        r.status.toLowerCase().includes(q)
      );
    });
  }, [assetRows, filterTab, searchQuery]);

  // Open create modal
  const openCreateModal = () => {
    setEditingId(null);
    setFormError(null);
    if (activeType === 'transportation') {
      setTRequester(currentUser.name || '');
      setTPurpose('Client Visit');
      setTRoute('');
      setTDateTime(defaultDateTimeInput());
      setTVehicle('');
      setTStatus('Pending');
      setTNotes('');
    } else if (activeType === 'maintenance') {
      setMLocationAsset('');
      setMCategory('Facility');
      setMReportedBy(currentUser.name || '');
      setMPriority('Normal');
      setMEstimatedCost('');
      setMStatus('Open');
      setMNotes('');
    } else {
      setARequester(currentUser.name || '');
      setARequestedItem('');
      setAPriority('Normal');
      setANeededBy(defaultDateInput(7));
      setAEstimatedValue('');
      setAStatus('Pending');
      setANotes('');
    }
    setIsModalOpen(true);
  };

  // Open edit modals
  const openEditTransport = (row: TransportationRequest) => {
    setEditingId(row.id);
    setFormError(null);
    setTRequester(row.requester);
    setTPurpose(row.purpose);
    setTRoute(row.route);
    setTDateTime(row.dateTime ? row.dateTime.slice(0, 16) : defaultDateTimeInput());
    setTVehicle(row.vehicle || '');
    setTStatus(row.status);
    setTNotes(row.notes || '');
    setIsModalOpen(true);
  };

  const openEditMaintenance = (row: MaintenanceRequest) => {
    setEditingId(row.id);
    setFormError(null);
    setMLocationAsset(row.locationAsset);
    setMCategory(row.category);
    setMReportedBy(row.reportedBy);
    setMPriority(row.priority);
    setMEstimatedCost(row.estimatedCost !== undefined ? String(row.estimatedCost) : '');
    setMStatus(row.status);
    setMNotes(row.notes || '');
    setIsModalOpen(true);
  };

  const openEditAsset = (row: AssetRequest) => {
    setEditingId(row.id);
    setFormError(null);
    setARequester(row.requester);
    setARequestedItem(row.requestedItem);
    setAPriority(row.priority);
    setANeededBy(row.neededBy ? row.neededBy.slice(0, 10) : defaultDateInput(7));
    setAEstimatedValue(row.estimatedValue !== undefined ? String(row.estimatedValue) : '');
    setAStatus(row.status);
    setANotes(row.notes || '');
    setIsModalOpen(true);
  };

  // Save handler
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const nowIso = new Date().toISOString();

    try {
      setIsSaving(true);
      if (activeType === 'transportation') {
        if (!tRequester.trim() || !tRoute.trim() || !tDateTime) {
          setFormError('Requester, route, and date & time are required.');
          setIsSaving(false);
          return;
        }
        if (editingId) {
          await updateRequest<TransportationRequest>('transportation', editingId, {
            requester: tRequester.trim(),
            purpose: tPurpose,
            route: tRoute.trim(),
            dateTime: tDateTime,
            vehicle: tVehicle.trim() || undefined,
            status: tStatus,
            notes: tNotes.trim() || undefined,
          });
          showToast('success', 'Transportation request updated.');
        } else {
          const tripId = generateRequestCode(
            'transportation',
            transportRows.map((r) => r.tripId)
          );
          const id = `${tripId.toLowerCase()}-${Date.now()}`;
          await createRequest<TransportationRequest>('transportation', {
            id,
            tripId,
            requester: tRequester.trim(),
            requesterId: currentUser.id,
            department: currentUser.department || '',
            purpose: tPurpose,
            route: tRoute.trim(),
            dateTime: tDateTime,
            vehicle: tVehicle.trim() || undefined,
            status: 'Pending',
            notes: tNotes.trim() || undefined,
            createdAt: nowIso,
            updatedAt: nowIso,
          });
          showToast('success', `Transportation request ${tripId} created.`);
        }
      } else if (activeType === 'maintenance') {
        if (!mLocationAsset.trim() || !mReportedBy.trim()) {
          setFormError('Location / asset and reported by are required.');
          setIsSaving(false);
          return;
        }
        const costNum = mEstimatedCost.trim() === '' ? undefined : Number(mEstimatedCost);
        if (costNum !== undefined && (Number.isNaN(costNum) || costNum < 0)) {
          setFormError('Estimated cost must be a valid non-negative number.');
          setIsSaving(false);
          return;
        }
        if (editingId) {
          await updateRequest<MaintenanceRequest>('maintenance', editingId, {
            locationAsset: mLocationAsset.trim(),
            category: mCategory,
            reportedBy: mReportedBy.trim(),
            priority: mPriority,
            estimatedCost: costNum,
            status: mStatus,
            notes: mNotes.trim() || undefined,
          });
          showToast('success', 'Maintenance ticket updated.');
        } else {
          const ticketId = generateRequestCode(
            'maintenance',
            maintenanceRows.map((r) => r.ticketId)
          );
          const id = `${ticketId.toLowerCase()}-${Date.now()}`;
          await createRequest<MaintenanceRequest>('maintenance', {
            id,
            ticketId,
            locationAsset: mLocationAsset.trim(),
            category: mCategory,
            reportedBy: mReportedBy.trim(),
            reportedById: currentUser.id,
            department: currentUser.department || '',
            priority: mPriority,
            estimatedCost: costNum,
            status: 'Open',
            notes: mNotes.trim() || undefined,
            createdAt: nowIso,
            updatedAt: nowIso,
          });
          showToast('success', `Maintenance ticket ${ticketId} created.`);
        }
      } else {
        if (!aRequester.trim() || !aRequestedItem.trim() || !aNeededBy) {
          setFormError('Requester, requested item, and needed-by date are required.');
          setIsSaving(false);
          return;
        }
        const valNum = aEstimatedValue.trim() === '' ? undefined : Number(aEstimatedValue);
        if (valNum !== undefined && (Number.isNaN(valNum) || valNum < 0)) {
          setFormError('Estimated value must be a valid non-negative number.');
          setIsSaving(false);
          return;
        }
        if (editingId) {
          await updateRequest<AssetRequest>('asset', editingId, {
            requester: aRequester.trim(),
            requestedItem: aRequestedItem.trim(),
            priority: aPriority,
            neededBy: aNeededBy,
            estimatedValue: valNum,
            status: aStatus,
            notes: aNotes.trim() || undefined,
          });
          showToast('success', 'Asset request updated.');
        } else {
          const requestId = generateRequestCode(
            'asset',
            assetRows.map((r) => r.requestId)
          );
          const id = `${requestId.toLowerCase()}-${Date.now()}`;
          await createRequest<AssetRequest>('asset', {
            id,
            requestId,
            requester: aRequester.trim(),
            requesterId: currentUser.id,
            department: currentUser.department || '',
            requestedItem: aRequestedItem.trim(),
            priority: aPriority,
            neededBy: aNeededBy,
            estimatedValue: valNum,
            status: 'Pending',
            notes: aNotes.trim() || undefined,
            createdAt: nowIso,
            updatedAt: nowIso,
          });
          showToast('success', `Asset request ${requestId} submitted.`);
        }
      }
      setIsModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save request.');
    } finally {
      setIsSaving(false);
    }
  };

  // Inline status update
  const handleStatusChange = async (id: string, nextStatus: string) => {
    try {
      if (activeType === 'transportation') {
        await updateRequest<TransportationRequest>('transportation', id, {
          status: nextStatus as TransportationStatus,
        });
      } else if (activeType === 'maintenance') {
        await updateRequest<MaintenanceRequest>('maintenance', id, {
          status: nextStatus as MaintenanceStatus,
        });
      } else {
        await updateRequest<AssetRequest>('asset', id, {
          status: nextStatus as AssetRequestStatus,
        });
      }
      showToast('success', `Status updated to ${nextStatus}.`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to update status.');
    }
  };

  // Delete handler
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setIsDeleting(true);
      await deleteRequest(activeType, deleteTarget.id);
      showToast('success', `${deleteTarget.code} deleted.`);
      setDeleteTarget(null);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to delete request.');
    } finally {
      setIsDeleting(false);
    }
  };

  const activeRowsCount =
    activeType === 'transportation'
      ? filteredTransport.length
      : activeType === 'maintenance'
      ? filteredMaintenance.length
      : filteredAssets.length;

  return (
    <div className="space-y-5 max-w-[1440px] mx-auto">
      {/* Inline toast */}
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
          <span>Unable to sync requests right now: {syncError}</span>
        </div>
      )}

      {/* Header card */}
      <div className="bg-white rounded-2xl border border-[#D5E2DE]/80 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-2xs">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#E6F4F0] border border-[#D5E2DE] flex items-center justify-center shrink-0">
            <HeaderIcon className="w-5 h-5 text-[#0E4D40]" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#17211F] tracking-tight">{headerConfig.title}</h1>
            <p className="text-sm text-[#4D5C58] mt-0.5">{headerConfig.subtitle}</p>
          </div>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0E4D40] hover:bg-[#0B3E33] text-white text-sm font-semibold transition-colors cursor-pointer shrink-0 shadow-2xs"
          >
            <Plus className="w-4 h-4" />
            <span>{headerConfig.buttonLabel}</span>
          </button>
        )}
      </div>

      {/* KPI cards */}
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

      {/* Main Table Card */}
      <div className="bg-white rounded-2xl border border-[#D5E2DE]/80 shadow-2xs overflow-hidden">
        {/* Filter tabs & search bar */}
        <div className="p-4 border-b border-[#D5E2DE]/70 flex flex-col md:flex-row md:items-center md:justify-between gap-3 bg-[#F4F6F5]">
          <div className="flex flex-wrap items-center gap-1.5">
            {headerConfig.filters.map((tab) => {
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
              placeholder={`Search ${headerConfig.title.toLowerCase()}s...`}
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[#D5E2DE] bg-white text-[#17211F] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0E4D40]/20 focus:border-[#0E4D40]"
            />
          </div>
        </div>

        {/* Table content */}
        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="p-12 text-center text-sm text-[#4D5C58]">Loading requests...</div>
          ) : activeRowsCount === 0 ? (
            <div className="p-12 text-center space-y-3">
              <div className="w-12 h-12 mx-auto rounded-xl bg-[#E6F4F0] border border-[#D5E2DE] flex items-center justify-center">
                <HeaderIcon className="w-6 h-6 text-[#0E4D40]" />
              </div>
              <div className="text-base font-semibold text-[#17211F]">No requests found</div>
              <p className="text-sm text-[#4D5C58] max-w-md mx-auto">
                {searchQuery || filterTab !== 'All'
                  ? 'Try adjusting your search or filter selection.'
                  : `No ${headerConfig.title.toLowerCase()}s have been submitted yet.`}
              </p>
              {canCreate && !searchQuery && filterTab === 'All' && (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0E4D40] hover:bg-[#0B3E33] text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{headerConfig.buttonLabel}</span>
                </button>
              )}
            </div>
          ) : activeType === 'transportation' ? (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#E6F4F0] border-b border-[#D5E2DE] text-[11px] font-bold text-[#4D5C58] uppercase tracking-wider">
                  <th className="py-3 px-4">Trip ID</th>
                  <th className="py-3 px-4">Requester</th>
                  <th className="py-3 px-4">Purpose</th>
                  <th className="py-3 px-4">Route</th>
                  <th className="py-3 px-4">Date &amp; Time</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredTransport.map((row) => (
                  <tr key={row.id} className="hover:bg-[#F4F6F5] transition-colors">
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-[#0E4D40] tabular-nums whitespace-nowrap">
                      {row.tripId}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#17211F]">{row.requester}</div>
                      {row.vehicle && (
                        <div className="text-xs text-slate-500">Vehicle: {row.vehicle}</div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-[#4D5C58] whitespace-nowrap">{row.purpose}</td>
                    <td className="py-3 px-4 text-[#17211F]">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#0E4D40] shrink-0" />
                        <span>{row.route}</span>
                      </div>
                      {row.notes && (
                        <div className="text-xs text-slate-500 mt-0.5 truncate max-w-xs">
                          {row.notes}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#4D5C58] tabular-nums whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{formatDateTime(row.dateTime)}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {canEdit ? (
                        <select
                          value={row.status}
                          onChange={(e) => handleStatusChange(row.id, e.target.value)}
                          className={`text-xs font-semibold px-2.5 py-1 rounded-md border cursor-pointer focus:outline-none ${getStatusBadgeClass(
                            row.status
                          )}`}
                        >
                          {TRANSPORTATION_STATUSES.map((s) => (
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
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => openEditTransport(row)}
                            title="Edit request"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-[#0E4D40] hover:bg-[#E6F4F0] cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({ id: row.id, code: row.tripId, label: row.route })
                            }
                            title="Delete request"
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
          ) : activeType === 'maintenance' ? (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#E6F4F0] border-b border-[#D5E2DE] text-[11px] font-bold text-[#4D5C58] uppercase tracking-wider">
                  <th className="py-3 px-4">Ticket ID</th>
                  <th className="py-3 px-4">Location / Asset</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Reported By</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredMaintenance.map((row) => (
                  <tr key={row.id} className="hover:bg-[#F4F6F5] transition-colors">
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-[#0E4D40] tabular-nums whitespace-nowrap">
                      {row.ticketId}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#17211F]">{row.locationAsset}</div>
                      <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                        {row.estimatedCost !== undefined && row.estimatedCost > 0 && (
                          <span className="tabular-nums font-medium text-[#0E4D40]">
                            Est. {formatCurrency(row.estimatedCost)}
                          </span>
                        )}
                        {row.notes && <span className="truncate max-w-xs">{row.notes}</span>}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-[#4D5C58] whitespace-nowrap">{row.category}</td>
                    <td className="py-3 px-4 text-[#17211F] whitespace-nowrap">{row.reportedBy}</td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block text-xs font-semibold px-2 py-0.5 rounded-md border ${getPriorityBadgeClass(
                          row.priority
                        )}`}
                      >
                        {row.priority}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {canEdit ? (
                        <select
                          value={row.status}
                          onChange={(e) => handleStatusChange(row.id, e.target.value)}
                          className={`text-xs font-semibold px-2.5 py-1 rounded-md border cursor-pointer focus:outline-none ${getStatusBadgeClass(
                            row.status
                          )}`}
                        >
                          {MAINTENANCE_STATUSES.map((s) => (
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
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => openEditMaintenance(row)}
                            title="Edit ticket"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-[#0E4D40] hover:bg-[#E6F4F0] cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({
                                id: row.id,
                                code: row.ticketId,
                                label: row.locationAsset,
                              })
                            }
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
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#E6F4F0] border-b border-[#D5E2DE] text-[11px] font-bold text-[#4D5C58] uppercase tracking-wider">
                  <th className="py-3 px-4">Request ID</th>
                  <th className="py-3 px-4">Requester</th>
                  <th className="py-3 px-4">Requested Item</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Needed By</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredAssets.map((row) => (
                  <tr key={row.id} className="hover:bg-[#F4F6F5] transition-colors">
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-[#0E4D40] tabular-nums whitespace-nowrap">
                      {row.requestId}
                    </td>
                    <td className="py-3 px-4 font-semibold text-[#17211F] whitespace-nowrap">
                      {row.requester}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5 font-medium text-[#17211F]">
                        <Package className="w-3.5 h-3.5 text-[#0E4D40] shrink-0" />
                        <span>{row.requestedItem}</span>
                      </div>
                      <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                        {row.estimatedValue !== undefined && row.estimatedValue > 0 && (
                          <span className="tabular-nums font-medium text-[#0E4D40]">
                            Est. {formatCurrency(row.estimatedValue)}
                          </span>
                        )}
                        {row.notes && <span className="truncate max-w-xs">{row.notes}</span>}
                      </div>
                    </td>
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
                      {formatDateOnly(row.neededBy)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {canEdit ? (
                        <select
                          value={row.status}
                          onChange={(e) => handleStatusChange(row.id, e.target.value)}
                          className={`text-xs font-semibold px-2.5 py-1 rounded-md border cursor-pointer focus:outline-none ${getStatusBadgeClass(
                            row.status
                          )}`}
                        >
                          {ASSET_STATUSES.map((s) => (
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
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => openEditAsset(row)}
                            title="Edit request"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-[#0E4D40] hover:bg-[#E6F4F0] cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({
                                id: row.id,
                                code: row.requestId,
                                label: row.requestedItem,
                              })
                            }
                            title="Delete request"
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

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4">
          <div className="bg-white rounded-2xl border border-[#D5E2DE] shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-[#D5E2DE]/70 bg-[#E6F4F0] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <HeaderIcon className="w-5 h-5 text-[#0E4D40]" />
                <h2 className="text-base font-bold text-[#17211F]">
                  {editingId ? `Edit ${headerConfig.title}` : headerConfig.buttonLabel}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg hover:bg-black/5 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-4">
              {formError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {activeType === 'transportation' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                        Requester *
                      </label>
                      <input
                        type="text"
                        required
                        value={tRequester}
                        onChange={(e) => setTRequester(e.target.value)}
                        className="w-full px-3 py-2 text-sm rounded-lg border border-[#D5E2DE] focus:outline-none focus:ring-2 focus:ring-[#0E4D40]/20 focus:border-[#0E4D40]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                        Purpose *
                      </label>
                      <select
                        value={tPurpose}
                        onChange={(e) => setTPurpose(e.target.value as TransportationPurpose)}
                        className="w-full px-3 py-2 text-sm rounded-lg border border-[#D5E2DE] bg-white focus:outline-none focus:ring-2 focus:ring-[#0E4D40]/20 focus:border-[#0E4D40]"
                      >
                        {TRANSPORTATION_PURPOSES.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                      Route (Pickup → Drop) *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., HQ Office → Client Campus, Calicut"
                      value={tRoute}
                      onChange={(e) => setTRoute(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#D5E2DE] focus:outline-none focus:ring-2 focus:ring-[#0E4D40]/20 focus:border-[#0E4D40]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                        Date &amp; Time *
                      </label>
                      <input
                        type="datetime-local"
                        required
                        value={tDateTime}
                        onChange={(e) => setTDateTime(e.target.value)}
                        className="w-full px-3 py-2 text-sm rounded-lg border border-[#D5E2DE] focus:outline-none focus:ring-2 focus:ring-[#0E4D40]/20 focus:border-[#0E4D40]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                        Vehicle (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g., Innova KL-11-AB-1234"
                        value={tVehicle}
                        onChange={(e) => setTVehicle(e.target.value)}
                        className="w-full px-3 py-2 text-sm rounded-lg border border-[#D5E2DE] focus:outline-none focus:ring-2 focus:ring-[#0E4D40]/20 focus:border-[#0E4D40]"
                      />
                    </div>
                  </div>
                  {editingId && (
                    <div>
                      <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                        Status
                      </label>
                      <select
                        value={tStatus}
                        onChange={(e) => setTStatus(e.target.value as TransportationStatus)}
                        className="w-full px-3 py-2 text-sm rounded-lg border border-[#D5E2DE] bg-white focus:outline-none focus:ring-2 focus:ring-[#0E4D40]/20 focus:border-[#0E4D40]"
                      >
                        {TRANSPORTATION_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                      Notes
                    </label>
                    <textarea
                      rows={3}
                      value={tNotes}
                      onChange={(e) => setTNotes(e.target.value)}
                      placeholder="Passengers, luggage, or special instructions..."
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#D5E2DE] focus:outline-none focus:ring-2 focus:ring-[#0E4D40]/20 focus:border-[#0E4D40]"
                    />
                  </div>
                </>
              )}

              {activeType === 'maintenance' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                      Location / Asset *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., Floor 2 Conference Room AC"
                      value={mLocationAsset}
                      onChange={(e) => setMLocationAsset(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#D5E2DE] focus:outline-none focus:ring-2 focus:ring-[#0E4D40]/20 focus:border-[#0E4D40]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                        Category *
                      </label>
                      <select
                        value={mCategory}
                        onChange={(e) => setMCategory(e.target.value as MaintenanceCategory)}
                        className="w-full px-3 py-2 text-sm rounded-lg border border-[#D5E2DE] bg-white focus:outline-none focus:ring-2 focus:ring-[#0E4D40]/20 focus:border-[#0E4D40]"
                      >
                        {MAINTENANCE_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                        Priority *
                      </label>
                      <select
                        value={mPriority}
                        onChange={(e) => setMPriority(e.target.value as RequestPriority)}
                        className="w-full px-3 py-2 text-sm rounded-lg border border-[#D5E2DE] bg-white focus:outline-none focus:ring-2 focus:ring-[#0E4D40]/20 focus:border-[#0E4D40]"
                      >
                        {PRIORITIES.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                        Reported By *
                      </label>
                      <input
                        type="text"
                        required
                        value={mReportedBy}
                        onChange={(e) => setMReportedBy(e.target.value)}
                        className="w-full px-3 py-2 text-sm rounded-lg border border-[#D5E2DE] focus:outline-none focus:ring-2 focus:ring-[#0E4D40]/20 focus:border-[#0E4D40]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                        Estimated Cost (₹)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        placeholder="0"
                        value={mEstimatedCost}
                        onChange={(e) => setMEstimatedCost(e.target.value)}
                        className="w-full px-3 py-2 text-sm rounded-lg border border-[#D5E2DE] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0E4D40]/20 focus:border-[#0E4D40]"
                      />
                    </div>
                  </div>
                  {editingId && (
                    <div>
                      <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                        Status
                      </label>
                      <select
                        value={mStatus}
                        onChange={(e) => setMStatus(e.target.value as MaintenanceStatus)}
                        className="w-full px-3 py-2 text-sm rounded-lg border border-[#D5E2DE] bg-white focus:outline-none focus:ring-2 focus:ring-[#0E4D40]/20 focus:border-[#0E4D40]"
                      >
                        {MAINTENANCE_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                      Issue Details / Notes
                    </label>
                    <textarea
                      rows={3}
                      value={mNotes}
                      onChange={(e) => setMNotes(e.target.value)}
                      placeholder="Describe the issue and any safety concerns..."
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#D5E2DE] focus:outline-none focus:ring-2 focus:ring-[#0E4D40]/20 focus:border-[#0E4D40]"
                    />
                  </div>
                </>
              )}

              {activeType === 'asset' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                        Requester *
                      </label>
                      <input
                        type="text"
                        required
                        value={aRequester}
                        onChange={(e) => setARequester(e.target.value)}
                        className="w-full px-3 py-2 text-sm rounded-lg border border-[#D5E2DE] focus:outline-none focus:ring-2 focus:ring-[#0E4D40]/20 focus:border-[#0E4D40]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                        Priority *
                      </label>
                      <select
                        value={aPriority}
                        onChange={(e) => setAPriority(e.target.value as RequestPriority)}
                        className="w-full px-3 py-2 text-sm rounded-lg border border-[#D5E2DE] bg-white focus:outline-none focus:ring-2 focus:ring-[#0E4D40]/20 focus:border-[#0E4D40]"
                      >
                        {PRIORITIES.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                      Requested Item *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., 14-inch Laptop (16GB RAM)"
                      value={aRequestedItem}
                      onChange={(e) => setARequestedItem(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#D5E2DE] focus:outline-none focus:ring-2 focus:ring-[#0E4D40]/20 focus:border-[#0E4D40]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                        Needed By *
                      </label>
                      <input
                        type="date"
                        required
                        value={aNeededBy}
                        onChange={(e) => setANeededBy(e.target.value)}
                        className="w-full px-3 py-2 text-sm rounded-lg border border-[#D5E2DE] focus:outline-none focus:ring-2 focus:ring-[#0E4D40]/20 focus:border-[#0E4D40]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                        Estimated Value (₹)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        placeholder="0"
                        value={aEstimatedValue}
                        onChange={(e) => setAEstimatedValue(e.target.value)}
                        className="w-full px-3 py-2 text-sm rounded-lg border border-[#D5E2DE] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0E4D40]/20 focus:border-[#0E4D40]"
                      />
                    </div>
                  </div>
                  {editingId && (
                    <div>
                      <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                        Status
                      </label>
                      <select
                        value={aStatus}
                        onChange={(e) => setAStatus(e.target.value as AssetRequestStatus)}
                        className="w-full px-3 py-2 text-sm rounded-lg border border-[#D5E2DE] bg-white focus:outline-none focus:ring-2 focus:ring-[#0E4D40]/20 focus:border-[#0E4D40]"
                      >
                        {ASSET_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-semibold text-[#4D5C58] mb-1">
                      Justification / Notes
                    </label>
                    <textarea
                      rows={3}
                      value={aNotes}
                      onChange={(e) => setANotes(e.target.value)}
                      placeholder="Explain why this asset is needed..."
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#D5E2DE] focus:outline-none focus:ring-2 focus:ring-[#0E4D40]/20 focus:border-[#0E4D40]"
                    />
                  </div>
                </>
              )}

              <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#D5E2DE] text-sm font-semibold text-[#4D5C58] hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2 rounded-lg bg-[#0E4D40] hover:bg-[#0B3E33] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
                >
                  {isSaving ? 'Saving...' : editingId ? 'Save Changes' : 'Submit Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete confirmation modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4">
          <div className="bg-white rounded-2xl border border-[#D5E2DE] shadow-xl w-full max-w-sm p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5 text-rose-600" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#17211F]">Delete {deleteTarget.code}?</h3>
                <p className="text-sm text-[#4D5C58] mt-1">
                  This will permanently remove <span className="font-semibold">{deleteTarget.label}</span>.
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
