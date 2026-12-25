import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Building2,
  Clock,
  FileText,
  Save,
  Check,
  Plus,
} from 'lucide-react';
import { Lead, LeadPriority, LeadStatus, User as UserType } from '../types';
import { StatusBadge } from './StatusBadge';
import { LeadActivityTimeline } from './LeadActivityTimeline';

interface NewLeadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (leadData: Partial<Lead>) => void;
  editLead?: Lead | null;
  users: UserType[];
  currentUser?: UserType;
  onCreateProposal?: (lead: Lead) => void;
  onAddFollowUp?: (lead: Lead) => void;
}

const REQUESTED_MODULE_PRESETS = [
  'Biometric Attendance',
  'Smart ID Cards',
  'Parent Mobile App',
  'Fee & Accounts',
  'Transport GPS',
  'LMS & Exams',
  'Hostel & Library',
  'Admissions CRM',
];

export const NewLeadModal: React.FC<NewLeadModalProps> = ({
  isOpen,
  onClose,
  onSave,
  editLead,
  users,
  currentUser,
  onCreateProposal,
}) => {
  const today = new Date().toISOString().split('T')[0];

  const [formData, setFormData] = useState<Partial<Lead>>({
    instituteName: '',
    contactPerson: '',
    mobile: '',
    email: '',
    address: '',
    studentCount: 500,
    leadSource: 'Referral',
    assignedTo: currentUser?.name || users[0]?.name || '',
    priority: 'Medium' as LeadPriority,
    status: 'New' as LeadStatus,
    followUpDate: today,
    remarks: '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [activeMobileTab, setActiveMobileTab] = useState<'details' | 'timeline'>('details');
  const [timelineKey, setTimelineKey] = useState(0);

  useEffect(() => {
    if (editLead) {
      setFormData(editLead);
      setActiveMobileTab('details');
    } else {
      setFormData({
        instituteName: '',
        contactPerson: '',
        mobile: '',
        email: '',
        address: '',
        studentCount: 500,
        leadSource: 'Referral',
        assignedTo: currentUser?.name || users[0]?.name || '',
        priority: 'Medium',
        status: 'New',
        followUpDate: today,
        remarks: '',
      });
    }
    setErrors({});
  }, [editLead, isOpen, users, currentUser]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const activeTag = (document.activeElement?.tagName || '').toLowerCase();
        if (activeTag !== 'input' && activeTag !== 'textarea' && activeTag !== 'select') {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.instituteName?.trim()) {
      newErrors.instituteName = 'Institute Name is required';
    }
    if (!formData.contactPerson?.trim()) {
      newErrors.contactPerson = 'Contact Person is required';
    }
    if (!formData.mobile?.trim()) {
      newErrors.mobile = 'Mobile Number is required';
    }
    if (!formData.studentCount || Number(formData.studentCount) <= 0) {
      newErrors.studentCount = 'Valid student count is required';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    onSave({
      ...formData,
      createdBy: formData.createdBy || currentUser?.name || 'System',
    });
    onClose();
  };

  const handleToggleModulePreset = (moduleName: string) => {
    const currentRemarks = formData.remarks || '';
    const hasModule = currentRemarks.toLowerCase().includes(moduleName.toLowerCase());
    if (hasModule) {
      const cleaned = currentRemarks
        .split(/,\s*|\n/)
        .map((part) => part.trim())
        .filter((part) => part && part.toLowerCase() !== moduleName.toLowerCase())
        .join(', ');
      setFormData({ ...formData, remarks: cleaned });
    } else {
      const updated = currentRemarks.trim()
        ? `${currentRemarks.trim().replace(/,$/, '')}, ${moduleName}`
        : moduleName;
      setFormData({ ...formData, remarks: updated });
    }
  };

  const leadSources = [
    'Referral',
    'Website',
    'Exhibition',
    'Field Visit',
    'Cold Call',
    'Social Media',
    'Partner Inbound',
    'Direct Visit',
    'Other',
  ];

  const isEditing = !!editLead;

  return (
    <div className="fixed inset-0 z-50 bg-[#F4F6F5] flex flex-col w-full h-full overflow-hidden animate-in fade-in duration-150">
      {/* Full-Screen Top Navigation & Action Bar */}
      <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-slate-700 hover:text-slate-900 hover:bg-slate-50 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Leads</span>
          </button>

          <div className="h-6 w-px bg-slate-200 hidden sm:block shrink-0" />

          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#19866E] text-white hidden sm:flex items-center justify-center font-bold text-sm shrink-0">
              <Building2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                  {isEditing ? formData.instituteName || 'Edit Lead Details' : 'Add New Institutional Lead'}
                </h1>
                {isEditing && formData.status && (
                  <StatusBadge status={formData.status} />
                )}
              </div>
              <p className="text-xs text-slate-500 truncate">
                {isEditing
                  ? `Lead ID: ${editLead?.id} · Created ${editLead?.createdDate || 'Recent'} by ${editLead?.createdBy || 'Staff'}`
                  : `Institutional CRM · New Lead Registration · ${today}`}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {isEditing && onCreateProposal && (
            <button
              type="button"
              onClick={() => {
                if (editLead) {
                  onClose();
                  onCreateProposal(editLead);
                }
              }}
              className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#19866E] text-[#19866E] hover:bg-[#E6F4F0] text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Create Proposal</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="hidden sm:inline-flex items-center px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleSubmit}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#19866E] hover:bg-[#0E4D40] text-white text-xs sm:text-sm font-bold rounded-lg transition-all shadow-xs active:scale-98 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{isEditing ? 'Save Changes' : 'Save Lead'}</span>
          </button>
        </div>
      </header>

      {/* Mobile View Switcher Tabs (Visible on < lg screens when editing) */}
      {isEditing && (
        <div className="lg:hidden flex border-b border-slate-200 bg-white px-4 shrink-0">
          <button
            type="button"
            onClick={() => setActiveMobileTab('details')}
            className={`flex-1 py-2.5 text-xs font-bold border-b-2 flex items-center justify-center gap-1.5 whitespace-nowrap ${
              activeMobileTab === 'details'
                ? 'border-[#19866E] text-[#0E4D40]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Lead Details</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveMobileTab('timeline')}
            className={`flex-1 py-2.5 text-xs font-bold border-b-2 flex items-center justify-center gap-1.5 whitespace-nowrap ${
              activeMobileTab === 'timeline'
                ? 'border-[#19866E] text-[#0E4D40]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Activity Timeline</span>
          </button>
        </div>
      )}

      {/* Full-Screen Main Workspace */}
      <div className={`flex-1 overflow-hidden ${isEditing ? 'grid grid-cols-1 lg:grid-cols-12' : 'overflow-y-auto'}`}>
        {/* Form Column */}
        <div
          className={
            isEditing
              ? `lg:col-span-7 h-full overflow-y-auto ${activeMobileTab === 'details' ? 'block' : 'hidden lg:block'}`
              : 'w-full min-h-full'
          }
        >
          <form
            onSubmit={handleSubmit}
            className={
              isEditing
                ? 'p-5 sm:p-8 max-w-4xl mx-auto space-y-6'
                : 'max-w-[1440px] w-full mx-auto px-4 sm:px-8 py-6 sm:py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start'
            }
          >
            {/* Main Left/Center Form Sections */}
            <div className={isEditing ? 'space-y-6' : 'lg:col-span-8 space-y-6'}>
              {/* Section 01: Institution & Primary Contact */}
              <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
                <div className="border-b border-slate-100 pb-3.5">
                  <h2 className="text-sm font-bold text-slate-900">
                    01. Institution &amp; Primary Contact
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Core institutional details, key decision-maker contact information, and campus strength.
                  </p>
                </div>

                {/* Institute Name */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Institute Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Greenwood International Public School"
                    value={formData.instituteName || ''}
                    onChange={(e) => setFormData({ ...formData, instituteName: e.target.value })}
                    className={`w-full bg-[#F4F6F5] border rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-[#19866E] focus:ring-1 focus:ring-[#19866E] transition-all ${
                      errors.instituteName ? 'border-red-400' : 'border-slate-200'
                    }`}
                  />
                  {errors.instituteName && (
                    <p className="text-[11px] text-red-500 mt-1">{errors.instituteName}</p>
                  )}
                </div>

                {/* Contact Person & Mobile */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Contact Person &amp; Designation <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Dr. Ramesh Narayan (Principal)"
                      value={formData.contactPerson || ''}
                      onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                      className={`w-full bg-[#F4F6F5] border rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-[#19866E] focus:ring-1 focus:ring-[#19866E] transition-all ${
                        errors.contactPerson ? 'border-red-400' : 'border-slate-200'
                      }`}
                    />
                    {errors.contactPerson && (
                      <p className="text-[11px] text-red-500 mt-1">{errors.contactPerson}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Mobile Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. +91 98450 88776"
                      value={formData.mobile || ''}
                      onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                      className={`w-full bg-[#F4F6F5] border rounded-lg px-3.5 py-2.5 text-sm text-slate-900 font-mono tabular-nums focus:outline-none focus:bg-white focus:border-[#19866E] focus:ring-1 focus:ring-[#19866E] transition-all ${
                        errors.mobile ? 'border-red-400' : 'border-slate-200'
                      }`}
                    />
                    {errors.mobile && (
                      <p className="text-[11px] text-red-500 mt-1">{errors.mobile}</p>
                    )}
                  </div>
                </div>

                {/* Email & Student Count */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Email Address
                    </label>
                    <input
                      type="email"
                      placeholder="e.g. principal@greenwoodschool.edu.in"
                      value={formData.email || ''}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full bg-[#F4F6F5] border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-[#19866E] focus:ring-1 focus:ring-[#19866E] transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Number of Students <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="1"
                      placeholder="e.g. 500"
                      value={formData.studentCount || ''}
                      onChange={(e) => setFormData({ ...formData, studentCount: Number(e.target.value) })}
                      className={`w-full bg-[#F4F6F5] border rounded-lg px-3.5 py-2.5 text-sm text-slate-900 font-mono tabular-nums focus:outline-none focus:bg-white focus:border-[#19866E] focus:ring-1 focus:ring-[#19866E] transition-all ${
                        errors.studentCount ? 'border-red-400' : 'border-slate-200'
                      }`}
                    />
                    {errors.studentCount && (
                      <p className="text-[11px] text-red-500 mt-1">{errors.studentCount}</p>
                    )}
                  </div>
                </div>

                {/* Address */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Address / Campus Location
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Sarjapur Main Road, Bangalore, Karnataka - 560035"
                    value={formData.address || ''}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="w-full bg-[#F4F6F5] border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-[#19866E] focus:ring-1 focus:ring-[#19866E] transition-all"
                  />
                </div>
              </section>

              {/* Section 02: Pipeline Assignment & Follow-Up Schedule */}
              <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
                <div className="border-b border-slate-100 pb-3.5">
                  <h2 className="text-sm font-bold text-slate-900">
                    02. Pipeline Assignment &amp; Follow-Up Schedule
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Lead source tracking, ownership assignment, priority level, and next scheduled follow-up.
                  </p>
                </div>

                {/* Lead Source, Assigned To, Priority */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Lead Source
                    </label>
                    <select
                      value={formData.leadSource || 'Referral'}
                      onChange={(e) => setFormData({ ...formData, leadSource: e.target.value })}
                      className="w-full bg-[#F4F6F5] border border-slate-200 rounded-lg px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-[#19866E] focus:ring-1 focus:ring-[#19866E] transition-all"
                    >
                      {leadSources.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Assigned To
                    </label>
                    <select
                      value={formData.assignedTo || currentUser?.name || users[0]?.name || ''}
                      onChange={(e) => setFormData({ ...formData, assignedTo: e.target.value })}
                      className="w-full bg-[#F4F6F5] border border-slate-200 rounded-lg px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-[#19866E] focus:ring-1 focus:ring-[#19866E] transition-all"
                    >
                      {users.map((u) => (
                        <option key={u.id} value={u.name}>
                          {u.name} ({u.role})
                        </option>
                      ))}
                      {formData.assignedTo &&
                        !users.some((u) => u.name === formData.assignedTo) && (
                          <option value={formData.assignedTo}>{formData.assignedTo}</option>
                        )}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Priority
                    </label>
                    <select
                      value={formData.priority || 'Medium'}
                      onChange={(e) => setFormData({ ...formData, priority: e.target.value as LeadPriority })}
                      className="w-full bg-[#F4F6F5] border border-slate-200 rounded-lg px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-[#19866E] focus:ring-1 focus:ring-[#19866E] transition-all"
                    >
                      <option value="High">High Priority</option>
                      <option value="Medium">Medium Priority</option>
                      <option value="Low">Low Priority</option>
                    </select>
                  </div>
                </div>

                {/* Status & Follow-up Date */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Lead Pipeline Status
                    </label>
                    <select
                      value={formData.status || 'New'}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value as LeadStatus })}
                      className="w-full bg-[#F4F6F5] border border-slate-200 rounded-lg px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-[#19866E] focus:ring-1 focus:ring-[#19866E] transition-all"
                    >
                      <option value="New">New</option>
                      <option value="Contacted">Contacted</option>
                      <option value="Follow-up">Follow-up</option>
                      <option value="Qualified">Qualified</option>
                      <option value="Demo Scheduled">Demo Scheduled</option>
                      <option value="Demo Completed">Demo Completed</option>
                      <option value="Send Proposal">Send Proposal</option>
                      <option value="Proposal Sent">Proposal Sent</option>
                      <option value="Negotiation">Negotiation</option>
                      <option value="Won">Won</option>
                      <option value="Lost">Lost</option>
                      <option value="On Hold">On Hold</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Next Follow-up Date
                    </label>
                    <input
                      type="date"
                      value={formData.followUpDate || today}
                      onChange={(e) => setFormData({ ...formData, followUpDate: e.target.value })}
                      className="w-full bg-[#F4F6F5] border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 font-mono tabular-nums focus:outline-none focus:bg-white focus:border-[#19866E] focus:ring-1 focus:ring-[#19866E] transition-all"
                    />
                  </div>
                </div>
              </section>

              {/* Section 03: Remarks & Requirements */}
              <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
                <div className="border-b border-slate-100 pb-3.5">
                  <h2 className="text-sm font-bold text-slate-900">
                    03. Remarks &amp; Institutional Requirements
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Capture requested modules, campus constraints, pricing expectations, or initial call summary.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">
                    Quick-Add Requested Modules
                  </label>
                  <div className="flex flex-wrap gap-2 mb-4">
                    {REQUESTED_MODULE_PRESETS.map((mod) => {
                      const isAdded = (formData.remarks || '')
                        .toLowerCase()
                        .includes(mod.toLowerCase());
                      return (
                        <button
                          key={mod}
                          type="button"
                          onClick={() => handleToggleModulePreset(mod)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                            isAdded
                              ? 'bg-[#E6F4F0] border-[#19866E] text-[#0E4D40]'
                              : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                          }`}
                        >
                          {isAdded ? (
                            <Check className="w-3.5 h-3.5 text-[#19866E]" />
                          ) : (
                            <Plus className="w-3.5 h-3.5 text-slate-400" />
                          )}
                          <span>{mod}</span>
                        </button>
                      );
                    })}
                  </div>

                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Remarks &amp; Discussion Notes
                  </label>
                  <textarea
                    rows={5}
                    placeholder="Enter institutional requirements, specific modules requested (e.g. Biometrics, ID Cards, Parent App), or meeting feedback..."
                    value={formData.remarks || ''}
                    onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                    className="w-full bg-[#F4F6F5] border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-[#19866E] focus:ring-1 focus:ring-[#19866E] transition-all"
                  />
                </div>

                {/* Bottom Action Row */}
                <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 border border-slate-200 text-sm font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-[#19866E] hover:bg-[#0E4D40] text-white text-sm font-bold rounded-lg transition-all shadow-xs active:scale-98 inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>{isEditing ? 'Save Lead Changes' : 'Save Lead'}</span>
                  </button>
                </div>
              </section>
            </div>

            {/* Right Live Summary Sidebar (shown in New Lead Full-Screen Mode) */}
            {!isEditing && (
              <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-6">
                <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
                  <div className="border-b border-slate-100 pb-3.5 flex items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-bold text-slate-900">Lead Preview</h2>
                      <p className="text-xs text-slate-500 mt-0.5">Live qualification record</p>
                    </div>
                    <StatusBadge status={(formData.status as LeadStatus) || 'New'} />
                  </div>

                  <div className="space-y-3 text-xs">
                    <div className="pb-3 border-b border-slate-100">
                      <span className="text-slate-500 block mb-1">Institution</span>
                      <span className="text-sm font-bold text-slate-900 block">
                        {formData.instituteName?.trim() || 'Untitled Institution'}
                      </span>
                      {formData.address?.trim() && (
                        <span className="text-slate-500 block mt-0.5">{formData.address}</span>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-3 py-1">
                      <span className="text-slate-500">Primary Contact</span>
                      <span className="font-semibold text-slate-900 text-right truncate">
                        {formData.contactPerson?.trim() || 'Not specified'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3 py-1">
                      <span className="text-slate-500">Mobile</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {formData.mobile?.trim() || '—'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3 py-1">
                      <span className="text-slate-500">Email</span>
                      <span className="font-medium text-slate-700 truncate max-w-[200px]">
                        {formData.email?.trim() || '—'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3 py-1 border-t border-slate-100 pt-3">
                      <span className="text-slate-500">Student Strength</span>
                      <span className="font-mono tabular-nums font-bold text-slate-900">
                        {(Number(formData.studentCount) || 0).toLocaleString('en-IN')} Students
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3 py-1">
                      <span className="text-slate-500">Lead Source</span>
                      <span className="font-semibold text-slate-900">
                        {formData.leadSource || 'Referral'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3 py-1">
                      <span className="text-slate-500">Priority</span>
                      <span className="font-semibold text-slate-900">
                        {formData.priority || 'Medium'} Priority
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3 py-1">
                      <span className="text-slate-500">Assigned Owner</span>
                      <span className="font-semibold text-slate-900">
                        {formData.assignedTo || currentUser?.name || 'Unassigned'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3 py-1">
                      <span className="text-slate-500">Next Follow-up</span>
                      <span className="font-mono tabular-nums font-semibold text-[#0E4D40]">
                        {formData.followUpDate || today}
                      </span>
                    </div>
                  </div>
                </div>
              </aside>
            )}
          </form>
        </div>

        {/* Right Column: Activity Timeline Sidebar (Visible when editing) */}
        {isEditing && editLead && (
          <div
            className={`lg:col-span-5 h-full overflow-hidden flex flex-col ${
              activeMobileTab === 'timeline' ? 'block' : 'hidden lg:flex'
            }`}
          >
            <LeadActivityTimeline
              key={timelineKey}
              lead={editLead}
              currentUser={currentUser}
              users={users}
              onActivityAdded={() => setTimelineKey((k) => k + 1)}
            />
          </div>
        )}
      </div>
    </div>
  );
};

