import React, { useState, useEffect } from 'react';
import { Check } from 'lucide-react';
import { Proposal, Settings } from '../types';
import { formatINR } from '../utils/pdfGenerator';
import { getEffectiveProposalContent, DEFAULT_PROPOSAL_CONTENT } from '../utils/defaultProposalContent';

export type ProposalPaperSize = 'A4' | 'A5' | 'Letter';

interface PrintableProposalDocumentProps {
  proposal: Proposal;
  settings?: Settings;
  id?: string;
  showPageBadges?: boolean;
  documentMode?: 'full' | 'agreementOnly';
  className?: string;
  isPrintMode?: boolean;
  paperSize?: ProposalPaperSize;
  onJumpToPage?: (pageIdx: number) => void;
  onSelectedPlansChange?: (selectedPlanIds: string[]) => void;
}

const PAPER_CLASS_MAP: Record<ProposalPaperSize, string> = {
  A4: 'paper-a4',
  A5: 'paper-a5',
  Letter: 'paper-letter',
};

const PAPER_LABEL_MAP: Record<ProposalPaperSize, string> = {
  A4: 'A4 • 210 × 297 mm',
  A5: 'A5 • 148 × 210 mm',
  Letter: 'Letter • 8.5 × 11 in',
};

const DEFAULT_MYSAR_LOGO = '/assets/proposal/mysar-logo.png';
const DEFAULT_CASBIRO_LOGO = '/assets/proposal/casbiro-logo.png';

const SheetTopHeader: React.FC<{
  website: string;
  pageNumber: number;
  customHeaderEnabled?: boolean;
  customHeaderText?: string;
  customHeaderSubtext?: string;
  isPrintMode?: boolean;
}> = ({
  website,
  pageNumber,
  customHeaderEnabled,
  customHeaderText,
  customHeaderSubtext,
  isPrintMode,
}) => (
  <div className="w-full shrink-0">
    {customHeaderEnabled && (customHeaderText || customHeaderSubtext) && (
      <div
        className={`w-full mb-2 pb-1 border-b border-[#D5E2DE] items-center justify-between gap-4 text-[9.5px] text-[#4D5C58] select-none ${
          isPrintMode ? 'flex' : 'hidden print:flex proposal-print-header-band'
        }`}
      >
        <span className="font-semibold text-[#0E4D40] tracking-wide uppercase truncate">
          {customHeaderText}
        </span>
        {customHeaderSubtext && (
          <span className="font-mono text-[#4D5C58] shrink-0">{customHeaderSubtext}</span>
        )}
      </div>
    )}
    <div className="flex items-center justify-between text-[11px] text-[#4D5C58] border-b border-[#D5E2DE] pb-2 font-mono">
      <span className="truncate pr-4">Website: {website}</span>
      <span className="tabular-nums shrink-0 font-semibold text-[#17211F]">Page {pageNumber}</span>
    </div>
  </div>
);

const SheetFooter: React.FC<{
  proposalNumber: string;
  companyName: string;
  website: string;
  footerLogo: string;
  brandName?: string;
  customFooterEnabled?: boolean;
  customFooterText?: string;
  customFooterSubtext?: string;
  isPrintMode?: boolean;
}> = ({
  proposalNumber,
  companyName,
  website,
  footerLogo,
  brandName,
  customFooterEnabled,
  customFooterText,
  customFooterSubtext,
  isPrintMode,
}) => (
  <footer className="w-full mt-auto pt-4 shrink-0">
    {customFooterEnabled && (customFooterText || customFooterSubtext) && (
      <div
        className={`w-full mb-2 px-3 py-1 bg-[#E6F4F0]/70 border border-[#D5E2DE] rounded-sm items-center justify-between gap-4 text-[9px] text-[#4D5C58] select-none ${
          isPrintMode ? 'flex' : 'hidden print:flex proposal-print-footer-band'
        }`}
      >
        <span className="font-medium text-[#17211F] truncate">{customFooterText}</span>
        {customFooterSubtext && (
          <span className="font-semibold text-[#0E4D40] shrink-0">{customFooterSubtext}</span>
        )}
      </div>
    )}
    <div className="border-t border-[#D5E2DE] pt-3 flex items-center justify-between gap-4 font-mono text-[11px] text-[#4D5C58]">
      <span className="truncate">
        Proposal {proposalNumber} · {companyName} · {website}
      </span>
      <img
        src={footerLogo}
        alt={brandName || companyName}
        className="h-6 w-auto max-w-[120px] object-contain opacity-85 shrink-0"
      />
    </div>
  </footer>
);

export const PrintableProposalDocument: React.FC<PrintableProposalDocumentProps> = ({
  proposal,
  settings,
  id = 'mysar-proposal-printable-document',
  showPageBadges = true,
  documentMode = 'full',
  className = '',
  isPrintMode = false,
  paperSize = 'A4',
  onJumpToPage,
  onSelectedPlansChange,
}) => {
  const customLogo = settings?.documentLogo || settings?.companyLogo;
  const coverProductLogo = customLogo || DEFAULT_MYSAR_LOGO;
  const footerCompanyLogo = customLogo || DEFAULT_CASBIRO_LOGO;

  const brandName = settings?.brandName || 'MYSAR';
  const companyName = settings?.companyName || 'Casbiro Solutions Private Limited';
  const rawWebsite = settings?.website || 'https://mysar.in/';
  const website = rawWebsite.startsWith('http') ? rawWebsite : `https://${rawWebsite}`;
  const tagline = settings?.tagline || 'BEYOND MARKS, COMPLETE STUDENT GROWTH';
  const companyAddress =
    settings?.address ||
    'No. 4/461, 2nd Floor, Valamkattil Tower, Judgemukku, Kakkanad, Kochi, Kerala – 682021';
  const companyPhone = settings?.phone || '+91 7994 807 907';
  const companyEmail = settings?.email || 'support@casbiro.com';

  const content = getEffectiveProposalContent(settings);
  const proposalTheme = content.proposalTheme || DEFAULT_PROPOSAL_CONTENT.proposalTheme!;
  const paperClass = PAPER_CLASS_MAP[paperSize] || 'paper-a4';
  const isCompactPaper = paperSize === 'A5';

  // Filter live modules across 2 crisp pages (Pages 5–6)
  const liveModules = content.modules.filter((m) => m.isLive);
  const modulesPage1 = liveModules.slice(0, 7);
  const modulesPage2 = liveModules.slice(7);

  // Split reports across 2 crisp pages (Pages 7–8)
  const reportCatsPart1 = content.reportCategories.slice(0, 5);
  const reportCatsPart2 = content.reportCategories.slice(5);

  // Split services across 2 crisp pages (Pages 9–10)
  const servicesPart1 = content.services.slice(0, 6);
  const servicesPart2 = content.services.slice(6);

  const formatDDMMYYYY = (dateStr?: string) => {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return dateStr;
  };

  const formattedProposalDate = formatDDMMYYYY(proposal.proposalDate) || proposal.proposalDate || '';
  const currentProposalNo = proposal.proposalNumber || proposal.id || '';

  const agreement = proposal.agreementDetails || {
    agreementPeriod: '5 Years',
    registrationFee: 30000,
    trialPrice: 30,
    trialAcademicYear: '2026–2027 Academic Year',
    planChosen: proposal.pricingType || 'Institute Payment',
    hasSpecialPrice: true,
    specialPrice: 65,
    specialPriceLabel: 'Institute Subscription (Special Price)',
    agreementClause: `The student subscription price quoted in this proposal is applicable for a period of 5 Years from the date of commencement of the agreement and covers the agreed ${brandName} services and features for the full 5 Years period, subject to the terms and conditions herein. Any services or changes outside the agreed scope may be subject to additional charges.`,
    acceptanceClause: `We hereby acknowledge that we have received and reviewed the proposal issued by ${companyName} (${brandName}), understand the scope of work, deliverables, pricing, payment terms, and conditions, and authorize ${companyName} (${brandName}) to proceed with the proposed services.`,
    paymentSchedule: ['Registration fee at the time of registration'],
    paymentTerms: [
      'A registration fee must be paid in advance at the time of registration.',
      'The registration fee amount will be deducted from the total payable amount.',
      'The remaining balance amount must be paid after the commencement of the academic year.',
    ],
    clientAuthorizedPerson: proposal.contactPerson || '',
    clientDesignation: '',
    companyAuthorizedPerson: 'Sakeer Ali V',
    companyDesignation: 'Sales & Marketing Manager',
  };

  const replacePlaceholders = (text: string) => {
    if (!text) return '';
    return text
      .replace(/\{\{INSTITUTE_NAME\}\}/g, proposal.instituteName || 'the Institution')
      .replace(/\{\{PROPOSAL_NUMBER\}\}/g, currentProposalNo)
      .replace(/\[PROPOSAL NO\.\]/gi, currentProposalNo || '[PROPOSAL NO.]')
      .replace(/\{\{PROPOSAL_DATE\}\}/g, formattedProposalDate)
      .replace(/\[DD\/MM\/YYYY\]/gi, formattedProposalDate || '[DD/MM/YYYY]')
      .replace(/\{\{STUDENT_COUNT\}\}/g, String(proposal.studentCount || 0))
      .replace(/\{\{COMPANY_NAME\}\}/g, companyName)
      .replace(/\{\{BRAND_NAME\}\}/g, brandName)
      .replace(/\{\{AGREEMENT_PERIOD\}\}/g, agreement.agreementPeriod || '5 Years')
      .replace(/\{\{REGISTRATION_FEE\}\}/g, formatINR(agreement.registrationFee ?? 30000))
      .replace(/\{\{TRIAL_PRICE\}\}/g, String(agreement.trialPrice ?? 30))
      .replace(/\{\{TRIAL_ACADEMIC_YEAR\}\}/g, agreement.trialAcademicYear || '2026–2027 Academic Year')
      .replace(/\{\{SPECIAL_PRICE\}\}/g, String(agreement.specialPrice ?? 65));
  };

  // Commercial plans configured for this proposal
  const pricingItemsToDisplay = (() => {
    if (proposal.pricingItems && proposal.pricingItems.length > 0) {
      return proposal.pricingItems;
    }
    const fallbackStudents = proposal.studentCount || 0;
    const fallbackRate = proposal.pricePerStudent ?? 150;
    return [
      {
        id: 'plan-default-1',
        pricingType: proposal.pricingType || 'Standard Pricing for Institute with ID Card',
        description: '',
        pricePerStudent: fallbackRate,
        studentCount: fallbackStudents,
        totalAmount: proposal.totalAmount ?? fallbackRate * fallbackStudents,
        isPrimary: true,
      },
    ];
  })();

  const totalPages = documentMode === 'agreementOnly' ? 1 : 14;

  const pageNames =
    documentMode === 'agreementOnly'
      ? ['9. Customer Acceptance & Approval']
      : [
          'Cover Page',
          'Table of Contents',
          '1. About Company',
          '2. About MYSAR',
          '3. Modules in MYSAR (Part 1)',
          '3. Modules in MYSAR (Part 2)',
          '4. Reports in MYSAR (Part 1)',
          '4. Reports in MYSAR (Part 2)',
          '5. Services from Team MYSAR (Part 1)',
          '5. Services from Team MYSAR (Part 2)',
          '6. Pricing',
          '7. Contact Information',
          '8. Conclusion',
          '9. Customer Acceptance & Approval',
        ];

  const resolvedHeaderText = replacePlaceholders(proposalTheme.printHeaderText || '');
  const resolvedHeaderSubtext = replacePlaceholders(proposalTheme.printHeaderSubtext || '');
  const resolvedFooterText = replacePlaceholders(proposalTheme.printFooterText || '');
  const resolvedFooterSubtext = replacePlaceholders(proposalTheme.printFooterSubtext || '');

  const renderPageBadge = (pageIdx: number) => {
    if (!showPageBadges || isPrintMode) return null;
    return (
      <div
        className={`no-print proposal-no-print flex items-center justify-between text-xs text-[#4D5C58] py-1.5 px-1 w-full ${
          paperSize === 'A5'
            ? 'max-w-[148mm]'
            : paperSize === 'Letter'
            ? 'max-w-[215.9mm]'
            : 'max-w-[210mm]'
        }`}
      >
        <span className="flex items-center gap-2 min-w-0">
          <span className="w-1.5 h-1.5 rounded-full bg-[#0E4D40] shrink-0" />
          <span className="text-[#17211F] font-semibold tabular-nums whitespace-nowrap">
            Page {pageIdx + 1} of {totalPages}
          </span>
          <span className="text-[#D5E2DE]">·</span>
          <span className="truncate">{pageNames[pageIdx] || ''}</span>
        </span>
        <span className="text-[11px] text-[#8A9491] uppercase tracking-wider font-mono shrink-0 pl-3">
          {PAPER_LABEL_MAP[paperSize]}
        </span>
      </div>
    );
  };

  const renderHeader = (pageNumber: number, isCoverPage = false) => (
    <SheetTopHeader
      website={website}
      pageNumber={pageNumber}
      customHeaderEnabled={
        proposalTheme.printHeaderEnabled && (!isCoverPage || proposalTheme.showHeaderOnCoverPage)
      }
      customHeaderText={resolvedHeaderText}
      customHeaderSubtext={resolvedHeaderSubtext}
      isPrintMode={isPrintMode}
    />
  );

  const renderFooter = (isCoverPage = false) => (
    <SheetFooter
      proposalNumber={currentProposalNo}
      companyName={companyName}
      website={website}
      footerLogo={footerCompanyLogo}
      brandName={brandName}
      customFooterEnabled={
        proposalTheme.printFooterEnabled &&
        (!isCoverPage || proposalTheme.showFooterOnCoverPage !== false)
      }
      customFooterText={resolvedFooterText}
      customFooterSubtext={resolvedFooterSubtext}
      isPrintMode={isPrintMode}
    />
  );

  const sheetClassName = `proposal-page proposal-sheet paper-sheet ${paperClass} bg-white text-[#17211F] ${
    isPrintMode ? 'border-0 shadow-none rounded-none' : 'border border-[#D5E2DE] rounded-sm shadow-md'
  } ${isCompactPaper ? 'p-6 sm:p-[15mm]' : 'p-8 sm:p-[22mm]'} flex flex-col justify-between gap-5`;

  const tocItems = [
    { num: '1', title: 'About Company', pages: 'Page 3', pageIdx: 2 },
    { num: '2', title: `About ${brandName}`, pages: 'Page 4', pageIdx: 3 },
    { num: '3', title: `Modules in ${brandName}`, pages: 'Pages 5–6', pageIdx: 4 },
    { num: '4', title: `Reports in ${brandName}`, pages: 'Pages 7–8', pageIdx: 6 },
    { num: '5', title: `Services from Team ${brandName}`, pages: 'Pages 9–10', pageIdx: 8 },
    { num: '6', title: 'Pricing', pages: 'Page 11', pageIdx: 10 },
    { num: '7', title: 'Contact Information', pages: 'Page 12', pageIdx: 11 },
    { num: '8', title: 'Conclusion', pages: 'Page 13', pageIdx: 12 },
    { num: '9', title: 'Customer Acceptance & Approval', pages: 'Page 14', pageIdx: 13 },
  ];

  const handleTocClick = (pageIdx: number) => {
    if (onJumpToPage) {
      onJumpToPage(pageIdx);
      return;
    }
    const docEl = document.getElementById(id);
    if (!docEl) return;
    const pages = docEl.querySelectorAll('.proposal-page');
    if (pages[pageIdx]) {
      pages[pageIdx].scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Price Details rows for Page 14 (Section 9.2) — show all plans added in the proposal with tick option
  const regFee = agreement.registrationFee ?? 30000;
  const pricePlanOptions: Array<{
    id: string;
    description: string;
    amount: string;
    isSpecial?: boolean;
    defaultChecked?: boolean;
  }> = pricingItemsToDisplay.map((item, idx) => ({
    id: item.id || `plan-${idx}`,
    description: item.pricingType,
    amount: `₹${Number(item.pricePerStudent || 0).toLocaleString('en-IN')} / Student`,
    defaultChecked: Boolean(item.isPrimary),
  }));

  if (agreement.hasSpecialPrice !== false && agreement.specialPrice !== undefined) {
    const specialLabel =
      agreement.specialPriceLabel || 'Institute Subscription (Special Price)';
    const alreadyExists = pricePlanOptions.some(
      (opt) => opt.description.trim().toLowerCase() === specialLabel.trim().toLowerCase()
    );
    if (!alreadyExists) {
      pricePlanOptions.push({
        id: 'special-price-plan',
        description: specialLabel,
        amount: `₹${Number(agreement.specialPrice).toLocaleString('en-IN')} / Student`,
        isSpecial: true,
        defaultChecked: false,
      });
    }
  }

  const persistedPlanIds = proposal.agreementDetails?.selectedPlanIds;
  const [tickedPlanIds, setTickedPlanIds] = useState<string[]>(() => persistedPlanIds || []);

  useEffect(() => {
    setTickedPlanIds(persistedPlanIds || []);
  }, [proposal.id, proposal.proposalNumber, persistedPlanIds?.join('|')]);

  const toggleTickPlan = (planId: string) => {
    setTickedPlanIds((prev) => {
      const next = prev.includes(planId)
        ? prev.filter((item) => item !== planId)
        : [...prev, planId];
      onSelectedPlansChange?.(next);
      return next;
    });
  };

  return (
    <div
      id={id}
      className={`bg-transparent text-[#17211F] font-sans w-full flex flex-col items-center ${
        isPrintMode
          ? 'proposal-sheet-print-mode proposal-sheet-a4-print space-y-0'
          : 'gap-6 print:gap-0'
      } print:w-full ${className}`}
    >
      {documentMode !== 'agreementOnly' && (
        <>
          {/* PAGE 1: COVER PAGE */}
          <div className="flex flex-col items-center w-full proposal-page-wrapper">
            {renderPageBadge(0)}
            <article className={sheetClassName}>
              {renderHeader(1, true)}

              <header className="flex-1 flex flex-col items-center justify-center text-center gap-5 py-6">
                <img
                  src={coverProductLogo}
                  alt={`${brandName} Logo`}
                  className={`${
                    isCompactPaper ? 'w-28 h-28' : 'w-40 h-40'
                  } rounded-md object-contain mx-auto`}
                />

                <div className="space-y-1.5">
                  <p
                    className={`font-bold text-[#0E4D40] tracking-wide ${
                      isCompactPaper ? 'text-base' : 'text-xl'
                    }`}
                  >
                    My Student Analysis Record
                  </p>
                  <p
                    className={`font-medium text-[#4D5C58] tracking-[0.08em] ${
                      isCompactPaper ? 'text-[11px]' : 'text-xs'
                    }`}
                  >
                    Beyond Marks Complete Student Growth
                  </p>
                </div>

                <div className="w-full max-w-lg bg-[#0E4D40] text-white rounded-sm py-3.5 px-6 my-2">
                  <div
                    className={`font-bold tracking-[0.12em] uppercase ${
                      isCompactPaper ? 'text-base' : 'text-xl sm:text-2xl'
                    }`}
                  >
                    IMPLEMENTATION PROPOSAL
                  </div>
                </div>

                <div className="w-full max-w-lg bg-[#F4F6F5] border border-[#D5E2DE] rounded-sm p-6 text-left flex flex-col gap-3 text-[13px]">
                  <div className="flex flex-wrap justify-between gap-2">
                    <span className="font-semibold text-[#4D5C58]">Proposal Number:</span>
                    <span className="font-mono font-semibold text-[#17211F] tabular-nums">
                      {currentProposalNo}
                    </span>
                  </div>

                  <div className="flex flex-wrap justify-between gap-2">
                    <span className="font-semibold text-[#4D5C58]">For:</span>
                    <span className="font-bold text-[#0E4D40] uppercase text-right">
                      {proposal.instituteName}
                    </span>
                  </div>

                  <div className="flex flex-wrap justify-between gap-2">
                    <span className="font-semibold text-[#4D5C58]">Date:</span>
                    <span className="font-mono tabular-nums text-[#17211F]">
                      {formattedProposalDate || proposal.proposalDate}
                    </span>
                  </div>

                  <div className="border-t border-[#D5E2DE] pt-3 mt-1 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="font-semibold text-[#4D5C58]">Prepared By:</div>
                      <div className="font-bold text-[#17211F] mt-0.5">{companyName}</div>
                      <div className="text-[11px] text-[#4D5C58] mt-0.5 leading-relaxed">
                        {companyAddress} · {companyEmail}, {companyPhone}
                      </div>
                    </div>
                    <img
                      src={footerCompanyLogo}
                      alt={companyName}
                      className="h-12 w-auto max-w-[110px] object-contain shrink-0"
                    />
                  </div>
                </div>
              </header>

              {renderFooter(true)}
            </article>
          </div>

          {/* PAGE 2: TABLE OF CONTENTS */}
          <div className="flex flex-col items-center w-full proposal-page-wrapper">
            {renderPageBadge(1)}
            <article className={sheetClassName}>
              <div className="flex flex-col gap-6 flex-1">
                {renderHeader(2)}

                <nav
                  aria-label="Proposal Table of Contents"
                  className="bg-[#F4F6F5] border border-[#D5E2DE] rounded-sm p-6 mt-2"
                >
                  <h2 className="text-base font-bold text-[#0E4D40] mb-4">Table of Contents</h2>
                  <ol className="flex flex-col divide-y divide-[#D5E2DE] text-[13px]">
                    {tocItems.map((item) => (
                      <li key={item.num} className="py-2.5 flex items-center justify-between gap-4">
                        <button
                          type="button"
                          onClick={() => handleTocClick(item.pageIdx)}
                          className="text-left text-[#17211F] hover:text-[#0E4D40] font-medium transition-colors cursor-pointer"
                        >
                          <span className="font-mono text-[#0E4D40] font-semibold mr-1.5 tabular-nums">
                            {item.num}.
                          </span>
                          {item.title}
                        </button>
                        <span className="font-mono text-[11px] text-[#4D5C58] tabular-nums shrink-0">
                          {item.pages}
                        </span>
                      </li>
                    ))}
                  </ol>
                </nav>
              </div>

              {renderFooter()}
            </article>
          </div>

          {/* PAGE 3: 1. ABOUT COMPANY */}
          <div className="flex flex-col items-center w-full proposal-page-wrapper">
            {renderPageBadge(2)}
            <article className={sheetClassName}>
              <section className="flex flex-col gap-4 flex-1">
                {renderHeader(3)}
                <h2 className="text-base font-bold text-[#0E4D40] mt-2">
                  1. About {companyName}
                </h2>
                <p className="text-[13px] leading-relaxed text-[#17211F]">
                  <strong>{companyName}</strong>{' '}
                  {content.aboutCompanyText1.replace(/^Casbiro Solutions Private Limited\s*/i, '')}{' '}
                  {content.aboutCompanyText2}
                </p>

                <div className="mt-1 space-y-2">
                  <div className="text-[13px] font-semibold text-[#17211F]">We aim to:</div>
                  <ul className="list-disc list-inside text-[13px] flex flex-col gap-1.5 text-[#4D5C58]">
                    {content.companyObjectives.map((obj, i) => (
                      <li key={i}>{obj}</li>
                    ))}
                  </ul>
                </div>

                {content.companyScaleNote && (
                  <p className="text-[13px] leading-relaxed text-[#4D5C58] mt-1">
                    {content.companyScaleNote}
                  </p>
                )}
              </section>
              {renderFooter()}
            </article>
          </div>

          {/* PAGE 4: 2. ABOUT MYSAR */}
          <div className="flex flex-col items-center w-full proposal-page-wrapper">
            {renderPageBadge(3)}
            <article className={sheetClassName}>
              <section className="flex flex-col gap-4 flex-1">
                {renderHeader(4)}
                <h2 className="text-base font-bold text-[#0E4D40] mt-2">
                  2. About {brandName} (My Student Analysis Record)
                </h2>
                <p className="text-[13px] leading-relaxed text-[#17211F]">
                  {content.aboutProductText} It provides:
                </p>

                <ul className="list-disc list-inside text-[13px] flex flex-col gap-1.5 text-[#4D5C58]">
                  {content.productHighlights.map((hl, i) => (
                    <li key={i}>{hl}</li>
                  ))}
                </ul>

                {content.productSummaryQuote && (
                  <p className="text-[13px] leading-relaxed text-[#4D5C58] mt-1">
                    {content.productSummaryQuote}
                  </p>
                )}
              </section>
              {renderFooter()}
            </article>
          </div>

          {/* PAGE 5: 3. MODULES IN MYSAR (Part 1: Modules 1–7) */}
          <div className="flex flex-col items-center w-full proposal-page-wrapper">
            {renderPageBadge(4)}
            <article className={sheetClassName}>
              <section className="flex flex-col gap-4 flex-1">
                {renderHeader(5)}
                <div className="mt-1">
                  <h2 className="text-base font-bold text-[#0E4D40]">3. Modules in {brandName}</h2>
                  <p className="text-[12.5px] text-[#4D5C58] mt-1">
                    {content.modulesIntroText ||
                      `${brandName} includes ${liveModules.length} core modules designed to cover all aspects of institute management.`}
                  </p>
                </div>

                <div className={`grid ${isCompactPaper ? 'grid-cols-1' : 'grid-cols-2'} gap-3`}>
                  {modulesPage1.map((mod, idx) => (
                    <div
                      key={mod.id}
                      className={`bg-[#F4F6F5] rounded-sm p-3.5 border border-[#D5E2DE] ${
                        !isCompactPaper &&
                        modulesPage1.length % 2 === 1 &&
                        idx === modulesPage1.length - 1
                          ? 'col-span-2'
                          : ''
                      }`}
                    >
                      <div className="text-[12.5px] font-semibold text-[#0E4D40] mb-1.5">
                        {idx + 1}. {mod.name}
                      </div>
                      <ul className="list-disc list-inside text-[11.5px] text-[#4D5C58] space-y-0.5 leading-snug">
                        {mod.features.map((feat, fIdx) => (
                          <li key={fIdx}>{feat}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
              {renderFooter()}
            </article>
          </div>

          {/* PAGE 6: 3. MODULES IN MYSAR (Part 2: Modules 8–13) */}
          <div className="flex flex-col items-center w-full proposal-page-wrapper">
            {renderPageBadge(5)}
            <article className={sheetClassName}>
              <section className="flex flex-col gap-4 flex-1">
                {renderHeader(6)}
                <div className="mt-1">
                  <h2 className="text-base font-bold text-[#0E4D40]">
                    3. Modules in {brandName} (Continued)
                  </h2>
                  <p className="text-[12.5px] text-[#4D5C58] mt-1">
                    Finance, behavioral, co-curricular, parent access, and certification modules.
                  </p>
                </div>

                <div className={`grid ${isCompactPaper ? 'grid-cols-1' : 'grid-cols-2'} gap-3`}>
                  {modulesPage2.map((mod, idx) => (
                    <div
                      key={mod.id}
                      className={`bg-[#F4F6F5] rounded-sm p-3.5 border border-[#D5E2DE] ${
                        !isCompactPaper &&
                        modulesPage2.length % 2 === 1 &&
                        idx === modulesPage2.length - 1
                          ? 'col-span-2'
                          : ''
                      }`}
                    >
                      <div className="text-[12.5px] font-semibold text-[#0E4D40] mb-1.5">
                        {modulesPage1.length + idx + 1}. {mod.name}
                      </div>
                      <ul className="list-disc list-inside text-[11.5px] text-[#4D5C58] space-y-0.5 leading-snug">
                        {mod.features.map((feat, fIdx) => (
                          <li key={fIdx}>{feat}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
              {renderFooter()}
            </article>
          </div>

          {/* PAGE 7: 4. REPORTS IN MYSAR (Part 1) */}
          <div className="flex flex-col items-center w-full proposal-page-wrapper">
            {renderPageBadge(6)}
            <article className={sheetClassName}>
              <section className="flex flex-col gap-4 flex-1">
                {renderHeader(7)}
                <div className="mt-1">
                  <h2 className="text-base font-bold text-[#0E4D40]">4. Reports in {brandName}</h2>
                  <p className="text-[12.5px] text-[#4D5C58] mt-1">{content.reportsIntroText}</p>
                </div>

                <div className={`grid ${isCompactPaper ? 'grid-cols-1' : 'grid-cols-2'} gap-3`}>
                  {reportCatsPart1.map((cat, idx) => (
                    <div
                      key={cat.id}
                      className={`bg-[#F4F6F5] rounded-sm p-3.5 border border-[#D5E2DE] ${
                        !isCompactPaper &&
                        reportCatsPart1.length % 2 === 1 &&
                        idx === reportCatsPart1.length - 1
                          ? 'col-span-2'
                          : ''
                      }`}
                    >
                      <div className="text-[12.5px] font-semibold text-[#0E4D40] mb-1.5">
                        {cat.categoryName}
                      </div>
                      <ul className="list-disc list-inside text-[11.5px] text-[#4D5C58] space-y-0.5 leading-snug">
                        {cat.reports.map((rep, rIdx) => (
                          <li key={rIdx}>{rep}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
              {renderFooter()}
            </article>
          </div>

          {/* PAGE 8: 4. REPORTS IN MYSAR (Part 2) */}
          <div className="flex flex-col items-center w-full proposal-page-wrapper">
            {renderPageBadge(7)}
            <article className={sheetClassName}>
              <section className="flex flex-col gap-4 flex-1">
                {renderHeader(8)}
                <div className="mt-1">
                  <h2 className="text-base font-bold text-[#0E4D40]">
                    4. Reports in {brandName} (Continued)
                  </h2>
                  <p className="text-[12.5px] text-[#4D5C58] mt-1">
                    Behavior, activity, communication, and analytical insights.
                  </p>
                </div>

                <div className={`grid ${isCompactPaper ? 'grid-cols-1' : 'grid-cols-2'} gap-3`}>
                  {reportCatsPart2.map((cat, idx) => (
                    <div
                      key={cat.id}
                      className={`bg-[#F4F6F5] rounded-sm p-3.5 border border-[#D5E2DE] ${
                        !isCompactPaper &&
                        reportCatsPart2.length % 2 === 1 &&
                        idx === reportCatsPart2.length - 1
                          ? 'col-span-2'
                          : ''
                      }`}
                    >
                      <div className="text-[12.5px] font-semibold text-[#0E4D40] mb-1.5">
                        {cat.categoryName}
                      </div>
                      <ul className="list-disc list-inside text-[11.5px] text-[#4D5C58] space-y-0.5 leading-snug">
                        {cat.reports.map((rep, rIdx) => (
                          <li key={rIdx}>{rep}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
              {renderFooter()}
            </article>
          </div>

          {/* PAGE 9: 5. SERVICES FROM TEAM MYSAR (Part 1: 1–6) */}
          <div className="flex flex-col items-center w-full proposal-page-wrapper">
            {renderPageBadge(8)}
            <article className={sheetClassName}>
              <section className="flex flex-col gap-4 flex-1">
                {renderHeader(9)}
                <div className="mt-1">
                  <h2 className="text-base font-bold text-[#0E4D40]">
                    5. Services from Team {brandName}
                  </h2>
                  <p className="text-[12.5px] text-[#4D5C58] mt-1">{content.servicesIntroText}</p>
                </div>

                <div className={`grid ${isCompactPaper ? 'grid-cols-1' : 'grid-cols-2'} gap-3`}>
                  {servicesPart1.map((srv, idx) => (
                    <div
                      key={srv.id}
                      className={`bg-[#F4F6F5] rounded-sm p-3.5 border border-[#D5E2DE] ${
                        !isCompactPaper &&
                        servicesPart1.length % 2 === 1 &&
                        idx === servicesPart1.length - 1
                          ? 'col-span-2'
                          : ''
                      }`}
                    >
                      <div className="text-[12.5px] font-semibold text-[#0E4D40] mb-1.5">
                        {srv.title}
                      </div>
                      <ul className="list-disc list-inside text-[11.5px] text-[#4D5C58] space-y-0.5 leading-snug">
                        {srv.points.map((p, pIdx) => (
                          <li key={pIdx}>{p}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
              {renderFooter()}
            </article>
          </div>

          {/* PAGE 10: 5. SERVICES FROM TEAM MYSAR (Part 2: 7–10) */}
          <div className="flex flex-col items-center w-full proposal-page-wrapper">
            {renderPageBadge(9)}
            <article className={sheetClassName}>
              <section className="flex flex-col gap-4 flex-1">
                {renderHeader(10)}
                <div className="mt-1">
                  <h2 className="text-base font-bold text-[#0E4D40]">
                    5. Services from Team {brandName} (Continued)
                  </h2>
                  <p className="text-[12.5px] text-[#4D5C58] mt-1">
                    Ongoing technical support, updates, advisory, and finance management assistance.
                  </p>
                </div>

                <div className={`grid ${isCompactPaper ? 'grid-cols-1' : 'grid-cols-2'} gap-3`}>
                  {servicesPart2.map((srv, idx) => (
                    <div
                      key={srv.id}
                      className={`bg-[#F4F6F5] rounded-sm p-3.5 border border-[#D5E2DE] ${
                        !isCompactPaper &&
                        servicesPart2.length % 2 === 1 &&
                        idx === servicesPart2.length - 1
                          ? 'col-span-2'
                          : ''
                      }`}
                    >
                      <div className="text-[12.5px] font-semibold text-[#0E4D40] mb-1.5">
                        {srv.title}
                      </div>
                      <ul className="list-disc list-inside text-[11.5px] text-[#4D5C58] space-y-0.5 leading-snug">
                        {srv.points.map((p, pIdx) => (
                          <li key={pIdx}>{p}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
              {renderFooter()}
            </article>
          </div>

          {/* PAGE 11: 6. PRICING */}
          <div className="flex flex-col items-center w-full proposal-page-wrapper">
            {renderPageBadge(10)}
            <article className={sheetClassName}>
              <section className="flex flex-col gap-5 flex-1">
                {renderHeader(11)}
                <div className="mt-1">
                  <h2 className="text-base font-bold text-[#0E4D40]">6. Pricing</h2>
                  <p className="text-[12.5px] text-[#4D5C58] mt-1">{content.pricingIntroText}</p>
                </div>

                <div
                  className={`grid ${
                    isCompactPaper || pricingItemsToDisplay.length === 1
                      ? 'grid-cols-1'
                      : 'grid-cols-2'
                  } gap-4`}
                >
                  {pricingItemsToDisplay.map((item, idx) => {
                    const effectiveStudents = item.studentCount || proposal.studentCount || 0;
                    const rowTotal = item.totalAmount || item.pricePerStudent * effectiveStudents;
                    return (
                      <div
                        key={item.id || idx}
                        className="bg-[#F4F6F5] border border-[#D5E2DE] rounded-sm p-6 text-center flex flex-col items-center justify-center"
                      >
                        <div className="text-[12px] font-semibold text-[#4D5C58]">
                          {item.pricingType}
                        </div>
                        <div className="text-3xl font-bold text-[#0E4D40] my-2 tabular-nums">
                          ₹{Number(item.pricePerStudent || 0).toLocaleString('en-IN')}
                        </div>
                        <div className="text-[12px] text-[#4D5C58]">per student / year</div>
                        {effectiveStudents > 0 && (
                          <div className="text-[11px] font-mono text-[#4D5C58] mt-2 pt-2 border-t border-[#D5E2DE] w-full tabular-nums">
                            {effectiveStudents.toLocaleString('en-IN')} students · Total{' '}
                            <span className="font-semibold text-[#17211F]">
                              {formatINR(rowTotal)}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="bg-[#E6F4F0] border border-[#D5E2DE] rounded-sm p-5 space-y-2">
                  <div className="text-[13px] font-semibold text-[#0E4D40]">Payment Terms</div>
                  <ul className="list-disc list-inside text-[12.5px] text-[#17211F] space-y-1.5 leading-relaxed">
                    <li>
                      A registration fee of{' '}
                      <strong className="font-mono tabular-nums">{formatINR(regFee)}</strong> must
                      be paid in advance at the time of registration.
                    </li>
                    <li>
                      The registration fee amount will be deducted from the total payable amount.
                    </li>
                    <li>
                      The remaining balance amount must be paid after the commencement of the
                      academic year.
                    </li>
                  </ul>
                </div>
              </section>
              {renderFooter()}
            </article>
          </div>

          {/* PAGE 12: 7. CONTACT INFORMATION (TABLE ONLY) */}
          <div className="flex flex-col items-center w-full proposal-page-wrapper">
            {renderPageBadge(11)}
            <article className={sheetClassName}>
              <section className="flex flex-col gap-5 flex-1">
                {renderHeader(12)}
                <div className="mt-1">
                  <h2 className="text-base font-bold text-[#0E4D40]">7. Contact Information</h2>
                  <p className="text-[13px] text-[#17211F] mt-1.5 leading-relaxed">
                    <strong>{companyName}</strong> — {content.officeAddressLines.join(', ')}
                  </p>
                </div>

                <div className="overflow-x-auto border border-[#D5E2DE] rounded-sm bg-white">
                  <table className="w-full text-left border-collapse text-[12.5px]">
                    <thead className="bg-[#F4F6F5] border-b border-[#D5E2DE]">
                      <tr>
                        <th scope="col" className="px-4 py-2.5 font-semibold text-[#17211F]">
                          Name
                        </th>
                        <th scope="col" className="px-4 py-2.5 font-semibold text-[#17211F]">
                          Role
                        </th>
                        <th scope="col" className="px-4 py-2.5 font-semibold text-[#17211F]">
                          Phone
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#D5E2DE] text-[#17211F]">
                      {content.contactPersons.map((p, idx) => (
                        <tr key={idx}>
                          <td className="px-4 py-2.5 font-semibold">{p.name}</td>
                          <td className="px-4 py-2.5 text-[#4D5C58]">{p.designation}</td>
                          <td className="px-4 py-2.5 font-mono tabular-nums whitespace-nowrap">
                            {p.phone}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <p className="text-[12.5px] text-[#4D5C58] leading-relaxed">
                  Email:{' '}
                  <strong className="font-mono text-[#0E4D40]">
                    {content.contactEmail || companyEmail}
                  </strong>{' '}
                  · Closing Note: {replacePlaceholders(content.closingNote)}
                </p>
              </section>
              {renderFooter()}
            </article>
          </div>

          {/* PAGE 13: 8. CONCLUSION */}
          <div className="flex flex-col items-center w-full proposal-page-wrapper">
            {renderPageBadge(12)}
            <article className={sheetClassName}>
              <section className="flex flex-col gap-4 flex-1">
                {renderHeader(13)}
                <h2 className="text-base font-bold text-[#0E4D40] mt-1">
                  {content.conclusionTitle || '8. Conclusion'}
                </h2>

                <p className="text-[13px] leading-relaxed text-[#17211F]">
                  {brandName} (My Student Analysis Record) is more than just an institute management
                  system – it is a comprehensive platform designed to transform the way educational
                  institutions operate, analyze, and grow.
                </p>

                {content.upcomingModules && content.upcomingModules.length > 0 && (
                  <div className="space-y-2.5 mt-1">
                    <p className="text-[13px] text-[#17211F]">
                      {content.upcomingModulesIntro ||
                        'As part of our continuous innovation, we are also introducing advanced modules including:'}
                    </p>
                    <div
                      className={`grid ${
                        isCompactPaper ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'
                      } gap-2 text-[11.5px] text-[#4D5C58]`}
                    >
                      {content.upcomingModules.map((item, idx) => (
                        <div
                          key={idx}
                          className="bg-[#F4F6F5] border border-[#D5E2DE] px-2.5 py-2 rounded-sm truncate"
                        >
                          • {item}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <p className="text-[13px] leading-relaxed text-[#17211F] mt-2">
                  We look forward to collaborating with <strong>{proposal.instituteName}</strong> in
                  building a smarter, more connected, and future-ready learning environment.
                </p>
              </section>
              {renderFooter()}
            </article>
          </div>
        </>
      )}

      {/* PAGE 14 (or Sole Page in Agreement Mode): 9. CUSTOMER ACCEPTANCE & APPROVAL */}
      <div className="flex flex-col items-center w-full proposal-page-wrapper">
        {renderPageBadge(documentMode === 'agreementOnly' ? 0 : 13)}
        <article className={sheetClassName}>
          <section className="flex flex-col gap-3 flex-1 text-[12px] leading-snug">
            {renderHeader(documentMode === 'agreementOnly' ? 1 : 14)}

            <h2 className="text-base font-bold text-[#0E4D40] mt-0.5">
              9. Customer Acceptance &amp; Approval
            </h2>

            <div className="space-y-1 text-[11.5px] text-[#4D5C58] leading-snug">
              <p className="font-semibold text-[#17211F]">
                Thank you for considering {companyName} ({brandName}).
              </p>
              <p>
                We appreciate the opportunity to present our proposal. By signing below, the
                customer acknowledges that they have reviewed the proposal and agree to proceed with
                the implementation of the {brandName} Student Management System based on the agreed
                scope, commercial terms, and implementation plan.
              </p>
              <p className="italic">
                Note: This signature indicates acceptance of the proposal. A detailed Service
                Agreement and implementation schedule will be executed separately, if applicable.
              </p>
            </div>

            {/* 9.2 Price Details */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-[13px] font-bold text-[#0E4D40]">9.2 Price Details</h3>
                <span className="no-print text-[10px] text-[#4D5C58]">
                  Click box to tick preferred plan (or leave blank for paper signing)
                </span>
              </div>
              <div className="border border-[#D5E2DE] rounded-sm overflow-hidden bg-white">
                <table className="w-full text-[12px] border-collapse">
                  <thead className="bg-[#F4F6F5] border-b border-[#D5E2DE]">
                    <tr>
                      <th
                        scope="col"
                        className="px-2.5 py-1.5 text-center font-semibold text-[#17211F] w-14"
                      >
                        Select
                      </th>
                      <th scope="col" className="px-3 py-1.5 text-left font-semibold text-[#17211F]">
                        Description
                      </th>
                      <th scope="col" className="px-3 py-1.5 text-right font-semibold text-[#17211F]">
                        Amount
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D5E2DE] text-[#17211F]">
                    <tr>
                      <td className="px-2.5 py-1.5 text-center text-[#8A9491] font-mono">—</td>
                      <td className="px-3 py-1.5 font-medium">Registration Fee</td>
                      <td className="px-3 py-1.5 font-mono tabular-nums text-right whitespace-nowrap font-semibold">
                        {formatINR(regFee)}
                      </td>
                    </tr>
                    {pricePlanOptions.map((plan) => {
                      const isChecked = tickedPlanIds.includes(plan.id);
                      return (
                        <tr
                          key={plan.id}
                          onClick={() => toggleTickPlan(plan.id)}
                          className={`cursor-pointer transition-colors ${
                            isChecked
                              ? 'bg-[#E6F4F0]/70'
                              : plan.isSpecial
                              ? 'bg-[#E6F4F0]/30 hover:bg-[#E6F4F0]/50'
                              : 'hover:bg-[#F4F6F5]'
                          }`}
                        >
                          <td className="px-2.5 py-1.5 text-center align-middle">
                            <span
                              role="checkbox"
                              aria-checked={isChecked}
                              aria-label={`Select ${plan.description}`}
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (e.key === ' ' || e.key === 'Enter') {
                                  e.preventDefault();
                                  toggleTickPlan(plan.id);
                                }
                              }}
                              className={`inline-flex items-center justify-center w-4 h-4 rounded-[2px] border align-middle transition-colors ${
                                isChecked
                                  ? 'bg-[#0E4D40] border-[#0E4D40] text-white'
                                  : 'bg-white border-[#4D5C58]'
                              }`}
                            >
                              {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                            </span>
                          </td>
                          <td
                            className={`px-3 py-1.5 ${
                              isChecked || plan.isSpecial ? 'font-semibold text-[#0E4D40]' : ''
                            }`}
                          >
                            {plan.description}
                          </td>
                          <td
                            className={`px-3 py-1.5 font-mono tabular-nums text-right whitespace-nowrap ${
                              isChecked || plan.isSpecial
                                ? 'font-bold text-[#0E4D40]'
                                : 'font-semibold'
                            }`}
                          >
                            {plan.amount}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 9.3 Agreement Period */}
            <div className="flex flex-col gap-0.5">
              <h3 className="text-[13px] font-bold text-[#0E4D40]">9.3 Agreement Period</h3>
              <p className="text-[11.5px] text-[#4D5C58] leading-snug">
                {agreement.agreementClause
                  ? agreement.agreementClause.replace(/\n+/g, ' ')
                  : `The student subscription price quoted in this proposal is applicable for a period of ${
                      agreement.agreementPeriod || '5 Years'
                    } from the date of commencement of the agreement and covers the agreed ${brandName} services and features for the full ${
                      agreement.agreementPeriod || '5 Years'
                    } period, subject to the terms and conditions herein. Any services or changes outside the agreed scope may be subject to additional charges.`}
              </p>
            </div>

            {/* 9.4 Proposal Acceptance */}
            <div className="flex flex-col gap-0.5">
              <h3 className="text-[13px] font-bold text-[#0E4D40]">9.4 Proposal Acceptance</h3>
              <p className="text-[11.5px] text-[#4D5C58] leading-snug">
                {agreement.acceptanceClause
                  ? agreement.acceptanceClause.replace(/\n+/g, ' ')
                  : `We hereby acknowledge that we have received and reviewed the proposal issued by ${companyName} (${brandName}), understand the scope of work, deliverables, pricing, payment terms, and conditions, and authorize ${companyName} (${brandName}) to proceed with the proposed services.`}
              </p>
            </div>

            {/* 2-Column Reference Summary Boxes */}
            <div className={`grid ${isCompactPaper ? 'grid-cols-1' : 'grid-cols-2'} gap-2.5`}>
              <div className="bg-[#F4F6F5] border border-[#D5E2DE] rounded-sm px-3.5 py-2.5">
                <div className="text-[10.5px] font-semibold text-[#4D5C58]">Agreement Period</div>
                <div className="text-[12px] font-bold text-[#17211F] mt-0.5">
                  {agreement.agreementPeriod || '5 Years'} Duration · From execution date
                </div>
              </div>
              <div className="bg-[#F4F6F5] border border-[#D5E2DE] rounded-sm px-3.5 py-2.5">
                <div className="text-[10.5px] font-semibold text-[#4D5C58]">Proposal Reference</div>
                <div className="text-[12px] font-mono font-bold text-[#17211F] mt-0.5 tabular-nums">
                  {currentProposalNo} · Date: {formattedProposalDate || proposal.proposalDate}
                </div>
              </div>
            </div>

            {/* 9.7 Customer Acceptance & Approval */}
            <div className="flex flex-col gap-0.5">
              <h3 className="text-[13px] font-bold text-[#0E4D40]">
                9.7 Customer Acceptance &amp; Approval
              </h3>
              <p className="text-[11.5px] text-[#4D5C58] leading-snug">
                By signing below, both parties acknowledge that they have reviewed the proposal and
                agree to proceed with the implementation of the {brandName} platform based on the
                agreed scope, commercial terms, and implementation plan.{' '}
                <strong className="text-[#17211F]">Note:</strong> A detailed Service Agreement and
                implementation schedule will be executed separately, if applicable.
              </p>
            </div>

            {/* Signature Dotted-Line Fields */}
            <div className={`grid ${isCompactPaper ? 'grid-cols-1' : 'grid-cols-2'} gap-5 pt-1`}>
              <div className="flex flex-col gap-2.5 text-[11.5px] text-[#4D5C58]">
                <div className="border-b border-dotted border-[#8A9491] pb-1.5">
                  Name:{' '}
                  {agreement.clientAuthorizedPerson && (
                    <span className="text-[#17211F] font-semibold">
                      {agreement.clientAuthorizedPerson}
                    </span>
                  )}
                </div>
                <div className="border-b border-dotted border-[#8A9491] pb-1.5">
                  Designation:{' '}
                  {agreement.clientDesignation && (
                    <span className="text-[#17211F]">{agreement.clientDesignation}</span>
                  )}
                </div>
                <div className="border-b border-dotted border-[#8A9491] pb-1.5">
                  Contact Number:
                </div>
                <div className="border-b border-dotted border-[#8A9491] pb-1.5">
                  Email Address:
                </div>
                <div className="border-b border-dotted border-[#8A9491] pb-6 pt-1">
                  Signature &amp; Seal:
                </div>
              </div>

              <div className="flex flex-col gap-2.5 text-[11.5px] text-[#4D5C58]">
                <div className="border-b border-dotted border-[#8A9491] pb-1.5">
                  For: <span className="text-[#17211F] font-semibold">{companyName}</span>
                </div>
                <div className="border-b border-dotted border-[#8A9491] pb-1.5">
                  Authorized Person:{' '}
                  <span className="text-[#17211F] font-semibold">
                    {agreement.companyAuthorizedPerson || 'Sakeer Ali V'}
                  </span>
                </div>
                <div className="border-b border-dotted border-[#8A9491] pb-1.5">
                  Designation:{' '}
                  <span className="text-[#17211F]">
                    {!agreement.companyDesignation ||
                    agreement.companyDesignation === 'Director & Authorized Signatory'
                      ? content.companySignatoryDesignation &&
                        content.companySignatoryDesignation !== 'Director & Authorized Signatory'
                        ? content.companySignatoryDesignation
                        : 'Sales & Marketing Manager'
                      : agreement.companyDesignation}
                  </span>
                </div>
                <div className="border-b border-dotted border-[#8A9491] pb-1.5 font-mono">
                  Contact:{' '}
                  {!companyPhone ||
                  companyPhone.includes('/') ||
                  companyPhone.replace(/\s+/g, '') === '+917994807907'
                    ? '+91 7994807907'
                    : companyPhone}
                </div>
                <div className="border-b border-dotted border-[#0E4D40]/70 pb-6 pt-1 text-[#0E4D40] font-semibold">
                  Authorized Signature &amp; Seal:
                </div>
              </div>
            </div>
          </section>

          {renderFooter()}
        </article>
      </div>
    </div>
  );
};
