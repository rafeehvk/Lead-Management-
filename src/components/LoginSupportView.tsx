import React, { useState, useEffect } from 'react';
import {
  Landmark,
  ArrowLeft,
  ArrowRight,
  Sun,
  Moon,
  CheckCircle2,
  Info,
  AlertTriangle,
  ShieldCheck,
  ClipboardCheck,
  Send,
  KeyRound,
  Laptop,
  AppWindow,
  Wifi,
  Clock,
  FileText,
} from 'lucide-react';
import { Settings } from '../types';

export type SupportScreen = 'hub' | 'ticket' | 'reset' | 'hardware' | 'software' | 'network';

export interface SavedSupportRequest {
  ref: string;
  type: SupportScreen;
  category: string;
  summary: string;
  details: Record<string, string>;
  createdAt: string;
  status: 'Submitted';
}

const SUPPORT_REQUESTS_KEY = 'casbiro_login_support_requests';

export function loadSupportRequests(): SavedSupportRequest[] {
  try {
    const raw = localStorage.getItem(SUPPORT_REQUESTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSupportRequest(req: SavedSupportRequest): SavedSupportRequest[] {
  const existing = loadSupportRequests();
  const next = [req, ...existing].slice(0, 25);
  try {
    localStorage.setItem(SUPPORT_REQUESTS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function generateSupportRef(prefix: string): string {
  const year = new Date().getFullYear();
  const num = Math.floor(100 + Math.random() * 899);
  return `${prefix}-${year}-${num}`;
}

interface LoginSupportViewProps {
  activeScreen: SupportScreen;
  onNavigate: (screen: SupportScreen) => void;
  onBackToLogin: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  effectiveSettings: Settings;
  activeLogo?: string;
}

export const LoginSupportView: React.FC<LoginSupportViewProps> = ({
  activeScreen,
  onNavigate,
  onBackToLogin,
  isDark,
  onToggleTheme,
  effectiveSettings,
  activeLogo,
}) => {
  const companyName = effectiveSettings?.companyName || 'Casbiro Solutions Private Limited';
  const brandTitle = effectiveSettings?.brandName ? `${effectiveSettings.brandName} ERP` : 'Casbiro ERP';

  const [savedRequests, setSavedRequests] = useState<SavedSupportRequest[]>(() => loadSupportRequests());
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  // Raise a ticket form state
  const [ticketIssueType, setTicketIssueType] = useState('');
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketDescription, setTicketDescription] = useState('');
  const [ticketUrgency, setTicketUrgency] = useState<'Low' | 'Normal' | 'Urgent'>('Normal');
  const [ticketFileName, setTicketFileName] = useState<string>('');

  // Reset password form state
  const [resetEmpId, setResetEmpId] = useState('');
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

  useEffect(() => {
    setSubmittedRef(null);
    setSavedRequests(loadSupportRequests());
  }, [activeScreen]);

  const handleCompleteSubmit = (
    prefix: string,
    type: SupportScreen,
    category: string,
    summary: string,
    details: Record<string, string>
  ) => {
    const ref = generateSupportRef(prefix);
    const entry: SavedSupportRequest = {
      ref,
      type,
      category,
      summary,
      details,
      createdAt: new Date().toISOString(),
      status: 'Submitted',
    };
    const next = saveSupportRequest(entry);
    setSavedRequests(next);
    setSubmittedRef(ref);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderSegmentedOption = <T extends string>(
    options: T[],
    selected: T,
    onSelect: (val: T) => void
  ) => (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => {
        const isActive = selected === opt;
        return (
          <button
            key={opt}
            type="button"
            aria-pressed={isActive}
            onClick={() => onSelect(opt)}
            className={`px-3.5 py-1.5 rounded-md border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              isActive
                ? 'bg-[#0E4D40] dark:bg-[#95D4AC] text-white dark:text-[#003920] border-[#0E4D40] dark:border-[#95D4AC]'
                : 'bg-white dark:bg-[#17211F] text-[#17211F] dark:text-[#DFE4E0] border-[#D5E2DE] dark:border-[#4D5C58] hover:bg-[#EAEFEB] dark:hover:bg-[#262B29]'
            }`}
          >
            {opt}
          </button>
        );
      })}
    </div>
  );

  const renderFormShell = (opts: {
    eyebrow: string;
    title: string;
    description: string;
    checklistTitle: string;
    checklist: string[];
    calloutTitle: string;
    calloutBody: string;
    formTitle: string;
    submitLabel: string;
    onSubmit: (e: React.FormEvent) => void;
    children: React.ReactNode;
  }) => (
    <div className="flex flex-col gap-6">
      {submittedRef && (
        <div
          role="status"
          className="rounded-lg border border-[#15803D]/30 bg-[#DCFCE7] dark:bg-[#14532D]/40 dark:border-[#95D4AC]/30 text-[#14532D] dark:text-[#DDF7E3] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 shrink-0 text-[#15803D] dark:text-[#95D4AC]" />
            <div className="text-sm">
              <span className="font-semibold">Request submitted</span>
              <span className="ml-2 text-xs opacity-90">
                Reference: <strong className="font-mono tabular-nums">{submittedRef}</strong> — saved in your recent requests.
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('hub')}
            className="px-3.5 py-1.5 rounded-md bg-[#0E4D40] dark:bg-[#95D4AC] text-white dark:text-[#003920] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer hover:opacity-95"
          >
            Back to IT Support
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#95D4AC]">
              {opts.eyebrow}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white dark:text-[#DFE4E0]">
              {opts.title}
            </h1>
            <p className="text-sm sm:text-[15px] leading-relaxed text-white/85 dark:text-[#D5E2DE]">
              {opts.description}
            </p>
          </div>

          <div className="bg-white dark:bg-[#17211F] border border-[#D5E2DE] dark:border-[#4D5C58] rounded-xl p-5 flex flex-col gap-3.5">
            <h2 className="text-sm font-semibold text-[#17211F] dark:text-[#DFE4E0]">
              {opts.checklistTitle}
            </h2>
            <ul className="flex flex-col gap-2.5 text-sm text-[#4D5C58] dark:text-[#D5E2DE]">
              {opts.checklist.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#0E4D40] dark:text-[#95D4AC] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-[#B45309]/30 bg-[#FEF3C7] dark:bg-[#78350F]/30 dark:border-[#F59E0B]/30 text-[#78350F] dark:text-[#FEF3C7] p-5 flex flex-col gap-1.5">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Info className="w-4 h-4 shrink-0" />
              <span>{opts.calloutTitle}</span>
            </div>
            <p className="text-xs leading-relaxed opacity-90">{opts.calloutBody}</p>
          </div>
        </section>

        <section className="lg:col-span-7 bg-white dark:bg-[#17211F] border border-[#D5E2DE] dark:border-[#4D5C58] rounded-xl p-6 sm:p-7">
          <form onSubmit={opts.onSubmit} className="flex flex-col gap-5">
            <h2 className="text-lg font-semibold text-[#17211F] dark:text-[#DFE4E0] border-b border-[#D5E2DE] dark:border-[#4D5C58] pb-3.5">
              {opts.formTitle}
            </h2>

            {opts.children}

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-4 border-t border-[#D5E2DE] dark:border-[#4D5C58]">
              <button
                type="button"
                onClick={() => onNavigate('hub')}
                className="px-4 py-2 rounded-lg border border-[#D5E2DE] dark:border-[#4D5C58] text-xs font-semibold text-[#17211F] dark:text-[#DFE4E0] hover:bg-[#EAEFEB] dark:hover:bg-[#262B29] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#0E4D40] dark:bg-[#95D4AC] text-white dark:text-[#003920] text-sm font-semibold hover:bg-[#0B3E34] dark:hover:bg-[#B3CDB9] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>{opts.submitLabel}</span>
                <Send className="w-4 h-4" />
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );

  const inputCls =
    'w-full rounded-lg border border-[#D5E2DE] dark:border-[#4D5C58] bg-white dark:bg-[#1C211F] px-3.5 py-2.5 text-sm text-[#17211F] dark:text-[#DFE4E0] placeholder:text-[#707971] dark:placeholder:text-[#8A938B] focus:outline-none focus:border-[#0E4D40] dark:focus:border-[#95D4AC] focus:ring-1 focus:ring-[#0E4D40] dark:focus:ring-[#95D4AC] transition-colors';

  return (
    <div className={isDark ? 'dark' : ''}>
      <div className="min-h-screen flex flex-col bg-[#0E4D40] dark:bg-[#0F1412] text-[#17211F] dark:text-[#DFE4E0]">
        {/* Top Header */}
        <header className="sticky top-0 z-20 bg-white dark:bg-[#17211F] border-b border-[#D5E2DE] dark:border-[#4D5C58] px-5 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {activeLogo ? (
              <div className="h-9 max-w-[140px] flex items-center shrink-0">
                <img
                  src={activeLogo}
                  alt={companyName}
                  className="max-h-9 max-w-[140px] object-contain"
                />
              </div>
            ) : (
              <div className="w-9 h-9 rounded-lg bg-[#0E4D40] dark:bg-[#95D4AC] flex items-center justify-center text-white dark:text-[#003920] shrink-0">
                <Landmark className="w-4 h-4" />
              </div>
            )}
            <div className="min-w-0">
              <div className="text-sm font-bold text-[#17211F] dark:text-[#DFE4E0] truncate">
                {brandTitle}
              </div>
              <div className="text-xs text-[#4D5C58] dark:text-[#D5E2DE] truncate">
                IT Support &amp; Self-Service
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => (activeScreen === 'hub' ? onBackToLogin() : onNavigate('hub'))}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D5E2DE] dark:border-[#4D5C58] text-[#17211F] dark:text-[#DFE4E0] text-xs font-semibold hover:bg-[#EAEFEB] dark:hover:bg-[#262B29] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#0E4D40] dark:text-[#95D4AC]" />
              <span>{activeScreen === 'hub' ? 'Back to sign in' : 'Back to IT Support'}</span>
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle light or dark theme"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#D5E2DE] dark:border-[#4D5C58] bg-white dark:bg-[#17211F] text-[#4D5C58] dark:text-[#D5E2DE] hover:bg-[#EAEFEB] dark:hover:bg-[#262B29] transition-colors shrink-0 cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-6 py-8 lg:py-10 flex flex-col gap-7">
          {activeScreen === 'hub' && (
            <>
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-5 flex flex-col gap-5">
                  <div className="flex flex-col gap-2">
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white dark:text-[#DFE4E0]">
                      IT Support
                    </h1>
                    <p className="text-sm sm:text-[15px] leading-relaxed text-white/85 dark:text-[#D5E2DE]">
                      Something not working? Pick the closest issue on the right, or raise a ticket and we&apos;ll take it from there.
                    </p>
                  </div>

                  <div className="bg-white dark:bg-[#17211F] border border-[#D5E2DE] dark:border-[#4D5C58] rounded-xl p-6 flex flex-col gap-4">
                    <h2 className="text-lg font-semibold text-[#17211F] dark:text-[#DFE4E0]">
                      Raise a ticket
                    </h2>
                    <p className="text-sm text-[#4D5C58] dark:text-[#D5E2DE] leading-relaxed">
                      Before you raise one, note the error message, when it started and which device you&apos;re on.
                    </p>
                    <div>
                      <button
                        type="button"
                        onClick={() => onNavigate('ticket')}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0E4D40] dark:bg-[#95D4AC] text-white dark:text-[#003920] text-sm font-semibold hover:bg-[#0B3E34] dark:hover:bg-[#B3CDB9] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <span>Raise a ticket</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {[
                    {
                      key: 'reset' as const,
                      category: 'Account',
                      title: 'Reset your password',
                      desc: 'Locked out or password expired? Reset it in a few steps.',
                      icon: KeyRound,
                    },
                    {
                      key: 'hardware' as const,
                      category: 'Hardware',
                      title: 'Laptop or phone issue',
                      desc: 'Slow, broken or missing? Tell us the make and what happened.',
                      icon: Laptop,
                    },
                    {
                      key: 'software' as const,
                      category: 'Software',
                      title: 'Access to an app',
                      desc: 'Need a tool or permission? Name the app and your team lead.',
                      icon: AppWindow,
                    },
                    {
                      key: 'network' as const,
                      category: 'Network',
                      title: 'Wi-Fi or connection',
                      desc: "Can't reach the internet or shared drives? Tell us where you are.",
                      icon: Wifi,
                    },
                  ].map((card) => {
                    const Icon = card.icon;
                    return (
                      <button
                        key={card.key}
                        type="button"
                        onClick={() => onNavigate(card.key)}
                        className="text-left bg-white dark:bg-[#17211F] border border-[#D5E2DE] dark:border-[#4D5C58] hover:border-[#0E4D40] dark:hover:border-[#95D4AC] rounded-xl p-6 flex flex-col justify-between gap-5 transition-colors cursor-pointer group"
                      >
                        <div className="flex flex-col gap-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0E4D40] dark:text-[#95D4AC]">
                              {card.category}
                            </span>
                            <Icon className="w-4 h-4 text-[#0E4D40] dark:text-[#95D4AC]" />
                          </div>
                          <h2 className="text-base font-semibold text-[#17211F] dark:text-[#DFE4E0]">
                            {card.title}
                          </h2>
                          <p className="text-sm text-[#4D5C58] dark:text-[#D5E2DE] leading-relaxed">
                            {card.desc}
                          </p>
                        </div>
                        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0E4D40] dark:text-[#95D4AC] group-hover:underline">
                          <span>Start request</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-[#E6F4F0] dark:bg-[#1C211F] border border-[#D5E2DE] dark:border-[#4D5C58] rounded-xl p-5 flex flex-col gap-1.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#17211F] dark:text-[#DFE4E0]">
                    <ClipboardCheck className="w-4 h-4 text-[#0E4D40] dark:text-[#95D4AC]" />
                    <span>Track your tickets</span>
                  </div>
                  <p className="text-xs text-[#4D5C58] dark:text-[#D5E2DE]">
                    {savedRequests.length > 0
                      ? `${savedRequests.length} request${savedRequests.length === 1 ? '' : 's'} logged on this browser.`
                      : 'Every request you submit is saved with a reference number.'}
                  </p>
                </div>

                <div className="bg-[#E6F4F0] dark:bg-[#1C211F] border border-[#D5E2DE] dark:border-[#4D5C58] rounded-xl p-5 flex flex-col gap-1.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#17211F] dark:text-[#DFE4E0]">
                    <AlertTriangle className="w-4 h-4 text-[#B45309] dark:text-[#FBBF24]" />
                    <span>Urgent outage?</span>
                  </div>
                  <p className="text-xs text-[#4D5C58] dark:text-[#D5E2DE]">
                    Tell your team lead before raising a ticket.
                  </p>
                </div>

                <div className="bg-[#E6F4F0] dark:bg-[#1C211F] border border-[#D5E2DE] dark:border-[#4D5C58] rounded-xl p-5 flex flex-col gap-1.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#17211F] dark:text-[#DFE4E0]">
                    <ShieldCheck className="w-4 h-4 text-[#0E4D40] dark:text-[#95D4AC]" />
                    <span>Keep it private</span>
                  </div>
                  <p className="text-xs text-[#4D5C58] dark:text-[#D5E2DE]">
                    Never share your password, not even with IT.
                  </p>
                </div>
              </section>

              {savedRequests.length > 0 && (
                <section className="bg-white dark:bg-[#17211F] border border-[#D5E2DE] dark:border-[#4D5C58] rounded-xl p-5 sm:p-6 flex flex-col gap-4">
                  <div className="flex items-center justify-between gap-2 border-b border-[#D5E2DE] dark:border-[#4D5C58] pb-3">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-[#0E4D40] dark:text-[#95D4AC]" />
                      <h2 className="text-sm font-semibold text-[#17211F] dark:text-[#DFE4E0]">
                        Recent submitted requests
                      </h2>
                    </div>
                    <span className="text-xs text-[#4D5C58] dark:text-[#D5E2DE] tabular-nums">
                      {savedRequests.length} total
                    </span>
                  </div>
                  <div className="divide-y divide-[#EAEFEB] dark:divide-[#262B29]">
                    {savedRequests.slice(0, 5).map((req) => (
                      <div
                        key={req.ref}
                        className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm"
                      >
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-[#0E4D40] dark:text-[#95D4AC] tabular-nums">
                              {req.ref}
                            </span>
                            <span className="text-xs text-[#4D5C58] dark:text-[#D5E2DE]">
                              {req.category}
                            </span>
                          </div>
                          <span className="text-sm font-medium text-[#17211F] dark:text-[#DFE4E0] truncate">
                            {req.summary}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-[#4D5C58] dark:text-[#D5E2DE] shrink-0">
                          <Clock className="w-3.5 h-3.5" />
                          <span>
                            {new Date(req.createdAt).toLocaleDateString(undefined, {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}

          {activeScreen === 'ticket' &&
            renderFormShell({
              eyebrow: 'Start a request · General IT',
              title: 'Raise a ticket',
              description:
                "Describe the problem once and we'll send it to the right person. Save your reference number to follow up.",
              checklistTitle: 'What happens next',
              checklist: [
                'Your ticket is logged with a unique reference number.',
                'The IT team reviews it and follows up with you.',
                'You can reference your ticket ID in future updates.',
              ],
              calloutTitle: 'Need it fixed right now?',
              calloutBody:
                "For an urgent outage, tell your team lead first, then raise the ticket so it's on record.",
              formTitle: "Tell us what's going on",
              submitLabel: 'Submit ticket',
              onSubmit: (e) => {
                e.preventDefault();
                if (!ticketIssueType || !ticketSubject.trim() || !ticketDescription.trim()) return;
                handleCompleteSubmit('TKT', 'ticket', ticketIssueType, ticketSubject.trim(), {
                  urgency: ticketUrgency,
                  description: ticketDescription.trim(),
                  ...(ticketFileName ? { attachment: ticketFileName } : {}),
                });
                setTicketIssueType('');
                setTicketSubject('');
                setTicketDescription('');
                setTicketUrgency('Normal');
                setTicketFileName('');
              },
              children: (
                <>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-[#17211F] dark:text-[#DFE4E0]">
                      Issue type
                    </span>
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
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-[#17211F] dark:text-[#DFE4E0]">
                      Subject
                    </span>
                    <input
                      type="text"
                      required
                      value={ticketSubject}
                      onChange={(e) => setTicketSubject(e.target.value)}
                      placeholder="A short summary of the problem"
                      className={inputCls}
                    />
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-[#17211F] dark:text-[#DFE4E0]">
                      Description
                    </span>
                    <textarea
                      rows={4}
                      required
                      value={ticketDescription}
                      onChange={(e) => setTicketDescription(e.target.value)}
                      placeholder="What happened, and what did you expect?"
                      className={inputCls}
                    />
                  </label>

                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-[#17211F] dark:text-[#DFE4E0]">
                      Urgency
                    </span>
                    {renderSegmentedOption(['Low', 'Normal', 'Urgent'], ticketUrgency, setTicketUrgency)}
                  </div>

                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-[#17211F] dark:text-[#DFE4E0]">
                      Attach a screenshot (optional)
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setTicketFileName(e.target.files?.[0]?.name || '')}
                      className="rounded-lg border border-[#D5E2DE] dark:border-[#4D5C58] bg-white dark:bg-[#1C211F] px-3 py-2 text-xs text-[#4D5C58] dark:text-[#D5E2DE] file:mr-3 file:rounded-md file:border-0 file:bg-[#EAEFEB] dark:file:bg-[#262B29] file:px-3 file:py-1 file:text-xs file:font-semibold file:text-[#17211F] dark:file:text-[#DFE4E0]"
                    />
                  </label>
                </>
              ),
            })}

          {activeScreen === 'reset' &&
            renderFormShell({
              eyebrow: 'Start a request · Account',
              title: 'Reset your password',
              description:
                "Locked out, or your password has expired? Tell us which account and we'll get you back in.",
              checklistTitle: 'Before you start',
              checklist: [
                'Your employee ID, so we can find your account',
                'The name of the account, such as work email or ERP',
                "Whether you forgot it, it expired or you're locked out",
              ],
              calloutTitle: 'Never share your password',
              calloutBody: "Don't type your password into this form. IT will never ask for it.",
              formTitle: 'Reset your password',
              submitLabel: 'Submit request',
              onSubmit: (e) => {
                e.preventDefault();
                if (!resetEmpId.trim() || !resetAccount.trim()) return;
                handleCompleteSubmit(
                  'ACC',
                  'reset',
                  'Account & Password',
                  `${resetAccount.trim()} (${resetEmpId.trim().toUpperCase()})`,
                  {
                    employeeId: resetEmpId.trim().toUpperCase(),
                    account: resetAccount.trim(),
                    reason: resetReason,
                  }
                );
                setResetEmpId('');
                setResetAccount('');
                setResetReason('Forgot it');
              },
              children: (
                <>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-[#17211F] dark:text-[#DFE4E0]">
                      Employee ID
                    </span>
                    <input
                      type="text"
                      required
                      value={resetEmpId}
                      onChange={(e) => setResetEmpId(e.target.value)}
                      placeholder="Found on your badge"
                      className={`${inputCls} font-mono`}
                    />
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-[#17211F] dark:text-[#DFE4E0]">
                      Account
                    </span>
                    <input
                      type="text"
                      required
                      value={resetAccount}
                      onChange={(e) => setResetAccount(e.target.value)}
                      placeholder="Work email, VPN or ERP"
                      className={inputCls}
                    />
                  </label>

                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-[#17211F] dark:text-[#DFE4E0]">
                      Reason
                    </span>
                    {renderSegmentedOption(
                      ['Forgot it', 'Expired', 'Locked out'],
                      resetReason,
                      setResetReason
                    )}
                  </div>
                </>
              ),
            })}

          {activeScreen === 'hardware' &&
            renderFormShell({
              eyebrow: 'Start a request · Hardware',
              title: 'Laptop or phone issue',
              description:
                'Slow, broken or missing? Tell us about the device so the right person can pick it up.',
              checklistTitle: 'Before you start',
              checklist: [
                'The make and model, shown on the device or its box',
                'The asset tag, from the sticker on the back',
                'What happened and when it started',
              ],
              calloutTitle: 'Lost or stolen device?',
              calloutBody:
                'Tell your team lead straight away, then send this request so the device can be locked.',
              formTitle: 'Tell us about the device',
              submitLabel: 'Submit request',
              onSubmit: (e) => {
                e.preventDefault();
                if (!hwModel.trim() || !hwAssetTag.trim() || !hwDescription.trim()) return;
                handleCompleteSubmit(
                  'HW',
                  'hardware',
                  `Hardware · ${hwDevice}`,
                  `${hwModel.trim()} (${hwAssetTag.trim()})`,
                  {
                    deviceType: hwDevice,
                    model: hwModel.trim(),
                    assetTag: hwAssetTag.trim(),
                    description: hwDescription.trim(),
                  }
                );
                setHwDevice('Laptop');
                setHwModel('');
                setHwAssetTag('');
                setHwDescription('');
              },
              children: (
                <>
                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-[#17211F] dark:text-[#DFE4E0]">
                      Device type
                    </span>
                    {renderSegmentedOption(['Laptop', 'Phone', 'Tablet'], hwDevice, setHwDevice)}
                  </div>

                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-[#17211F] dark:text-[#DFE4E0]">
                      Make and model
                    </span>
                    <input
                      type="text"
                      required
                      value={hwModel}
                      onChange={(e) => setHwModel(e.target.value)}
                      placeholder="For example, a 14-inch laptop"
                      className={inputCls}
                    />
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-[#17211F] dark:text-[#DFE4E0]">
                      Asset tag
                    </span>
                    <input
                      type="text"
                      required
                      value={hwAssetTag}
                      onChange={(e) => setHwAssetTag(e.target.value)}
                      placeholder="Found on the sticker on the back"
                      className={`${inputCls} font-mono`}
                    />
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-[#17211F] dark:text-[#DFE4E0]">
                      What&apos;s happening
                    </span>
                    <textarea
                      rows={4}
                      required
                      value={hwDescription}
                      onChange={(e) => setHwDescription(e.target.value)}
                      placeholder="Describe the problem"
                      className={inputCls}
                    />
                  </label>
                </>
              ),
            })}

          {activeScreen === 'software' &&
            renderFormShell({
              eyebrow: 'Start a request · Software',
              title: 'Access to an app',
              description:
                "Need a tool or a permission? Name the app and what you'll use it for, and we'll route it to an approver.",
              checklistTitle: 'Before you start',
              checklist: [
                'The name of the app or tool you need',
                'The access level that fits your work',
                "Your manager's name, so they can approve it",
              ],
              calloutTitle: 'Approvals take a moment',
              calloutBody:
                "Your manager is asked to approve before access is granted. Add a reason so it's quicker.",
              formTitle: 'Request app access',
              submitLabel: 'Submit request',
              onSubmit: (e) => {
                e.preventDefault();
                if (!swApp.trim() || !swManager.trim() || !swReason.trim()) return;
                handleCompleteSubmit(
                  'SW',
                  'software',
                  'Software & App Access',
                  `${swApp.trim()} — ${swAccess} access`,
                  {
                    app: swApp.trim(),
                    accessLevel: swAccess,
                    manager: swManager.trim(),
                    reason: swReason.trim(),
                  }
                );
                setSwApp('');
                setSwAccess('View');
                setSwManager('');
                setSwReason('');
              },
              children: (
                <>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-[#17211F] dark:text-[#DFE4E0]">
                      App or tool
                    </span>
                    <input
                      type="text"
                      required
                      value={swApp}
                      onChange={(e) => setSwApp(e.target.value)}
                      placeholder="For example, design or analytics software"
                      className={inputCls}
                    />
                  </label>

                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-[#17211F] dark:text-[#DFE4E0]">
                      Access level
                    </span>
                    {renderSegmentedOption(['View', 'Edit', 'Admin'], swAccess, setSwAccess)}
                  </div>

                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-[#17211F] dark:text-[#DFE4E0]">
                      Manager
                    </span>
                    <input
                      type="text"
                      required
                      value={swManager}
                      onChange={(e) => setSwManager(e.target.value)}
                      placeholder="Their name or work email"
                      className={inputCls}
                    />
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-[#17211F] dark:text-[#DFE4E0]">
                      Business reason
                    </span>
                    <textarea
                      rows={4}
                      required
                      value={swReason}
                      onChange={(e) => setSwReason(e.target.value)}
                      placeholder="Why you need it for your work"
                      className={inputCls}
                    />
                  </label>
                </>
              ),
            })}

          {activeScreen === 'network' &&
            renderFormShell({
              eyebrow: 'Start a request · Network',
              title: 'Wi-Fi or connection',
              description:
                "Can't reach the internet or shared drives? Tell us where you are and what's not working.",
              checklistTitle: 'Before you start',
              checklist: [
                'Your office, floor or desk',
                "Whether you're on Wi-Fi, a cable or VPN",
                'Which services are affected',
              ],
              calloutTitle: 'Is everyone affected?',
              calloutBody:
                "If the whole office is down, tell your team lead first so it's flagged as an outage.",
              formTitle: 'Tell us where you are',
              submitLabel: 'Submit request',
              onSubmit: (e) => {
                e.preventDefault();
                if (!netLocation.trim() || !netServices.trim()) return;
                handleCompleteSubmit(
                  'NET',
                  'network',
                  'Network & Wi-Fi',
                  `${netConn} at ${netLocation.trim()}`,
                  {
                    location: netLocation.trim(),
                    connection: netConn,
                    affectedServices: netServices.trim(),
                    scope: netScope,
                  }
                );
                setNetLocation('');
                setNetConn('Wi-Fi');
                setNetServices('');
                setNetScope('Just me');
              },
              children: (
                <>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-[#17211F] dark:text-[#DFE4E0]">
                      Location
                    </span>
                    <input
                      type="text"
                      required
                      value={netLocation}
                      onChange={(e) => setNetLocation(e.target.value)}
                      placeholder="Office, floor or desk"
                      className={inputCls}
                    />
                  </label>

                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-[#17211F] dark:text-[#DFE4E0]">
                      Connection
                    </span>
                    {renderSegmentedOption(['Wi-Fi', 'Cable', 'VPN'], netConn, setNetConn)}
                  </div>

                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-[#17211F] dark:text-[#DFE4E0]">
                      Affected services
                    </span>
                    <input
                      type="text"
                      required
                      value={netServices}
                      onChange={(e) => setNetServices(e.target.value)}
                      placeholder="Internet, shared drives, printers"
                      className={inputCls}
                    />
                  </label>

                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-[#17211F] dark:text-[#DFE4E0]">
                      Who else is affected
                    </span>
                    {renderSegmentedOption(
                      ['Just me', 'My team', 'Everyone'],
                      netScope,
                      setNetScope
                    )}
                  </div>
                </>
              ),
            })}
        </main>

        {/* Footer */}
        <footer className="border-t border-white/20 dark:border-[#4D5C58] px-5 sm:px-6 py-4 text-center text-xs text-white/80 dark:text-[#D5E2DE]">
          {brandTitle} &bull; {companyName} &bull; Never share your password, not even with IT.
        </footer>
      </div>
    </div>
  );
};
