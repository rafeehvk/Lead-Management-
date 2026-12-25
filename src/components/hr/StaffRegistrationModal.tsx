import React, { useState, useEffect } from 'react';
import {
  X,
  User,
  MapPin,
  Briefcase,
  Award,
  GraduationCap,
  Users,
  CreditCard,
  FileText,
  Shield,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  Plus,
  Trash2,
  Upload,
  Check,
  Building,
  Calendar,
  Phone,
  Mail,
  Lock,
  Sparkles,
  AlertCircle,
  FileCheck,
  Maximize2,
  Minimize2,
  Download,
  Printer,
  Eye,
  EyeOff,
  Copy,
  Key,
  RefreshCw,
  Edit2,
  FilePlus,
  Paperclip,
  Clock,
} from 'lucide-react';
import {
  StaffMember,
  EmploymentType,
  EmploymentStatus,
  StaffExperienceRecord,
  StaffQualificationRecord,
  StaffFamilyContact,
  StaffSalaryDetails,
  StaffDocument,
  StaffDocumentReference,
  DepartmentMaster,
  BranchMaster,
  AllowanceItem,
  DeductionItem,
} from '../../types/hr';
import { PrintableStaffOnboarding } from './PrintableStaffOnboarding';
import { ProfilePhotoUploader } from '../ProfilePhotoUploader';
import { generateHrPdfFromElement, printHrDocument } from '../../utils/hrPdfGenerator';
import { hrStorage } from '../../services/hrStorageService';
import { storage } from '../../services/storageService';
import { ONBOARDING_ASSIGNABLE_MODULES, normalizeAssignedModulesForUser } from '../../utils/menuPermissions';

export type StaffTabKey =
  | 'personal'
  | 'address'
  | 'employment'
  | 'experience'
  | 'qualifications'
  | 'family'
  | 'bankPayroll'
  | 'documents'
  | 'systemAccess'
  | 'verification';

export type TabKey = StaffTabKey;

export interface StaffRegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (staffData: Partial<StaffMember>) => void;
  existingStaffCount: number;
  staffToEdit?: StaffMember | null;
  prefillStaffData?: Partial<StaffMember> | null;
  initialTab?: StaffTabKey;
}

interface TabConfig {
  key: TabKey;
  label: string;
  shortLabel: string;
  icon: React.ElementType;
}

const TABS: TabConfig[] = [
  { key: 'personal', label: '1. Personal Information', shortLabel: 'Personal', icon: User },
  { key: 'address', label: '2. Address Information', shortLabel: 'Address', icon: MapPin },
  { key: 'employment', label: '3. Employment Details', shortLabel: 'Employment', icon: Briefcase },
  { key: 'experience', label: '4. Experience History', shortLabel: 'Experience', icon: Award },
  { key: 'qualifications', label: '5. Qualifications', shortLabel: 'Qualifications', icon: GraduationCap },
  { key: 'family', label: '6. Family Contacts', shortLabel: 'Family', icon: Users },
  { key: 'bankPayroll', label: '7. Bank & Payroll', shortLabel: 'Bank & Payroll', icon: CreditCard },
  { key: 'documents', label: '8. Documents', shortLabel: 'Documents', icon: FileText },
  { key: 'systemAccess', label: '9. System & Access', shortLabel: 'System Access', icon: Shield },
  { key: 'verification', label: '10. Verification & Sign-off', shortLabel: 'Verification', icon: CheckCircle2 },
];

export const StaffRegistrationModal: React.FC<StaffRegistrationModalProps> = ({
  isOpen,
  onClose,
  onSave,
  existingStaffCount,
  staffToEdit,
  prefillStaffData,
  initialTab = 'personal',
}) => {
  const isEditMode = Boolean(staffToEdit);
  const isPrefillMode = Boolean(!staffToEdit && prefillStaffData);
  const [activeTab, setActiveTab] = useState<TabKey>(initialTab || 'personal');

  // Department Master table integration & continuous ID generation: CB/{DeptCode}/{ContinuesNumber}
  const [departmentsList] = useState<DepartmentMaster[]>(() => {
    const d = hrStorage.getDepartmentsMaster();
    return Array.isArray(d) ? d : [];
  });
  const [branchesList, setBranchesList] = useState<BranchMaster[]>(() => {
    const b = hrStorage.getBranchesMaster();
    return Array.isArray(b) ? b : [];
  });
  const [isQuickAddBranchOpen, setIsQuickAddBranchOpen] = useState(false);
  const [newBranchNameInput, setNewBranchNameInput] = useState('');
  const [newBranchCodeInput, setNewBranchCodeInput] = useState('');
  const [newBranchCityInput, setNewBranchCityInput] = useState('');
  const initialDept = (Array.isArray(departmentsList) && departmentsList[0]) || { departmentCode: '101', departmentName: 'Operations', reporting: 'Ramesh Nambiar' };
  const [departmentCode, setDepartmentCode] = useState(initialDept.departmentCode);

  // Auto-generate next employee ID in required format: CB/Department ID/Continues Number
  const nextId = hrStorage.generateNextEmployeeId(initialDept.departmentCode);

  // 1. Personal Information State
  const [staffId, setStaffId] = useState(nextId);
  const [fullName, setFullName] = useState('');
  const [profilePhoto, setProfilePhoto] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [nationality, setNationality] = useState('');
  const [maritalStatus, setMaritalStatus] = useState<'Single' | 'Married' | 'Divorced' | 'Widowed'>('Single');
  const [personalEmail, setPersonalEmail] = useState('');
  const [officialEmail, setOfficialEmail] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');
  const [emergencyContactName, setEmergencyContactName] = useState('');
  const [emergencyRelationship, setEmergencyRelationship] = useState('');

  // 2. Address Information State
  const [permanentAddress, setPermanentAddress] = useState({
    addressLine1: '',
    addressLine2: '',
    city: '',
    district: '',
    state: '',
    country: 'India',
    pinCode: '',
  });

  const [sameAsPermanent, setSameAsPermanent] = useState(true);
  const [communicationAddress, setCommunicationAddress] = useState({
    addressLine1: '',
    addressLine2: '',
    city: '',
    district: '',
    state: '',
    country: 'India',
    pinCode: '',
  });

  // 3. Employment Information State
  const [dateOfJoining, setDateOfJoining] = useState(new Date().toISOString().split('T')[0]);
  const [department, setDepartment] = useState('Operations');
  const [position, setPosition] = useState('');
  const [employeeCategory, setEmployeeCategory] = useState<'Manager' | 'Executive' | 'Staff' | string>('Staff');
  const [employmentType, setEmploymentType] = useState<EmploymentType>('Full Time');
  const [branchLocation, setBranchLocation] = useState('Kochi Corporate HQ');
  const [reportingManager, setReportingManager] = useState('');
  const [workLocation, setWorkLocation] = useState('On-site');
  const [previousEmployeeId, setPreviousEmployeeId] = useState('');
  const [employmentStatus, setEmploymentStatus] = useState<EmploymentStatus>('Active');
  const [probationPeriod, setProbationPeriod] = useState('6 Months');

  // 4. Experience Information State (Multiple Records)
  const [experiences, setExperiences] = useState<StaffExperienceRecord[]>([]);

  // 5. Qualifications State (Multiple Records)
  const [qualifications, setQualifications] = useState<StaffQualificationRecord[]>([]);

  // 6. Family Contact Information (Multiple Records)
  const [familyMembers, setFamilyMembers] = useState<StaffFamilyContact[]>([]);

  // 7. Bank & Payroll State
  const [bankName, setBankName] = useState('');
  const [accountHolderName, setAccountHolderName] = useState('');
  const [accountNo, setAccountNo] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const [bankBranch, setBankBranch] = useState('');
  const [uan, setUan] = useState('');
  const [pfNumber, setPfNumber] = useState('');
  const [esiNumber, setEsiNumber] = useState('');
  const [basicSalary, setBasicSalary] = useState(0);
  const [hra, setHra] = useState(0);
  const [allowanceItems, setAllowanceItems] = useState<AllowanceItem[]>([]);
  const [allowances, setAllowances] = useState(0);
  const [specialAllowance, setSpecialAllowance] = useState(0);
  const [deductionItems, setDeductionItems] = useState<DeductionItem[]>([]);
  const [pfDeduction, setPfDeduction] = useState(0);
  const [taxDeduction, setTaxDeduction] = useState(0);

  // 8. Documents & Attachments State
  const [aadhaarNumber, setAadhaarNumber] = useState('');
  const [panNumber, setPanNumber] = useState('');
  const [uploadedDocs, setUploadedDocs] = useState<{ [key: string]: boolean }>({
    aadhaar: false,
    pan: false,
    passportPhoto: false,
    resume: false,
    experienceCert: false,
    qualificationCert: false,
    joiningDocs: false,
  });

  const [docReferences, setDocReferences] = useState<StaffDocumentReference[]>([]);

  const [isAddingDocModal, setIsAddingDocModal] = useState(false);
  const [newDocName, setNewDocName] = useState('');
  const [newDocCategory, setNewDocCategory] = useState<string>('Appointment Letter');
  const [newDocFileName, setNewDocFileName] = useState('');
  const [newDocFileSize, setNewDocFileSize] = useState('1.5 MB');
  const [newDocNumber, setNewDocNumber] = useState('');
  const [newDocIssueDate, setNewDocIssueDate] = useState('');
  const [newDocExpiryDate, setNewDocExpiryDate] = useState('');
  const [newDocStatus, setNewDocStatus] = useState<'Verified' | 'Pending' | 'Rejected'>('Verified');
  const [newDocNotes, setNewDocNotes] = useState('');

  // 9. System & Access Information State (Connect User Creation & Staff Onboarding)
  const [enableLogin, setEnableLogin] = useState(true);
  const [systemUserType, setSystemUserType] = useState('Staff');
  const [systemUsername, setSystemUsername] = useState('');
  const [systemPassword, setSystemPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [systemRole, setSystemRole] = useState('Staff');
  const [accessLevel, setAccessLevel] = useState<'Read-Only' | 'Standard' | 'Manager' | 'Administrator' | 'Super Admin'>('Standard');
  const [assignedModules, setAssignedModules] = useState<string[]>([
    'Dashboard',
    'Attendance & Leave',
  ]);
  const [systemBranchAccess, setSystemBranchAccess] = useState('Kochi Corporate HQ');
  const [accountStatus, setAccountStatus] = useState<'Active' | 'Pending' | 'Suspended'>('Active');
  const [copiedPass, setCopiedPass] = useState(false);
  const [createdCredentialsModal, setCreatedCredentialsModal] = useState<{
    staffName: string;
    username: string;
    staffId: string;
    email: string;
    role: string;
    password: string;
  } | null>(null);

  // Synchronize state when opening in Edit mode, Prefill mode (from Appointment Letter), or Resetting for Add mode
  useEffect(() => {
    if (!isOpen) return;

    const latestBranches = hrStorage.getBranchesMaster();
    const safeBranches = Array.isArray(latestBranches) ? latestBranches : [];
    setBranchesList(safeBranches);
    const defaultBranchName = safeBranches[0]?.branchName || 'Kochi Corporate HQ';

    setActiveTab(initialTab || 'personal');
    const sourceData = staffToEdit || prefillStaffData;

    if (sourceData) {
      const code = sourceData.departmentCode || hrStorage.getDepartmentCodeByNameOrCode(sourceData.department || 'Operations');
      const existingId = sourceData.staffCode || sourceData.id || hrStorage.generateNextEmployeeId(code);
      setStaffId(existingId);
      setFullName(sourceData.fullName || '');
      setProfilePhoto(sourceData.profilePhoto || '');
      setGender(sourceData.gender || 'Male');
      setDateOfBirth(sourceData.dateOfBirth || '');
      setBloodGroup(sourceData.bloodGroup || '');
      setNationality(sourceData.nationality || '');
      setMaritalStatus(sourceData.maritalStatus || 'Single');
      setPersonalEmail(sourceData.personalEmail || '');
      setOfficialEmail(sourceData.email || '');
      setContactNumber(sourceData.contactNumber || '');
      setWhatsappNumber(sourceData.whatsappNumber || '');
      setEmergencyContactName(sourceData.emergencyContact?.name || '');
      setEmergencyRelationship(sourceData.emergencyContact?.relationship || '');
      setEmergencyPhone(sourceData.emergencyContact?.phone || '');

      // Address
      if (sourceData.permanentAddress) {
        setPermanentAddress({
          addressLine1: sourceData.permanentAddress.addressLine1 || '',
          addressLine2: sourceData.permanentAddress.addressLine2 || '',
          city: sourceData.permanentAddress.city || '',
          district: sourceData.permanentAddress.district || '',
          state: sourceData.permanentAddress.state || '',
          country: sourceData.permanentAddress.country || 'India',
          pinCode: sourceData.permanentAddress.pinCode || '',
        });
      } else {
        setPermanentAddress({
          addressLine1: '',
          addressLine2: '',
          city: '',
          district: '',
          state: '',
          country: 'India',
          pinCode: '',
        });
      }
      const same = sourceData.communicationAddress?.sameAsPermanent ?? (sourceData.communicationAddress ? false : true);
      setSameAsPermanent(same);
      if (sourceData.communicationAddress) {
        setCommunicationAddress({
          addressLine1: sourceData.communicationAddress.addressLine1 || '',
          addressLine2: sourceData.communicationAddress.addressLine2 || '',
          city: sourceData.communicationAddress.city || '',
          district: sourceData.communicationAddress.district || '',
          state: sourceData.communicationAddress.state || '',
          country: sourceData.communicationAddress.country || 'India',
          pinCode: sourceData.communicationAddress.pinCode || '',
        });
      } else {
        setCommunicationAddress({
          addressLine1: '',
          addressLine2: '',
          city: '',
          district: '',
          state: '',
          country: 'India',
          pinCode: '',
        });
      }

      // Employment
      setDateOfJoining(sourceData.joiningDate || new Date().toISOString().split('T')[0]);
      setDepartment(sourceData.department || 'Operations');
      setDepartmentCode(code);
      setPosition(sourceData.position || '');
      setEmployeeCategory(sourceData.employeeCategory || 'Staff');
      setEmploymentType(sourceData.employmentType || 'Full Time');
      setBranchLocation(sourceData.branchLocation || defaultBranchName);
      setReportingManager(sourceData.reportingTo || sourceData.reportingManager || '');
      setWorkLocation(sourceData.workLocation || '');
      setPreviousEmployeeId(sourceData.previousEmployeeId || '');
      setEmploymentStatus(sourceData.employmentStatus || 'Active');
      setProbationPeriod(sourceData.probationPeriod || '');

      // Records
      if (sourceData.experiences !== undefined) {
        setExperiences(sourceData.experiences);
      } else {
        setExperiences([]);
      }
      if (sourceData.qualifications !== undefined && sourceData.qualifications.length > 0) {
        setQualifications(sourceData.qualifications);
      } else {
        setQualifications([]);
      }
      if (sourceData.familyMembers !== undefined && sourceData.familyMembers.length > 0) {
        setFamilyMembers(sourceData.familyMembers);
      } else {
        setFamilyMembers([]);
      }

      // Bank & Salary
      const sal = sourceData.salary;
      const bp = sourceData.bankPayroll;
      setBankName(sal?.bankDetails?.bankName || bp?.bankName || '');
      setAccountHolderName(bp?.accountHolderName || sourceData.fullName || '');
      setAccountNo(sal?.bankDetails?.accountNo || bp?.accountNo || '');
      setIfscCode(sal?.bankDetails?.ifscCode || bp?.ifscCode || '');
      setBankBranch(sal?.bankDetails?.branch || bp?.branch || '');
      setUan(bp?.uan || '');
      setPfNumber(bp?.pfNumber || '');
      setEsiNumber(bp?.esiNumber || '');

      setBasicSalary(sal?.basicSalary ?? 0);
      setHra(sal?.hra ?? 0);
      if (sal?.allowanceItems && sal.allowanceItems.length > 0) {
        setAllowanceItems(sal.allowanceItems);
        const sum = sal.allowanceItems.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
        setAllowances(sum);
      } else {
        setAllowanceItems([]);
        setAllowances(sal?.allowances ?? 0);
      }
      setSpecialAllowance(sal?.specialAllowance ?? 0);

      if (sal?.deductionItems && sal.deductionItems.length > 0) {
        setDeductionItems(sal.deductionItems);
        const pfSum = sal.deductionItems
          .filter((i) => /pf|provident/i.test(i.name))
          .reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
        const totalDed = sal.deductionItems.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
        setPfDeduction(pfSum);
        setTaxDeduction(Math.max(0, totalDed - pfSum));
      } else {
        const pfVal = sal?.pfDeduction ?? 0;
        const taxVal = sal?.taxDeduction ?? 0;
        setPfDeduction(pfVal);
        setTaxDeduction(taxVal);
        const initialDeds: DeductionItem[] = [];
        if (pfVal > 0) initialDeds.push({ id: 'ded-pf-init', name: 'Employee PF Contribution', amount: pfVal });
        if (taxVal > 0) initialDeds.push({ id: 'ded-tax-init', name: 'Professional Tax / TDS', amount: taxVal });
        setDeductionItems(initialDeds);
      }

      // Documents
      setAadhaarNumber(sourceData.aadhaarNumber || '');
      setPanNumber(sourceData.panNumber || '');

      // Populate document references
      if (sourceData.documentReferences && sourceData.documentReferences.length > 0) {
        setDocReferences(sourceData.documentReferences);
      } else if (sourceData.documents && sourceData.documents.length > 0) {
        setDocReferences(
          sourceData.documents.map((d, idx) => ({
            id: d.id || `doc-ref-${idx + 1}`,
            name: `${d.category} - ${d.fileName}`,
            category: d.category,
            fileName: d.fileName,
            fileSize: d.fileSize || '1.4 MB',
            verificationStatus: d.verificationStatus || 'Verified',
            uploadDate: d.uploadDate || sourceData.joiningDate || new Date().toISOString().split('T')[0],
            documentNumber: d.documentNumber,
            issueDate: d.issueDate,
            expiryDate: d.expiryDate,
            notes: d.notes || '',
          }))
        );
      } else {
        setDocReferences([]);
      }

      // Look up linked user account if exists to strictly preserve real credentials
      let linkedUser: any = null;
      try {
        const allUsers = storage.getUsers();
        linkedUser = allUsers.find(
          (u) =>
            (sourceData.id && (u.staffId === sourceData.id || (sourceData.staffCode && u.staffId === sourceData.staffCode))) ||
            (sourceData.email && u.email && u.email.toLowerCase() === sourceData.email.toLowerCase()) ||
            (sourceData.personalEmail && u.email && u.email.toLowerCase() === sourceData.personalEmail.toLowerCase()) ||
            (sourceData.systemAccess?.username && u.userId && u.userId.toLowerCase() === sourceData.systemAccess.username.trim().toLowerCase())
        );
      } catch {
        // ignore
      }

      const existingUsername =
        sourceData.systemAccess?.username ||
        linkedUser?.userId ||
        '';

      const existingPassword =
        sourceData.systemAccess?.password ||
        (sourceData.systemAccess as any)?.initialPassword ||
        linkedUser?.password ||
        '';

      // System Access
      if (sourceData.systemAccess) {
        setEnableLogin(sourceData.systemAccess.enableLogin ?? true);
        setSystemUserType(sourceData.systemAccess.userType || linkedUser?.userType || sourceData.employeeCategory || 'Staff');
        setSystemUsername(existingUsername);
        setSystemPassword(existingPassword);
        setSystemRole(sourceData.systemAccess.role || linkedUser?.role || 'Staff');
        setAccessLevel(sourceData.systemAccess.accessLevel || linkedUser?.accessLevel || 'Standard');
        const rawMods =
          (sourceData.systemAccess.assignedModules && sourceData.systemAccess.assignedModules.length > 0)
            ? sourceData.systemAccess.assignedModules
            : (linkedUser?.assignedModules && linkedUser.assignedModules.length > 0)
            ? linkedUser.assignedModules
            : ['Dashboard', 'Attendance & Leave'];
        const resolvedRole = sourceData.systemAccess.role || linkedUser?.role || 'Staff';
        const resolvedLevel = sourceData.systemAccess.accessLevel || linkedUser?.accessLevel || 'Standard';
        setAssignedModules(normalizeAssignedModulesForUser(resolvedRole, resolvedLevel, rawMods) || ['Dashboard', 'Attendance & Leave']);
        setSystemBranchAccess(sourceData.systemAccess.branchAccess || sourceData.branchLocation || defaultBranchName);
        setAccountStatus(sourceData.systemAccess.accountStatus || (linkedUser?.status === 'Active' ? 'Active' : 'Suspended'));
      } else {
        setEnableLogin(linkedUser ? linkedUser.status !== 'Inactive' : true);
        setSystemUserType(linkedUser?.userType || sourceData.employeeCategory || 'Staff');
        setSystemUsername(existingUsername);
        setSystemPassword(existingPassword);
        const resolvedRole = linkedUser?.role || 'Staff';
        const resolvedLevel = linkedUser?.accessLevel || 'Standard';
        setSystemRole(resolvedRole);
        setAccessLevel(resolvedLevel);
        const rawMods =
          (linkedUser?.assignedModules && linkedUser.assignedModules.length > 0)
            ? linkedUser.assignedModules
            : ['Dashboard', 'Attendance & Leave'];
        setAssignedModules(normalizeAssignedModulesForUser(resolvedRole, resolvedLevel, rawMods) || ['Dashboard', 'Attendance & Leave']);
        setSystemBranchAccess(sourceData.branchLocation || defaultBranchName);
        setAccountStatus(linkedUser?.status === 'Inactive' ? 'Suspended' : 'Active');
      }

      // Verification - Do NOT fill with dummy/demo names or remarks
      if (sourceData.verification) {
        setRegistrationDate(sourceData.verification.registrationDate || sourceData.createdDate || new Date().toISOString().split('T')[0]);
        setRegisteredBy(sourceData.verification.registeredBy || '');
        setVerificationStatus(sourceData.verification.verificationStatus || 'Pending');
        setVerifiedBy(sourceData.verification.verifiedBy || '');
        setVerificationDate(sourceData.verification.verificationDate || '');
        setRegistrationRemarks(sourceData.verification.remarks || sourceData.notes || '');
      } else {
        setRegistrationDate(sourceData.createdDate || new Date().toISOString().split('T')[0]);
        setRegisteredBy('');
        setVerificationStatus('Pending');
        setVerifiedBy('');
        setVerificationDate('');
        setRegistrationRemarks(sourceData.notes || '');
      }
    } else {
      // New Onboard Mode - Absolutely zero prefilled mock data
      const freshId = hrStorage.generateNextEmployeeId(departmentCode);
      setStaffId(freshId);
      setBranchLocation(defaultBranchName);
      setSystemBranchAccess(defaultBranchName);
      setFullName('');
      setProfilePhoto('');
      setGender('Male');
      setDateOfBirth('');
      setBloodGroup('');
      setNationality('');
      setMaritalStatus('Single');
      setPersonalEmail('');
      setOfficialEmail('');
      setContactNumber('');
      setWhatsappNumber('');
      setEmergencyPhone('');
      setEmergencyContactName('');
      setEmergencyRelationship('');
      setPermanentAddress({
        addressLine1: '',
        addressLine2: '',
        city: '',
        district: '',
        state: '',
        country: 'India',
        pinCode: '',
      });
      setSameAsPermanent(true);
      setCommunicationAddress({
        addressLine1: '',
        addressLine2: '',
        city: '',
        district: '',
        state: '',
        country: 'India',
        pinCode: '',
      });
      setPosition('');
      setEmployeeCategory('Staff');
      setEmploymentType('Full Time');
      setReportingManager('');
      setWorkLocation('');
      setPreviousEmployeeId('');
      setEmploymentStatus('Active');
      setProbationPeriod('');
      setExperiences([]);
      setQualifications([]);
      setFamilyMembers([]);
      setBankName('');
      setAccountHolderName('');
      setAccountNo('');
      setIfscCode('');
      setBankBranch('');
      setUan('');
      setPfNumber('');
      setEsiNumber('');
      setBasicSalary(0);
      setHra(0);
      setSpecialAllowance(0);
      setAllowanceItems([]);
      setAllowances(0);
      setDeductionItems([]);
      setPfDeduction(0);
      setTaxDeduction(0);
      setAadhaarNumber('');
      setPanNumber('');
      setUploadedDocs({
        aadhaar: false,
        pan: false,
        passportPhoto: false,
        resume: false,
        experienceCert: false,
        qualificationCert: false,
        joiningDocs: false,
      });
      setDocReferences([]);
      setEnableLogin(true);
      setSystemUserType('Staff');
      setSystemUsername('');
      setSystemPassword('');
      setSystemRole('Staff');
      setAccessLevel('Standard');
      setAssignedModules(['Dashboard', 'Attendance & Leave']);
      setAccountStatus('Active');
      setRegistrationRemarks('');
      setRegisteredBy('');
      setVerifiedBy('');
      setVerificationDate('');
      setVerificationStatus('Pending');
    }
  }, [isOpen, staffToEdit, prefillStaffData]);

  const handleAddAllowanceItem = (name = 'Room Allowance', amount = 2000) => {
    const newItem: AllowanceItem = {
      id: `all-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      name,
      amount,
    };
    const updated = [...allowanceItems, newItem];
    setAllowanceItems(updated);
    const sum = updated.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
    setAllowances(sum);
  };

  const handleUpdateAllowanceItem = (id: string, updates: Partial<AllowanceItem>) => {
    const updated = allowanceItems.map((item) => (item.id === id ? { ...item, ...updates } : item));
    setAllowanceItems(updated);
    const sum = updated.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
    setAllowances(sum);
  };

  const handleRemoveAllowanceItem = (id: string) => {
    const updated = allowanceItems.filter((item) => item.id !== id);
    setAllowanceItems(updated);
    const sum = updated.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
    setAllowances(sum);
  };

  const syncDeductionsFromList = (list: DeductionItem[]) => {
    setDeductionItems(list);
    const pfSum = list
      .filter((i) => /pf|provident/i.test(i.name))
      .reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
    const totalDed = list.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
    setPfDeduction(pfSum);
    setTaxDeduction(Math.max(0, totalDed - pfSum));
  };

  const handleAddDeductionItem = (name = 'Employee PF Contribution', amount = 1800) => {
    const newItem: DeductionItem = {
      id: `ded-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      name,
      amount,
    };
    syncDeductionsFromList([...deductionItems, newItem]);
  };

  const handleUpdateDeductionItem = (id: string, updates: Partial<DeductionItem>) => {
    const updated = deductionItems.map((item) => (item.id === id ? { ...item, ...updates } : item));
    syncDeductionsFromList(updated);
  };

  const handleRemoveDeductionItem = (id: string) => {
    const updated = deductionItems.filter((item) => item.id !== id);
    syncDeductionsFromList(updated);
  };

  // Computed Salary Values
  const grossSalary = basicSalary + hra + allowances + specialAllowance;
  const totalDeductions =
    deductionItems.length > 0
      ? deductionItems.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0)
      : pfDeduction + taxDeduction;
  const netSalary = Math.max(0, grossSalary - totalDeductions);

  // Document References Handlers
  const handleAddDocReference = () => {
    if (!newDocName.trim()) return;
    const item: StaffDocumentReference = {
      id: `doc-ref-${Date.now()}`,
      name: newDocName.trim(),
      category: newDocCategory,
      fileName: newDocFileName.trim() || `${newDocName.trim().replace(/\s+/g, '_')}.pdf`,
      fileSize: newDocFileSize || '1.2 MB',
      documentNumber: newDocNumber.trim(),
      issueDate: newDocIssueDate,
      expiryDate: newDocExpiryDate,
      verificationStatus: newDocStatus,
      uploadDate: new Date().toISOString().split('T')[0],
      notes: newDocNotes.trim(),
    };
    setDocReferences([...docReferences, item]);
    setIsAddingDocModal(false);
    setNewDocName('');
    setNewDocFileName('');
    setNewDocNumber('');
    setNewDocIssueDate('');
    setNewDocExpiryDate('');
    setNewDocNotes('');
  };

  const handleRemoveDocReference = (id: string) => {
    setDocReferences(docReferences.filter((d) => d.id !== id));
  };

  const handleToggleDocVerification = (id: string) => {
    setDocReferences(
      docReferences.map((d) => {
        if (d.id !== id) return d;
        const nextStatus: 'Verified' | 'Pending' | 'Rejected' =
          d.verificationStatus === 'Verified' ? 'Pending' : d.verificationStatus === 'Pending' ? 'Rejected' : 'Verified';
        return { ...d, verificationStatus: nextStatus };
      })
    );
  };

  // Department Master Selection Handler: syncs Department Name, Code, Reporting Manager & continuous ID
  const handleDepartmentChange = (code: string) => {
    const dept = departmentsList.find((d) => d.departmentCode === code);
    if (dept) {
      setDepartmentCode(dept.departmentCode);
      setDepartment(dept.departmentName);
      setReportingManager(dept.reporting);
      if (!isEditMode) {
        // When onboarding, update department code while keeping the next continuous global sequence number
        const generatedId = hrStorage.generateNextEmployeeId(dept.departmentCode);
        setStaffId(generatedId);
      } else {
        // In edit mode: preserve the staff member's continuous sequence number and swap the department code
        const match = staffId.match(/(\d+)$/);
        if (match) {
          const num = match[1];
          setStaffId(`CB/${dept.departmentCode}/${num}`);
        } else {
          setStaffId(hrStorage.generateNextEmployeeId(dept.departmentCode));
        }
      }
    }
  };

  const handleGeneratePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#$';
    let res = '';
    for (let i = 0; i < 9; i++) {
      res += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setSystemPassword(res + '1!');
  };

  const handleCopyCredentials = () => {
    const credText = `MYSAR ERP Portal Access:\nUser ID / Username: ${systemUsername || officialEmail || 'staff.user'}\nPassword: ${systemPassword}\nUser Type: ${systemUserType}\nEmployee ID: ${staffId}`;
    navigator.clipboard?.writeText(credText);
    setCopiedPass(true);
    setTimeout(() => setCopiedPass(false), 2000);
  };

  // 10. Registration & Verification State
  const [registrationDate, setRegistrationDate] = useState(new Date().toISOString().split('T')[0]);
  const [registeredBy, setRegisteredBy] = useState('');
  const [verificationStatus, setVerificationStatus] = useState<'Pending' | 'Verified' | 'Under Review' | 'Rejected'>('Pending');
  const [verifiedBy, setVerifiedBy] = useState('');
  const [verificationDate, setVerificationDate] = useState('');
  const [registrationRemarks, setRegistrationRemarks] = useState('');

  // Pre-fill quick demo data for easy testing
  const handlePreloadDemo = () => {
    setFullName('Smt. Meera Gopikrishnan');
    setPersonalEmail('meera.gopi@gmail.com');
    setOfficialEmail('meera.g@mysar.org');
    setContactNumber('+91 94471 28930');
    setWhatsappNumber('+91 94471 28930');
    setEmergencyPhone('+91 98460 11223');
    setEmergencyContactName('Dr. Suresh Varma');
    setEmergencyRelationship('Spouse');
    setPermanentAddress({
      addressLine1: 'Villa No. 14, Lotus Gardens',
      addressLine2: 'Kakkanad SEZ Road',
      city: 'Kochi',
      district: 'Ernakulam',
      state: 'Kerala',
      country: 'India',
      pinCode: '682030',
    });
    setSameAsPermanent(true);
    setPosition('Operations Manager & Team Lead');
    setDepartment('Operations');
    setEmployeeCategory('Staff');
    setEmploymentType('Full Time');
    setAccountHolderName('Meera Gopikrishnan');
    setAccountNo('309481920481');
    setSystemUsername('meera.g');
  };

  // Multiple Records Handlers: Experience
  const handleAddExperience = () => {
    const newExp: StaffExperienceRecord = {
      id: `exp-${Date.now()}`,
      organization: '',
      designation: '',
      department: 'General',
      employmentType: 'Full Time',
      dateOfJoining: '',
      dateOfLeaving: '',
      totalExperience: '',
      reasonForLeaving: '',
      remarks: '',
    };
    setExperiences([...experiences, newExp]);
  };

  const handleUpdateExperience = (index: number, field: keyof StaffExperienceRecord, value: string) => {
    const updated = [...experiences];
    updated[index] = { ...updated[index], [field]: value };
    setExperiences(updated);
  };

  const handleRemoveExperience = (index: number) => {
    setExperiences(experiences.filter((_, idx) => idx !== index));
  };

  // Multiple Records Handlers: Qualifications
  const handleAddQualification = () => {
    const newQual: StaffQualificationRecord = {
      id: `qual-${Date.now()}`,
      level: 'Undergraduate',
      courseName: '',
      specialization: '',
      institution: '',
      yearOfPassing: '',
      grade: '',
      remarks: '',
    };
    setQualifications([...qualifications, newQual]);
  };

  const handleUpdateQualification = (index: number, field: keyof StaffQualificationRecord, value: string) => {
    const updated = [...qualifications];
    updated[index] = { ...updated[index], [field]: value };
    setQualifications(updated);
  };

  const handleRemoveQualification = (index: number) => {
    setQualifications(qualifications.filter((_, idx) => idx !== index));
  };

  // Multiple Records Handlers: Family Contacts
  const handleAddFamilyMember = () => {
    const newFam: StaffFamilyContact = {
      id: `fam-${Date.now()}`,
      name: '',
      relationship: 'Parent',
      contactNumber: '',
      whatsappNumber: '',
      occupation: '',
      isEmergencyContact: false,
      isDependent: false,
    };
    setFamilyMembers([...familyMembers, newFam]);
  };

  const handleUpdateFamilyMember = (index: number, field: keyof StaffFamilyContact, value: any) => {
    const updated = [...familyMembers];
    updated[index] = { ...updated[index], [field]: value };
    setFamilyMembers(updated);
  };

  const handleRemoveFamilyMember = (index: number) => {
    setFamilyMembers(familyMembers.filter((_, idx) => idx !== index));
  };

  // Toggle Module Selection
  const toggleModule = (mod: string) => {
    if (assignedModules.includes(mod)) {
      setAssignedModules(assignedModules.filter((m) => m !== mod));
    } else {
      setAssignedModules([...assignedModules, mod]);
    }
  };

  // Final Form Submit Handler
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setActiveTab('personal');
      return;
    }
    if (!branchLocation || !branchLocation.trim()) {
      setActiveTab('employment');
      return;
    }

    const commAddr = sameAsPermanent ? permanentAddress : communicationAddress;

    // Look up existing linked user or existing password if editing to prevent credential overwrite
    let existingSavedPassword = '';
    let existingSavedUsername = '';
    if (isEditMode && staffToEdit) {
      existingSavedPassword =
        staffToEdit.systemAccess?.password ||
        (staffToEdit.systemAccess as any)?.initialPassword ||
        '';
      existingSavedUsername = staffToEdit.systemAccess?.username || '';
    }
    if (!existingSavedPassword || !existingSavedUsername) {
      try {
        const allUsers = storage.getUsers();
        const targetId = staffId || staffToEdit?.id;
        const linked = allUsers.find(
          (u) =>
            (targetId && (u.staffId === targetId || (staffToEdit?.staffCode && u.staffId === staffToEdit.staffCode))) ||
            (officialEmail && u.email && u.email.toLowerCase() === officialEmail.toLowerCase()) ||
            (personalEmail && u.email && u.email.toLowerCase() === personalEmail.toLowerCase()) ||
            (systemUsername && u.userId && u.userId.toLowerCase() === systemUsername.toLowerCase())
        );
        if (linked) {
          if (!existingSavedPassword && linked.password) existingSavedPassword = linked.password;
          if (!existingSavedUsername && linked.userId) existingSavedUsername = linked.userId;
        }
      } catch {}
    }

    const effectiveUsername = (
      systemUsername ||
      existingSavedUsername ||
      (officialEmail ? officialEmail.split('@')[0] : fullName.toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, ''))
    ).trim().toLowerCase() || 'staff.user';

    const effectivePassword = (
      systemPassword ||
      existingSavedPassword ||
      'Password@123'
    ).trim();

    const staffPayload: Partial<StaffMember> = {
      id: staffId,
      staffCode: staffId,
      departmentCode,
      reportingTo: reportingManager,
      fullName,
      profilePhoto,
      gender,
      dateOfBirth,
      bloodGroup,
      nationality,
      maritalStatus,
      personalEmail,
      email: officialEmail,
      contactNumber,
      whatsappNumber: whatsappNumber || '',
      emergencyContact: {
        name: emergencyContactName || '',
        relationship: emergencyRelationship || '',
        phone: emergencyPhone || '',
      },
      permanentAddress,
      communicationAddress: commAddr,
      joiningDate: dateOfJoining,
      division: `${department} Division`,
      department,
      position,
      employeeCategory,
      employmentType,
      reportingManager,
      workLocation,
      branchLocation: branchLocation || systemBranchAccess,
      probationPeriod,
      previousEmployeeId,
      employmentStatus,
      documents: staffToEdit?.documents || [],
      documentReferences: docReferences,
      salary: {
        basicSalary,
        hra,
        allowances,
        allowanceItems,
        deductionItems,
        specialAllowance,
        bonus: 0,
        otherEarnings: 0,
        grossSalary,
        pfDeduction,
        taxDeduction,
        otherDeductions: 0,
        totalDeductions,
        netSalary,
        salaryFrequency: 'Monthly',
        paymentMethod: 'Bank Transfer',
        bankDetails: {
          bankName,
          accountNo,
          ifscCode,
          branch: bankBranch,
        },
      },
      bankPayroll: {
        bankName,
        accountNo,
        accountHolderName: accountHolderName || fullName,
        ifscCode,
        branch: bankBranch,
        uan,
        pfNumber,
        esiNumber,
        salaryStructure: `Standard MYSAR Grade (Gross ₹${grossSalary.toLocaleString()}/mo)`,
      },
      experiences,
      qualifications,
      familyMembers,
      systemAccess: {
        enableLogin,
        userType: systemUserType,
        username: effectiveUsername,
        password: effectivePassword,
        role: systemRole,
        accessLevel,
        assignedModules,
        branchAccess: systemBranchAccess,
        accountStatus: employmentStatus === 'Active' ? accountStatus : 'Suspended',
      },
      verification: {
        registrationDate,
        registeredBy,
        verificationStatus,
        verifiedBy,
        verificationDate,
        remarks: registrationRemarks,
      },
      aadhaarNumber,
      panNumber,
      todayAttendanceStatus: 'Present',
      overallKpiScore: 90,
      notes: registrationRemarks,
      createdDate: registrationDate,
      updatedDate: registrationDate,
    };

    onSave(staffPayload);

    if (!isEditMode) {
      setCreatedCredentialsModal({
        staffName: fullName || 'Staff Member',
        username: effectiveUsername,
        staffId: staffId || 'CB/STAFF',
        email: officialEmail || personalEmail || '',
        role: systemRole,
        password: effectivePassword,
      });
    } else {
      onClose();
    }
  };

  // Next / Previous Navigation Helpers
  const currentTabIndex = TABS.findIndex((t) => t.key === activeTab);
  const handleNext = () => {
    if (currentTabIndex < TABS.length - 1) {
      setActiveTab(TABS[currentTabIndex + 1].key);
    }
  };
  const handlePrev = () => {
    if (currentTabIndex > 0) {
      setActiveTab(TABS[currentTabIndex - 1].key);
    }
  };

  // Full Screen & PDF Export State
  const [isFullScreen, setIsFullScreen] = useState(true);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [pdfProgress, setPdfProgress] = useState('');

  // Helper to compile current form state into a StaffMember payload for PDF & preview
  const getCurrentOnboardingPayload = (): Partial<StaffMember> => ({
    id: staffId,
    staffId,
    fullName: fullName || 'Candidate Full Name',
    profilePhoto,
    gender,
    dateOfBirth,
    bloodGroup,
    nationality,
    maritalStatus,
    personalEmail,
    email: officialEmail || `${(fullName || 'staff').toLowerCase().replace(/\s+/g, '.')}@casbiro.com`,
    contactNumber,
    whatsappNumber: whatsappNumber || contactNumber,
    emergencyContact: {
      name: emergencyContactName || 'Spouse / Parent',
      relationship: emergencyRelationship,
      phone: emergencyPhone || contactNumber,
    },
    permanentAddress,
    communicationAddress: sameAsPermanent
      ? { ...permanentAddress, sameAsPermanent: true }
      : { ...communicationAddress, sameAsPermanent: false },
    joiningDate: dateOfJoining,
    department,
    position: position || 'Corporate Staff',
    employeeCategory,
    employmentType,
    branchLocation,
    reportingManager,
    workLocation,
    employmentStatus,
    probationPeriod,
    experiences,
    qualifications,
    familyMembers,
    salary: {
      basicSalary: Number(basicSalary) || 0,
      hra: Number(hra) || 0,
      allowances: Number(allowances) || 0,
      allowanceItems,
      specialAllowance: Number(specialAllowance) || 0,
      bonus: 0,
      otherEarnings: 0,
      grossSalary,
      pfDeduction: Number(pfDeduction) || 0,
      taxDeduction: Number(taxDeduction) || 0,
      otherDeductions: 0,
      totalDeductions,
      netSalary,
      salaryFrequency: 'Monthly',
      paymentMethod: 'Bank Transfer',
      bankDetails: {
        bankName,
        accountNo: accountNo || '',
        ifscCode,
        branch: bankBranch,
      },
    },
    bankPayroll: {
      bankName,
      accountHolderName: accountHolderName || fullName,
      accountNo,
      ifscCode,
      branch: bankBranch,
      uan,
      pfNumber,
      esiNumber,
      salaryStructure: `Standard MYSAR Grade (Gross ₹${grossSalary.toLocaleString()}/mo)`,
    },
    documents: uploadedDocs,
    systemAccess: {
      enableLogin,
      username: systemUsername || `${(fullName || 'staff').toLowerCase().replace(/\s+/g, '.')}`,
      role: systemRole,
      accessLevel,
      assignedModules,
      branchAccess: systemBranchAccess,
      accountStatus,
    },
    verification: {
      registrationDate,
      registeredBy,
      verificationStatus,
      verifiedBy,
      verificationDate,
      remarks: registrationRemarks,
    },
    aadhaarNumber,
    panNumber,
  });

  const handleDownloadOnboardingPdf = async () => {
    setIsGeneratingPdf(true);
    setPdfProgress('Rendering form pages...');
    try {
      const sanitizedName = (fullName || 'Application').replace(/[^a-zA-Z0-9]/g, '_');
      const filename = `MYSAR_Staff_Onboarding_${staffId}_${sanitizedName}.pdf`;
      await generateHrPdfFromElement('printable-staff-onboarding-doc', {
        filename,
        onProgress: (msg) => setPdfProgress(msg),
      });
    } catch (err) {
      console.error('Failed to generate onboarding PDF', err);
      printHrDocument('printable-staff-onboarding-doc');
    } finally {
      setIsGeneratingPdf(false);
      setPdfProgress('');
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className={
        isFullScreen
          ? 'fixed inset-0 z-50 bg-white flex flex-col w-screen h-screen overflow-hidden text-xs'
          : 'fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto'
      }
    >
      <div
        className={
          isFullScreen
            ? 'bg-white w-full h-full text-xs flex flex-col overflow-hidden'
            : 'bg-white w-full max-w-6xl rounded-2xl shadow-2xl border border-slate-200 text-xs flex flex-col max-h-[94vh] overflow-hidden'
        }
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-white flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 border border-emerald-200 flex items-center justify-center text-[#19866E] shadow-xs shrink-0">
              <User className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                <h2 className="text-base font-bold text-slate-900">
                  {isEditMode ? `Edit Staff Member: ${fullName || staffToEdit?.fullName || 'Staff'}` : 'Onboard New Staff Member'}
                </h2>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${isEditMode ? 'bg-amber-100 text-amber-800 border-amber-200' : 'bg-emerald-100 text-emerald-800 border-emerald-200'}`}>
                  {isEditMode ? 'Edit Mode' : isPrefillMode ? 'Prefilled from Appointment Letter' : 'MYSAR HR Module'}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 font-mono">
                  ID: {staffId}
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                {isEditMode
                  ? 'Update staff demographics, department assignment, document attachments, allowances, and system credentials.'
                  : isPrefillMode
                  ? 'Candidate details, designation, joining date, salary, allowances, and deductions have been prefilled from the Appointment & Offer Letter.'
                  : 'Official corporate staff registration form spanning 10 structured sections.'}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadOnboardingPdf}
              disabled={isGeneratingPdf}
              title="Download 10-section staff onboarding application form as PDF"
              className="flex items-center space-x-1.5 px-3.5 py-1.5 bg-[#19866E] hover:bg-[#0E4D40] text-white font-bold rounded-xl shadow-xs cursor-pointer transition-all disabled:opacity-60 text-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isGeneratingPdf ? (pdfProgress || 'Exporting...') : 'Download Form (PDF)'}</span>
            </button>

            <button
              type="button"
              onClick={() => printHrDocument('printable-staff-onboarding-doc')}
              title="Print Application Form"
              className="hidden sm:flex items-center space-x-1.5 px-3 py-1.5 border border-slate-200 text-slate-700 hover:bg-slate-100 rounded-xl font-semibold cursor-pointer text-xs"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>

            <button
              type="button"
              onClick={() => setIsFullScreen(!isFullScreen)}
              title={isFullScreen ? 'Exit Full Screen' : 'View Full Screen'}
              className="flex items-center space-x-1.5 px-3 py-1.5 border border-slate-200 text-slate-700 hover:bg-slate-100 rounded-xl font-semibold cursor-pointer text-xs"
            >
              {isFullScreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5 text-emerald-700" />}
              <span className="hidden md:inline">{isFullScreen ? 'Windowed' : 'Full Screen'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 10-Tab Horizontal Step Navigator */}
        <div className="bg-slate-50/80 border-b border-slate-200 px-4 py-2 shrink-0 overflow-x-auto scrollbar-none">
          <div className="flex items-center space-x-1.5 min-w-max">
            {TABS.map((tab, idx) => {
              const IconComp = tab.icon;
              const isActive = activeTab === tab.key;
              const isPast = idx < currentTabIndex;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl font-semibold transition-all cursor-pointer text-[11px] ${
                    isActive
                      ? 'bg-[#19866E] text-white shadow-xs'
                      : isPast
                      ? 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                      : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/70'
                  }`}
                >
                  <IconComp className={`w-3.5 h-3.5 ${isActive ? 'text-white' : isPast ? 'text-emerald-700' : 'text-slate-400'}`} />
                  <span className="whitespace-nowrap">{tab.shortLabel}</span>
                  {isPast && <Check className="w-3 h-3 text-emerald-700 ml-0.5" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* SECTION 1: PERSONAL INFORMATION */}
          {activeTab === 'personal' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              {isPrefillMode && (
                <div className="p-3.5 bg-teal-50 border border-teal-200 rounded-xl flex items-center justify-between gap-3">
                  <div className="flex items-center space-x-2.5">
                    <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0" />
                    <div className="text-xs text-teal-900">
                      <strong>Prefilled from Appointment &amp; Offer Letter:</strong> Candidate name ({fullName}), designation ({position}), department ({department}), joining date ({dateOfJoining}), and compensation (Gross ₹{grossSalary.toLocaleString('en-IN')}/mo • Net ₹{netSalary.toLocaleString('en-IN')}/mo) are pre-loaded.
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">1. Personal Information</h3>
                  <p className="text-slate-500 text-[11px]">Primary identity, profile photograph, contact coordinates, and demographic details.</p>
                </div>
                <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  Step 1 of 10
                </span>
              </div>

              {/* Staff Profile Photo Upload Card (Top of Personal Info) */}
              <div className="bg-slate-50/70 p-4 rounded-2xl border border-slate-200/80">
                <ProfilePhotoUploader
                  currentAvatar={profilePhoto}
                  userName={fullName || 'Staff'}
                  onAvatarChange={(url) => setProfilePhoto(url)}
                  onAvatarRemove={() => setProfilePhoto('')}
                  label="Staff Profile Photo"
                  description="Upload a formal passport-size photo from your device (JPG, PNG, WebP), pick a preset, or paste an image URL."
                  size="lg"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="font-semibold text-slate-700">Staff ID / Employee ID *</label>
                  <input
                    type="text"
                    value={staffId}
                    onChange={(e) => setStaffId(e.target.value)}
                    required
                    className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-slate-50 font-mono font-bold"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="font-semibold text-slate-700">Full Name *</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => {
                      const newName = e.target.value;
                      setFullName(newName);
                      if (!accountHolderName || accountHolderName === fullName) {
                        setAccountHolderName(newName);
                      }
                      const cleanSlug = newName.toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '');
                      if (!systemUsername || systemUsername === fullName.toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '')) {
                        setSystemUsername(cleanSlug);
                      }
                    }}
                    placeholder="e.g. Smt. Meera Gopikrishnan"
                    required
                    className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700">Gender</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as any)}
                    className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700">Date of Birth</label>
                  <input
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700">Blood Group</label>
                  <select
                    value={bloodGroup}
                    onChange={(e) => setBloodGroup(e.target.value)}
                    className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                  >
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700">Nationality</label>
                  <input
                    type="text"
                    value={nationality}
                    onChange={(e) => setNationality(e.target.value)}
                    className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700">Marital Status</label>
                  <select
                    value={maritalStatus}
                    onChange={(e) => setMaritalStatus(e.target.value as any)}
                    className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                  >
                    <option value="Single">Single</option>
                    <option value="Married">Married</option>
                    <option value="Divorced">Divorced</option>
                    <option value="Widowed">Widowed</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700">Personal Email</label>
                  <input
                    type="email"
                    value={personalEmail}
                    onChange={(e) => setPersonalEmail(e.target.value)}
                    placeholder="e.g. personal@gmail.com"
                    className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700">Contact Number *</label>
                  <input
                    type="tel"
                    value={contactNumber}
                    onChange={(e) => setContactNumber(e.target.value)}
                    placeholder="+91 94471 00000"
                    required
                    className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700">WhatsApp Number</label>
                  <input
                    type="tel"
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                    placeholder="+91 94471 00000"
                    className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700">Emergency Contact Number *</label>
                  <input
                    type="tel"
                    value={emergencyPhone}
                    onChange={(e) => setEmergencyPhone(e.target.value)}
                    placeholder="+91 98460 00000"
                    className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                  />
                </div>
              </div>

              {/* Emergency Contact Persona Group */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 grid grid-cols-1 md:grid-cols-2 gap-3 mt-2">
                <div>
                  <label className="font-semibold text-slate-700">Emergency Contact Person Name</label>
                  <input
                    type="text"
                    value={emergencyContactName}
                    onChange={(e) => setEmergencyContactName(e.target.value)}
                    placeholder="e.g. Dr. Suresh Varma"
                    className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700">Emergency Contact Relationship</label>
                  <select
                    value={emergencyRelationship}
                    onChange={(e) => setEmergencyRelationship(e.target.value)}
                    className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                  >
                    <option value="Spouse">Spouse</option>
                    <option value="Father">Father</option>
                    <option value="Mother">Mother</option>
                    <option value="Sibling">Sibling</option>
                    <option value="Guardian">Guardian</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 2: ADDRESS INFORMATION */}
          {activeTab === 'address' && (
            <div className="space-y-5 animate-in fade-in duration-150">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">2. Address Information</h3>
                  <p className="text-slate-500 text-[11px]">Permanent legal residence and official communication coordinates.</p>
                </div>
                <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  Step 2 of 10
                </span>
              </div>

              {/* Permanent Address */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex items-center space-x-2 font-bold text-slate-900">
                  <MapPin className="w-4 h-4 text-emerald-600" />
                  <span>Permanent Address</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="md:col-span-2">
                    <label className="font-semibold text-slate-700">Address Line 1</label>
                    <input
                      type="text"
                      value={permanentAddress.addressLine1}
                      onChange={(e) => setPermanentAddress({ ...permanentAddress, addressLine1: e.target.value })}
                      placeholder="House Name / Flat No., Street, Landmark"
                      className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="font-semibold text-slate-700">Address Line 2 (Optional)</label>
                    <input
                      type="text"
                      value={permanentAddress.addressLine2}
                      onChange={(e) => setPermanentAddress({ ...permanentAddress, addressLine2: e.target.value })}
                      placeholder="Post Office, Locality, Area"
                      className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700">City / Place</label>
                    <input
                      type="text"
                      value={permanentAddress.city}
                      onChange={(e) => setPermanentAddress({ ...permanentAddress, city: e.target.value })}
                      placeholder="e.g. Kochi"
                      className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700">District</label>
                    <input
                      type="text"
                      value={permanentAddress.district}
                      onChange={(e) => setPermanentAddress({ ...permanentAddress, district: e.target.value })}
                      placeholder="e.g. Ernakulam"
                      className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700">State</label>
                    <input
                      type="text"
                      value={permanentAddress.state}
                      onChange={(e) => setPermanentAddress({ ...permanentAddress, state: e.target.value })}
                      className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700">Country</label>
                    <input
                      type="text"
                      value={permanentAddress.country}
                      onChange={(e) => setPermanentAddress({ ...permanentAddress, country: e.target.value })}
                      className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700">PIN Code</label>
                    <input
                      type="text"
                      value={permanentAddress.pinCode}
                      onChange={(e) => setPermanentAddress({ ...permanentAddress, pinCode: e.target.value })}
                      placeholder="682030"
                      className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                    />
                  </div>
                </div>
              </div>

              {/* Communication Address */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2 font-bold text-slate-900">
                    <MapPin className="w-4 h-4 text-emerald-600" />
                    <span>Communication Address</span>
                  </div>

                  <label className="flex items-center space-x-2 cursor-pointer font-semibold text-slate-700 text-[11px] bg-white px-3 py-1.5 rounded-xl border border-slate-200">
                    <input
                      type="checkbox"
                      checked={sameAsPermanent}
                      onChange={(e) => {
                        setSameAsPermanent(e.target.checked);
                        if (e.target.checked) {
                          setCommunicationAddress({ ...permanentAddress });
                        }
                      }}
                      className="rounded text-[#19866E] focus:ring-emerald-500 w-4 h-4"
                    />
                    <span>Same as Permanent Address?</span>
                  </label>
                </div>

                {!sameAsPermanent ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                    <div className="md:col-span-2">
                      <label className="font-semibold text-slate-700">Address Line 1</label>
                      <input
                        type="text"
                        value={communicationAddress.addressLine1}
                        onChange={(e) => setCommunicationAddress({ ...communicationAddress, addressLine1: e.target.value })}
                        placeholder="House Name / Flat No., Street, Landmark"
                        className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="font-semibold text-slate-700">Address Line 2</label>
                      <input
                        type="text"
                        value={communicationAddress.addressLine2}
                        onChange={(e) => setCommunicationAddress({ ...communicationAddress, addressLine2: e.target.value })}
                        placeholder="Post Office, Locality, Area"
                        className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                      />
                    </div>

                    <div>
                      <label className="font-semibold text-slate-700">City / Place</label>
                      <input
                        type="text"
                        value={communicationAddress.city}
                        onChange={(e) => setCommunicationAddress({ ...communicationAddress, city: e.target.value })}
                        className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                      />
                    </div>

                    <div>
                      <label className="font-semibold text-slate-700">District</label>
                      <input
                        type="text"
                        value={communicationAddress.district}
                        onChange={(e) => setCommunicationAddress({ ...communicationAddress, district: e.target.value })}
                        className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                      />
                    </div>

                    <div>
                      <label className="font-semibold text-slate-700">State</label>
                      <input
                        type="text"
                        value={communicationAddress.state}
                        onChange={(e) => setCommunicationAddress({ ...communicationAddress, state: e.target.value })}
                        className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                      />
                    </div>

                    <div>
                      <label className="font-semibold text-slate-700">Country</label>
                      <input
                        type="text"
                        value={communicationAddress.country}
                        onChange={(e) => setCommunicationAddress({ ...communicationAddress, country: e.target.value })}
                        className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                      />
                    </div>

                    <div>
                      <label className="font-semibold text-slate-700">PIN Code</label>
                      <input
                        type="text"
                        value={communicationAddress.pinCode}
                        onChange={(e) => setCommunicationAddress({ ...communicationAddress, pinCode: e.target.value })}
                        className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                      />
                    </div>
                  </div>
                ) : (
                  <p className="text-slate-500 text-[11px] italic bg-white p-3 rounded-xl border border-dashed border-slate-200">
                    Communication address is synced automatically with Permanent Address.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* SECTION 3: EMPLOYMENT INFORMATION */}
          {activeTab === 'employment' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">3. Employment Information</h3>
                  <p className="text-slate-500 text-[11px]">Designation, category, department, and corporate hierarchy.</p>
                </div>
                <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  Step 3 of 10
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <div className="flex items-center justify-between">
                    <label className="font-semibold text-slate-700">Employee ID *</label>
                    <span className="text-[10px] text-emerald-700 font-semibold bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                      CB/Dept/Seq
                    </span>
                  </div>
                  <div className="relative mt-1">
                    <input
                      type="text"
                      value={staffId}
                      onChange={(e) => setStaffId(e.target.value)}
                      placeholder="e.g. CB/101/001"
                      className="w-full border border-slate-300 rounded-xl px-3 py-2 text-slate-900 bg-emerald-50/40 font-mono font-bold text-sm tracking-wide focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => setStaffId(hrStorage.generateNextEmployeeId(departmentCode))}
                      title="Regenerate next continuous sequence ID across all staff"
                      className="absolute right-2 top-2 text-slate-400 hover:text-emerald-700 transition-colors p-1"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1">
                    Format: <span className="font-mono font-bold text-emerald-800">CB/{departmentCode || '101'}/###</span> (Global continuous sequence, e.g. CB/101/001, CB101/002, CB/102/003, CB/103/004)
                  </p>
                </div>

                <div>
                  <label className="font-semibold text-slate-700">Department (Master Table) *</label>
                  <select
                    value={departmentCode}
                    onChange={(e) => handleDepartmentChange(e.target.value)}
                    className="w-full mt-1 border border-emerald-300 bg-emerald-50/30 rounded-xl px-3 py-2 text-slate-900 font-semibold focus:ring-2 focus:ring-emerald-500"
                  >
                    {(Array.isArray(departmentsList) ? departmentsList : []).map((d) => (
                      <option key={d.id} value={d.departmentCode}>
                        [{d.departmentCode}] {d.departmentName}
                      </option>
                    ))}
                  </select>
                  <p className="text-[10px] text-slate-500 mt-1">
                    Code: <span className="font-mono font-bold text-slate-800">{departmentCode}</span> • Reports to: <span className="font-medium text-slate-700">{reportingManager}</span>
                  </p>
                </div>

                <div>
                  <label className="font-semibold text-slate-700">Date of Joining *</label>
                  <input
                    type="date"
                    value={dateOfJoining}
                    onChange={(e) => setDateOfJoining(e.target.value)}
                    required
                    className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700">Designation / Position *</label>
                  <input
                    type="text"
                    value={position}
                    onChange={(e) => setPosition(e.target.value)}
                    placeholder="e.g. Operations Manager / Business Executive"
                    required
                    className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700">Employee Category *</label>
                  <select
                    value={employeeCategory}
                    onChange={(e) => setEmployeeCategory(e.target.value as any)}
                    className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white font-semibold text-emerald-800"
                  >
                    <option value="Manager">Manager</option>
                    <option value="Executive">Executive</option>
                    <option value="Staff">Staff</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700">Employment Type *</label>
                  <select
                    value={employmentType}
                    onChange={(e) => setEmploymentType(e.target.value as any)}
                    className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                  >
                    <option value="Permanent">Permanent</option>
                    <option value="Temporary">Temporary</option>
                    <option value="Internship">Internship</option>
                    <option value="Contract">Contract</option>
                    <option value="Part-Time">Part-Time</option>
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label className="font-semibold text-slate-700">Branch / Location (Branch Master) *</label>
                    <button
                      type="button"
                      onClick={() => setIsQuickAddBranchOpen(!isQuickAddBranchOpen)}
                      className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 flex items-center space-x-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{isQuickAddBranchOpen ? 'Cancel' : 'Add Branch Master'}</span>
                    </button>
                  </div>
                  <select
                    value={branchLocation}
                    onChange={(e) => {
                      setBranchLocation(e.target.value);
                      setSystemBranchAccess(e.target.value);
                    }}
                    required
                    className="w-full mt-1 border border-emerald-300 bg-emerald-50/30 rounded-xl px-3 py-2 text-slate-900 font-semibold focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="" disabled>
                      Select Branch / Location *
                    </option>
                    {(Array.isArray(branchesList) ? branchesList : []).map((b) => (
                      <option key={b.id} value={b.branchName}>
                        [{b.branchCode}] {b.branchName}{b.city ? ` — ${b.city}` : ''}
                      </option>
                    ))}
                    {!(Array.isArray(branchesList) ? branchesList : []).some((b) => b.branchName === branchLocation) && branchLocation && (
                      <option value={branchLocation}>{branchLocation}</option>
                    )}
                  </select>
                  {(() => {
                    const selectedBranchObj = (Array.isArray(branchesList) ? branchesList : []).find((b) => b.branchName === branchLocation);
                    return selectedBranchObj ? (
                      <p className="text-[10px] text-slate-500 mt-1">
                        Branch Code: <span className="font-mono font-bold text-slate-800">{selectedBranchObj.branchCode}</span> • City: <span className="font-medium text-slate-700">{selectedBranchObj.city || 'Kerala'}</span>
                      </p>
                    ) : null;
                  })()}
                  {isQuickAddBranchOpen && (
                    <div className="mt-2 p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-2">
                      <div className="text-[11px] font-bold text-emerald-900">Quick Add to Branch / Location Master</div>
                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="text"
                          value={newBranchCodeInput}
                          onChange={(e) => setNewBranchCodeInput(e.target.value.toUpperCase())}
                          placeholder="Code (e.g. BR-05)"
                          className="border border-emerald-200 rounded-lg px-2.5 py-1.5 text-xs bg-white font-mono"
                        />
                        <input
                          type="text"
                          value={newBranchNameInput}
                          onChange={(e) => setNewBranchNameInput(e.target.value)}
                          placeholder="Branch / Location Name *"
                          className="col-span-2 border border-emerald-200 rounded-lg px-2.5 py-1.5 text-xs bg-white"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <input
                          type="text"
                          value={newBranchCityInput}
                          onChange={(e) => setNewBranchCityInput(e.target.value)}
                          placeholder="City / Office Location (optional)"
                          className="flex-1 border border-emerald-200 rounded-lg px-2.5 py-1.5 text-xs bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!newBranchNameInput.trim()) return;
                            const currentList = Array.isArray(branchesList) ? branchesList : [];
                            const nextNum = currentList.length + 1;
                            const code = newBranchCodeInput.trim() || `BR-0${nextNum}`;
                            hrStorage.saveBranch({
                              id: `BR-00${nextNum}-${Date.now().toString().slice(-3)}`,
                              branchCode: code,
                              branchName: newBranchNameInput.trim(),
                              city: newBranchCityInput.trim() || 'Kerala',
                              address: newBranchCityInput.trim() || 'Corporate Branch Office',
                              contactPerson: reportingManager || 'Branch Manager',
                              contactPhone: '+91 98460 00000',
                              status: 'Active',
                            });
                            const refreshed = hrStorage.getBranchesMaster();
                            const safeRefreshed = Array.isArray(refreshed) ? refreshed : [];
                            setBranchesList(safeRefreshed);
                            setBranchLocation(newBranchNameInput.trim());
                            setSystemBranchAccess(newBranchNameInput.trim());
                            setNewBranchNameInput('');
                            setNewBranchCodeInput('');
                            setNewBranchCityInput('');
                            setIsQuickAddBranchOpen(false);
                          }}
                          className="px-3 py-1.5 bg-[#19866E] hover:bg-[#0E4D40] text-white font-bold rounded-lg text-xs cursor-pointer shrink-0"
                        >
                          Save Branch
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label className="font-semibold text-slate-700">Reporting Manager</label>
                  <input
                    type="text"
                    value={reportingManager}
                    onChange={(e) => setReportingManager(e.target.value)}
                    className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700">Work Location</label>
                  <input
                    type="text"
                    value={workLocation}
                    onChange={(e) => setWorkLocation(e.target.value)}
                    placeholder="e.g. On-site (Corporate HQ)"
                    className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700">Previous Employee ID (If any)</label>
                  <input
                    type="text"
                    value={previousEmployeeId}
                    onChange={(e) => setPreviousEmployeeId(e.target.value)}
                    placeholder="e.g. MYSAR-OLD-118"
                    className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700">Employment Status *</label>
                  <select
                    value={employmentStatus}
                    onChange={(e) => setEmploymentStatus(e.target.value as any)}
                    className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white font-semibold"
                  >
                    <option value="Active">Active</option>
                    <option value="On Leave">On Leave</option>
                    <option value="Resigned">Resigned</option>
                    <option value="Terminated">Terminated</option>
                    <option value="Retired">Retired</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700">Probation Period</label>
                  <input
                    type="text"
                    value={probationPeriod}
                    onChange={(e) => setProbationPeriod(e.target.value)}
                    className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                  />
                </div>
              </div>
            </div>
          )}

          {/* SECTION 4: EXPERIENCE INFORMATION (MULTIPLE RECORDS) */}
          {activeTab === 'experience' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">4. Prior Experience History</h3>
                  <p className="text-slate-500 text-[11px]">Chronological employment record across previous organizations.</p>
                </div>
                <button
                  type="button"
                  onClick={handleAddExperience}
                  className="flex items-center space-x-1 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Experience Record</span>
                </button>
              </div>

              {experiences.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                  <p className="text-slate-500 mb-2">No prior experience records added (Fresher candidate).</p>
                  <button
                    type="button"
                    onClick={handleAddExperience}
                    className="text-xs text-emerald-700 font-bold hover:underline"
                  >
                    + Click to add previous organization experience
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {experiences.map((exp, idx) => (
                    <div key={exp.id || idx} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3 relative">
                      <div className="flex items-center justify-between border-b border-slate-200/70 pb-2">
                        <span className="font-bold text-slate-800 flex items-center space-x-1.5">
                          <Award className="w-4 h-4 text-emerald-600" />
                          <span>Experience Record #{idx + 1}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveExperience(idx)}
                          className="text-rose-500 hover:text-rose-700 p-1 rounded-lg hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="md:col-span-2">
                          <label className="font-semibold text-slate-700">Previous Organization *</label>
                          <input
                            type="text"
                            value={exp.organization}
                            onChange={(e) => handleUpdateExperience(idx, 'organization', e.target.value)}
                            placeholder="e.g. Apex Enterprise Solutions Pvt Ltd"
                            className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                          />
                        </div>

                        <div>
                          <label className="font-semibold text-slate-700">Designation *</label>
                          <input
                            type="text"
                            value={exp.designation}
                            onChange={(e) => handleUpdateExperience(idx, 'designation', e.target.value)}
                            placeholder="e.g. Senior Executive"
                            className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                          />
                        </div>

                        <div>
                          <label className="font-semibold text-slate-700">Department</label>
                          <input
                            type="text"
                            value={exp.department}
                            onChange={(e) => handleUpdateExperience(idx, 'department', e.target.value)}
                            placeholder="e.g. Operations / Sales"
                            className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                          />
                        </div>

                        <div>
                          <label className="font-semibold text-slate-700">Employment Type</label>
                          <select
                            value={exp.employmentType}
                            onChange={(e) => handleUpdateExperience(idx, 'employmentType', e.target.value)}
                            className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                          >
                            <option value="Full Time">Full Time</option>
                            <option value="Part Time">Part Time</option>
                            <option value="Contract">Contract</option>
                            <option value="Internship">Internship</option>
                          </select>
                        </div>

                        <div>
                          <label className="font-semibold text-slate-700">Total Experience</label>
                          <input
                            type="text"
                            value={exp.totalExperience}
                            onChange={(e) => handleUpdateExperience(idx, 'totalExperience', e.target.value)}
                            placeholder="e.g. 2 Years 11 Months"
                            className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                          />
                        </div>

                        <div>
                          <label className="font-semibold text-slate-700">Date of Joining</label>
                          <input
                            type="date"
                            value={exp.dateOfJoining}
                            onChange={(e) => handleUpdateExperience(idx, 'dateOfJoining', e.target.value)}
                            className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                          />
                        </div>

                        <div>
                          <label className="font-semibold text-slate-700">Date of Leaving</label>
                          <input
                            type="date"
                            value={exp.dateOfLeaving}
                            onChange={(e) => handleUpdateExperience(idx, 'dateOfLeaving', e.target.value)}
                            className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                          />
                        </div>

                        <div>
                          <label className="font-semibold text-slate-700">Experience Certificate Document</label>
                          <input
                            type="text"
                            value={exp.certificateDoc || ''}
                            onChange={(e) => handleUpdateExperience(idx, 'certificateDoc', e.target.value)}
                            placeholder="Certificate_Filename.pdf"
                            className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white font-mono text-[11px]"
                          />
                        </div>

                        <div className="md:col-span-2">
                          <label className="font-semibold text-slate-700">Reason for Leaving</label>
                          <input
                            type="text"
                            value={exp.reasonForLeaving}
                            onChange={(e) => handleUpdateExperience(idx, 'reasonForLeaving', e.target.value)}
                            placeholder="e.g. Career Growth & Relocation"
                            className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                          />
                        </div>

                        <div>
                          <label className="font-semibold text-slate-700">Remarks / References</label>
                          <input
                            type="text"
                            value={exp.remarks || ''}
                            onChange={(e) => handleUpdateExperience(idx, 'remarks', e.target.value)}
                            placeholder="Remarks from previous employer"
                            className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SECTION 5: QUALIFICATIONS (MULTIPLE RECORDS) */}
          {activeTab === 'qualifications' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">5. Educational &amp; Professional Qualifications</h3>
                  <p className="text-slate-500 text-[11px]">Degrees, diplomas, certifications, passing years, and institutions.</p>
                </div>
                <button
                  type="button"
                  onClick={handleAddQualification}
                  className="flex items-center space-x-1 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Qualification</span>
                </button>
              </div>

              <div className="space-y-3">
                {qualifications.map((qual, idx) => (
                  <div key={qual.id || idx} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3 relative">
                    <div className="flex items-center justify-between border-b border-slate-200/70 pb-2">
                      <span className="font-bold text-slate-800 flex items-center space-x-1.5">
                        <GraduationCap className="w-4 h-4 text-emerald-600" />
                        <span>Qualification Entry #{idx + 1}</span>
                      </span>
                      {qualifications.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveQualification(idx)}
                          className="text-rose-500 hover:text-rose-700 p-1 rounded-lg hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div>
                        <label className="font-semibold text-slate-700">Qualification Level *</label>
                        <select
                          value={qual.level}
                          onChange={(e) => handleUpdateQualification(idx, 'level', e.target.value)}
                          className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white font-semibold"
                        >
                          <option value="SSLC / 10th">SSLC / 10th</option>
                          <option value="Plus Two / 12th">Plus Two / 12th</option>
                          <option value="Diploma">Diploma</option>
                          <option value="Undergraduate">Undergraduate</option>
                          <option value="Postgraduate">Postgraduate</option>
                          <option value="M.Phil">M.Phil</option>
                          <option value="Ph.D.">Ph.D.</option>
                          <option value="Other">Other Professional Certification</option>
                        </select>
                      </div>

                      <div className="md:col-span-2">
                        <label className="font-semibold text-slate-700">Course / Degree Name *</label>
                        <input
                          type="text"
                          value={qual.courseName}
                          onChange={(e) => handleUpdateQualification(idx, 'courseName', e.target.value)}
                          placeholder="e.g. M.Sc. Mathematics / B.Tech Computer Science"
                          className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                        />
                      </div>

                      <div>
                        <label className="font-semibold text-slate-700">Specialization / Major</label>
                        <input
                          type="text"
                          value={qual.specialization}
                          onChange={(e) => handleUpdateQualification(idx, 'specialization', e.target.value)}
                          placeholder="e.g. Applied Statistics"
                          className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                        />
                      </div>

                      <div className="md:col-span-2">
                        <label className="font-semibold text-slate-700">Institution / University *</label>
                        <input
                          type="text"
                          value={qual.institution}
                          onChange={(e) => handleUpdateQualification(idx, 'institution', e.target.value)}
                          placeholder="e.g. University of Kerala"
                          className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                        />
                      </div>

                      <div>
                        <label className="font-semibold text-slate-700">Year of Passing</label>
                        <input
                          type="text"
                          value={qual.yearOfPassing}
                          onChange={(e) => handleUpdateQualification(idx, 'yearOfPassing', e.target.value)}
                          placeholder="e.g. 2019"
                          className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                        />
                      </div>

                      <div>
                        <label className="font-semibold text-slate-700">Grade / Percentage</label>
                        <input
                          type="text"
                          value={qual.grade}
                          onChange={(e) => handleUpdateQualification(idx, 'grade', e.target.value)}
                          placeholder="e.g. 86.4% / CGPA 8.6"
                          className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                        />
                      </div>

                      <div>
                        <label className="font-semibold text-slate-700">Certificate / Document</label>
                        <input
                          type="text"
                          value={qual.certificateDoc || ''}
                          onChange={(e) => handleUpdateQualification(idx, 'certificateDoc', e.target.value)}
                          placeholder="Degree_Certificate.pdf"
                          className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white font-mono text-[11px]"
                        />
                      </div>

                      <div className="md:col-span-3">
                        <label className="font-semibold text-slate-700">Remarks</label>
                        <input
                          type="text"
                          value={qual.remarks || ''}
                          onChange={(e) => handleUpdateQualification(idx, 'remarks', e.target.value)}
                          placeholder="e.g. First Class with Distinction"
                          className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SECTION 6: FAMILY CONTACT INFORMATION (MULTIPLE RECORDS) */}
          {activeTab === 'family' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">6. Family Contact Information</h3>
                  <p className="text-slate-500 text-[11px]">Next of kin, dependents, and emergency points of contact.</p>
                </div>
                <button
                  type="button"
                  onClick={handleAddFamilyMember}
                  className="flex items-center space-x-1 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Family Member</span>
                </button>
              </div>

              <div className="space-y-3">
                {familyMembers.map((fam, idx) => (
                  <div key={fam.id || idx} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3 relative">
                    <div className="flex items-center justify-between border-b border-slate-200/70 pb-2">
                      <span className="font-bold text-slate-800 flex items-center space-x-1.5">
                        <Users className="w-4 h-4 text-emerald-600" />
                        <span>Family Member #{idx + 1}</span>
                      </span>
                      {familyMembers.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveFamilyMember(idx)}
                          className="text-rose-500 hover:text-rose-700 p-1 rounded-lg hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div>
                        <label className="font-semibold text-slate-700">Name *</label>
                        <input
                          type="text"
                          value={fam.name}
                          onChange={(e) => handleUpdateFamilyMember(idx, 'name', e.target.value)}
                          placeholder="e.g. Dr. Suresh Varma"
                          className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                        />
                      </div>

                      <div>
                        <label className="font-semibold text-slate-700">Relationship *</label>
                        <select
                          value={fam.relationship}
                          onChange={(e) => handleUpdateFamilyMember(idx, 'relationship', e.target.value)}
                          className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                        >
                          <option value="Spouse">Spouse</option>
                          <option value="Father">Father</option>
                          <option value="Mother">Mother</option>
                          <option value="Child">Child / Dependent</option>
                          <option value="Sibling">Sibling</option>
                          <option value="Guardian">Guardian</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>

                      <div>
                        <label className="font-semibold text-slate-700">Date of Birth</label>
                        <input
                          type="date"
                          value={fam.dateOfBirth || ''}
                          onChange={(e) => handleUpdateFamilyMember(idx, 'dateOfBirth', e.target.value)}
                          className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                        />
                      </div>

                      <div>
                        <label className="font-semibold text-slate-700">Contact Number *</label>
                        <input
                          type="tel"
                          value={fam.contactNumber}
                          onChange={(e) => handleUpdateFamilyMember(idx, 'contactNumber', e.target.value)}
                          placeholder="+91 98460 00000"
                          className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                        />
                      </div>

                      <div>
                        <label className="font-semibold text-slate-700">WhatsApp Number</label>
                        <input
                          type="tel"
                          value={fam.whatsappNumber || ''}
                          onChange={(e) => handleUpdateFamilyMember(idx, 'whatsappNumber', e.target.value)}
                          placeholder="+91 98460 00000"
                          className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                        />
                      </div>

                      <div>
                        <label className="font-semibold text-slate-700">Email</label>
                        <input
                          type="email"
                          value={fam.email || ''}
                          onChange={(e) => handleUpdateFamilyMember(idx, 'email', e.target.value)}
                          placeholder="family@gmail.com"
                          className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                        />
                      </div>

                      <div>
                        <label className="font-semibold text-slate-700">Occupation</label>
                        <input
                          type="text"
                          value={fam.occupation || ''}
                          onChange={(e) => handleUpdateFamilyMember(idx, 'occupation', e.target.value)}
                          placeholder="e.g. Physician / Teacher / Retired"
                          className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                        />
                      </div>

                      <div className="md:col-span-2">
                        <label className="font-semibold text-slate-700">Residential Address</label>
                        <input
                          type="text"
                          value={fam.address || ''}
                          onChange={(e) => handleUpdateFamilyMember(idx, 'address', e.target.value)}
                          placeholder="Address coordinates if residing separately"
                          className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                        />
                      </div>
                    </div>

                    <div className="flex items-center space-x-6 pt-1 border-t border-slate-200/60">
                      <label className="flex items-center space-x-2 cursor-pointer font-semibold text-slate-700">
                        <input
                          type="checkbox"
                          checked={fam.isEmergencyContact}
                          onChange={(e) => handleUpdateFamilyMember(idx, 'isEmergencyContact', e.target.checked)}
                          className="rounded text-[#19866E] focus:ring-emerald-500 w-4 h-4"
                        />
                        <span>Designate as Emergency Contact?</span>
                      </label>

                      <label className="flex items-center space-x-2 cursor-pointer font-semibold text-slate-700">
                        <input
                          type="checkbox"
                          checked={fam.isDependent}
                          onChange={(e) => handleUpdateFamilyMember(idx, 'isDependent', e.target.checked)}
                          className="rounded text-[#19866E] focus:ring-emerald-500 w-4 h-4"
                        />
                        <span>Company Dependent (ESI / Medical Benefit)?</span>
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SECTION 7: BANK & PAYROLL INFORMATION */}
          {activeTab === 'bankPayroll' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">7. Bank & Payroll Information</h3>
                  <p className="text-slate-500 text-[11px]">Disbursement bank details, EPF/ESI statutory numbers, and compensation structure.</p>
                </div>
                <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  Step 7 of 10
                </span>
              </div>

              {/* Bank Account Fields */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <div className="font-bold text-slate-900 flex items-center space-x-2">
                  <CreditCard className="w-4 h-4 text-emerald-600" />
                  <span>Salary Account Credentials</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700">Bank Name *</label>
                    <input
                      type="text"
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      placeholder="e.g. State Bank of India"
                      className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700">Account Holder Name *</label>
                    <input
                      type="text"
                      value={accountHolderName}
                      onChange={(e) => setAccountHolderName(e.target.value)}
                      placeholder={fullName || 'Name as on bank passbook'}
                      className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700">Bank Account Number *</label>
                    <input
                      type="text"
                      value={accountNo}
                      onChange={(e) => setAccountNo(e.target.value)}
                      placeholder="e.g. 309481920481"
                      className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700">IFSC Code *</label>
                    <input
                      type="text"
                      value={ifscCode}
                      onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                      placeholder="e.g. SBIN0002144"
                      className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white font-mono uppercase"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700">Branch Name</label>
                    <input
                      type="text"
                      value={bankBranch}
                      onChange={(e) => setBankBranch(e.target.value)}
                      placeholder="e.g. Edappally, Kochi"
                      className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                    />
                  </div>
                </div>
              </div>

              {/* Statutory Numbers */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <div className="font-bold text-slate-900 flex items-center space-x-2">
                  <Shield className="w-4 h-4 text-emerald-600" />
                  <span>Statutory Compliance Numbers (EPF & ESI)</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700">Universal Account Number (UAN)</label>
                    <input
                      type="text"
                      value={uan}
                      onChange={(e) => setUan(e.target.value)}
                      placeholder="12-digit UAN"
                      className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700">Provident Fund (PF) Number</label>
                    <input
                      type="text"
                      value={pfNumber}
                      onChange={(e) => setPfNumber(e.target.value)}
                      placeholder="KR/KCH/..."
                      className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700">ESI Insurance Number</label>
                    <input
                      type="text"
                      value={esiNumber}
                      onChange={(e) => setEsiNumber(e.target.value)}
                      placeholder="17-digit ESI"
                      className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Salary Structure & Live Calculation */}
              <div className="p-4 bg-emerald-50/70 rounded-2xl border border-emerald-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="font-bold text-emerald-950 flex items-center space-x-2">
                    <CreditCard className="w-4 h-4 text-emerald-700" />
                    <span>Monthly Salary Structure & Breakdown</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-emerald-800 font-semibold uppercase tracking-wider">Net Disbursed Salary</span>
                    <div className="text-base font-extrabold text-emerald-900">
                      ₹{netSalary.toLocaleString('en-IN')}<span className="text-xs font-normal"> / mo</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700">Basic Salary (₹) *</label>
                    <input
                      type="number"
                      value={basicSalary}
                      onChange={(e) => {
                        const val = parseInt(e.target.value) || 0;
                        setBasicSalary(val);
                      }}
                      className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white font-bold"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <label className="font-semibold text-slate-700">Total Allowances (₹)</label>
                      <span className="text-[10px] text-emerald-800 font-bold bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                        {allowanceItems.length} Components
                      </span>
                    </div>
                    <input
                      type="number"
                      value={allowances}
                      onChange={(e) => setAllowances(parseInt(e.target.value) || 0)}
                      className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-slate-50 font-semibold"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700">Gross Salary (₹ / mo)</label>
                    <input
                      type="number"
                      value={grossSalary}
                      readOnly
                      className="w-full mt-1 border border-emerald-200 rounded-xl px-3 py-2 text-emerald-800 bg-emerald-50/70 font-bold"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <label className="font-semibold text-slate-700">Total Deductions (₹)</label>
                      <span className="text-[10px] text-rose-800 font-bold bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200">
                        {deductionItems.length} Items
                      </span>
                    </div>
                    <input
                      type="number"
                      value={totalDeductions}
                      readOnly
                      className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-rose-700 bg-rose-50/60 font-bold"
                    />
                  </div>
                </div>

                {/* MULTIPLE ALLOWANCES BREAKDOWN */}
                <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2.5 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                        Multiple Monthly Allowances (Room, Transportation, Overtime, etc.)
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Add itemized allowance components. Sum automatically synchronizes with total allowances and gross salary.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAddAllowanceItem('Custom Allowance', 2000)}
                      className="text-xs text-emerald-700 hover:text-emerald-800 font-bold flex items-center space-x-1 cursor-pointer bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded-lg border border-emerald-200 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Allowance</span>
                    </button>
                  </div>

                  {/* Quick Add Presets */}
                  <div className="flex items-center flex-wrap gap-1.5 pt-1">
                    <span className="text-[10px] text-slate-400 font-medium">Quick Add Presets:</span>
                    {[
                      { label: '+ Room Allowance', name: 'Room Allowance', amount: 3000 },
                      { label: '+ Transportation', name: 'Transportation', amount: 2000 },
                      { label: '+ Over time', name: 'Over time', amount: 1500 },
                      { label: '+ Food Allowance', name: 'Food Allowance', amount: 1500 },
                      { label: '+ Medical Allowance', name: 'Medical Allowance', amount: 1000 },
                      { label: '+ Performance Allowance', name: 'Performance Allowance', amount: 1000 },
                    ].map((preset, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleAddAllowanceItem(preset.name, preset.amount)}
                        className="text-[10px] bg-slate-50 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 border border-slate-200 hover:border-emerald-300 px-2.5 py-0.5 rounded-lg transition-colors cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  {/* Dynamic Allowance List */}
                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {allowanceItems.length === 0 ? (
                      <div className="text-center py-3 text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                        No individual allowances defined. Click a Quick Add button above or &quot;Add Allowance&quot;.
                      </div>
                    ) : (
                      allowanceItems.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center space-x-2 bg-slate-50/70 p-2 rounded-xl border border-slate-200"
                        >
                          <input
                            type="text"
                            value={item.name}
                            placeholder="Allowance Name (e.g. Room Allowance)"
                            onChange={(e) => handleUpdateAllowanceItem(item.id, { name: e.target.value })}
                            className="flex-1 border border-slate-200 bg-white rounded-lg px-2.5 py-1 text-xs text-slate-800 focus:outline-emerald-500"
                          />
                          <div className="relative w-36">
                            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-semibold">
                              ₹
                            </span>
                            <input
                              type="number"
                              value={item.amount}
                              placeholder="Amount"
                              onChange={(e) =>
                                handleUpdateAllowanceItem(item.id, { amount: parseInt(e.target.value) || 0 })
                              }
                              className="w-full border border-slate-200 bg-white rounded-lg pl-6 pr-2.5 py-1 text-xs text-slate-900 font-bold focus:outline-emerald-500"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveAllowanceItem(item.id)}
                            title="Remove Allowance"
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-200 text-xs">
                    <span className="text-slate-500">
                      Total from {allowanceItems.length} itemized allowance component{allowanceItems.length === 1 ? '' : 's'}:
                    </span>
                    <span className="font-bold text-slate-900">
                      ₹{allowances.toLocaleString('en-IN')} / mo
                    </span>
                  </div>
                </div>

                {/* MULTIPLE DEDUCTIONS BREAKDOWN */}
                <div className="bg-white border border-rose-200/80 rounded-xl p-3.5 space-y-2.5 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                        Monthly Deductions (PF, Professional Tax, ESI, TDS, etc.)
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Synced from Appointment / Offer Letter. Add or adjust statutory deductions below.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAddDeductionItem('Deduction', 500)}
                      className="text-xs text-rose-700 hover:text-rose-800 font-bold flex items-center space-x-1 cursor-pointer bg-rose-50 hover:bg-rose-100 px-2.5 py-1 rounded-lg border border-rose-200 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Deduction</span>
                    </button>
                  </div>

                  {/* Quick Add Deduction Presets */}
                  <div className="flex items-center flex-wrap gap-1.5 pt-1">
                    <span className="text-[10px] text-slate-400 font-medium">Quick Add:</span>
                    {[
                      { label: '+ Employee PF (12%)', name: 'Employee PF Contribution', amount: Math.round(basicSalary * 0.12) || 1800 },
                      { label: '+ Professional Tax', name: 'Professional Tax', amount: 200 },
                      { label: '+ ESI Contribution', name: 'ESI Contribution', amount: 500 },
                      { label: '+ TDS / Income Tax', name: 'TDS / Income Tax', amount: 1000 },
                    ].map((preset, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleAddDeductionItem(preset.name, preset.amount)}
                        className="text-[10px] bg-slate-50 hover:bg-rose-50 text-slate-700 hover:text-rose-700 border border-slate-200 hover:border-rose-300 px-2.5 py-0.5 rounded-lg transition-colors cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  {/* Dynamic Deduction List */}
                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                    {deductionItems.length === 0 ? (
                      <div className="text-center py-2.5 text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                        No monthly deductions configured.
                      </div>
                    ) : (
                      deductionItems.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center space-x-2 bg-rose-50/40 p-2 rounded-xl border border-rose-200/70"
                        >
                          <input
                            type="text"
                            value={item.name}
                            placeholder="Deduction Name"
                            onChange={(e) => handleUpdateDeductionItem(item.id, { name: e.target.value })}
                            className="flex-1 border border-slate-200 bg-white rounded-lg px-2.5 py-1 text-xs text-slate-800 focus:outline-rose-500"
                          />
                          <div className="relative w-36">
                            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-rose-400 text-xs font-semibold">
                              ₹
                            </span>
                            <input
                              type="number"
                              value={item.amount}
                              placeholder="Amount"
                              onChange={(e) =>
                                handleUpdateDeductionItem(item.id, { amount: parseInt(e.target.value) || 0 })
                              }
                              className="w-full border border-slate-200 bg-white rounded-lg pl-6 pr-2.5 py-1 text-xs text-rose-900 font-bold focus:outline-rose-500"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveDeductionItem(item.id)}
                            title="Remove Deduction"
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-200 text-xs">
                    <span className="text-slate-500">
                      Total from {deductionItems.length} deduction item{deductionItems.length === 1 ? '' : 's'}:
                    </span>
                    <span className="font-bold text-rose-700">
                      -₹{totalDeductions.toLocaleString('en-IN')} / mo
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-emerald-900 bg-white/80 p-2.5 rounded-xl border border-emerald-200">
                  <span>Gross Pay: <b>₹{grossSalary.toLocaleString('en-IN')}</b></span>
                  <span>EPF Deduction: <b>₹{pfDeduction.toLocaleString('en-IN')}</b></span>
                  <span>TDS / Professional Tax: <b>₹{taxDeduction.toLocaleString('en-IN')}</b></span>
                  <span className="font-bold text-emerald-800">Net Take-home: ₹{netSalary.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 8: DOCUMENTS */}
          {activeTab === 'documents' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">8. Identity & Corporate Documents</h3>
                  <p className="text-slate-500 text-[11px]">Aadhaar, PAN, certificates, resume, and joining dossier verification.</p>
                </div>
                <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  Step 8 of 10
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <label className="font-semibold text-slate-700">Aadhaar / Government ID Number *</label>
                  <input
                    type="text"
                    value={aadhaarNumber}
                    onChange={(e) => setAadhaarNumber(e.target.value)}
                    placeholder="12-digit Aadhaar"
                    className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white font-mono"
                  />
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <label className="font-semibold text-slate-700">PAN Card Number *</label>
                  <input
                    type="text"
                    value={panNumber}
                    onChange={(e) => setPanNumber(e.target.value.toUpperCase())}
                    placeholder="ABCDE1234F"
                    className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white font-mono uppercase"
                  />
                </div>
              </div>

              {/* Document Checklist & Upload Status */}
              <div className="space-y-2">
                <span className="font-bold text-slate-800">Verification Document Checklist</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    { id: 'aadhaar', label: 'Aadhaar / National ID Proof', file: 'Aadhaar_Document_Verified.pdf' },
                    { id: 'pan', label: 'PAN Card Verification', file: 'PAN_Card_Copy.pdf' },
                    { id: 'passportPhoto', label: 'Formal Passport Photograph', file: 'Passport_Photo_Digital.jpg' },
                    { id: 'resume', label: 'Resume / Curriculum Vitae', file: 'Curriculum_Vitae_Official.pdf' },
                    { id: 'experienceCert', label: 'Experience Certificates', file: 'Experience_Documents_Bundle.pdf' },
                    { id: 'qualificationCert', label: 'Qualification Degree Certificates', file: 'Degrees_Marklists_Consolidated.pdf' },
                    { id: 'joiningDocs', label: 'Signed Joining Report & NDA', file: 'Joining_Form_Executed.pdf' },
                    { id: 'otherDocs', label: 'Medical & Police Verification', file: 'Fitness_Clearance.pdf' },
                  ].map((doc) => {
                    const isAttached = uploadedDocs[doc.id];
                    return (
                      <div
                        key={doc.id}
                        className="p-3 bg-white rounded-xl border border-slate-200/80 flex items-center justify-between shadow-2xs hover:border-emerald-300 transition-all"
                      >
                        <div className="flex items-center space-x-2.5">
                          <FileCheck className={`w-4 h-4 ${isAttached ? 'text-emerald-600' : 'text-slate-400'}`} />
                          <div>
                            <div className="font-semibold text-slate-800">{doc.label}</div>
                            <div className="text-[10px] text-slate-400 font-mono">{doc.file}</div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setUploadedDocs({ ...uploadedDocs, [doc.id]: !isAttached })}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer transition-all ${
                            isAttached
                              ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {isAttached ? 'Attached ✓' : 'Upload'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Document Attachments & Corporate Contracts (documentReferences) */}
              <div className="space-y-3 pt-3 border-t border-slate-200">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <div className="flex items-center space-x-2">
                      <Paperclip className="w-4 h-4 text-emerald-600" />
                      <span className="font-bold text-slate-900 text-sm">Corporate Document Attachments & Contracts</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                        {docReferences.length} files
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      List and manage signed employment contracts, degree certificates, experience letters, and statutory records.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsAddingDocModal(!isAddingDocModal)}
                    className="flex items-center space-x-1.5 px-3 py-1.5 bg-[#19866E] hover:bg-[#0E4D40] text-white rounded-xl font-bold cursor-pointer transition-all text-xs shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isAddingDocModal ? 'Close Form' : 'Attach Document'}</span>
                  </button>
                </div>

                {/* Inline Add Document Form */}
                {isAddingDocModal && (
                  <div className="p-4 bg-emerald-50/50 rounded-2xl border border-emerald-200 space-y-3 animate-in fade-in duration-150">
                    <div className="flex items-center justify-between border-b border-emerald-100 pb-2">
                      <div className="font-bold text-emerald-950 flex items-center space-x-2">
                        <FilePlus className="w-4 h-4 text-emerald-600" />
                        <span>Add New Document Attachment</span>
                      </div>
                      <span className="text-[10px] font-medium text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md">
                        Attachment Dossier
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="font-semibold text-slate-700">Document Title / Description *</label>
                        <input
                          type="text"
                          value={newDocName}
                          onChange={(e) => setNewDocName(e.target.value)}
                          placeholder="e.g. Full-Time Employment Contract 2026"
                          className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                        />
                      </div>

                      <div>
                        <label className="font-semibold text-slate-700">Category *</label>
                        <select
                          value={newDocCategory}
                          onChange={(e) => setNewDocCategory(e.target.value)}
                          className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                        >
                          <option value="Appointment Letter">Appointment Letter / Contract</option>
                          <option value="Educational Certificate">Educational Certificate / Degree</option>
                          <option value="Experience Certificate">Experience Certificate</option>
                          <option value="ID Proof">Government ID Proof</option>
                          <option value="Relieving Letter">Relieving Order / NOC</option>
                          <option value="NDA & Compliance">NDA & Statutory Compliance</option>
                          <option value="Medical Clearance">Medical / Police Verification</option>
                          <option value="Other">Other Document</option>
                        </select>
                      </div>

                      <div>
                        <label className="font-semibold text-slate-700">File Name</label>
                        <input
                          type="text"
                          value={newDocFileName}
                          onChange={(e) => setNewDocFileName(e.target.value)}
                          placeholder="e.g. Appointment_Order_Executed.pdf"
                          className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white font-mono text-[11px]"
                        />
                      </div>

                      <div>
                        <label className="font-semibold text-slate-700">Document / Ref Number</label>
                        <input
                          type="text"
                          value={newDocNumber}
                          onChange={(e) => setNewDocNumber(e.target.value)}
                          placeholder="e.g. CAS/APPT/2026/04"
                          className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white font-mono"
                        />
                      </div>

                      <div>
                        <label className="font-semibold text-slate-700">Verification Status</label>
                        <select
                          value={newDocStatus}
                          onChange={(e) => setNewDocStatus(e.target.value as any)}
                          className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                        >
                          <option value="Verified">Verified ✓</option>
                          <option value="Pending">Pending Review</option>
                          <option value="Rejected">Rejected</option>
                        </select>
                      </div>

                      <div>
                        <label className="font-semibold text-slate-700">Issue Date</label>
                        <input
                          type="date"
                          value={newDocIssueDate}
                          onChange={(e) => setNewDocIssueDate(e.target.value)}
                          className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                        />
                      </div>

                      <div>
                        <label className="font-semibold text-slate-700">Expiry Date (If applicable)</label>
                        <input
                          type="date"
                          value={newDocExpiryDate}
                          onChange={(e) => setNewDocExpiryDate(e.target.value)}
                          className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                        />
                      </div>

                      <div className="sm:col-span-2 md:col-span-3">
                        <label className="font-semibold text-slate-700">Verification Notes / Corporate Remarks</label>
                        <input
                          type="text"
                          value={newDocNotes}
                          onChange={(e) => setNewDocNotes(e.target.value)}
                          placeholder="e.g. Original physically inspected and signed by Registrar / Director."
                          className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-end space-x-2 pt-2 border-t border-emerald-100">
                      <button
                        type="button"
                        onClick={() => setIsAddingDocModal(false)}
                        className="px-3 py-1.5 border border-slate-200 text-slate-700 hover:bg-white rounded-xl font-medium cursor-pointer text-xs"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleAddDocReference}
                        disabled={!newDocName.trim()}
                        className="flex items-center space-x-1.5 px-4 py-1.5 bg-[#19866E] hover:bg-[#0E4D40] text-white rounded-xl font-bold cursor-pointer transition-all text-xs disabled:opacity-50"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Add Document Attachment</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Document References List */}
                {docReferences.length === 0 ? (
                  <div className="p-6 bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-center">
                    <Paperclip className="w-6 h-6 text-slate-400 mx-auto mb-2" />
                    <p className="text-slate-700 font-semibold">No Document Attachments Added</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Click &quot;Attach Document&quot; above to add appointment contracts, certificates, and compliance forms.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {docReferences.map((doc) => {
                      const isVerified = doc.verificationStatus === 'Verified';
                      const isPending = doc.verificationStatus === 'Pending';
                      return (
                        <div
                          key={doc.id}
                          className="p-3 bg-white rounded-xl border border-slate-200 flex items-center justify-between gap-3 shadow-2xs hover:border-emerald-300 transition-all"
                        >
                          <div className="flex items-start space-x-3 min-w-0 flex-1">
                            <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 text-[#19866E] flex items-center justify-center shrink-0 mt-0.5">
                              <FileText className="w-4 h-4" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                                <span className="font-bold text-slate-900">{doc.name}</span>
                                <span className="px-2 py-0.2 rounded-md text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                                  {doc.category}
                                </span>
                                {doc.documentNumber && (
                                  <span className="text-[10px] font-mono text-slate-500 bg-slate-50 px-1.5 py-0.2 rounded-sm border border-slate-100">
                                    Ref: {doc.documentNumber}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center space-x-3 text-[11px] text-slate-500 mt-0.5 flex-wrap">
                                <span className="font-mono text-[10px] text-slate-600">{doc.fileName}</span>
                                {doc.fileSize && <span>• {doc.fileSize}</span>}
                                {doc.uploadDate && <span>• Uploaded: {doc.uploadDate}</span>}
                                {doc.expiryDate && <span className="text-amber-700 font-medium">• Expires: {doc.expiryDate}</span>}
                              </div>
                              {doc.notes && (
                                <p className="text-[10px] text-slate-500 mt-1 italic line-clamp-1">
                                  Note: {doc.notes}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center space-x-2 shrink-0">
                            {/* Verification Status Button (clickable to cycle status) */}
                            <button
                              type="button"
                              onClick={() => handleToggleDocVerification(doc.id)}
                              title="Click to toggle status (Verified / Pending / Rejected)"
                              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer border transition-all flex items-center space-x-1 ${
                                isVerified
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                                  : isPending
                                  ? 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                                  : 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100'
                              }`}
                            >
                              {isVerified && <Check className="w-3 h-3 text-emerald-600 inline" />}
                              <span>{doc.verificationStatus}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleRemoveDocReference(doc.id)}
                              title="Delete document attachment"
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SECTION 9: SYSTEM & ACCESS INFORMATION */}
          {activeTab === 'systemAccess' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">9. System & Access Permissions</h3>
                  <p className="text-slate-500 text-[11px]">Configure ERP portal access, role tier, assigned system modules, and security status.</p>
                </div>
                <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  Step 9 of 10
                </span>
              </div>

              {/* Login Enable Toggle */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between">
                <div>
                  <div className="font-bold text-slate-900 flex items-center space-x-2">
                    <Lock className="w-4 h-4 text-emerald-600" />
                    <span>MYSAR ERP Portal Staff Login</span>
                  </div>
                  <p className="text-slate-500 text-[11px] mt-0.5">
                    Generate portal credentials for staff self-service, attendance check-in, and department tools.
                  </p>
                </div>

                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enableLogin}
                    onChange={(e) => setEnableLogin(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#19866E]"></div>
                </label>
              </div>

              {enableLogin && (
                <div className="space-y-4">
                  {/* User Account Link Notice */}
                  <div className="p-3.5 bg-emerald-50/80 rounded-xl border border-emerald-200 flex items-start space-x-3">
                    <Key className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                    <div className="text-xs">
                      <div className="font-bold text-emerald-950">
                        Integrated Master User Creation & Staff Onboarding
                      </div>
                      <p className="text-emerald-800/90 mt-0.5 leading-relaxed">
                        Completing this staff registration will automatically provision an active ERP User Account with the specified <b>User Type</b>, <b>User Name</b>, and <b>Password</b>.
                        If this staff member is subsequently deactivated, access will be restricted automatically.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* User Type */}
                    <div>
                      <label className="font-semibold text-slate-700">User Type (Access Profile) *</label>
                      <select
                        value={systemUserType}
                        onChange={(e) => {
                          setSystemUserType(e.target.value);
                          if (e.target.value === 'Manager') {
                            setSystemRole('Manager');
                            setAccessLevel('Manager');
                          } else if (e.target.value === 'Executive') {
                            setSystemRole('Executive');
                            setAccessLevel('Standard');
                          } else {
                            setSystemRole('Staff');
                            setAccessLevel('Standard');
                          }
                        }}
                        className="w-full mt-1 border border-emerald-300 bg-white rounded-xl px-3 py-2 text-slate-900 font-semibold focus:ring-2 focus:ring-emerald-500"
                      >
                        <option value="Manager">Manager</option>
                        <option value="Executive">Executive</option>
                        <option value="Staff">Staff</option>
                      </select>
                      <p className="text-[10px] text-slate-500 mt-1">Defines dashboard views & permissions</p>
                    </div>

                    {/* User Name */}
                    <div>
                      <div className="flex items-center justify-between">
                        <label className="font-semibold text-slate-700">User Name / Login ID *</label>
                        <button
                          type="button"
                          onClick={() => {
                            const nameBased = fullName
                              ? fullName.trim().toLowerCase().replace(/[^a-z0-9]/g, '.').replace(/\.+/g, '.')
                              : 'new.staff';
                            setSystemUsername(nameBased);
                          }}
                          className="text-[10px] text-emerald-700 hover:underline font-semibold"
                        >
                          Auto-Suggest
                        </button>
                      </div>
                      <input
                        type="text"
                        value={systemUsername}
                        onChange={(e) => setSystemUsername(e.target.value)}
                        placeholder={
                          officialEmail
                            ? officialEmail.split('@')[0]
                            : fullName
                            ? fullName.trim().toLowerCase().replace(/[^a-z0-9]/g, '.').replace(/^\.+|\.+$/g, '')
                            : 'e.g. rafeeh.vk or meera.g'
                        }
                        className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white font-mono font-semibold"
                      />
                      <p className="text-[10px] text-slate-500 mt-1">
                        Login identifier for ERP Portal
                      </p>
                    </div>

                    {/* Password */}
                    <div>
                      <div className="flex items-center justify-between">
                        <label className="font-semibold text-slate-700">Password *</label>
                        <button
                          type="button"
                          onClick={handleGeneratePassword}
                          className="text-[10px] text-emerald-700 hover:underline font-semibold flex items-center space-x-1"
                        >
                          <RefreshCw className="w-2.5 h-2.5" />
                          <span>Generate</span>
                        </button>
                      </div>
                      <div className="relative mt-1">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={systemPassword}
                          onChange={(e) => setSystemPassword(e.target.value)}
                          placeholder={isEditMode ? 'Leave blank to preserve existing password' : 'Enter password or click Generate'}
                          className="w-full border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white font-mono pr-16"
                        />
                        <div className="absolute right-1.5 top-1.5 flex items-center space-x-0.5">
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
                            title={showPassword ? 'Hide password' : 'Show password'}
                          >
                            {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={handleCopyCredentials}
                            className="p-1.5 text-slate-400 hover:text-emerald-700 rounded-lg"
                            title="Copy credentials"
                          >
                            {copiedPass ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>
                      <p className="text-[10px] text-slate-500 mt-1">
                        {copiedPass ? (
                          <span className="text-emerald-700 font-semibold">Credentials copied!</span>
                        ) : isEditMode ? (
                          'Existing password is fully preserved unless modified here'
                        ) : (
                          'Enter a password or click "Generate" to create one'
                        )}
                      </p>
                    </div>

                    <div>
                      <label className="font-semibold text-slate-700">System Role Designation</label>
                      <select
                        value={systemRole}
                        onChange={(e) => setSystemRole(e.target.value)}
                        className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                      >
                        <option value="Manager">Manager</option>
                        <option value="Executive">Executive</option>
                        <option value="Staff">Staff</option>
                      </select>
                    </div>

                    <div>
                      <label className="font-semibold text-slate-700">Access Level Tier</label>
                      <select
                        value={accessLevel}
                        onChange={(e) => setAccessLevel(e.target.value as any)}
                        className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white font-semibold text-emerald-800"
                      >
                        <option value="Standard">Standard User (Self Service)</option>
                        <option value="Read-Only">Read-Only Observer</option>
                        <option value="Manager">Department Manager</option>
                        <option value="Administrator">Administrator</option>
                        <option value="Super Admin">Super Admin</option>
                      </select>
                    </div>

                    <div>
                      <label className="font-semibold text-slate-700">Account Access Status</label>
                      <select
                        value={accountStatus}
                        onChange={(e) => setAccountStatus(e.target.value as any)}
                        className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white font-semibold"
                      >
                        <option value="Active">Active (Granted Access)</option>
                        <option value="Pending">Pending First Login</option>
                        <option value="Suspended">Suspended / Restricted</option>
                      </select>
                    </div>

                    <div>
                      <label className="font-semibold text-slate-700">Assigned Branch / Location *</label>
                      <select
                        value={systemBranchAccess || branchLocation}
                        onChange={(e) => {
                          setSystemBranchAccess(e.target.value);
                          setBranchLocation(e.target.value);
                        }}
                        required
                        className="w-full mt-1 border border-emerald-300 bg-emerald-50/30 rounded-xl px-3 py-2 text-slate-900 font-semibold"
                      >
                        {(Array.isArray(branchesList) ? branchesList : []).map((b) => (
                          <option key={b.id} value={b.branchName}>
                            [{b.branchCode}] {b.branchName}
                          </option>
                        ))}
                        {!(Array.isArray(branchesList) ? branchesList : []).some((b) => b.branchName === (systemBranchAccess || branchLocation)) &&
                          (systemBranchAccess || branchLocation) && (
                            <option value={systemBranchAccess || branchLocation}>
                              {systemBranchAccess || branchLocation}
                            </option>
                          )}
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Dedicated Attendance Marking & Leave Request Access */}
              <div className="bg-emerald-50/70 border border-emerald-300 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
                <div className="flex items-start space-x-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#19866E] text-white flex items-center justify-center shrink-0 shadow-xs mt-0.5">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-emerald-950 flex items-center gap-2">
                      <span>Attendance Marking & Leave Request Access</span>
                      <span
                        className={`text-[9px] font-bold px-2 py-0.2 rounded-full ${
                          assignedModules.includes('Attendance & Leave')
                            ? 'bg-emerald-200 text-emerald-900 border border-emerald-300'
                            : 'bg-slate-200 text-slate-700 border border-slate-300'
                        }`}
                      >
                        {assignedModules.includes('Attendance & Leave') ? 'ENABLED' : 'DISABLED'}
                      </span>
                    </div>
                    <p className="text-[11px] text-emerald-800/80 mt-0.5 leading-relaxed">
                      Allows staff to punch in/out daily (Check-In & Check-Out) and apply for leaves directly through their self-service portal.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const isCurrentlyEnabled = assignedModules.includes('Attendance & Leave');
                    if (isCurrentlyEnabled) {
                      setAssignedModules(assignedModules.filter((m) => m !== 'Attendance & Leave'));
                    } else {
                      setAssignedModules([...new Set([...assignedModules, 'Attendance & Leave', 'Dashboard'])]);
                    }
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer shadow-xs ${
                    assignedModules.includes('Attendance & Leave')
                      ? 'bg-white hover:bg-rose-50 text-rose-700 border border-rose-300'
                      : 'bg-[#19866E] hover:bg-[#0E4D40] text-white active:scale-98'
                  }`}
                >
                  {assignedModules.includes('Attendance & Leave')
                    ? 'Revoke Access'
                    : '+ Enable Attendance & Leaves'}
                </button>
              </div>

              {/* Assigned Modules Multi-Select */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="font-bold text-slate-800">Assigned Corporate Modules (Staff Access Control)</label>
                    <p className="text-[11px] text-slate-500">
                      When this staff member logs in, they will only view and access the modules selected below.
                    </p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => setAssignedModules(ONBOARDING_ASSIGNABLE_MODULES.map((m) => m.id))}
                      className="text-[11px] font-bold text-emerald-700 hover:text-emerald-900 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 cursor-pointer"
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      onClick={() => setAssignedModules(['Dashboard', 'Attendance & Leave'])}
                      className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 cursor-pointer"
                    >
                      Reset Default
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {ONBOARDING_ASSIGNABLE_MODULES.map((modObj) => {
                    const mod = modObj.id;
                    const isSelected = assignedModules.includes(mod);
                    return (
                      <button
                        key={mod}
                        type="button"
                        onClick={() => toggleModule(mod)}
                        className={`p-2.5 rounded-xl border text-left flex items-center justify-between cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-emerald-50 border-emerald-400 text-emerald-900 font-bold shadow-2xs'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <div>
                          <div className="text-[11px] font-bold">{modObj.label}</div>
                          <div className="text-[9px] text-slate-400 font-medium">{modObj.category}</div>
                        </div>
                        {isSelected ? (
                          <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        ) : (
                          <span className="w-3.5 h-3.5 border border-slate-300 rounded-sm shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* SECTION 10: REGISTRATION & VERIFICATION */}
          {activeTab === 'verification' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">10. Registration & Audit Verification</h3>
                  <p className="text-slate-500 text-[11px]">Final corporate audit, approval sign-off, and permanent registry commit.</p>
                </div>
                <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  Step 10 of 10
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="font-semibold text-slate-700">Registration Date</label>
                  <input
                    type="date"
                    value={registrationDate}
                    onChange={(e) => setRegistrationDate(e.target.value)}
                    className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700">Registered By (HR Officer)</label>
                  <input
                    type="text"
                    value={registeredBy}
                    onChange={(e) => setRegisteredBy(e.target.value)}
                    className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700">Verification Status *</label>
                  <select
                    value={verificationStatus}
                    onChange={(e) => setVerificationStatus(e.target.value as any)}
                    className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white font-bold text-emerald-800"
                  >
                    <option value="Verified">Verified & Approved</option>
                    <option value="Pending">Pending Audit Check</option>
                    <option value="Under Review">Under Review</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700">Verified By (Auditor / Director)</label>
                  <input
                    type="text"
                    value={verifiedBy}
                    onChange={(e) => setVerifiedBy(e.target.value)}
                    placeholder="e.g. Ramesh Nambiar (Managing Director)"
                    className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700">Verification Date</label>
                  <input
                    type="date"
                    value={verificationDate}
                    onChange={(e) => setVerificationDate(e.target.value)}
                    className="w-full mt-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700">Audit Remarks / Onboarding Notes</label>
                <textarea
                  rows={3}
                  value={registrationRemarks}
                  onChange={(e) => setRegistrationRemarks(e.target.value)}
                  placeholder="Notes regarding candidate verification, credentials, or joining conditions..."
                  className="w-full mt-1 border border-slate-200 rounded-xl p-3 text-slate-900 bg-white focus:outline-hidden"
                />
              </div>

              {/* PDF Export Banner in Verification Tab */}
              <div className="p-4 bg-gradient-to-r from-emerald-50 to-white rounded-2xl border border-emerald-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-[#19866E] text-white flex items-center justify-center font-bold shrink-0 shadow-xs">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 text-sm">Download Official Application Form (PDF)</div>
                    <div className="text-slate-500 text-xs">
                      Export the complete 10-section formal onboarding dossier with candidate declaration and corporate signature blocks.
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadOnboardingPdf}
                  disabled={isGeneratingPdf}
                  className="flex items-center space-x-2 px-4 py-2 bg-[#19866E] hover:bg-[#0E4D40] text-white font-bold rounded-xl shadow-xs cursor-pointer transition-all shrink-0 text-xs disabled:opacity-60"
                >
                  <Download className="w-4 h-4" />
                  <span>{isGeneratingPdf ? (pdfProgress || 'Generating...') : 'Download Form (PDF)'}</span>
                </button>
              </div>

              {/* Summary Overview Card before submitting */}
              <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 text-slate-800 space-y-2">
                <div className="flex items-center space-x-2 font-bold text-emerald-950">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <span>Ready to Commit Staff Registration to MYSAR Directory</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[11px]">
                  <div>
                    <span className="text-slate-500">Staff ID:</span>
                    <div className="font-bold text-slate-900">{staffId}</div>
                  </div>
                  <div>
                    <span className="text-slate-500">Full Name:</span>
                    <div className="font-bold text-slate-900">{fullName || '—'}</div>
                  </div>
                  <div>
                    <span className="text-slate-500">Cadre & Dept:</span>
                    <div className="font-bold text-slate-900">{employeeCategory} • {department}</div>
                  </div>
                  <div>
                    <span className="text-slate-500">Net Salary:</span>
                    <div className="font-bold text-emerald-700">₹{netSalary.toLocaleString('en-IN')}/mo</div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </form>

        {/* Modal Footer Controls */}
        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-2">
            {currentTabIndex > 0 ? (
              <button
                type="button"
                onClick={handlePrev}
                className="flex items-center space-x-1.5 px-4 py-2 border border-slate-200 text-slate-700 hover:bg-slate-100 rounded-xl font-semibold cursor-pointer text-xs"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous Section</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-slate-200 text-slate-700 hover:bg-slate-100 rounded-xl font-semibold cursor-pointer text-xs"
              >
                Cancel
              </button>
            )}

            <button
              type="button"
              onClick={handleDownloadOnboardingPdf}
              disabled={isGeneratingPdf}
              title="Download entire application form as PDF"
              className="flex items-center space-x-1.5 px-3.5 py-2 border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-[#0E4D40] rounded-xl font-semibold cursor-pointer text-xs disabled:opacity-60 transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isGeneratingPdf ? (pdfProgress || 'Exporting...') : 'Download PDF Form'}</span>
            </button>
          </div>

          <div className="hidden md:flex items-center text-slate-500 font-medium text-xs">
            Step {currentTabIndex + 1} of 10 • {TABS[currentTabIndex].label}
          </div>

          <div className="flex items-center space-x-2.5">
            {currentTabIndex < TABS.length - 1 && (
              <button
                type="button"
                onClick={handleNext}
                className="flex items-center space-x-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-semibold cursor-pointer shadow-2xs text-xs"
              >
                <span>Next Section</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={handleSubmit}
              className="flex items-center space-x-2 px-5 py-2 bg-[#19866E] hover:bg-[#0E4D40] text-white rounded-xl font-bold cursor-pointer shadow-sm transition-all text-xs"
            >
              <Check className="w-4 h-4" />
              <span>{isEditMode ? 'Update Staff Member' : 'Save & Onboard Staff'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Onboarding Success & Login Credentials Dialog */}
      {createdCredentialsModal && (
        <div className="fixed inset-0 z-[100] bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-emerald-200 overflow-hidden">
            <div className="bg-gradient-to-r from-emerald-600 to-teal-700 p-6 text-white text-center">
              <div className="w-14 h-14 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-3 shadow-inner">
                <CheckCircle2 className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-lg font-black tracking-tight">Staff Successfully Onboarded!</h3>
              <p className="text-xs text-emerald-100 mt-1">
                ERP Login Account has been created and activated automatically.
              </p>
            </div>

            <div className="p-6 space-y-4">
              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200/80 text-xs">
                <div className="font-bold text-emerald-950 flex items-center justify-between">
                  <span>{createdCredentialsModal.staffName}</span>
                  <span className="font-mono text-emerald-700 bg-white px-2 py-0.5 rounded-md border border-emerald-200">
                    {createdCredentialsModal.staffId}
                  </span>
                </div>
                <div className="text-[11px] text-emerald-800 mt-0.5">Role: {createdCredentialsModal.role}</div>
              </div>

              <div className="space-y-2.5">
                <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  ERP Login Credentials
                </div>

                <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-medium">Username / Login ID:</span>
                  <span className="font-mono font-bold text-slate-900">{createdCredentialsModal.username}</span>
                </div>

                <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-medium">Employee ID:</span>
                  <span className="font-mono font-bold text-slate-900">{createdCredentialsModal.staffId}</span>
                </div>

                {createdCredentialsModal.email && (
                  <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-medium">Email:</span>
                    <span className="font-medium text-slate-900 truncate max-w-[200px]">{createdCredentialsModal.email}</span>
                  </div>
                )}

                <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-medium">Initial Password:</span>
                  <span className="font-mono font-bold text-emerald-700 bg-emerald-100/70 px-2 py-0.5 rounded">
                    {createdCredentialsModal.password}
                  </span>
                </div>
              </div>

              <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-200 text-[11px] text-amber-900 flex items-start space-x-2">
                <Key className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>
                  The staff member can log in to the ERP app immediately using either their <b>Username</b>, <b>Employee ID</b>, or <b>Email</b> with password <b>{createdCredentialsModal.password}</b>.
                </span>
              </div>

              <div className="flex items-center space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const text = `MYSAR ERP Login Credentials\nName: ${createdCredentialsModal.staffName}\nEmployee ID: ${createdCredentialsModal.staffId}\nUsername: ${createdCredentialsModal.username}\nEmail: ${createdCredentialsModal.email}\nPassword: ${createdCredentialsModal.password}`;
                    navigator.clipboard.writeText(text);
                    setCopiedPass(true);
                    setTimeout(() => setCopiedPass(false), 3000);
                  }}
                  className="flex-1 py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl text-xs flex items-center justify-center space-x-1.5 transition-colors cursor-pointer"
                >
                  {copiedPass ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedPass ? 'Copied!' : 'Copy Credentials'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCreatedCredentialsModal(null);
                    onClose();
                  }}
                  className="flex-1 py-2.5 px-4 bg-[#19866E] hover:bg-[#0E4D40] text-white font-bold rounded-xl text-xs flex items-center justify-center space-x-1 shadow-sm transition-colors cursor-pointer"
                >
                  <span>Done &amp; Close</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Off-screen Printable Document for PDF Generation and Print */}
      <div className="fixed left-[-9999px] top-[-9999px] pointer-events-none opacity-0">
        <PrintableStaffOnboarding
          onboardingData={getCurrentOnboardingPayload()}
          id="printable-staff-onboarding-doc"
        />
      </div>
    </div>
  );
};
