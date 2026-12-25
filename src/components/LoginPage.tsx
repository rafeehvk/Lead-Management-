import React, { useState, useEffect } from 'react';
import {
  Landmark,
  Headset,
  Sun,
  Moon,
  BadgeCheck,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  AlertTriangle,
  Wrench,
  Truck,
  Package,
  ShieldCheck,
  KeyRound,
  CheckCircle2,
  X,
} from 'lucide-react';
import { User, Settings } from '../types';
import { storage } from '../services/storageService';
import {
  LoginSupportView,
  SupportScreen,
  generateSupportRef,
  saveSupportRequest,
} from './LoginSupportView';

interface LoginPageProps {
  onLoginSuccess: (user: User) => void;
  settings?: Settings;
  availableUsers?: User[];
}

const THEME_STORAGE_KEY = 'complete_erp_theme';

export const LoginPage: React.FC<LoginPageProps> = ({
  onLoginSuccess,
  settings,
}) => {
  // Use passed settings or fallback to current persistent settings
  const [effectiveSettings, setEffectiveSettings] = useState<Settings>(() => {
    return settings || storage.getSettings();
  });

  const [activeLogo, setActiveLogo] = useState<string | undefined>(() => {
    return (
      storage.getLoginLogo() ||
      settings?.loginLogo ||
      storage.getCompanyLogo() ||
      settings?.companyLogo ||
      storage.getSettings()?.companyLogo
    );
  });

  // Theme preference scoped to login & support screens
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const toggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next ? 'dark' : 'light');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  // Re-sync logo and branding on mount, window focus, and storage events
  useEffect(() => {
    const syncBrand = () => {
      const storedLoginLogo = storage.getLoginLogo();
      const storedCompanyLogo = storage.getCompanyLogo();
      const freshSettings = storage.getSettings();
      const finalLogo =
        storedLoginLogo ||
        freshSettings?.loginLogo ||
        settings?.loginLogo ||
        storedCompanyLogo ||
        freshSettings?.companyLogo ||
        settings?.companyLogo;
      setEffectiveSettings(settings || freshSettings);
      setActiveLogo(finalLogo);
    };

    syncBrand();

    window.addEventListener('mysar_login_logo_changed', syncBrand);
    window.addEventListener('mysar_company_logo_changed', syncBrand);
    window.addEventListener('mysar_settings_updated', syncBrand);
    window.addEventListener('storage', syncBrand);
    window.addEventListener('focus', syncBrand);

    return () => {
      window.removeEventListener('mysar_login_logo_changed', syncBrand);
      window.removeEventListener('mysar_company_logo_changed', syncBrand);
      window.removeEventListener('mysar_settings_updated', syncBrand);
      window.removeEventListener('storage', syncBrand);
      window.removeEventListener('focus', syncBrand);
    };
  }, [settings]);

  // Navigation between Sign-In screen and IT Support sub-views
  const [supportView, setSupportView] = useState<SupportScreen | null>(null);

  // Sign-In form state
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // First-time password change state (triggered when user signs in with their Employee ID as password)
  const [pendingUser, setPendingUser] = useState<User | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Quick Support / Password Reset modal state
  const [modalMode, setModalMode] = useState<'reset' | 'help' | null>(null);
  const [modalEmpId, setModalEmpId] = useState('');
  const [modalAccount, setModalAccount] = useState('');
  const [modalSuccessRef, setModalSuccessRef] = useState<string | null>(null);
  const [modalSuccessMsg, setModalSuccessMsg] = useState<string>('');

  const companyName = effectiveSettings?.companyName || 'Casbiro Solutions Private Limited';
  const brandTitle = effectiveSettings?.brandName ? `${effectiveSettings.brandName} ERP` : 'Casbiro ERP';
  const gstNumber = effectiveSettings?.gstNumber?.trim();

  const openModal = (mode: 'reset' | 'help') => {
    setModalMode(mode);
    setModalSuccessRef(null);
    setModalSuccessMsg('');
    if (mode === 'reset') {
      setModalEmpId((prev) => prev || identifier.trim());
    }
  };

  const closeModal = () => {
    setModalMode(null);
    setModalSuccessRef(null);
    setModalSuccessMsg('');
  };

  const handleModalResetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const emp = modalEmpId.trim().toUpperCase();
    const acc = modalAccount.trim();
    if (!emp || !acc) return;
    const ref = generateSupportRef('ACC');
    saveSupportRequest({
      ref,
      type: 'reset',
      category: 'Account & Password',
      summary: `${acc} (${emp})`,
      details: { employeeId: emp, account: acc, reason: 'Password reset requested' },
      createdAt: new Date().toISOString(),
      status: 'Submitted',
    });
    setModalSuccessRef(ref);
    setModalSuccessMsg('Password reset request submitted.');
    setModalEmpId('');
    setModalAccount('');
  };

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanId = identifier.trim();
    const cleanPass = password.trim();
    if (!cleanId || !cleanPass) {
      setErrorMessage('Please enter your Employee ID and password.');
      return;
    }

    setIsLoading(true);
    setTimeout(() => {
      const authResult = storage.authenticateUser(cleanId, cleanPass);
      setIsLoading(false);

      if (authResult.success && authResult.user) {
        const user = authResult.user;
        const staffKey = (user.staffId || user.userId || user.id).toUpperCase();
        let alreadyChanged = false;
        try {
          alreadyChanged = localStorage.getItem(`casbiro_pw_changed_${staffKey}`) === 'true';
        } catch {
          alreadyChanged = true;
        }

        // Only require first-time password change if user literally signed in with their Employee ID as password
        const usedStaffIdAsPassword =
          Boolean(user.staffId) && cleanPass.toLowerCase() === user.staffId!.trim().toLowerCase();

        if (usedStaffIdAsPassword && !alreadyChanged) {
          setPendingUser(user);
          setNewPassword('');
          setConfirmPassword('');
          setErrorMessage(null);
          return;
        }

        storage.setSessionUser(user, rememberMe);
        onLoginSuccess(user);
      } else {
        setErrorMessage(authResult.error || 'Invalid credentials. Please verify and try again.');
      }
    }, 300);
  };

  const handlePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingUser) return;
    setErrorMessage(null);

    const trimmedNew = newPassword.trim();
    const trimmedConfirm = confirmPassword.trim();
    const staffIdLabel = (pendingUser.staffId || pendingUser.userId).toUpperCase();

    if (trimmedNew.length < 8) {
      setErrorMessage('New password must be at least 8 characters long.');
      return;
    }
    if (trimmedNew.toUpperCase() === staffIdLabel) {
      setErrorMessage(`New password cannot be the same as your Employee ID (${staffIdLabel}).`);
      return;
    }
    if (trimmedNew !== trimmedConfirm) {
      setErrorMessage('Passwords do not match. Please re-enter.');
      return;
    }

    const updatedUser: User = { ...pendingUser, password: trimmedNew };
    storage.updateUser(updatedUser);
    try {
      localStorage.setItem(`casbiro_pw_changed_${staffIdLabel}`, 'true');
    } catch {
      // Ignore storage errors
    }
    storage.setSessionUser(updatedUser, rememberMe);
    onLoginSuccess(updatedUser);
  };

  // Render IT Support hub or request form when navigated
  if (supportView) {
    return (
      <LoginSupportView
        activeScreen={supportView}
        onNavigate={(screen) => setSupportView(screen)}
        onBackToLogin={() => setSupportView(null)}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        effectiveSettings={effectiveSettings}
        activeLogo={activeLogo}
      />
    );
  }

  const inputCls =
    'w-full rounded-lg border border-[#D5E2DE] dark:border-[#4D5C58] bg-white dark:bg-[#1C211F] text-sm text-[#17211F] dark:text-[#DFE4E0] placeholder:text-[#707971] dark:placeholder:text-[#8A938B] focus:outline-none focus:border-[#0E4D40] dark:focus:border-[#95D4AC] focus:ring-1 focus:ring-[#0E4D40] dark:focus:ring-[#95D4AC] transition-colors';

  const featureCards: {
    title: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
    target: SupportScreen;
  }[] = [
    {
      title: 'Report a problem',
      description: "Tell us what's wrong, we'll route it.",
      icon: AlertTriangle,
      target: 'ticket',
    },
    {
      title: 'Request a service',
      description: 'Ask for what you need, in your words.',
      icon: Wrench,
      target: 'software',
    },
    {
      title: 'Follow orders',
      description: 'See where each request stands.',
      icon: Truck,
      target: 'hub',
    },
    {
      title: 'Your things',
      description: "Everything you've logged, in one place.",
      icon: Package,
      target: 'hub',
    },
  ];

  return (
    <div className={isDark ? 'dark' : ''}>
      <div className="min-h-screen flex flex-col bg-[#0E4D40] dark:bg-[#0F1412] text-[#17211F] dark:text-[#DFE4E0] selection:bg-[#CCE6D2] selection:text-[#0E4D40]">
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
              <div className="text-sm font-bold text-[#17211F] dark:text-[#DFE4E0] tracking-tight truncate">
                {brandTitle}
              </div>
              <div className="text-xs text-[#4D5C58] dark:text-[#D5E2DE] truncate">
                {companyName}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSupportView('hub')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D5E2DE] dark:border-[#4D5C58] text-[#17211F] dark:text-[#DFE4E0] text-xs font-semibold hover:bg-[#EAEFEB] dark:hover:bg-[#262B29] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Headset className="w-3.5 h-3.5 text-[#0E4D40] dark:text-[#95D4AC]" />
              <span>IT Support</span>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle light or dark theme"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#D5E2DE] dark:border-[#4D5C58] bg-white dark:bg-[#17211F] text-[#4D5C58] dark:text-[#D5E2DE] hover:bg-[#EAEFEB] dark:hover:bg-[#262B29] transition-colors shrink-0 cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Main Two-Column Content */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-6 py-8 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Overview & Feature Grid */}
          <section className="lg:col-span-7 flex flex-col gap-7">
            <div className="flex flex-col gap-3">
              <h1 className="text-3xl sm:text-4xl font-bold leading-tight tracking-tight text-white dark:text-[#DFE4E0] text-balance">
                One place for everything you need at work.
              </h1>
              <p className="text-sm sm:text-[15px] leading-relaxed text-white/85 dark:text-[#D5E2DE] max-w-xl">
                Sign in with your employee ID to report a problem, request a service, follow up on orders and find your things.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {featureCards.map((card) => {
                const Icon = card.icon;
                return (
                  <button
                    key={card.title}
                    type="button"
                    onClick={() => setSupportView(card.target)}
                    className="text-left bg-white dark:bg-[#17211F] border border-[#D5E2DE] dark:border-[#4D5C58] hover:border-[#95D4AC] dark:hover:border-[#95D4AC] rounded-xl p-4 sm:p-5 flex flex-col gap-1.5 transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4 text-[#0E4D40] dark:text-[#95D4AC] shrink-0" />
                      <h2 className="text-[15px] font-semibold text-[#17211F] dark:text-[#DFE4E0] group-hover:text-[#0E4D40] dark:group-hover:text-[#95D4AC] transition-colors">
                        {card.title}
                      </h2>
                    </div>
                    <p className="text-xs leading-relaxed text-[#4D5C58] dark:text-[#D5E2DE]">
                      {card.description}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/20 dark:border-[#4D5C58] pt-4 text-xs text-white/80 dark:text-[#D5E2DE]">
              <span>{companyName}</span>
              {gstNumber && (
                <span className="font-mono tabular-nums">GSTIN: {gstNumber}</span>
              )}
            </div>
          </section>

          {/* Right Sign-In Card */}
          <section className="lg:col-span-5 flex flex-col gap-4">
            <div className="bg-white dark:bg-[#17211F] border border-[#D5E2DE] dark:border-[#4D5C58] rounded-xl p-6 sm:p-8 flex flex-col gap-6">
              <div className="flex flex-col gap-1.5">
                <h2 className="text-2xl font-bold tracking-tight text-[#17211F] dark:text-[#DFE4E0]">
                  {pendingUser ? 'Change your password' : 'Sign in'}
                </h2>
                <p className="text-sm text-[#4D5C58] dark:text-[#D5E2DE] leading-relaxed">
                  {pendingUser
                    ? 'First-time login requires setting a new personal password before continuing.'
                    : 'Use your Employee ID, User ID, or work email to access your workspace.'}
                </p>
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-lg border border-[#BA1A1A]/30 bg-[#FFDAD6] dark:bg-[#93000A]/40 dark:border-[#FFB4AB]/30 text-[#93000A] dark:text-[#FFDAD6] px-3.5 py-2.5 text-xs flex items-start gap-2.5"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{errorMessage}</span>
                </div>
              )}

              {pendingUser ? (
                <form onSubmit={handlePasswordChange} className="flex flex-col gap-4">
                  <div className="rounded-lg border border-[#D5E2DE] dark:border-[#4D5C58] bg-[#CCE6D2]/60 dark:bg-[#0E4D40]/60 text-[#1F3527] dark:text-[#DDF7E3] px-3.5 py-2.5 flex items-start gap-2.5 text-xs leading-relaxed">
                    <KeyRound className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      Signed in as{' '}
                      <strong className="font-mono tabular-nums">
                        {(pendingUser.staffId || pendingUser.userId).toUpperCase()}
                      </strong>{' '}
                      using your default password. Set a new password to unlock your workspace.
                    </span>
                  </div>

                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-[#17211F] dark:text-[#DFE4E0]">
                      New Password
                    </span>
                    <div className="relative flex items-center">
                      <Lock className="w-4 h-4 text-[#4D5C58] dark:text-[#D5E2DE] absolute left-3 pointer-events-none" />
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        required
                        placeholder="Minimum 8 characters"
                        value={newPassword}
                        onChange={(e) => {
                          setNewPassword(e.target.value);
                          if (errorMessage) setErrorMessage(null);
                        }}
                        className={`${inputCls} pl-10 pr-10 py-2.5`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword((prev) => !prev)}
                        aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                        className="absolute right-2.5 p-1 rounded text-[#4D5C58] dark:text-[#D5E2DE] hover:text-[#17211F] dark:hover:text-white cursor-pointer"
                      >
                        {showNewPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-[#17211F] dark:text-[#DFE4E0]">
                      Confirm New Password
                    </span>
                    <div className="relative flex items-center">
                      <ShieldCheck className="w-4 h-4 text-[#4D5C58] dark:text-[#D5E2DE] absolute left-3 pointer-events-none" />
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        required
                        placeholder="Re-enter new password"
                        value={confirmPassword}
                        onChange={(e) => {
                          setConfirmPassword(e.target.value);
                          if (errorMessage) setErrorMessage(null);
                        }}
                        className={`${inputCls} pl-10 pr-10 py-2.5`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                        aria-label={
                          showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                        }
                        className="absolute right-2.5 p-1 rounded text-[#4D5C58] dark:text-[#D5E2DE] hover:text-[#17211F] dark:hover:text-white cursor-pointer"
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </label>

                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0E4D40] dark:bg-[#95D4AC] text-white dark:text-[#003920] text-sm font-semibold hover:bg-[#0B3E34] dark:hover:bg-[#B3CDB9] transition-colors cursor-pointer"
                  >
                    <span>Update Password &amp; Continue</span>
                    <CheckCircle2 className="w-4 h-4" />
                  </button>
                </form>
              ) : (
                <form onSubmit={handleSignIn} className="flex flex-col gap-4">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-[#17211F] dark:text-[#DFE4E0]">
                      Employee ID (Username)
                    </span>
                    <div className="relative flex items-center">
                      <BadgeCheck className="w-4 h-4 text-[#4D5C58] dark:text-[#D5E2DE] absolute left-3 pointer-events-none" />
                      <input
                        type="text"
                        autoComplete="username"
                        autoFocus
                        required
                        placeholder="Enter your employee ID or email"
                        value={identifier}
                        onChange={(e) => {
                          setIdentifier(e.target.value);
                          if (errorMessage) setErrorMessage(null);
                        }}
                        className={`${inputCls} font-mono pl-10 pr-3.5 py-2.5`}
                      />
                    </div>
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-[#17211F] dark:text-[#DFE4E0]">
                      Password
                    </span>
                    <div className="relative flex items-center">
                      <Lock className="w-4 h-4 text-[#4D5C58] dark:text-[#D5E2DE] absolute left-3 pointer-events-none" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        required
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (errorMessage) setErrorMessage(null);
                        }}
                        className={`${inputCls} pl-10 pr-10 py-2.5`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 p-1 rounded text-[#4D5C58] dark:text-[#D5E2DE] hover:text-[#17211F] dark:hover:text-white cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </label>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="w-4 h-4 rounded border-[#D5E2DE] dark:border-[#4D5C58] text-[#0E4D40] focus:ring-[#0E4D40] accent-[#0E4D40]"
                      />
                      <span className="text-xs text-[#4D5C58] dark:text-[#D5E2DE] whitespace-nowrap">
                        Keep me signed in
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() => openModal('reset')}
                      className="text-xs font-semibold text-[#0E4D40] dark:text-[#95D4AC] hover:underline whitespace-nowrap cursor-pointer"
                    >
                      Forgot your password?
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0E4D40] dark:bg-[#95D4AC] text-white dark:text-[#003920] text-sm font-semibold hover:bg-[#0B3E34] dark:hover:bg-[#B3CDB9] transition-colors disabled:opacity-70 disabled:pointer-events-none cursor-pointer mt-1"
                  >
                    {isLoading ? (
                      <div className="w-4 h-4 border-2 border-white/30 dark:border-[#003920]/30 border-t-white dark:border-t-[#003920] rounded-full animate-spin" />
                    ) : (
                      <>
                        <span>Sign in</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
              )}

              <div className="border-t border-[#D5E2DE] dark:border-[#4D5C58] pt-4 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-[#4D5C58] dark:text-[#D5E2DE]">
                  Need assistance signing in?
                </span>
                <button
                  type="button"
                  onClick={() => openModal('help')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0E4D40] dark:text-[#95D4AC] hover:underline whitespace-nowrap cursor-pointer"
                >
                  <Headset className="w-3.5 h-3.5" />
                  <span>Help &middot; IT Support</span>
                </button>
              </div>
            </div>

            <div className="text-center text-xs text-white/80 dark:text-[#D5E2DE]">
              Never share your password, not even with IT.
            </div>
          </section>
        </main>

        {/* Support / Password Reset Modal */}
        {modalMode && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="support-modal-title"
            className="fixed inset-0 z-50 bg-[#17211F]/60 dark:bg-black/75 flex items-center justify-center p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) closeModal();
            }}
          >
            <div className="bg-white dark:bg-[#17211F] border border-[#D5E2DE] dark:border-[#4D5C58] rounded-xl w-full max-w-lg overflow-hidden shadow-xl">
              <div className="px-6 py-4 border-b border-[#D5E2DE] dark:border-[#4D5C58] flex items-center justify-between gap-3">
                <h3
                  id="support-modal-title"
                  className="text-lg font-semibold text-[#17211F] dark:text-[#DFE4E0]"
                >
                  {modalMode === 'reset' ? 'Reset your password' : 'IT Support'}
                </h3>
                <button
                  type="button"
                  onClick={closeModal}
                  aria-label="Close dialog"
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg hover:bg-[#EAEFEB] dark:hover:bg-[#262B29] text-[#4D5C58] dark:text-[#D5E2DE] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 flex flex-col gap-4">
                {modalSuccessRef ? (
                  <>
                    <div className="rounded-lg bg-[#DCFCE7] dark:bg-[#14532D]/40 border border-[#15803D]/30 text-[#14532D] dark:text-[#DDF7E3] px-4 py-3 text-sm flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#15803D] dark:text-[#95D4AC]" />
                      <div>
                        <div className="font-semibold">{modalSuccessMsg}</div>
                        <div className="text-xs mt-0.5 opacity-90">
                          Reference:{' '}
                          <strong className="font-mono tabular-nums">{modalSuccessRef}</strong>
                        </div>
                      </div>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          closeModal();
                          setSupportView('hub');
                        }}
                        className="px-4 py-2 rounded-lg border border-[#D5E2DE] dark:border-[#4D5C58] text-xs font-semibold text-[#17211F] dark:text-[#DFE4E0] hover:bg-[#EAEFEB] dark:hover:bg-[#262B29] cursor-pointer"
                      >
                        Open IT Support
                      </button>
                      <button
                        type="button"
                        onClick={closeModal}
                        className="px-4 py-2 rounded-lg bg-[#0E4D40] dark:bg-[#95D4AC] text-white dark:text-[#003920] text-xs font-semibold cursor-pointer"
                      >
                        Done
                      </button>
                    </div>
                  </>
                ) : modalMode === 'reset' ? (
                  <>
                    <p className="text-sm text-[#4D5C58] dark:text-[#D5E2DE] leading-relaxed">
                      Locked out, or need your password reset by IT? Submit a request below.
                    </p>
                    <form onSubmit={handleModalResetSubmit} className="flex flex-col gap-4">
                      <label className="flex flex-col gap-1.5">
                        <span className="text-xs font-semibold text-[#17211F] dark:text-[#DFE4E0]">
                          Employee ID
                        </span>
                        <input
                          type="text"
                          required
                          value={modalEmpId}
                          onChange={(e) => setModalEmpId(e.target.value)}
                          placeholder="Found on your badge"
                          className={`${inputCls} font-mono px-3.5 py-2`}
                        />
                      </label>
                      <label className="flex flex-col gap-1.5">
                        <span className="text-xs font-semibold text-[#17211F] dark:text-[#DFE4E0]">
                          Account
                        </span>
                        <input
                          type="text"
                          required
                          value={modalAccount}
                          onChange={(e) => setModalAccount(e.target.value)}
                          placeholder="Work email, VPN or ERP"
                          className={`${inputCls} px-3.5 py-2`}
                        />
                      </label>
                      <div className="flex items-center justify-end gap-2 pt-2">
                        <button
                          type="button"
                          onClick={closeModal}
                          className="px-4 py-2 rounded-lg border border-[#D5E2DE] dark:border-[#4D5C58] text-xs font-semibold text-[#17211F] dark:text-[#DFE4E0] hover:bg-[#EAEFEB] dark:hover:bg-[#262B29] cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-lg bg-[#0E4D40] dark:bg-[#95D4AC] text-white dark:text-[#003920] text-xs font-semibold hover:bg-[#0B3E34] dark:hover:bg-[#B3CDB9] cursor-pointer"
                        >
                          Submit request
                        </button>
                      </div>
                    </form>
                  </>
                ) : (
                  <>
                    <p className="text-sm text-[#4D5C58] dark:text-[#D5E2DE] leading-relaxed">
                      Something not working? Pick a category to raise a ticket with IT Support.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => openModal('reset')}
                        className="p-4 rounded-lg border border-[#D5E2DE] dark:border-[#4D5C58] text-left hover:bg-[#EAEFEB] dark:hover:bg-[#262B29] transition-colors cursor-pointer"
                      >
                        <div className="text-sm font-semibold text-[#17211F] dark:text-[#DFE4E0]">
                          Account &amp; Password
                        </div>
                        <div className="text-xs text-[#4D5C58] dark:text-[#D5E2DE] mt-0.5">
                          Locked out or expired
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          closeModal();
                          setSupportView('hardware');
                        }}
                        className="p-4 rounded-lg border border-[#D5E2DE] dark:border-[#4D5C58] text-left hover:bg-[#EAEFEB] dark:hover:bg-[#262B29] transition-colors cursor-pointer"
                      >
                        <div className="text-sm font-semibold text-[#17211F] dark:text-[#DFE4E0]">
                          Hardware &amp; Device
                        </div>
                        <div className="text-xs text-[#4D5C58] dark:text-[#D5E2DE] mt-0.5">
                          Laptop, phone or tablet issue
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          closeModal();
                          setSupportView('software');
                        }}
                        className="p-4 rounded-lg border border-[#D5E2DE] dark:border-[#4D5C58] text-left hover:bg-[#EAEFEB] dark:hover:bg-[#262B29] transition-colors cursor-pointer"
                      >
                        <div className="text-sm font-semibold text-[#17211F] dark:text-[#DFE4E0]">
                          App Access
                        </div>
                        <div className="text-xs text-[#4D5C58] dark:text-[#D5E2DE] mt-0.5">
                          Request a tool or permission
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          closeModal();
                          setSupportView('network');
                        }}
                        className="p-4 rounded-lg border border-[#D5E2DE] dark:border-[#4D5C58] text-left hover:bg-[#EAEFEB] dark:hover:bg-[#262B29] transition-colors cursor-pointer"
                      >
                        <div className="text-sm font-semibold text-[#17211F] dark:text-[#DFE4E0]">
                          Network &amp; Wi-Fi
                        </div>
                        <div className="text-xs text-[#4D5C58] dark:text-[#D5E2DE] mt-0.5">
                          Internet, cable or VPN issue
                        </div>
                      </button>
                    </div>
                    <div className="flex justify-end pt-2 border-t border-[#D5E2DE] dark:border-[#4D5C58]">
                      <button
                        type="button"
                        onClick={() => {
                          closeModal();
                          setSupportView('hub');
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0E4D40] dark:text-[#95D4AC] hover:underline cursor-pointer"
                      >
                        <span>Open full IT Support hub</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
