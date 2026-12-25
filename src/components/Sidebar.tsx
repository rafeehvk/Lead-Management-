import React, { useState, useEffect, useMemo } from 'react';
import {
  LayoutDashboard,
  Users,
  CalendarClock,
  FileText,
  BarChart3,
  Settings as SettingsIcon,
  FileSpreadsheet,
  ArrowUpRight,
  Mail,
  Video,
  ChevronDown,
  ChevronRight,
  Briefcase,
  UserCheck,
  UserSearch,
  Clock,
  CreditCard,
  Award,
  Sliders,
  Layers,
  Building2,
  Bell,
  FileCheck,
  Calendar,
  History,
  Laptop,
  PackageCheck,
  ShoppingBag,
  ArrowRightLeft,
  Wrench,
  ShieldCheck,
  Trash2,
  Wallet,
  Receipt,
  SlidersHorizontal,
  TrendingUp,
  Landmark,
  Boxes,
  Package,
  RotateCcw,
  Truck,
  CornerDownLeft,
  Sparkles,
  FileSignature,
  CheckSquare,
  ClipboardList,
  PanelLeftClose,
  PanelLeftOpen,
  LifeBuoy,
} from 'lucide-react';
import { User, UserRole } from '../types';
import { hasPermission, ROLE_DEFINITIONS } from '../utils/rbac';
import { documentExpiryStorage } from '../services/documentExpiryStorage';
import { assetStorage } from '../services/assetStorageService';
import { financeStorage } from '../services/financeStorageService';
import { hrStorage } from '../services/hrStorageService';
import { taskAllocationStorage } from '../services/taskAllocationStorageService';
import { DepartmentMaster } from '../types/hr';
import { getAllowedNavTabsForUser } from '../utils/menuPermissions';

export type NavTab =
  | 'dashboard'
  | 'staff-dashboard'
  | 'my-allowed-pages'
  | 'operations-dashboard'
  | 'lead-overview'
  | 'leads'
  | 'followups'
  | 'proposals'
  | 'meet'
  | 'gmail'
  | 'reports'
  | 'settings'
  | 'gashub'
  | 'hr-dashboard'
  | 'task-allocation'
  | 'hr-recruitment'
  | 'hr-recruitment-positions'
  | 'hr-recruitment-applicants'
  | 'hr-recruitment-interviews'
  | 'hr-recruitment-offers'
  | 'hr-recruitment-appointments'
  | 'hr-staff'
  | 'hr-branch-dashboard'
  | 'hr-staff-access'
  | 'hr-attendance'
  | 'hr-payroll'
  | 'hr-kpi'
  | 'hr-settings'
  | 'doc-expiry'
  | 'doc-dashboard'
  | 'doc-registry'
  | 'doc-calendar'
  | 'doc-reminders'
  | 'doc-renewals'
  | 'doc-types'
  | 'assets'
  | 'asset-overview'
  | 'asset-register'
  | 'asset-requests'
  | 'asset-pos'
  | 'asset-receiving'
  | 'asset-movements'
  | 'asset-maintenance'
  | 'asset-warranties'
  | 'asset-retirements'
  | 'asset-reports'
  | 'asset-settings'
  | 'party-management'
  | 'party-directory'
  | 'party-ledger'
  | 'finance-party-ledger'
  | 'sales'
  | 'sales-dashboard'
  | 'sales-workflow'
  | 'sales-quotation'
  | 'sales-order'
  | 'sales-invoice'
  | 'sales-return-request'
  | 'sales-return'
  | 'sales-quotation-report'
  | 'sales-order-report'
  | 'sales-invoice-report'
  | 'sales-return-request-report'
  | 'sales-return-report'
  | 'sales-ar'
  | 'sales-receipts'
  | 'purchase'
  | 'purchase-dashboard'
  | 'purchase-workflow'
  | 'purchase-request'
  | 'purchase-quotation'
  | 'purchase-quotation-comparison'
  | 'purchase-order'
  | 'goods-receipt'
  | 'purchase-invoice'
  | 'purchase-return-request'
  | 'purchase-return'
  | 'purchase-request-report'
  | 'purchase-quotation-report'
  | 'purchase-quotation-comparison-report'
  | 'purchase-order-report'
  | 'goods-receipt-report'
  | 'purchase-invoice-report'
  | 'purchase-return-request-report'
  | 'purchase-return-report'
  | 'purchase-payments'
  | 'purchase-advances'
  | 'inventory'
  | 'inventory-dashboard'
  | 'inventory-items'
  | 'inventory-valuation'
  | 'inventory-movements'
  | 'item-master'
  | 'finance'
  | 'finance-dashboard'
  | 'finance-parties'
  | 'finance-planner'
  | 'finance-ledger'
  | 'finance-projections'
  | 'finance-sales-ar'
  | 'finance-gl'
  | 'finance-cash-bank'
  | 'finance-loans'
  | 'finance-payments'
  | 'finance-receipts'
  | 'finance-advances'
  | 'finance-item-master'
  | 'finance-controls-audit'
  | 'finance-purchase'
  | 'finance-sales'
  | 'finance-tax'
  | 'finance-budget'
  | 'request-transportation'
  | 'request-maintenance'
  | 'request-asset'
  | 'request-it-support';

export type SettingsSubTab = 'pricing' | 'proposal' | 'templates' | 'company' | 'users' | 'import' | 'integrations' | 'themes';

interface SidebarProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  leadsCount: number;
  followUpsTodayCount: number;
  proposalsPendingCount: number;
  pendingLeavesCount?: number;
  currentUser: User;
  onOpenNotifications?: () => void;
  onLogout?: () => void;
  settingsSubTab?: SettingsSubTab;
  onSettingsSubTabChange?: (subTab: SettingsSubTab) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onTabChange,
  leadsCount,
  followUpsTodayCount,
  proposalsPendingCount,
  pendingLeavesCount = 1,
  currentUser,
  onOpenNotifications,
  onLogout,
  settingsSubTab = 'pricing',
  onSettingsSubTabChange,
}) => {
  const canManageSettings = hasPermission.canManageSettings(currentUser);
  const roleDef = ROLE_DEFINITIONS[currentUser.role] || ROLE_DEFINITIONS.Salesperson;

  // Department-based Access Control
  const [departmentsList, setDepartmentsList] = useState<DepartmentMaster[]>(() =>
    hrStorage.getDepartmentsMaster()
  );

  // Staff-level & User-level Assigned Modules
  const [staffRecordsVersion, setStaffRecordsVersion] = useState(0);

  useEffect(() => {
    try {
      localStorage.removeItem('mysar_simulated_department');
    } catch {}

    const handleDeptChange = () => {
      setDepartmentsList(hrStorage.getDepartmentsMaster());
      setStaffRecordsVersion((v) => v + 1);
    };
    window.addEventListener('mysar_department_permissions_changed', handleDeptChange);
    window.addEventListener('mysar_user_menu_permissions_changed', handleDeptChange);
    return () => {
      window.removeEventListener('mysar_department_permissions_changed', handleDeptChange);
      window.removeEventListener('mysar_user_menu_permissions_changed', handleDeptChange);
    };
  }, []);

  const activeUserDept = useMemo(() => {
    if (currentUser.role === 'Admin') {
      return null; // Admins have unrestricted access unless custom user/staff permissions are set
    }
    if (currentUser.departmentCode) {
      return (
        departmentsList.find(
          (d) => d.departmentCode.toUpperCase() === currentUser.departmentCode?.toUpperCase()
        ) || null
      );
    }
    if (currentUser.department) {
      return (
        departmentsList.find(
          (d) =>
            d.departmentName.toLowerCase() === currentUser.department?.toLowerCase() ||
            d.departmentCode.toLowerCase() === currentUser.department?.toLowerCase()
        ) || null
      );
    }
    return null;
  }, [departmentsList, currentUser]);

  const allowedUserNavTabs = useMemo(() => {
    const allStaff = hrStorage.getStaff();
    const matchedStaff = allStaff.find(
      (s) =>
        (currentUser.staffId &&
          (s.id === currentUser.staffId ||
            s.staffId === currentUser.staffId ||
            s.staffCode === currentUser.staffId)) ||
        (currentUser.userId &&
          s.systemAccess?.username?.toLowerCase() === currentUser.userId.toLowerCase()) ||
        (currentUser.email && s.email?.toLowerCase() === currentUser.email.toLowerCase())
    );

    return getAllowedNavTabsForUser(
      currentUser,
      matchedStaff,
      activeUserDept?.allowedMenuIds || null
    );
  }, [currentUser, activeUserDept, staffRecordsVersion]);

  const isTabAuthorized = (tabId: string): boolean => {
    // My Allowed Pages portal is always accessible to every logged-in user so they can view their allowed menus
    if (tabId === 'my-allowed-pages') return true;
    // null means unrestricted Super Admin / Admin
    if (allowedUserNavTabs === null) return true;
    return allowedUserNavTabs.has(tabId);
  };

  const isLeadTabActive = [
    'lead-overview',
    'leads',
    'followups',
    'proposals',
    'meet',
    'gmail',
    'reports',
  ].includes(activeTab);

  const isHrTabActive = [
    'hr-dashboard',
    'task-allocation',
    'hr-branch-dashboard',
    'hr-recruitment',
    'hr-recruitment-positions',
    'hr-recruitment-applicants',
    'hr-recruitment-interviews',
    'hr-recruitment-offers',
    'hr-recruitment-appointments',
    'hr-staff',
    'hr-staff-access',
    'hr-attendance',
    'hr-payroll',
    'hr-kpi',
  ].includes(activeTab);

  const isRecruitmentTabActive = [
    'hr-recruitment',
    'hr-recruitment-positions',
    'hr-recruitment-applicants',
    'hr-recruitment-interviews',
    'hr-recruitment-offers',
    'hr-recruitment-appointments',
  ].includes(activeTab);

  const isDocExpiryTabActive = [
    'doc-expiry',
    'doc-dashboard',
    'doc-registry',
    'doc-calendar',
    'doc-reminders',
    'doc-renewals',
    'doc-types',
  ].includes(activeTab);

  const isAssetTabActive =
    activeTab === 'assets' ||
    [
      'asset-overview',
      'asset-register',
      'asset-requests',
      'asset-pos',
      'asset-receiving',
      'asset-movements',
      'asset-maintenance',
      'asset-warranties',
      'asset-retirements',
      'asset-reports',
      'asset-settings',
    ].includes(activeTab);

  const isPartyTabActive =
    activeTab === 'party-management' ||
    activeTab === 'party-directory' ||
    activeTab === 'party-ledger' ||
    activeTab === 'finance-parties' ||
    activeTab === 'finance-party-ledger';

  const isSalesTabActive =
    activeTab === 'sales' ||
    activeTab.startsWith('sales-') ||
    activeTab === 'finance-sales' ||
    activeTab === 'finance-sales-ar';

  const isPurchaseTabActive =
    activeTab === 'purchase' ||
    activeTab.startsWith('purchase-') ||
    activeTab === 'goods-receipt' ||
    activeTab === 'goods-receipt-report' ||
    activeTab === 'finance-purchase';

  const isInventoryTabActive =
    activeTab === 'inventory' ||
    activeTab.startsWith('inventory-') ||
    activeTab === 'item-master' ||
    activeTab === 'finance-item-master';

  const isFinanceTabActive =
    (activeTab === 'finance' || activeTab.startsWith('finance-')) &&
    !isPartyTabActive &&
    !isSalesTabActive &&
    !isPurchaseTabActive &&
    !isInventoryTabActive;

  const isRequestTabActive = [
    'request-transportation',
    'request-maintenance',
    'request-asset',
    'request-it-support',
  ].includes(activeTab);

  // Full sidebar minimize / maximize state
  const [isMinimized, setIsMinimized] = useState<boolean>(() => {
    try {
      return localStorage.getItem('sidebar_minimized') === 'true';
    } catch {
      return false;
    }
  });

  const toggleMinimized = () => {
    setIsMinimized((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('sidebar_minimized', String(next));
      } catch {}
      return next;
    });
  };

  const expandSidebarAndOpenGroup = (groupHandler: () => void, isAlreadyOpen: boolean) => {
    setIsMinimized(false);
    try {
      localStorage.setItem('sidebar_minimized', 'false');
    } catch {}
    if (!isAlreadyOpen) {
      groupHandler();
    }
  };

  // All side menus start collapsed by default; only one top-level group may be expanded at a time.
  const [isLeadManagementOpen, setIsLeadManagementOpen] = useState<boolean>(false);
  const [isHrManagementOpen, setIsHrManagementOpen] = useState<boolean>(false);
  const [isRecruitmentsOpen, setIsRecruitmentsOpen] = useState<boolean>(false);
  const [isDocExpiryOpen, setIsDocExpiryOpen] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [openSettingsSubGroups, setOpenSettingsSubGroups] = useState<Record<string, boolean>>({});
  const [isAssetManagementOpen, setIsAssetManagementOpen] = useState<boolean>(false);
  const [isRequestOpen, setIsRequestOpen] = useState<boolean>(false);
  const [isPartyManagementOpen, setIsPartyManagementOpen] = useState<boolean>(false);
  const [isSalesManagementOpen, setIsSalesManagementOpen] = useState<boolean>(false);
  const [isSalesReportsOpen, setIsSalesReportsOpen] = useState<boolean>(false);
  const [isPurchaseManagementOpen, setIsPurchaseManagementOpen] = useState<boolean>(false);
  const [isPurchaseReportsOpen, setIsPurchaseReportsOpen] = useState<boolean>(false);
  const [isInventoryManagementOpen, setIsInventoryManagementOpen] = useState<boolean>(false);
  const [isFinanceManagementOpen, setIsFinanceManagementOpen] = useState<boolean>(false);

  const [assetMetrics, setAssetMetrics] = useState(() => {
    try {
      return assetStorage.getMetrics();
    } catch {
      return { totalAssets: 0, inMaintenanceCount: 0 };
    }
  });

  useEffect(() => {
    const handleAssetChange = () => {
      try {
        setAssetMetrics(assetStorage.getMetrics());
      } catch {}
    };
    window.addEventListener('mysar_asset_data_changed', handleAssetChange);
    return () => window.removeEventListener('mysar_asset_data_changed', handleAssetChange);
  }, []);

  const [financeMetrics, setFinanceMetrics] = useState(() => {
    try {
      return financeStorage.getDashboardMetrics();
    } catch {
      return { overallUtilizationRate: 94.6, overBudgetMonthsCount: 2 };
    }
  });

  useEffect(() => {
    const handleFinanceChange = () => {
      try {
        setFinanceMetrics(financeStorage.getDashboardMetrics());
      } catch {}
    };
    window.addEventListener('mysar_finance_data_changed', handleFinanceChange);
    return () => window.removeEventListener('mysar_finance_data_changed', handleFinanceChange);
  }, []);

  const [docMetrics, setDocMetrics] = useState(() => {
    try {
      return documentExpiryStorage.getDashboardMetrics();
    } catch {
      return {
        expiredCount: 0,
        expiringTodayCount: 0,
        expiring7dCount: 0,
        expiring30dCount: 0,
        expiring90dCount: 0,
        renewedCount: 0,
        activeCount: 0,
        totalDocuments: 0,
        totalRenewalCostExposure: 0,
      };
    }
  });

  useEffect(() => {
    const handleDocChange = () => {
      try {
        setDocMetrics(documentExpiryStorage.getDashboardMetrics());
      } catch {}
    };
    window.addEventListener('mysar_doc_expiry_changed', handleDocChange);
    return () => window.removeEventListener('mysar_doc_expiry_changed', handleDocChange);
  }, []);

  // Ensure stored flags reflect collapsed-by-default single-accordion behavior
  useEffect(() => {
    try {
      if (!localStorage.getItem('sidebar_default_collapsed_v4')) {
        localStorage.setItem('sidebar_default_collapsed_v4', 'true');
        localStorage.setItem('sidebar_lead_mgmt_open', 'false');
        localStorage.setItem('sidebar_hr_mgmt_open', 'false');
        localStorage.setItem('sidebar_recruitments_open', 'false');
        localStorage.setItem('sidebar_doc_expiry_open', 'false');
        localStorage.setItem('sidebar_settings_open', 'false');
        localStorage.setItem('sidebar_asset_mgmt_open', 'false');
        localStorage.setItem('sidebar_request_open', 'false');
        localStorage.setItem('sidebar_party_mgmt_open', 'false');
        localStorage.setItem('sidebar_sales_mgmt_open', 'false');
        localStorage.setItem('sidebar_sales_reports_open', 'false');
        localStorage.setItem('sidebar_purchase_mgmt_open', 'false');
        localStorage.setItem('sidebar_purchase_reports_open', 'false');
        localStorage.setItem('sidebar_inventory_mgmt_open', 'false');
        localStorage.setItem('sidebar_finance_mgmt_open', 'false');
      }
    } catch {}
  }, []);

  const [taskMetrics, setTaskMetrics] = useState(() => {
    try {
      return taskAllocationStorage.getMetrics();
    } catch {
      return { total: 0, assigned: 0, inProgress: 0, underReview: 0 };
    }
  });

  useEffect(() => {
    const handleTaskChange = () => {
      try {
        setTaskMetrics(taskAllocationStorage.getMetrics());
      } catch {}
    };
    window.addEventListener('mysar_tasks_updated', handleTaskChange);
    return () => window.removeEventListener('mysar_tasks_updated', handleTaskChange);
  }, []);

  // Navigation & Strict Single-Group Accordion Helpers
  type SidebarTopGroup =
    | 'lead'
    | 'hr'
    | 'sales'
    | 'purchase'
    | 'inventory'
    | 'party'
    | 'finance'
    | 'doc'
    | 'asset'
    | 'request'
    | 'settings';

  const setExclusiveOpenGroup = (group: SidebarTopGroup | null) => {
    setIsLeadManagementOpen(group === 'lead');
    setIsHrManagementOpen(group === 'hr');
    if (group !== 'hr') setIsRecruitmentsOpen(false);
    setIsSalesManagementOpen(group === 'sales');
    if (group !== 'sales') setIsSalesReportsOpen(false);
    setIsPurchaseManagementOpen(group === 'purchase');
    if (group !== 'purchase') setIsPurchaseReportsOpen(false);
    setIsInventoryManagementOpen(group === 'inventory');
    setIsPartyManagementOpen(group === 'party');
    setIsFinanceManagementOpen(group === 'finance');
    setIsDocExpiryOpen(group === 'doc');
    setIsAssetManagementOpen(group === 'asset');
    setIsRequestOpen(group === 'request');
    setIsSettingsOpen(group === 'settings');
  };

  const navigateToFirstAuthorized = (preferred: NavTab, fallbacks: NavTab[]) => {
    if (isTabAuthorized(preferred)) {
      onTabChange(preferred);
      return;
    }
    const firstAllowed = fallbacks.find((id) => isTabAuthorized(id));
    if (firstAllowed) {
      onTabChange(firstAllowed);
    }
  };

  const handleLeadManagementClick = () => {
    if (isLeadManagementOpen) {
      setExclusiveOpenGroup(null);
    } else {
      setExclusiveOpenGroup('lead');
      if (!isLeadTabActive) {
        navigateToFirstAuthorized('lead-overview', [
          'leads',
          'followups',
          'proposals',
          'meet',
          'gmail',
          'reports',
        ]);
      }
    }
  };

  const toggleLeadManagementOnly = (e: React.MouseEvent) => {
    e.stopPropagation();
    setExclusiveOpenGroup(isLeadManagementOpen ? null : 'lead');
  };

  const handleHrManagementClick = () => {
    if (isHrManagementOpen) {
      setExclusiveOpenGroup(null);
    } else {
      setExclusiveOpenGroup('hr');
      if (!isHrTabActive) {
        navigateToFirstAuthorized('hr-dashboard', [
          'hr-branch-dashboard',
          'hr-staff',
          'task-allocation',
          'hr-staff-access',
          'hr-attendance',
          'hr-payroll',
          'hr-kpi',
          'hr-recruitment-positions',
          'hr-recruitment-applicants',
          'hr-recruitment-interviews',
          'hr-recruitment-offers',
          'hr-recruitment-appointments',
        ]);
      }
    }
  };

  const toggleHrManagementOnly = (e: React.MouseEvent) => {
    e.stopPropagation();
    setExclusiveOpenGroup(isHrManagementOpen ? null : 'hr');
  };

  const handleRecruitmentsClick = () => {
    if (isRecruitmentsOpen) {
      setIsRecruitmentsOpen(false);
    } else {
      setExclusiveOpenGroup('hr');
      setIsRecruitmentsOpen(true);
      if (!isRecruitmentTabActive) {
        navigateToFirstAuthorized('hr-recruitment-positions', [
          'hr-recruitment-applicants',
          'hr-recruitment-interviews',
          'hr-recruitment-offers',
          'hr-recruitment-appointments',
        ]);
      }
    }
  };

  const toggleRecruitmentsOnly = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsRecruitmentsOpen((prev) => !prev);
  };

  const handleSalesManagementClick = () => {
    if (isSalesManagementOpen) {
      setExclusiveOpenGroup(null);
    } else {
      setExclusiveOpenGroup('sales');
      if (!isSalesTabActive) {
        navigateToFirstAuthorized('sales-dashboard', [
          'sales-quotation',
          'sales-order',
          'sales-invoice',
          'sales-return-request',
          'sales-return',
          'sales-quotation-report',
          'sales-order-report',
          'sales-invoice-report',
          'sales-return-request-report',
          'sales-return-report',
        ]);
      }
    }
  };

  const toggleSalesManagementOnly = (e: React.MouseEvent) => {
    e.stopPropagation();
    setExclusiveOpenGroup(isSalesManagementOpen ? null : 'sales');
  };

  const handleSalesReportsClick = () => {
    if (isSalesReportsOpen) {
      setIsSalesReportsOpen(false);
    } else {
      setExclusiveOpenGroup('sales');
      setIsSalesReportsOpen(true);
      if (!(activeTab.startsWith('sales-') && activeTab.endsWith('-report'))) {
        navigateToFirstAuthorized('sales-quotation-report', [
          'sales-order-report',
          'sales-invoice-report',
          'sales-return-request-report',
          'sales-return-report',
        ]);
      }
    }
  };

  const toggleSalesReportsOnly = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsSalesReportsOpen((prev) => !prev);
  };

  const handlePurchaseManagementClick = () => {
    if (isPurchaseManagementOpen) {
      setExclusiveOpenGroup(null);
    } else {
      setExclusiveOpenGroup('purchase');
      if (!isPurchaseTabActive) {
        navigateToFirstAuthorized('purchase-dashboard', [
          'purchase-request',
          'purchase-quotation',
          'purchase-quotation-comparison',
          'purchase-order',
          'goods-receipt',
          'purchase-invoice',
          'purchase-return-request',
          'purchase-return',
          'purchase-request-report',
          'purchase-quotation-report',
          'purchase-quotation-comparison-report',
          'purchase-order-report',
          'goods-receipt-report',
          'purchase-invoice-report',
          'purchase-return-request-report',
          'purchase-return-report',
        ]);
      }
    }
  };

  const togglePurchaseManagementOnly = (e: React.MouseEvent) => {
    e.stopPropagation();
    setExclusiveOpenGroup(isPurchaseManagementOpen ? null : 'purchase');
  };

  const handlePurchaseReportsClick = () => {
    if (isPurchaseReportsOpen) {
      setIsPurchaseReportsOpen(false);
    } else {
      setExclusiveOpenGroup('purchase');
      setIsPurchaseReportsOpen(true);
      if (
        !(
          (activeTab.startsWith('purchase-') && activeTab.endsWith('-report')) ||
          activeTab === 'goods-receipt-report'
        )
      ) {
        navigateToFirstAuthorized('purchase-request-report', [
          'purchase-quotation-report',
          'purchase-quotation-comparison-report',
          'purchase-order-report',
          'goods-receipt-report',
          'purchase-invoice-report',
          'purchase-return-request-report',
          'purchase-return-report',
        ]);
      }
    }
  };

  const togglePurchaseReportsOnly = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsPurchaseReportsOpen((prev) => !prev);
  };

  const handleInventoryManagementClick = () => {
    if (isInventoryManagementOpen) {
      setExclusiveOpenGroup(null);
    } else {
      setExclusiveOpenGroup('inventory');
      if (!isInventoryTabActive) {
        navigateToFirstAuthorized('inventory-items', [
          'inventory-dashboard',
          'inventory-valuation',
          'inventory-movements',
        ]);
      }
    }
  };

  const toggleInventoryManagementOnly = (e: React.MouseEvent) => {
    e.stopPropagation();
    setExclusiveOpenGroup(isInventoryManagementOpen ? null : 'inventory');
  };

  const handlePartyManagementClick = () => {
    if (isPartyManagementOpen) {
      setExclusiveOpenGroup(null);
    } else {
      setExclusiveOpenGroup('party');
      if (!isPartyTabActive) {
        navigateToFirstAuthorized('party-management', ['party-ledger']);
      }
    }
  };

  const togglePartyManagementOnly = (e: React.MouseEvent) => {
    e.stopPropagation();
    setExclusiveOpenGroup(isPartyManagementOpen ? null : 'party');
  };

  const handleFinanceManagementClick = () => {
    if (isFinanceManagementOpen) {
      setExclusiveOpenGroup(null);
    } else {
      setExclusiveOpenGroup('finance');
      if (!isFinanceTabActive) {
        navigateToFirstAuthorized('finance-dashboard', [
          'finance-gl',
          'finance-cash-bank',
          'finance-loans',
          'finance-payments',
          'finance-receipts',
          'finance-advances',
          'finance-controls-audit',
          'finance-tax',
          'finance-budget',
          'finance-planner',
          'finance-projections',
          'finance-ledger',
        ]);
      }
    }
  };

  const toggleFinanceManagementOnly = (e: React.MouseEvent) => {
    e.stopPropagation();
    setExclusiveOpenGroup(isFinanceManagementOpen ? null : 'finance');
  };

  const handleDocExpiryClick = () => {
    if (isDocExpiryOpen) {
      setExclusiveOpenGroup(null);
    } else {
      setExclusiveOpenGroup('doc');
      if (!isDocExpiryTabActive) {
        navigateToFirstAuthorized('doc-dashboard', [
          'doc-registry',
          'doc-calendar',
          'doc-reminders',
          'doc-renewals',
          'doc-types',
        ]);
      }
    }
  };

  const toggleDocExpiryOnly = (e: React.MouseEvent) => {
    e.stopPropagation();
    setExclusiveOpenGroup(isDocExpiryOpen ? null : 'doc');
  };

  const handleAssetManagementClick = () => {
    if (isAssetManagementOpen) {
      setExclusiveOpenGroup(null);
    } else {
      setExclusiveOpenGroup('asset');
      if (!isAssetTabActive) {
        navigateToFirstAuthorized('asset-overview', [
          'asset-register',
          'asset-requests',
          'asset-pos',
          'asset-receiving',
          'asset-movements',
          'asset-maintenance',
          'asset-warranties',
          'asset-retirements',
          'asset-reports',
          'asset-settings',
        ]);
      }
    }
  };

  const toggleAssetManagementOnly = (e: React.MouseEvent) => {
    e.stopPropagation();
    setExclusiveOpenGroup(isAssetManagementOpen ? null : 'asset');
  };

  const handleRequestClick = () => {
    if (isRequestOpen) {
      setExclusiveOpenGroup(null);
    } else {
      setExclusiveOpenGroup('request');
      if (!isRequestTabActive) {
        navigateToFirstAuthorized('request-transportation', [
          'request-maintenance',
          'request-asset',
          'request-it-support',
        ]);
      }
    }
  };

  const toggleRequestOnly = (e: React.MouseEvent) => {
    e.stopPropagation();
    setExclusiveOpenGroup(isRequestOpen ? null : 'request');
  };

  const handleSettingsClick = () => {
    if (isSettingsOpen) {
      setExclusiveOpenGroup(null);
    } else {
      setExclusiveOpenGroup('settings');
      if (activeTab !== 'settings') {
        if (visibleSettingsItems.length > 0 && onSettingsSubTabChange) {
          onSettingsSubTabChange(visibleSettingsItems[0].id);
        }
        onTabChange('settings');
      }
    }
  };

  const toggleSettingsOnly = (e: React.MouseEvent) => {
    e.stopPropagation();
    setExclusiveOpenGroup(isSettingsOpen ? null : 'settings');
  };

  const settingsItems: Array<{
    id: SettingsSubTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'pricing',
      label: 'Pricing Plan / Type Master',
      icon: Layers,
    },
    {
      id: 'proposal',
      label: 'Proposal Document Content',
      icon: FileText,
    },
    {
      id: 'templates',
      label: 'Proposal Templates',
      icon: FileSignature,
    },
    {
      id: 'company',
      label: 'Company & Branding',
      icon: Building2,
    },
    {
      id: 'import',
      label: 'Import Leads from CSV',
      icon: FileSpreadsheet,
    },
    {
      id: 'users',
      label: 'Team & RBAC Roles',
      icon: Users,
    },
    {
      id: 'integrations',
      label: 'Integrations & Automation',
      icon: Bell,
    },
    {
      id: 'themes',
      label: 'Invoice & Voucher Themes',
      icon: Sparkles,
    },
  ];

  const leadManagementItems = [
    {
      id: 'lead-overview' as NavTab,
      label: 'Lead Overview',
      icon: LayoutDashboard,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'leads' as NavTab,
      label: 'Leads',
      icon: Users,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'followups' as NavTab,
      label: 'Follow-ups',
      icon: CalendarClock,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'proposals' as NavTab,
      label: 'Proposals',
      icon: FileText,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'meet' as NavTab,
      label: 'Google Meet',
      icon: Video,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'gmail' as NavTab,
      label: 'Gmail Inbox',
      icon: Mail,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'reports' as NavTab,
      label: 'Reports',
      icon: BarChart3,
      badge: null,
      badgeColor: undefined,
    },
  ];

  const hrOverviewItem = {
    id: 'hr-dashboard' as NavTab,
    label: 'HR Overview',
    icon: LayoutDashboard,
    badge: null,
    badgeColor: undefined,
  };

  const recruitmentItems: Array<{
    id: NavTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'hr-recruitment-positions' as NavTab,
      label: 'Positions',
      icon: Briefcase,
    },
    {
      id: 'hr-recruitment-applicants' as NavTab,
      label: 'Applicants',
      icon: Users,
    },
    {
      id: 'hr-recruitment-interviews' as NavTab,
      label: 'Interview Management',
      icon: CalendarClock,
    },
    {
      id: 'hr-recruitment-offers' as NavTab,
      label: 'Offer Letters',
      icon: FileText,
    },
    {
      id: 'hr-recruitment-appointments' as NavTab,
      label: 'Appointment Letters',
      icon: FileCheck,
    },
  ];

  const hrSubsequentItems = [
    {
      id: 'hr-branch-dashboard' as NavTab,
      label: 'Branch Dashboard',
      icon: Building2,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'hr-staff' as NavTab,
      label: 'Staff Directory',
      icon: UserCheck,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'task-allocation' as NavTab,
      label: 'Task Allocation',
      icon: CheckSquare,
      badge: (taskMetrics.inProgress + taskMetrics.underReview) > 0 ? (taskMetrics.inProgress + taskMetrics.underReview) : null,
      badgeColor: 'bg-emerald-100 text-[#0E4D40] border border-emerald-300 font-bold',
    },
    {
      id: 'hr-staff-access' as NavTab,
      label: 'Staff Access',
      icon: ShieldCheck,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'hr-attendance' as NavTab,
      label: 'Attendance & Leave',
      icon: Clock,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'hr-payroll' as NavTab,
      label: 'Monthly Payroll',
      icon: CreditCard,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'hr-kpi' as NavTab,
      label: 'KPI & Appraisals',
      icon: Award,
      badge: null,
      badgeColor: undefined,
    },
  ];

  const docExpiryManagementItems = [
    {
      id: 'doc-dashboard' as NavTab,
      label: 'Expiry Dashboard',
      icon: LayoutDashboard,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'doc-registry' as NavTab,
      label: 'Documents Registry',
      icon: FileText,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'doc-calendar' as NavTab,
      label: 'Expiry Calendar',
      icon: Calendar,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'doc-reminders' as NavTab,
      label: 'Reminders & Notifications',
      icon: Bell,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'doc-renewals' as NavTab,
      label: 'Renewal History Ledger',
      icon: History,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'doc-types' as NavTab,
      label: 'Document & Expiry Types',
      icon: Layers,
      badge: null,
      badgeColor: undefined,
    },
  ];

  const assetManagementItems = [
    {
      id: 'asset-overview' as NavTab,
      label: 'Asset Overview',
      icon: LayoutDashboard,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'asset-register' as NavTab,
      label: 'Asset Register',
      icon: Laptop,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'asset-requests' as NavTab,
      label: 'Requisitions',
      icon: FileCheck,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'asset-pos' as NavTab,
      label: 'Purchase Orders',
      icon: ShoppingBag,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'asset-receiving' as NavTab,
      label: 'Goods Intake (GRN)',
      icon: PackageCheck,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'asset-movements' as NavTab,
      label: 'Movement Ledger',
      icon: ArrowRightLeft,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'asset-maintenance' as NavTab,
      label: 'Maintenance & Repairs',
      icon: Wrench,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'asset-warranties' as NavTab,
      label: 'Warranties & AMC',
      icon: ShieldCheck,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'asset-retirements' as NavTab,
      label: 'Decommissioned',
      icon: Trash2,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'asset-reports' as NavTab,
      label: 'Compliance Reports',
      icon: BarChart3,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'asset-settings' as NavTab,
      label: 'Asset Masters & Config',
      icon: Sliders,
      badge: null,
      badgeColor: undefined,
    },
  ];

  const partyManagementItems = [
    {
      id: 'party-management' as NavTab,
      label: 'Party Directory & Master',
      icon: Users,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'party-ledger' as NavTab,
      label: 'Party Sub-Ledger & Stmts',
      icon: Receipt,
      badge: null,
      badgeColor: undefined,
    },
  ];

  const salesManagementItems = [
    {
      id: 'sales-dashboard' as NavTab,
      label: 'Sales Dashboard',
      icon: LayoutDashboard,
      badge: 'KPIs',
      badgeColor: 'bg-blue-100 text-blue-800',
    },
    {
      id: 'sales-quotation' as NavTab,
      label: 'Sales Quotation',
      icon: FileText,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'sales-order' as NavTab,
      label: 'Sales Order',
      icon: Receipt,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'sales-invoice' as NavTab,
      label: 'Sales Invoice',
      icon: Receipt,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'sales-return-request' as NavTab,
      label: 'Sales Return Request',
      icon: Clock,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'sales-return' as NavTab,
      label: 'Sales Return',
      icon: RotateCcw,
      badge: null,
      badgeColor: undefined,
    },
  ];

  const salesReportItems = [
    {
      id: 'sales-quotation-report' as NavTab,
      label: 'Sales Quotation Report',
      icon: FileSpreadsheet,
    },
    {
      id: 'sales-order-report' as NavTab,
      label: 'Sales Order Report',
      icon: FileSpreadsheet,
    },
    {
      id: 'sales-invoice-report' as NavTab,
      label: 'Sales Invoice Report',
      icon: FileSpreadsheet,
    },
    {
      id: 'sales-return-request-report' as NavTab,
      label: 'Sales Return Request Report',
      icon: FileSpreadsheet,
    },
    {
      id: 'sales-return-report' as NavTab,
      label: 'Sales Return Report',
      icon: FileSpreadsheet,
    },
  ];

  const purchaseManagementItems = [
    {
      id: 'purchase-dashboard' as NavTab,
      label: 'Purchase Dashboard',
      icon: LayoutDashboard,
      badge: 'KPIs',
      badgeColor: 'bg-emerald-100 text-emerald-800',
    },
    {
      id: 'purchase-request' as NavTab,
      label: 'Purchase Request',
      icon: FileText,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'purchase-quotation' as NavTab,
      label: 'Purchase Quotation',
      icon: FileCheck,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'purchase-quotation-comparison' as NavTab,
      label: 'Purchase Quotation Comparison',
      icon: Award,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'purchase-order' as NavTab,
      label: 'Purchase Order',
      icon: ShoppingBag,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'goods-receipt' as NavTab,
      label: 'Goods Receipt',
      icon: PackageCheck,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'purchase-invoice' as NavTab,
      label: 'Purchase Invoice',
      icon: Receipt,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'purchase-return-request' as NavTab,
      label: 'Purchase Return Request',
      icon: Clock,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'purchase-return' as NavTab,
      label: 'Purchase Return',
      icon: RotateCcw,
      badge: null,
      badgeColor: undefined,
    },
  ];

  const purchaseReportItems = [
    {
      id: 'purchase-request-report' as NavTab,
      label: 'Purchase Request Report',
      icon: FileSpreadsheet,
    },
    {
      id: 'purchase-quotation-report' as NavTab,
      label: 'Purchase Quotation Report',
      icon: FileSpreadsheet,
    },
    {
      id: 'purchase-quotation-comparison-report' as NavTab,
      label: 'Purchase Quotation Comparison Report',
      icon: FileSpreadsheet,
    },
    {
      id: 'purchase-order-report' as NavTab,
      label: 'Purchase Order Report',
      icon: FileSpreadsheet,
    },
    {
      id: 'goods-receipt-report' as NavTab,
      label: 'Goods Receipt Report',
      icon: FileSpreadsheet,
    },
    {
      id: 'purchase-invoice-report' as NavTab,
      label: 'Purchase Invoice Report',
      icon: FileSpreadsheet,
    },
    {
      id: 'purchase-return-request-report' as NavTab,
      label: 'Purchase Return Request Report',
      icon: FileSpreadsheet,
    },
    {
      id: 'purchase-return-report' as NavTab,
      label: 'Purchase Return Report',
      icon: FileSpreadsheet,
    },
  ];

  const inventoryManagementItems = [
    {
      id: 'inventory-dashboard' as NavTab,
      label: 'Inventory Dashboard',
      icon: LayoutDashboard,
      badge: 'Stock',
      badgeColor: 'bg-amber-100 text-amber-800',
    },
    {
      id: 'inventory-items' as NavTab,
      label: 'Item Master Catalog',
      icon: Boxes,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'inventory-valuation' as NavTab,
      label: 'Inventory Valuation',
      icon: Landmark,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'inventory-movements' as NavTab,
      label: 'Stock Movement Ledger',
      icon: ArrowRightLeft,
      badge: null,
      badgeColor: undefined,
    },
  ];

  const financeManagementItems = [
    {
      id: 'finance-dashboard' as NavTab,
      label: 'Budget & Expenditures',
      icon: Wallet,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'finance-gl' as NavTab,
      label: 'Accounting & Reports',
      icon: FileSpreadsheet,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'finance-cash-bank' as NavTab,
      label: 'Cash & Bank Accounts',
      icon: CreditCard,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'finance-loans' as NavTab,
      label: 'Loans & Debt Management',
      icon: Landmark,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'finance-payments' as NavTab,
      label: 'Vendor Payments & Approvals',
      icon: CreditCard,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'finance-receipts' as NavTab,
      label: 'Customer Collections & Receipts',
      icon: Receipt,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'finance-advances' as NavTab,
      label: 'Advance Adjustments',
      icon: Layers,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'finance-controls-audit' as NavTab,
      label: 'Controls & Audit Trail',
      icon: ShieldCheck,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'finance-tax' as NavTab,
      label: 'Tax & GST / TDS',
      icon: FileSpreadsheet,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'finance-budget' as NavTab,
      label: 'Budget & Commitments',
      icon: BarChart3,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'finance-planner' as NavTab,
      label: 'Budget Planner & Caps',
      icon: SlidersHorizontal,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'finance-projections' as NavTab,
      label: 'Budget Projections',
      icon: TrendingUp,
      badge: null,
      badgeColor: undefined,
    },
    {
      id: 'finance-ledger' as NavTab,
      label: 'Expense Ledger & Vouchers',
      icon: Receipt,
      badge: null,
      badgeColor: undefined,
    },
  ];

  // Department & User-filtered module visibility (ONLY allowed menus show, others hide)
  const isDashboardVisible = isTabAuthorized('dashboard');
  const isOpsDashboardVisible = isTabAuthorized('operations-dashboard');

  const visibleLeadItems = leadManagementItems.filter((item) => isTabAuthorized(item.id));
  const isLeadGroupVisible = visibleLeadItems.length > 0;

  const visibleRecruitmentItems = recruitmentItems.filter((item) => isTabAuthorized(item.id));
  const visibleHrSubsequentItems = hrSubsequentItems.filter((item) => isTabAuthorized(item.id));
  const isHrDashboardVisible = isTabAuthorized('hr-dashboard');
  const isHrGroupVisible =
    isHrDashboardVisible || visibleRecruitmentItems.length > 0 || visibleHrSubsequentItems.length > 0;

  const visibleSalesItems = salesManagementItems.filter((item) => isTabAuthorized(item.id));
  const visibleSalesReportItems = salesReportItems.filter((r) => isTabAuthorized(r.id));
  const isSalesGroupVisible = visibleSalesItems.length > 0 || visibleSalesReportItems.length > 0;

  const visiblePurchaseItems = purchaseManagementItems.filter((item) => isTabAuthorized(item.id));
  const visiblePurchaseReportItems = purchaseReportItems.filter((r) => isTabAuthorized(r.id));
  const isPurchaseGroupVisible = visiblePurchaseItems.length > 0 || visiblePurchaseReportItems.length > 0;

  const visibleInventoryItems = inventoryManagementItems.filter((item) => isTabAuthorized(item.id));
  const isInventoryGroupVisible = visibleInventoryItems.length > 0;

  const visiblePartyItems = partyManagementItems.filter((item) => isTabAuthorized(item.id));
  const isPartyGroupVisible = visiblePartyItems.length > 0;

  const visibleFinanceItems = financeManagementItems.filter((item) => isTabAuthorized(item.id));
  const isFinanceGroupVisible = visibleFinanceItems.length > 0;

  const visibleDocExpiryItems = docExpiryManagementItems.filter((item) => isTabAuthorized(item.id));
  const isDocExpiryGroupVisible = visibleDocExpiryItems.length > 0;

  const requestItems: Array<{
    id: NavTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'request-transportation',
      label: 'Transportation Request',
      icon: Truck,
    },
    {
      id: 'request-maintenance',
      label: 'Maintenance Request',
      icon: Wrench,
    },
    {
      id: 'request-asset',
      label: 'Asset Request',
      icon: Laptop,
    },
    {
      id: 'request-it-support',
      label: 'IT Support',
      icon: LifeBuoy,
    },
  ];

  const visibleAssetItems = assetManagementItems.filter((item) => isTabAuthorized(item.id));
  const isAssetGroupVisible = visibleAssetItems.length > 0;

  const visibleRequestItems = requestItems.filter((item) => isTabAuthorized(item.id));
  const isRequestGroupVisible = visibleRequestItems.length > 0;

  // Settings items are shown if explicitly allowed in user permissions OR if user has general settings permission
  const visibleSettingsItems = settingsItems.filter((item) => {
    if (allowedUserNavTabs !== null) {
      return allowedUserNavTabs.has(item.id);
    }
    return canManageSettings;
  });
  const isHrSettingsVisible = isTabAuthorized('hr-settings');
  const isSettingsTabActive = activeTab === 'settings' || activeTab === 'hr-settings';
  const isSettingsGroupVisible = visibleSettingsItems.length > 0 || isHrSettingsVisible;

  const handleCollapseAll = () => {
    setExclusiveOpenGroup(null);
  };

  const areAnyGroupsOpen =
    isLeadManagementOpen ||
    isHrManagementOpen ||
    isRecruitmentsOpen ||
    isDocExpiryOpen ||
    isSettingsOpen ||
    isAssetManagementOpen ||
    isRequestOpen ||
    isPartyManagementOpen ||
    isSalesManagementOpen ||
    isPurchaseManagementOpen ||
    isInventoryManagementOpen ||
    isFinanceManagementOpen;

  // Minimized Compact Icon Rail View
  if (isMinimized) {
    const railItems: Array<{
      key: string;
      label: string;
      icon: React.ComponentType<{ className?: string }>;
      active: boolean;
      visible: boolean;
      onClick: () => void;
    }> = [
      {
        key: 'dashboard',
        label:
          currentUser.role === 'Staff' || currentUser.userType === 'Staff'
            ? 'Staff Dashboard & Tasks'
            : 'Executive Dashboard',
        icon: LayoutDashboard,
        active: activeTab === 'dashboard',
        visible: isDashboardVisible,
        onClick: () => onTabChange('dashboard'),
      },
      {
        key: 'lead',
        label: 'Lead Management',
        icon: Briefcase,
        active: isLeadTabActive,
        visible: isLeadGroupVisible,
        onClick: () => expandSidebarAndOpenGroup(handleLeadManagementClick, isLeadManagementOpen),
      },
      {
        key: 'hr',
        label: 'HR Management',
        icon: Users,
        active: isHrTabActive,
        visible: isHrGroupVisible,
        onClick: () => expandSidebarAndOpenGroup(handleHrManagementClick, isHrManagementOpen),
      },
      {
        key: 'sales',
        label: 'Sales',
        icon: ShoppingBag,
        active: isSalesTabActive,
        visible: isSalesGroupVisible,
        onClick: () => expandSidebarAndOpenGroup(handleSalesManagementClick, isSalesManagementOpen),
      },
      {
        key: 'purchase',
        label: 'Purchase',
        icon: PackageCheck,
        active: isPurchaseTabActive,
        visible: isPurchaseGroupVisible,
        onClick: () =>
          expandSidebarAndOpenGroup(handlePurchaseManagementClick, isPurchaseManagementOpen),
      },
      {
        key: 'inventory',
        label: 'Inventory',
        icon: Boxes,
        active: isInventoryTabActive,
        visible: isInventoryGroupVisible,
        onClick: () =>
          expandSidebarAndOpenGroup(handleInventoryManagementClick, isInventoryManagementOpen),
      },
      {
        key: 'party',
        label: 'Party Management',
        icon: Building2,
        active: isPartyTabActive,
        visible: isPartyGroupVisible,
        onClick: () => expandSidebarAndOpenGroup(handlePartyManagementClick, isPartyManagementOpen),
      },
      {
        key: 'finance',
        label: 'Finance & Budgeting',
        icon: Wallet,
        active: isFinanceTabActive,
        visible: isFinanceGroupVisible,
        onClick: () =>
          expandSidebarAndOpenGroup(handleFinanceManagementClick, isFinanceManagementOpen),
      },
      {
        key: 'doc',
        label: 'Document & Expiry',
        icon: FileCheck,
        active: isDocExpiryTabActive,
        visible: isDocExpiryGroupVisible,
        onClick: () => expandSidebarAndOpenGroup(handleDocExpiryClick, isDocExpiryOpen),
      },
      {
        key: 'asset',
        label: 'Asset Management',
        icon: Laptop,
        active: isAssetTabActive,
        visible: isAssetGroupVisible,
        onClick: () => expandSidebarAndOpenGroup(handleAssetManagementClick, isAssetManagementOpen),
      },
      {
        key: 'request',
        label: 'Request',
        icon: ClipboardList,
        active: isRequestTabActive,
        visible: isRequestGroupVisible,
        onClick: () => expandSidebarAndOpenGroup(handleRequestClick, isRequestOpen),
      },
      {
        key: 'settings',
        label: 'System Settings',
        icon: SettingsIcon,
        active: isSettingsTabActive,
        visible: isSettingsGroupVisible,
        onClick: () => expandSidebarAndOpenGroup(handleSettingsClick, isSettingsOpen),
      },
    ];

    return (
      <aside className="w-16 bg-[#0E4D40] border-r border-[#0A3A30] flex flex-col justify-between py-3.5 px-2 select-none shrink-0 transition-all duration-200">
        <div className="space-y-2 overflow-y-auto flex flex-col items-center">
          <button
            type="button"
            onClick={toggleMinimized}
            title="Maximize side menu"
            aria-label="Maximize side menu"
            className="w-10 h-10 rounded-xl flex items-center justify-center text-emerald-100/85 hover:bg-white/15 hover:text-white border border-white/20 transition-colors cursor-pointer mb-1"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>

          <div className="w-8 h-px bg-white/15" />

          {railItems
            .filter((item) => item.visible)
            .map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={item.onClick}
                  title={item.label}
                  aria-label={item.label}
                  className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                    item.active
                      ? 'bg-white text-[#0E4D40] border border-white shadow-2xs'
                      : 'text-emerald-100/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </button>
              );
            })}
        </div>

        <div className="pt-3 border-t border-white/15 flex justify-center">
          <span
            title={`Casbiro Solutions © ${new Date().getFullYear()}`}
            className="text-[10px] font-bold text-emerald-100/60 tracking-wider"
          >
            CS
          </span>
        </div>
      </aside>
    );
  }

  return (
    <aside className="w-72 bg-[#0E4D40] border-r border-[#0A3A30] flex flex-col justify-between p-3.5 select-none shrink-0 transition-all duration-200">
      <div className="space-y-1.5 overflow-y-auto pr-0.5">
        <div className="px-2 py-1.5 text-[10px] font-bold text-emerald-100/70 uppercase tracking-widest flex items-center justify-between gap-2">
          <span className="truncate">ERP Navigation</span>
          <div className="flex items-center space-x-1.5 shrink-0">
            {areAnyGroupsOpen && (
              <button
                type="button"
                onClick={handleCollapseAll}
                title="Collapse active menu"
                className="text-[10px] text-emerald-100/85 hover:text-white hover:underline normal-case font-semibold cursor-pointer transition-colors"
              >
                Collapse
              </button>
            )}
            <span className={`text-[9px] px-1.5 py-0.2 rounded-full bg-white/15 text-emerald-50 border-white/25`}>
              {currentUser.role}
            </span>
            <button
              type="button"
              onClick={toggleMinimized}
              title="Minimize side menu"
              aria-label="Minimize side menu"
              className="p-1 rounded-md text-emerald-100/85 hover:bg-white/15 hover:text-white transition-colors cursor-pointer"
            >
              <PanelLeftClose className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 1. Dashboard */}
        {isDashboardVisible && (
          <button
            onClick={() => onTabChange('dashboard')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
              activeTab === 'dashboard'
                ? 'bg-white text-[#0E4D40] font-semibold border border-white shadow-2xs'
                : 'text-white/90 hover:bg-white/10 hover:text-white'
            }`}
          >
            <div className="flex items-center space-x-3">
              <LayoutDashboard
                className={`w-4 h-4 ${
                  activeTab === 'dashboard' ? 'text-[#0E4D40]' : 'text-emerald-200/80'
                }`}
              />
              <span>
                {currentUser.role === 'Staff' || currentUser.userType === 'Staff'
                  ? 'Staff Dashboard & Tasks'
                  : 'Executive Dashboard'}
              </span>
            </div>
          </button>
        )}

        {/* 2. Group: Lead Management */}
        {isLeadGroupVisible && (
          <div className="pt-1">
            {/* Group Header Button with Accordion Toggle */}
            <button
              type="button"
              onClick={handleLeadManagementClick}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                isLeadTabActive
                  ? 'bg-white/15 text-white border border-white/25'
                  : 'text-white/90 hover:bg-white/10 hover:text-white'
              }`}
              title="Lead Management (Click to navigate, Chevron to toggle)"
            >
              <div className="flex items-center space-x-3">
                <Briefcase
                  className={`w-4 h-4 ${
                    isLeadTabActive ? 'text-white' : 'text-emerald-200/80'
                  }`}
                />
                <span>Lead Management</span>
              </div>

              <div
                role="button"
                tabIndex={0}
                onClick={toggleLeadManagementOnly}
                title={isLeadManagementOpen ? 'Collapse Lead Management' : 'Expand Lead Management'}
                className="p-1 hover:bg-white/15 rounded-md transition-colors"
              >
                {isLeadManagementOpen ? (
                  <ChevronDown className="w-4 h-4 text-emerald-200/80" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-emerald-200/80" />
                )}
              </div>
            </button>

            {/* Group Children */}
            {isLeadManagementOpen && (
              <div className="mt-1 ml-4 pl-2.5 border-l-2 border-white/20 space-y-1 animate-in fade-in duration-150">
                {visibleLeadItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => onTabChange(item.id)}
                      title={item.label}
                      className={`w-full flex items-center px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                        isActive
                          ? 'bg-white text-[#0E4D40] font-bold border border-white shadow-2xs'
                          : 'text-emerald-50/85 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center space-x-2.5 min-w-0 w-full">
                        <Icon
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isActive ? 'text-[#0E4D40]' : 'text-emerald-200/80'
                          }`}
                        />
                        <span className="truncate text-left">{item.label}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 3. Group: HR Management (Direct Attendance & Leave for Self-Service Staff) */}
        {isHrGroupVisible &&
          !isHrDashboardVisible &&
          visibleRecruitmentItems.length === 0 &&
          visibleHrSubsequentItems.length === 1 &&
          visibleHrSubsequentItems[0].id === 'hr-attendance' ? (
          <div className="pt-1">
            <button
              type="button"
              onClick={() => onTabChange('hr-attendance')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                activeTab === 'hr-attendance'
                  ? 'bg-white text-[#0E4D40] font-semibold border border-white shadow-2xs'
                  : 'text-white/90 hover:bg-white/10 hover:text-white'
              }`}
            >
              <div className="flex items-center space-x-3">
                <Clock
                  className={`w-4 h-4 ${
                    activeTab === 'hr-attendance' ? 'text-[#0E4D40]' : 'text-emerald-200/80'
                  }`}
                />
                <span>Attendance &amp; Leave</span>
              </div>
            </button>
          </div>
        ) : isHrGroupVisible && (
          <div className="pt-1">
            <button
              type="button"
              onClick={handleHrManagementClick}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                isHrTabActive
                  ? 'bg-white/15 text-white border border-white/25'
                  : 'text-white/90 hover:bg-white/10 hover:text-white'
              }`}
              title="HR Management (Click to navigate, Chevron to toggle)"
            >
              <div className="flex items-center space-x-3">
                <UserCheck
                  className={`w-4 h-4 ${
                    isHrTabActive ? 'text-white' : 'text-emerald-200/80'
                  }`}
                />
                <span>HR Management</span>
              </div>

              <div
                role="button"
                tabIndex={0}
                onClick={toggleHrManagementOnly}
                title={isHrManagementOpen ? 'Collapse HR Management' : 'Expand HR Management'}
                className="p-1 hover:bg-white/15 rounded-md transition-colors"
              >
                {isHrManagementOpen ? (
                  <ChevronDown className="w-4 h-4 text-emerald-200/80" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-emerald-200/80" />
                )}
              </div>
            </button>

            {/* HR Group Children */}
            {isHrManagementOpen && (
              <div className="mt-1 ml-4 pl-2.5 border-l-2 border-white/20 space-y-1 animate-in fade-in duration-150">
                {/* 1. HR Overview */}
                {isHrDashboardVisible && (() => {
                  const Icon = hrOverviewItem.icon;
                  const isActive = activeTab === hrOverviewItem.id;
                  return (
                    <button
                      key={hrOverviewItem.id}
                      onClick={() => onTabChange(hrOverviewItem.id)}
                      title={hrOverviewItem.label}
                      className={`w-full flex items-center px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                        isActive
                          ? 'bg-white text-[#0E4D40] font-bold border border-white shadow-2xs'
                          : 'text-emerald-50/85 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center space-x-2.5 min-w-0 w-full">
                        <Icon
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isActive ? 'text-[#0E4D40]' : 'text-emerald-200/80'
                          }`}
                        />
                        <span className="truncate text-left">{hrOverviewItem.label}</span>
                      </div>
                    </button>
                  );
                })()}

                {/* 2. Recruitments Sub-group */}
                {visibleRecruitmentItems.length > 0 && (
                  <div className="pt-0.5">
                    <button
                      type="button"
                      onClick={handleRecruitmentsClick}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                        isRecruitmentTabActive
                          ? 'bg-white text-[#0E4D40] font-bold border border-white'
                          : 'text-emerald-50/85 hover:bg-white/10 hover:text-white'
                      }`}
                      title="Recruitments (Click to view positions, Chevron to toggle)"
                    >
                      <div className="flex items-center space-x-2.5 min-w-0">
                        <UserSearch
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isRecruitmentTabActive ? 'text-[#0E4D40]' : 'text-emerald-200/80'
                          }`}
                        />
                        <span className="truncate font-semibold">Recruitments</span>
                      </div>
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={toggleRecruitmentsOnly}
                        title={isRecruitmentsOpen ? 'Collapse Recruitments' : 'Expand Recruitments'}
                        className="p-0.5 hover:bg-white/15 rounded transition-colors"
                      >
                        {isRecruitmentsOpen ? (
                          <ChevronDown className="w-3.5 h-3.5 text-emerald-200/80 shrink-0" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 text-emerald-200/80 shrink-0" />
                        )}
                      </div>
                    </button>

                    {isRecruitmentsOpen && (
                      <div className="mt-1 ml-3 pl-2.5 border-l-2 border-white/25 space-y-0.5 animate-in fade-in duration-100">
                        {visibleRecruitmentItems.map((rec) => {
                          const Icon = rec.icon;
                          const isActive =
                            activeTab === rec.id ||
                            (rec.id === 'hr-recruitment-positions' && activeTab === 'hr-recruitment');
                          return (
                            <button
                              key={rec.id}
                              onClick={() => onTabChange(rec.id)}
                              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs font-medium transition-all cursor-pointer ${
                                isActive
                                  ? 'bg-white text-[#0E4D40] font-bold shadow-2xs'
                                  : 'text-emerald-50/85 hover:bg-white/10 hover:text-white'
                              }`}
                              title={rec.label}
                            >
                              <div className="flex items-center space-x-2 min-w-0">
                                <Icon
                                  className={`w-3.5 h-3.5 shrink-0 ${
                                    isActive ? 'text-[#0E4D40]' : 'text-emerald-200/80'
                                  }`}
                                />
                                <span className="truncate">{rec.label}</span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* 3. Other HR Items */}
                {visibleHrSubsequentItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => onTabChange(item.id)}
                      title={item.label}
                      className={`w-full flex items-center px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                        isActive
                          ? 'bg-white text-[#0E4D40] font-bold border border-white shadow-2xs'
                          : 'text-emerald-50/85 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center space-x-2.5 min-w-0 w-full">
                        <Icon
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isActive ? 'text-[#0E4D40]' : 'text-emerald-200/80'
                          }`}
                        />
                        <span className="truncate text-left">{item.label}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Group: Sales */}
        {isSalesGroupVisible && (
          <div className="pt-1">
            <button
              type="button"
              onClick={handleSalesManagementClick}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                isSalesTabActive
                  ? 'bg-white/15 text-white border border-white/25'
                  : 'text-white/90 hover:bg-white/10 hover:text-white'
              }`}
              title="Sales (Click to navigate, Chevron to toggle)"
            >
              <div className="flex items-center space-x-2.5">
                <div
                  className={`p-1.5 rounded-lg ${
                    isSalesTabActive
                      ? 'bg-white text-[#0E4D40] shadow-2xs'
                      : 'bg-white/15 text-emerald-50'
                  }`}
                >
                  <Receipt className="w-4 h-4" />
                </div>
                <span className="font-semibold text-xs tracking-tight">Sales</span>
              </div>
              <div
                role="button"
                tabIndex={0}
                onClick={toggleSalesManagementOnly}
                title={isSalesManagementOpen ? 'Collapse Sales' : 'Expand Sales'}
                className="p-1 hover:bg-white/15 rounded-md transition-colors"
              >
                {isSalesManagementOpen ? (
                  <ChevronDown className="w-4 h-4 text-emerald-200/80" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-emerald-200/80" />
                )}
              </div>
            </button>

            {isSalesManagementOpen && (
              <div className="mt-1 ml-4 pl-2.5 border-l-2 border-white/20 space-y-1 animate-in fade-in duration-150">
                {visibleSalesItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => onTabChange(item.id)}
                      title={item.label}
                      className={`w-full flex items-center px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                        isActive
                          ? 'bg-white text-[#0E4D40] font-bold border border-white shadow-2xs'
                          : 'text-emerald-50/85 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center space-x-2.5 min-w-0 w-full">
                        <Icon
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isActive ? 'text-[#0E4D40]' : 'text-emerald-200/80'
                          }`}
                        />
                        <span className="truncate text-left">{item.label}</span>
                      </div>
                    </button>
                  );
                })}

                {/* Sales Reports Sub-group */}
                {visibleSalesReportItems.length > 0 && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={handleSalesReportsClick}
                      className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-50/85 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                      title="Sales Reports (Click to navigate, Chevron to toggle)"
                    >
                      <div className="flex items-center space-x-2">
                        <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
                        <span>Reports</span>
                      </div>
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={toggleSalesReportsOnly}
                        title={isSalesReportsOpen ? 'Collapse Reports' : 'Expand Reports'}
                        className="p-0.5 hover:bg-white/15 rounded transition-colors"
                      >
                        {isSalesReportsOpen ? (
                          <ChevronDown className="w-4 h-4 text-emerald-200/80" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-emerald-200/80" />
                        )}
                      </div>
                    </button>

                    {isSalesReportsOpen && (
                      <div className="mt-1 ml-3 pl-2 border-l border-white/20 space-y-0.5 animate-in fade-in duration-100">
                        {visibleSalesReportItems.map((rpt) => {
                          const Icon = rpt.icon;
                          const isActive = activeTab === rpt.id;
                          return (
                            <button
                              key={rpt.id}
                              onClick={() => onTabChange(rpt.id)}
                              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-[11px] font-medium transition-all cursor-pointer ${
                                isActive
                                  ? 'bg-white text-[#0E4D40] font-bold shadow-2xs'
                                  : 'text-emerald-100/80 hover:bg-white/10 hover:text-white'
                              }`}
                            >
                              <div className="flex items-center space-x-2 min-w-0">
                                <Icon
                                  className={`w-3 h-3 shrink-0 ${
                                    isActive ? 'text-[#0E4D40]' : 'text-emerald-200/80'
                                  }`}
                                />
                                <span className="truncate">{rpt.label}</span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Group: Purchase */}
        {isPurchaseGroupVisible && (
        <div className="pt-1">
          <button
            type="button"
            onClick={handlePurchaseManagementClick}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              isPurchaseTabActive
                ? 'bg-white/15 text-white border border-white/25'
                : 'text-white/90 hover:bg-white/10 hover:text-white'
            }`}
            title="Purchase (Click to navigate, Chevron to toggle)"
          >
            <div className="flex items-center space-x-2.5">
              <div
                className={`p-1.5 rounded-lg ${
                  isPurchaseTabActive
                    ? 'bg-white text-[#0E4D40] shadow-2xs'
                    : 'bg-white/15 text-emerald-50'
                }`}
              >
                <ShoppingBag className="w-4 h-4" />
              </div>
              <span className="font-semibold text-xs tracking-tight">Purchase</span>
            </div>
            <div
              role="button"
              tabIndex={0}
              onClick={togglePurchaseManagementOnly}
              title={isPurchaseManagementOpen ? 'Collapse Purchase' : 'Expand Purchase'}
              className="p-1 hover:bg-white/15 rounded-md transition-colors"
            >
              {isPurchaseManagementOpen ? (
                <ChevronDown className="w-4 h-4 text-emerald-200/80" />
              ) : (
                <ChevronRight className="w-4 h-4 text-emerald-200/80" />
              )}
            </div>
          </button>

          {isPurchaseManagementOpen && (
            <div className="mt-1 ml-4 pl-2.5 border-l-2 border-white/20 space-y-1 animate-in fade-in duration-150">
              {visiblePurchaseItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => onTabChange(item.id)}
                    title={item.label}
                    className={`w-full flex items-center px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      isActive
                        ? 'bg-white text-[#0E4D40] font-bold border border-white shadow-2xs'
                        : 'text-emerald-50/85 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center space-x-2.5 min-w-0 w-full">
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isActive ? 'text-[#0E4D40]' : 'text-emerald-200/80'
                        }`}
                      />
                      <span className="truncate text-left">{item.label}</span>
                    </div>
                  </button>
                );
              })}

              {/* Purchase Reports Sub-group */}
              {visiblePurchaseReportItems.length > 0 && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={handlePurchaseReportsClick}
                  className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-50/85 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                  title="Purchase Reports (Click to navigate, Chevron to toggle)"
                >
                  <div className="flex items-center space-x-2">
                    <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Reports</span>
                  </div>
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={togglePurchaseReportsOnly}
                    title={isPurchaseReportsOpen ? 'Collapse Reports' : 'Expand Reports'}
                    className="p-0.5 hover:bg-white/15 rounded transition-colors"
                  >
                    {isPurchaseReportsOpen ? (
                      <ChevronDown className="w-3.5 h-3.5 text-emerald-200/80" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-emerald-200/80" />
                    )}
                  </div>
                </button>

                {isPurchaseReportsOpen && (
                  <div className="mt-1 ml-3 pl-2 border-l border-white/20 space-y-0.5 animate-in fade-in duration-100">
                    {visiblePurchaseReportItems.map((rpt) => {
                      const Icon = rpt.icon;
                      const isActive = activeTab === rpt.id;
                      return (
                        <button
                          key={rpt.id}
                          onClick={() => onTabChange(rpt.id)}
                          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-[11px] font-medium transition-all cursor-pointer ${
                            isActive
                              ? 'bg-white text-[#0E4D40] font-bold shadow-2xs'
                              : 'text-emerald-100/80 hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          <div className="flex items-center space-x-2 min-w-0">
                            <Icon
                              className={`w-3 h-3 shrink-0 ${
                                isActive ? 'text-[#0E4D40]' : 'text-emerald-200/80'
                              }`}
                            />
                            <span className="truncate">{rpt.label}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
              )}
            </div>
          )}
        </div>
        )}

        {/* Group: Item Master & Inventory */}
        {isInventoryGroupVisible && (
        <div className="pt-1">
          <button
            type="button"
            onClick={handleInventoryManagementClick}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              isInventoryTabActive
                ? 'bg-white/15 text-white border border-white/25'
                : 'text-white/90 hover:bg-white/10 hover:text-white'
            }`}
            title="Item Master & Inventory (Click to navigate, Chevron to toggle)"
          >
            <div className="flex items-center space-x-2.5">
              <div
                className={`p-1.5 rounded-lg ${
                  isInventoryTabActive
                    ? 'bg-white text-[#0E4D40] shadow-2xs'
                    : 'bg-amber-50 text-amber-800'
                }`}
              >
                <Boxes className="w-4 h-4" />
              </div>
              <span className="font-semibold text-xs tracking-tight">Item Master & Inventory</span>
            </div>
            <div
              role="button"
              tabIndex={0}
              onClick={toggleInventoryManagementOnly}
              title={isInventoryManagementOpen ? 'Collapse Item Master & Inventory' : 'Expand Item Master & Inventory'}
              className="p-1 hover:bg-white/15 rounded-md transition-colors"
            >
              {isInventoryManagementOpen ? (
                <ChevronDown className="w-4 h-4 text-emerald-200/80" />
              ) : (
                <ChevronRight className="w-4 h-4 text-emerald-200/80" />
              )}
            </div>
          </button>

          {isInventoryManagementOpen && (
            <div className="mt-1 ml-4 pl-2.5 border-l-2 border-white/20 space-y-1 animate-in fade-in duration-150">
              {visibleInventoryItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  activeTab === item.id ||
                  (item.id === 'inventory-items' &&
                    (activeTab === 'inventory' ||
                      activeTab === 'item-master' ||
                      activeTab === 'finance-item-master'));
                return (
                  <button
                    key={item.id}
                    onClick={() => onTabChange(item.id)}
                    title={item.label}
                    className={`w-full flex items-center px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      isActive
                        ? 'bg-white text-[#0E4D40] font-bold border border-white shadow-2xs'
                        : 'text-emerald-50/85 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center space-x-2.5 min-w-0 w-full">
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isActive ? 'text-[#0E4D40]' : 'text-emerald-200/80'
                        }`}
                      />
                      <span className="truncate text-left">{item.label}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
        )}

        {/* Group: Party Management */}
        {isPartyGroupVisible && (
        <div className="pt-1">
          <button
            type="button"
            onClick={handlePartyManagementClick}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              isPartyTabActive
                ? 'bg-white/15 text-white border border-white/25'
                : 'text-white/90 hover:bg-white/10 hover:text-white'
            }`}
            title="Party Management (Click to navigate, Chevron to toggle)"
          >
            <div className="flex items-center space-x-2.5">
              <div
                className={`p-1.5 rounded-lg ${
                  isPartyTabActive
                    ? 'bg-white text-[#0E4D40] shadow-2xs'
                    : 'bg-purple-50 text-purple-700'
                }`}
              >
                <Users className="w-4 h-4" />
              </div>
              <span className="font-semibold text-xs tracking-tight">Party Management</span>
            </div>
            <div
              role="button"
              tabIndex={0}
              onClick={togglePartyManagementOnly}
              title={isPartyManagementOpen ? 'Collapse Party Management' : 'Expand Party Management'}
              className="p-1 hover:bg-white/15 rounded-md transition-colors"
            >
              {isPartyManagementOpen ? (
                <ChevronDown className="w-4 h-4 text-emerald-200/80" />
              ) : (
                <ChevronRight className="w-4 h-4 text-emerald-200/80" />
              )}
            </div>
          </button>

          {isPartyManagementOpen && (
            <div className="mt-1 ml-4 pl-2.5 border-l-2 border-white/20 space-y-1 animate-in fade-in duration-150">
              {visiblePartyItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  activeTab === item.id ||
                  (item.id === 'party-management' && activeTab === 'finance-parties') ||
                  (item.id === 'party-ledger' && activeTab === 'finance-party-ledger');
                return (
                  <button
                    key={item.id}
                    onClick={() => onTabChange(item.id)}
                    title={item.label}
                    className={`w-full flex items-center px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      isActive
                        ? 'bg-white text-[#0E4D40] font-bold border border-white shadow-2xs'
                        : 'text-emerald-50/85 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center space-x-2.5 min-w-0 w-full">
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isActive ? 'text-[#0E4D40]' : 'text-emerald-200/80'
                        }`}
                      />
                      <span className="truncate text-left">{item.label}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
        )}

        {/* 4. Group: Finance & Budgeting */}
        {isFinanceGroupVisible && (
        <div className="pt-1">
          <button
            type="button"
            onClick={handleFinanceManagementClick}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              isFinanceTabActive
                ? 'bg-white/15 text-white border border-white/25'
                : 'text-white/90 hover:bg-white/10 hover:text-white'
            }`}
            title="Finance & Accounts (Click to navigate, Chevron to toggle)"
          >
            <div className="flex items-center space-x-2.5">
              <div
                className={`p-1.5 rounded-lg ${
                  isFinanceTabActive
                    ? 'bg-white text-[#0E4D40] shadow-2xs'
                    : 'bg-white/15 text-emerald-50'
                }`}
              >
                <Wallet className="w-4 h-4" />
              </div>
              <span className="font-semibold text-xs tracking-tight">Finance & Accounts</span>
            </div>
            <div
              role="button"
              tabIndex={0}
              onClick={toggleFinanceManagementOnly}
              title={isFinanceManagementOpen ? 'Collapse Finance & Accounts' : 'Expand Finance & Accounts'}
              className="p-1 hover:bg-white/15 rounded-md transition-colors"
            >
              {isFinanceManagementOpen ? (
                <ChevronDown className="w-4 h-4 text-emerald-200/80" />
              ) : (
                <ChevronRight className="w-4 h-4 text-emerald-200/80" />
              )}
            </div>
          </button>

          {isFinanceManagementOpen && (
            <div className="mt-1 ml-4 pl-2.5 border-l-2 border-white/20 space-y-1 animate-in fade-in duration-150">
              {visibleFinanceItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => onTabChange(item.id)}
                    title={item.label}
                    className={`w-full flex items-center px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      isActive
                        ? 'bg-white text-[#0E4D40] font-bold border border-white shadow-2xs'
                        : 'text-emerald-50/85 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center space-x-2.5 min-w-0 w-full">
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isActive ? 'text-[#0E4D40]' : 'text-emerald-200/80'
                        }`}
                      />
                      <span className="truncate text-left">{item.label}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
        )}

        {/* 5. Group: Document & Expiry Management */}
        {isDocExpiryGroupVisible && (
        <div className="pt-1">
          <button
            type="button"
            onClick={handleDocExpiryClick}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              isDocExpiryTabActive
                ? 'bg-white/15 text-white border border-white/25'
                : 'text-white/90 hover:bg-white/10 hover:text-white'
            }`}
            title="Document & Expiry (Click to navigate, Chevron to toggle)"
          >
            <div className="flex items-center space-x-3">
              <FileCheck
                className={`w-4 h-4 ${
                  isDocExpiryTabActive ? 'text-white' : 'text-emerald-200/80'
                }`}
              />
              <span className="truncate">Document & Expiry</span>
            </div>

            <div
              role="button"
              tabIndex={0}
              onClick={toggleDocExpiryOnly}
              title={isDocExpiryOpen ? 'Collapse Document & Expiry' : 'Expand Document & Expiry'}
              className="p-1 hover:bg-white/15 rounded-md transition-colors shrink-0"
            >
              {isDocExpiryOpen ? (
                <ChevronDown className="w-4 h-4 text-emerald-200/80" />
              ) : (
                <ChevronRight className="w-4 h-4 text-emerald-200/80" />
              )}
            </div>
          </button>

          {/* Document & Expiry Children */}
          {isDocExpiryOpen && (
            <div className="mt-1 ml-4 pl-2.5 border-l-2 border-white/20 space-y-1 animate-in fade-in duration-150">
              {visibleDocExpiryItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  activeTab === item.id ||
                  (item.id === 'doc-dashboard' && activeTab === 'doc-expiry');
                return (
                  <button
                    key={item.id}
                    onClick={() => onTabChange(item.id)}
                    title={item.label}
                    className={`w-full flex items-center px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      isActive
                        ? 'bg-white text-[#0E4D40] font-bold border border-white shadow-2xs'
                        : 'text-emerald-50/85 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center space-x-2.5 min-w-0 w-full">
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isActive ? 'text-[#0E4D40]' : 'text-emerald-200/80'
                        }`}
                      />
                      <span className="truncate text-left">{item.label}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
        )}

        {/* 5. Group: Asset Management */}
        {isAssetGroupVisible && (
        <div className="pt-1">
          <button
            type="button"
            onClick={handleAssetManagementClick}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              isAssetTabActive
                ? 'bg-white/15 text-white border border-white/25'
                : 'text-white/90 hover:bg-white/10 hover:text-white'
            }`}
            title="Asset Management (Click to navigate, Chevron to toggle)"
          >
            <div className="flex items-center space-x-3">
              <Laptop
                className={`w-4 h-4 ${
                  isAssetTabActive ? 'text-white' : 'text-emerald-200/80'
                }`}
              />
              <span className="truncate">Asset Management</span>
            </div>

            <div
              role="button"
              tabIndex={0}
              onClick={toggleAssetManagementOnly}
              title={isAssetManagementOpen ? 'Collapse Asset Management' : 'Expand Asset Management'}
              className="p-1 hover:bg-white/15 rounded-md transition-colors shrink-0"
            >
              {isAssetManagementOpen ? (
                <ChevronDown className="w-4 h-4 text-emerald-200/80" />
              ) : (
                <ChevronRight className="w-4 h-4 text-emerald-200/80" />
              )}
            </div>
          </button>

          {/* Asset Management Children */}
          {isAssetManagementOpen && (
            <div className="mt-1 ml-4 pl-2.5 border-l-2 border-white/20 space-y-1 animate-in fade-in duration-150">
              {visibleAssetItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  activeTab === item.id ||
                  (item.id === 'asset-overview' && activeTab === 'assets');
                return (
                  <button
                    key={item.id}
                    onClick={() => onTabChange(item.id)}
                    title={item.label}
                    className={`w-full flex items-center px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      isActive
                        ? 'bg-white text-[#0E4D40] font-bold border border-white shadow-2xs'
                        : 'text-emerald-50/85 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center space-x-2.5 min-w-0 w-full">
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isActive ? 'text-[#0E4D40]' : 'text-emerald-200/80'
                        }`}
                      />
                      <span className="truncate text-left">{item.label}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
        )}

        {/* Group: Request */}
        {isRequestGroupVisible && (
        <div className="pt-1">
          <button
            type="button"
            onClick={handleRequestClick}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              isRequestTabActive
                ? 'bg-white/15 text-white border border-white/25'
                : 'text-white/90 hover:bg-white/10 hover:text-white'
            }`}
            title="Request (Click to navigate, Chevron to toggle)"
          >
            <div className="flex items-center space-x-3">
              <ClipboardList
                className={`w-4 h-4 ${
                  isRequestTabActive ? 'text-white' : 'text-emerald-200/80'
                }`}
              />
              <span className="truncate">Request</span>
            </div>

            <div
              role="button"
              tabIndex={0}
              onClick={toggleRequestOnly}
              title={isRequestOpen ? 'Collapse Request' : 'Expand Request'}
              className="p-1 hover:bg-white/15 rounded-md transition-colors shrink-0"
            >
              {isRequestOpen ? (
                <ChevronDown className="w-4 h-4 text-emerald-200/80" />
              ) : (
                <ChevronRight className="w-4 h-4 text-emerald-200/80" />
              )}
            </div>
          </button>

          {isRequestOpen && (
            <div className="mt-1 ml-4 pl-2.5 border-l-2 border-white/20 space-y-1 animate-in fade-in duration-150">
              {visibleRequestItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onTabChange(item.id)}
                    title={item.label}
                    className={`w-full flex items-center px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      isActive
                        ? 'bg-white text-[#0E4D40] font-bold border border-white shadow-2xs'
                        : 'text-emerald-50/85 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center space-x-2.5 min-w-0 w-full">
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isActive ? 'text-[#0E4D40]' : 'text-emerald-200/80'
                        }`}
                      />
                      <span className="truncate text-left">{item.label}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
        )}

        {/* 6. Group: Settings */}
        {isSettingsGroupVisible && (
        <div className="pt-1">
          <button
            type="button"
            onClick={handleSettingsClick}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              isSettingsTabActive
                ? 'bg-white/15 text-white border border-white/25'
                : 'text-white/90 hover:bg-white/10 hover:text-white'
            }`}
            title="System Settings (Click to navigate, Chevron to toggle)"
          >
            <div className="flex items-center space-x-3">
              <SettingsIcon
                className={`w-4 h-4 ${
                  isSettingsTabActive ? 'text-white' : 'text-emerald-200/80'
                }`}
              />
              <span>System Settings</span>
            </div>

            <div
              role="button"
              tabIndex={0}
              onClick={toggleSettingsOnly}
              title={isSettingsOpen ? 'Collapse System Settings' : 'Expand System Settings'}
              className="p-1 hover:bg-white/15 rounded-md transition-colors"
            >
              {isSettingsOpen ? (
                <ChevronDown className="w-4 h-4 text-emerald-200/80" />
              ) : (
                <ChevronRight className="w-4 h-4 text-emerald-200/80" />
              )}
            </div>
          </button>

          {/* Group Children: Settings Sub-Buttons */}
          {isSettingsOpen && (
            <div className="mt-1 ml-4 pl-2.5 border-l-2 border-white/20 space-y-1 animate-in fade-in duration-150">
              {(() => {
                const settingsSubGroups: Array<{
                  key: string;
                  label: string;
                  icon: React.ComponentType<{ className?: string }>;
                  itemIds: SettingsSubTab[];
                }> = [
                  { key: 'company', label: 'Company', icon: Building2, itemIds: ['company'] },
                  {
                    key: 'proposals',
                    label: 'Proposals',
                    icon: FileText,
                    itemIds: ['proposal', 'templates'],
                  },
                  { key: 'users', label: 'Users', icon: Users, itemIds: ['users'] },
                  { key: 'automation', label: 'Automation', icon: Bell, itemIds: ['integrations'] },
                  { key: 'designs', label: 'Designs', icon: Sparkles, itemIds: ['themes'] },
                  {
                    key: 'setup-master',
                    label: 'Setup Master',
                    icon: Layers,
                    itemIds: ['pricing', 'import'],
                  },
                ];

                return settingsSubGroups.map((group) => {
                  const groupItems = group.itemIds
                    .map((id) => visibleSettingsItems.find((s) => s.id === id))
                    .filter((item): item is (typeof visibleSettingsItems)[number] => Boolean(item));

                  if (groupItems.length === 0) return null;

                  const GroupIcon = group.icon;
                  const isOpen = Boolean(openSettingsSubGroups[group.key]);
                  const isGroupActive =
                    activeTab === 'settings' && groupItems.some((item) => item.id === settingsSubTab);

                  return (
                    <div key={`settings-group-${group.key}`} className="pt-0.5">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenSettingsSubGroups((prev) => ({
                            ...prev,
                            [group.key]: !prev[group.key],
                          }))
                        }
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer text-left ${
                          isGroupActive && !isOpen
                            ? 'bg-white text-[#0E4D40] font-bold border border-white shadow-2xs'
                            : isGroupActive
                              ? 'bg-white/15 text-white font-semibold'
                              : 'text-emerald-50/85 hover:bg-white/10 hover:text-white'
                        }`}
                        title={group.label}
                      >
                        <div className="flex items-center space-x-2.5 min-w-0">
                          <GroupIcon
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isGroupActive && !isOpen ? 'text-[#0E4D40]' : 'text-emerald-200/80'
                            }`}
                          />
                          <span className="truncate font-semibold">{group.label}</span>
                        </div>
                        {isOpen ? (
                          <ChevronDown
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isGroupActive && !isOpen ? 'text-[#0E4D40]' : 'text-emerald-200/80'
                            }`}
                          />
                        ) : (
                          <ChevronRight
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isGroupActive && !isOpen ? 'text-[#0E4D40]' : 'text-emerald-200/80'
                            }`}
                          />
                        )}
                      </button>

                      {isOpen && (
                        <div className="mt-1 ml-3 pl-2.5 border-l-2 border-white/25 space-y-0.5 animate-in fade-in duration-100">
                          {groupItems.map((subItem) => {
                            const SubIcon = subItem.icon;
                            const isSubActive =
                              activeTab === 'settings' && settingsSubTab === subItem.id;
                            return (
                              <button
                                key={subItem.id}
                                type="button"
                                onClick={() => {
                                  if (onSettingsSubTabChange) {
                                    onSettingsSubTabChange(subItem.id);
                                  }
                                  onTabChange('settings');
                                }}
                                className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs font-medium transition-all cursor-pointer text-left ${
                                  isSubActive
                                    ? 'bg-white text-[#0E4D40] font-bold shadow-2xs'
                                    : 'text-emerald-50/85 hover:bg-white/10 hover:text-white'
                                }`}
                                title={subItem.label}
                              >
                                <div className="flex items-center space-x-2 min-w-0">
                                  <SubIcon
                                    className={`w-3.5 h-3.5 shrink-0 ${
                                      isSubActive ? 'text-[#0E4D40]' : 'text-emerald-200/80'
                                    }`}
                                  />
                                  <span className="truncate">{subItem.label}</span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                });
              })()}

              {isHrSettingsVisible && (
                <button
                  type="button"
                  onClick={() => onTabChange('hr-settings')}
                  title="HR Configuration"
                  className={`w-full flex items-center px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer text-left mt-0.5 ${
                    activeTab === 'hr-settings'
                      ? 'bg-white text-[#0E4D40] font-bold border border-white shadow-2xs'
                      : 'text-emerald-50/85 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <div className="flex items-center space-x-2.5 min-w-0 w-full">
                    <Sliders
                      className={`w-3.5 h-3.5 shrink-0 ${
                        activeTab === 'hr-settings' ? 'text-[#0E4D40]' : 'text-emerald-200/80'
                      }`}
                    />
                    <span className="truncate font-semibold">HR Configuration</span>
                  </div>
                </button>
              )}
            </div>
          )}
        </div>
        )}
      </div>

      {/* Bottom Footer */}
      <div className="pt-3 border-t border-white/15">
        <div className="px-2 text-center text-[10px] uppercase font-semibold text-emerald-100/60 tracking-wider">
          Casbiro Solutions &copy; {new Date().getFullYear()}
        </div>
      </div>
    </aside>
  );
};
