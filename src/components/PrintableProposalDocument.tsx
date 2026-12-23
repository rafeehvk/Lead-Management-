import React from 'react';
import { CheckCircle2 } from 'lucide-react';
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

// Crisp Brand Mark for Cover & Footer (uses uploaded company logo when available)
const BrandMark: React.FC<{
  companyLogo?: string;
  brandName?: string;
  size?: 'cover' | 'footer';
}> = ({ companyLogo, brandName, size = 'footer' }) => {
  const displayName = brandName || 'MYSAR';

  if (companyLogo) {
    return (
      <img
        src={companyLogo}
        alt={displayName}
        className={
          size === 'cover'
            ? 'h-20 max-w-[200px] object-contain mx-auto'
            : 'h-6 max-w-[110px] object-contain opacity-90'
        }
      />
    );
  }

  if (size === 'cover') {
    return (
      <div className="w-20 h-20 rounded-xl bg-[#0E4D40] text-white flex flex-col items-center justify-center mx-auto shadow-xs border border-[#0E4D40]">
        <svg className="w-9 h-9 fill-current" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 2L3 7v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V7l-9-5zm-1.15 14.35L7.1 12.6l1.41-1.41 2.34 2.34 5.04-5.04 1.41 1.41-6.45 6.45z" />
        </svg>
        <span className="text-[10px] font-bold tracking-widest uppercase mt-0.5 leading-none">
          {displayName.slice(0, 6)}
        </span>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-1.5 text-[#0E4D40]">
      <div className="w-5 h-5 rounded-sm bg-[#0E4D40] flex items-center justify-center text-white">
        <svg className="w-3 h-3 fill-current" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
        </svg>
      </div>
      <span className="text-xs font-bold tracking-tight uppercase">{displayName}</span>
    </div>
  );
};

// Uniform Top Hairline Header on every page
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
        className={`w-full mb-2 pb-1 border-b border-[#C0C9C0] items-center justify-between gap-4 text-[10px] text-[#404942] select-none ${
          isPrintMode ? 'flex' : 'hidden print:flex proposal-print-header-band'
        }`}
      >
        <span className="font-semibold text-[#0E4D40] tracking-wide uppercase truncate">
          {customHeaderText}
        </span>
        {customHeaderSubtext && (
          <span className="font-mono text-[#404942] shrink-0">{customHeaderSubtext}</span>
        )}
      </div>
    )}
    <div className="flex items-center justify-between text-[11px] text-[#404942] border-b border-[#C0C9C0] pb-2 font-mono">
      <span className="truncate pr-4">Website: {website}</span>
      <span className="tabular-nums shrink-0 font-semibold text-[#181D1B]">Page {pageNumber}</span>
    </div>
  </div>
);

// Uniform Bottom Hairline Footer on every page
const SheetFooter: React.FC<{
  proposalNumber: string;
  companyName: string;
  website: string;
  companyLogo?: string;
  brandName?: string;
  customFooterEnabled?: boolean;
  customFooterText?: string;
  customFooterSubtext?: string;
  isPrintMode?: boolean;
}> = ({
  proposalNumber,
  companyName,
  website,
  companyLogo,
  brandName,
  customFooterEnabled,
  customFooterText,
  customFooterSubtext,
  isPrintMode,
}) => (
  <footer className="w-full mt-auto pt-4 shrink-0">
    {customFooterEnabled && (customFooterText || customFooterSubtext) && (
      <div
        className={`w-full mb-2 px-3 py-1 bg-[#F0F5F1] border border-[#C0C9C0] rounded-sm items-center justify-between gap-4 text-[9.5px] text-[#404942] select-none ${
          isPrintMode ? 'flex' : 'hidden print:flex proposal-print-footer-band'
        }`}
      >
        <span className="font-medium text-[#181D1B] truncate">{customFooterText}</span>
        {customFooterSubtext && (
          <span className="font-semibold text-[#0E4D40] shrink-0">{customFooterSubtext}</span>
        )}
      </div>
    )}
    <div className="border-t border-[#C0C9C0] pt-3 flex items-center justify-between gap-4 font-mono text-[11px] text-[#404942]">
      <span className="truncate">
        Proposal {proposalNumber} · {companyName} · {website}
      </span>
      <div className="shrink-0">
        <BrandMark companyLogo={companyLogo} brandName={brandName} size="footer" />
      </div>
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
}) => {
  const companyLogo = settings?.documentLogo || settings?.companyLogo;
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

  // Filter live modules
  const liveModules = content.modules.filter((m) => m.isLive);
  const part1Modules = liveModules.slice(0, 4);
  const part2Modules = liveModules.slice(4, 9);
  const part3Modules = liveModules.slice(9);

  // Reports
  const reportCatsPart1 = content.reportCategories.slice(0, 3);
  const reportCatsPart2 = content.reportCategories.slice(3);

  // Services
  const servicesPart1 = content.services.slice(0, 4);
  const servicesPart2 = content.services.slice(4);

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
    agreementClause: `The student subscription price quoted in this proposal is applicable for a period of 5 Years from the date of commencement of the agreement, subject to the terms and conditions specified in this proposal.\n\nThe quoted student price covers the agreed ${brandName} services and features for the full five-year agreement period. Any services, features, requirements, or changes outside the agreed scope may be subject to additional charges.`,
    acceptanceClause: `We hereby acknowledge that we have received and reviewed the proposal issued by ${companyName} (${brandName}) for ${proposal.instituteName || 'the Institution'} and confirm our acceptance of the proposed scope of work, technical deliverables, pricing, and terms specified herein.\n\nBy accepting this proposal, the institution authorizes ${companyName} (${brandName}) to proceed with implementation planning, campus infrastructure setup, smart ID card configuration, and operational rollout.`,
    paymentSchedule: [
      'Registration fee at the time of registration',
      'Balance 60% after students onboarding, after two months balance 40% will pay.',
    ],
    paymentTerms: [
      'Registration Fee will be included in the Trial Price and will be deducted from it.',
      'The Trial Price is applicable only for the current academic year (2026–2027 Academic Year).',
      'Payment shall be made according to the payment schedule specified in this proposal.',
      `The student subscription price is based on a five (5) year agreement between the client/institution and ${companyName} (${brandName}).`,
      'Any applicable taxes, government charges, or additional services outside the agreed scope will be charged separately.',
      'Any additional requirements or changes to the agreed scope may be subject to additional charges.',
      'The terms and pricing specified in this proposal are subject to the agreed five-year contract period.',
    ],
    clientAuthorizedPerson: proposal.contactPerson || 'Authorized Signatory',
    clientDesignation: 'Principal / Authorized Signatory',
    companyAuthorizedPerson: 'Sakeer Ali V',
    companyDesignation: 'Director & Authorized Signatory',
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

  // Commercial plans configured for this proposal ONLY (no unadded extra plans or cards)
  const pricingItemsToDisplay = (() => {
    if (proposal.pricingItems && proposal.pricingItems.length > 0) {
      return proposal.pricingItems;
    }
    const fallbackStudents = proposal.studentCount || 0;
    const fallbackRate = proposal.pricePerStudent ?? 150;
    return [
      {
        id: 'plan-default-1',
        pricingType: proposal.pricingType || 'School Premium with ID',
        description: '',
        pricePerStudent: fallbackRate,
        studentCount: fallbackStudents,
        totalAmount: proposal.totalAmount ?? fallbackRate * fallbackStudents,
        isPrimary: true,
      },
    ];
  })();

  const totalPages = documentMode === 'agreementOnly' ? 2 : 16;

  const pageNames =
    documentMode === 'agreementOnly'
      ? ['9. Agreement & Price Details', '9. Payment Schedule, Terms & Signatures']
      : [
          'Cover Page',
          'Table of Contents',
          '1. About Company',
          '2. About MYSAR',
          '3. Modules in MYSAR (Part 1)',
          '3. Modules in MYSAR (Part 2)',
          '3. Modules in MYSAR (Part 3)',
          '4. Reports in MYSAR (Part 1)',
          '4. Reports in MYSAR (Part 2)',
          '5. Services from Team MYSAR (Part 1)',
          '5. Services from Team MYSAR (Part 2)',
          '6. Pricing & Commercial Options',
          '7. Contact Information',
          '8. Conclusion',
          '9. Proposal Summary & Agreement Details',
          '9. Payment Schedule, Terms & Signatures',
        ];

  const resolvedHeaderText = replacePlaceholders(proposalTheme.printHeaderText || '');
  const resolvedHeaderSubtext = replacePlaceholders(proposalTheme.printHeaderSubtext || '');
  const resolvedFooterText = replacePlaceholders(proposalTheme.printFooterText || '');
  const resolvedFooterSubtext = replacePlaceholders(proposalTheme.printFooterSubtext || '');

  const renderPageBadge = (pageIdx: number) => {
    if (!showPageBadges || isPrintMode) return null;
    return (
      <div
        className={`no-print proposal-no-print flex items-center justify-between text-xs text-[#404942] py-1.5 px-1 w-full ${
          paperSize === 'A5' ? 'max-w-[148mm]' : paperSize === 'Letter' ? 'max-w-[215.9mm]' : 'max-w-[210mm]'
        }`}
      >
        <span className="flex items-center gap-2 min-w-0">
          <span className="w-1.5 h-1.5 rounded-full bg-[#0E4D40] shrink-0" />
          <span className="text-[#181D1B] font-semibold tabular-nums whitespace-nowrap">
            Page {pageIdx + 1} of {totalPages}
          </span>
          <span className="text-[#C0C9C0]">·</span>
          <span className="truncate">{pageNames[pageIdx] || ''}</span>
        </span>
        <span className="text-[11px] text-[#707971] uppercase tracking-wider font-mono shrink-0 pl-3">
          {PAPER_LABEL_MAP[paperSize]}
        </span>
      </div>
    );
  };

  const renderHeader = (pageNumber: number, isCoverPage = false) => (
    <SheetTopHeader
      website={website}
      pageNumber={pageNumber}
      customHeaderEnabled={proposalTheme.printHeaderEnabled && (!isCoverPage || proposalTheme.showHeaderOnCoverPage)}
      customHeaderText={resolvedHeaderText}
      customHeaderSubtext={resolvedHeaderSubtext}
      isPrintMode={isPrintMode}
    />
  );

  const renderFooter = (pageNumber: number, isCoverPage = false) => (
    <SheetFooter
      proposalNumber={currentProposalNo}
      companyName={companyName}
      website={website}
      companyLogo={companyLogo}
      brandName={brandName}
      customFooterEnabled={
        proposalTheme.printFooterEnabled && (!isCoverPage || proposalTheme.showFooterOnCoverPage !== false)
      }
      customFooterText={resolvedFooterText}
      customFooterSubtext={resolvedFooterSubtext}
      isPrintMode={isPrintMode}
    />
  );

  const sheetClassName = `proposal-page proposal-sheet paper-sheet ${paperClass} bg-white text-[#181D1B] ${
    isPrintMode ? 'border-0 shadow-none rounded-none' : 'border border-[#C0C9C0] rounded-sm shadow-md'
  } ${isCompactPaper ? 'p-7 sm:p-9' : 'p-8 sm:p-[20mm]'} flex flex-col justify-between gap-5`;

  const tocItems = [
    { num: '1', title: `About ${companyName}`, pages: 'Page 3', pageIdx: 2 },
    { num: '2', title: `About ${brandName}`, pages: 'Page 4', pageIdx: 3 },
    { num: '3', title: `Modules in ${brandName}`, pages: 'Pages 5–7', pageIdx: 4 },
    { num: '4', title: `Reports in ${brandName}`, pages: 'Pages 8–9', pageIdx: 7 },
    { num: '5', title: `Services from Team ${brandName}`, pages: 'Pages 10–11', pageIdx: 9 },
    { num: '6', title: 'Pricing & Commercial Options', pages: 'Page 12', pageIdx: 11 },
    { num: '7', title: 'Contact Information', pages: 'Page 13', pageIdx: 12 },
    { num: '8', title: 'Conclusion', pages: 'Page 14', pageIdx: 13 },
    { num: '9', title: 'Agreement, Terms & Signatures', pages: 'Pages 15–16', pageIdx: 14 },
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

  return (
    <div
      id={id}
      className={`bg-transparent text-[#181D1B] font-sans w-full flex flex-col items-center ${
        isPrintMode ? 'proposal-sheet-print-mode proposal-sheet-a4-print space-y-0' : 'gap-7 print:gap-0'
      } print:w-full ${className}`}
    >
      {documentMode !== 'agreementOnly' && (
        <>
          {/* PAGE 1: COVER PAGE */}
          <div className="flex flex-col items-center w-full proposal-page-wrapper">
            {renderPageBadge(0)}
            <article className={sheetClassName}>
              {renderHeader(1, true)}

              <header className="flex-1 flex flex-col items-center justify-center text-center gap-5 py-8">
                <BrandMark companyLogo={companyLogo} brandName={brandName} size="cover" />

                <div className="space-y-1.5">
                  <h2
                    className={`font-bold tracking-wide uppercase text-[#0E4D40] ${
                      isCompactPaper ? 'text-lg' : 'text-2xl'
                    }`}
                  >
                    {brandName.toUpperCase() === 'MYSAR'
                      ? 'MY STUDENT ANALYSIS RECORD'
                      : brandName}
                  </h2>
                  <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[#404942]">
                    {tagline}
                  </p>
                </div>

                <div className="w-full max-w-lg bg-[#0E4D40] text-white rounded-sm py-4 px-6 my-2">
                  <div
                    className={`font-bold tracking-[0.12em] uppercase ${
                      isCompactPaper ? 'text-base' : 'text-xl sm:text-2xl'
                    }`}
                  >
                    IMPLEMENTATION PROPOSAL
                  </div>
                </div>

                <div className="w-full max-w-lg bg-[#F0F5F1] border border-[#C0C9C0] rounded-sm p-5 text-left flex flex-col gap-3 text-[13px]">
                  <div className="flex flex-wrap justify-between gap-2 border-b border-[#C0C9C0] pb-2">
                    <span className="font-semibold text-[#404942]">Proposal Number:</span>
                    <span className="font-mono font-semibold text-[#181D1B] tabular-nums">
                      {currentProposalNo}
                      <span className="ml-2 text-[11px] text-[#404942]">v{proposal.version || 1}</span>
                    </span>
                  </div>

                  <div className="flex flex-wrap justify-between gap-2 border-b border-[#C0C9C0] pb-2">
                    <span className="font-semibold text-[#404942]">For:</span>
                    <div className="text-right">
                      <div className="font-bold text-[#0E4D40] text-sm uppercase">
                        {proposal.instituteName}
                      </div>
                      {proposal.contactPerson && (
                        <div className="text-[11px] text-[#404942]">Attn: {proposal.contactPerson}</div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap justify-between gap-2 border-b border-[#C0C9C0] pb-2">
                    <span className="font-semibold text-[#404942]">Date:</span>
                    <span className="font-mono tabular-nums text-[#181D1B]">
                      {formattedProposalDate || proposal.proposalDate}
                    </span>
                  </div>

                  <div className="flex items-start justify-between gap-4 pt-1">
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-[#404942]">
                        Prepared By:
                      </div>
                      <div className="font-bold text-[#181D1B] mt-0.5">{companyName}</div>
                      <div className="text-[11px] text-[#404942] mt-1 leading-relaxed">
                        {companyAddress}
                        <br />
                        <span className="font-mono">
                          {companyEmail} · {companyPhone}
                        </span>
                      </div>
                    </div>
                    {companyLogo && (
                      <img
                        src={companyLogo}
                        alt={companyName}
                        className="h-9 max-w-[90px] object-contain shrink-0 mt-1 opacity-90"
                      />
                    )}
                  </div>
                </div>
              </header>

              {renderFooter(1, true)}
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
                  className="bg-[#F0F5F1] border border-[#C0C9C0] rounded-sm p-6 mt-2"
                >
                  <h2 className="text-base font-bold text-[#0E4D40] mb-4">Table of Contents</h2>
                  <ol className="flex flex-col divide-y divide-[#C0C9C0] text-[13px]">
                    {tocItems.map((item) => (
                      <li key={item.num} className="py-2.5 flex items-center justify-between gap-4">
                        <button
                          type="button"
                          onClick={() => handleTocClick(item.pageIdx)}
                          className="text-left text-[#181D1B] hover:text-[#0E4D40] font-medium transition-colors cursor-pointer"
                        >
                          <span className="font-mono text-[#0E4D40] font-semibold mr-2 tabular-nums">
                            {item.num}.
                          </span>
                          {item.title}
                        </button>
                        <span className="font-mono text-[11px] text-[#404942] tabular-nums shrink-0">
                          {item.pages}
                        </span>
                      </li>
                    ))}
                  </ol>
                </nav>
              </div>

              {renderFooter(2)}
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
                <p className="text-[13px] leading-relaxed text-[#181D1B]">
                  <strong>{companyName}</strong>{' '}
                  {content.aboutCompanyText1.replace(/^Casbiro Solutions Private Limited\s*/i, '')}
                </p>
                <p className="text-[13px] leading-relaxed text-[#181D1B]">
                  {content.aboutCompanyText2}
                </p>

                <div className="mt-1 space-y-2">
                  <div className="text-[13px] font-semibold text-[#181D1B]">We aim to:</div>
                  <ul className="list-disc list-inside text-[13px] flex flex-col gap-1.5 text-[#404942]">
                    {content.companyObjectives.map((obj, i) => (
                      <li key={i}>{obj}</li>
                    ))}
                  </ul>
                </div>

                {content.companyScaleNote && (
                  <p className="text-[12px] leading-relaxed text-[#404942] bg-[#F0F5F1] border border-[#C0C9C0] rounded-sm p-3.5 mt-2">
                    {content.companyScaleNote}
                  </p>
                )}
              </section>
              {renderFooter(3)}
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
                <p className="text-[13px] leading-relaxed text-[#181D1B]">
                  {content.aboutProductText}
                </p>

                <div className="mt-1 space-y-2">
                  <div className="text-[13px] font-semibold text-[#181D1B]">
                    Key Platform Capabilities:
                  </div>
                  <ul className="list-disc list-inside text-[13px] flex flex-col gap-1.5 text-[#404942]">
                    {content.productHighlights.map((hl, i) => (
                      <li key={i}>{hl}</li>
                    ))}
                  </ul>
                </div>

                {content.productSummaryQuote && (
                  <p className="text-[13px] leading-relaxed text-[#181D1B] bg-[#F0F5F1] border border-[#C0C9C0] rounded-sm p-4 mt-2 font-medium">
                    {content.productSummaryQuote}
                  </p>
                )}
              </section>
              {renderFooter(4)}
            </article>
          </div>

          {/* PAGE 5: 3. MODULES IN MYSAR (Part 1) */}
          <div className="flex flex-col items-center w-full proposal-page-wrapper">
            {renderPageBadge(4)}
            <article className={sheetClassName}>
              <section className="flex flex-col gap-4 flex-1">
                {renderHeader(5)}
                <div className="mt-1">
                  <h2 className="text-base font-bold text-[#0E4D40]">3. Modules in {brandName}</h2>
                  <p className="text-[12.5px] text-[#404942] mt-1">{content.modulesIntroText}</p>
                </div>

                <div className={`grid ${isCompactPaper ? 'grid-cols-1' : 'grid-cols-2'} gap-3`}>
                  {part1Modules.map((mod, idx) => (
                    <div
                      key={mod.id}
                      className="bg-[#F0F5F1] rounded-sm p-3.5 border border-[#C0C9C0]"
                    >
                      <div className="text-[12.5px] font-semibold text-[#0E4D40] mb-1.5">
                        {idx + 1}. {mod.name}
                      </div>
                      <ul className="list-disc list-inside text-[11.5px] text-[#404942] space-y-0.5 leading-snug">
                        {mod.features.map((feat, fIdx) => (
                          <li key={fIdx}>{feat}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
              {renderFooter(5)}
            </article>
          </div>

          {/* PAGE 6: 3. MODULES IN MYSAR (Part 2) */}
          <div className="flex flex-col items-center w-full proposal-page-wrapper">
            {renderPageBadge(5)}
            <article className={sheetClassName}>
              <section className="flex flex-col gap-4 flex-1">
                {renderHeader(6)}
                <div className="mt-1">
                  <h2 className="text-base font-bold text-[#0E4D40]">
                    3. Modules in {brandName} (Continued)
                  </h2>
                  <p className="text-[12.5px] text-[#404942] mt-1">
                    Core operational, academic, and communication modules.
                  </p>
                </div>

                <div className={`grid ${isCompactPaper ? 'grid-cols-1' : 'grid-cols-2'} gap-3`}>
                  {part2Modules.map((mod, idx) => (
                    <div
                      key={mod.id}
                      className={`bg-[#F0F5F1] rounded-sm p-3.5 border border-[#C0C9C0] ${
                        !isCompactPaper &&
                        part2Modules.length % 2 === 1 &&
                        idx === part2Modules.length - 1
                          ? 'col-span-2'
                          : ''
                      }`}
                    >
                      <div className="text-[12.5px] font-semibold text-[#0E4D40] mb-1.5">
                        {idx + 5}. {mod.name}
                      </div>
                      <ul className="list-disc list-inside text-[11.5px] text-[#404942] space-y-0.5 leading-snug">
                        {mod.features.map((feat, fIdx) => (
                          <li key={fIdx}>{feat}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
              {renderFooter(6)}
            </article>
          </div>

          {/* PAGE 7: 3. MODULES IN MYSAR (Part 3) */}
          <div className="flex flex-col items-center w-full proposal-page-wrapper">
            {renderPageBadge(6)}
            <article className={sheetClassName}>
              <section className="flex flex-col gap-4 flex-1">
                {renderHeader(7)}
                <div className="mt-1">
                  <h2 className="text-base font-bold text-[#0E4D40]">
                    3. Modules in {brandName} (Continued)
                  </h2>
                  <p className="text-[12.5px] text-[#404942] mt-1">
                    Specialized modules, parent access, and mobile applications.
                  </p>
                </div>

                <div className={`grid ${isCompactPaper ? 'grid-cols-1' : 'grid-cols-2'} gap-3`}>
                  {part3Modules.map((mod, idx) => (
                    <div
                      key={mod.id}
                      className={`bg-[#F0F5F1] rounded-sm p-3.5 border border-[#C0C9C0] ${
                        !isCompactPaper &&
                        part3Modules.length % 2 === 1 &&
                        idx === part3Modules.length - 1
                          ? 'col-span-2'
                          : ''
                      }`}
                    >
                      <div className="text-[12.5px] font-semibold text-[#0E4D40] mb-1.5">
                        {idx + 10}. {mod.name}
                      </div>
                      <ul className="list-disc list-inside text-[11.5px] text-[#404942] space-y-0.5 leading-snug">
                        {mod.features.map((feat, fIdx) => (
                          <li key={fIdx}>{feat}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>

                <div className="bg-[#F0F5F1] border border-[#C0C9C0] rounded-sm p-3.5 text-[11.5px] text-[#404942] mt-1">
                  <div className="font-semibold text-[#181D1B] mb-1">
                    Enterprise Architecture & Security
                  </div>
                  <p className="leading-relaxed">
                    All modules operate within a unified, role-based cloud database ensuring zero
                    data duplication, granular access controls, and real-time synchronization
                    between web portals and mobile applications.
                  </p>
                </div>
              </section>
              {renderFooter(7)}
            </article>
          </div>

          {/* PAGE 8: 4. REPORTS IN MYSAR (Part 1) */}
          <div className="flex flex-col items-center w-full proposal-page-wrapper">
            {renderPageBadge(7)}
            <article className={sheetClassName}>
              <section className="flex flex-col gap-4 flex-1">
                {renderHeader(8)}
                <div className="mt-1">
                  <h2 className="text-base font-bold text-[#0E4D40]">4. Reports in {brandName}</h2>
                  <p className="text-[12.5px] text-[#404942] mt-1">{content.reportsIntroText}</p>
                </div>

                <div className="flex flex-col gap-3">
                  {reportCatsPart1.map((cat) => (
                    <div
                      key={cat.id}
                      className="bg-[#F0F5F1] rounded-sm p-3.5 border border-[#C0C9C0]"
                    >
                      <div className="text-[12.5px] font-semibold text-[#0E4D40] mb-1.5">
                        {cat.categoryName}
                      </div>
                      <ul className="list-disc list-inside text-[11.5px] text-[#404942] grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-0.5 leading-snug">
                        {cat.reports.map((rep, rIdx) => (
                          <li key={rIdx}>{rep}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
              {renderFooter(8)}
            </article>
          </div>

          {/* PAGE 9: 4. REPORTS IN MYSAR (Part 2) */}
          <div className="flex flex-col items-center w-full proposal-page-wrapper">
            {renderPageBadge(8)}
            <article className={sheetClassName}>
              <section className="flex flex-col gap-4 flex-1">
                {renderHeader(9)}
                <div className="mt-1">
                  <h2 className="text-base font-bold text-[#0E4D40]">
                    4. Reports in {brandName} (Continued)
                  </h2>
                  <p className="text-[12.5px] text-[#404942] mt-1">
                    Administrative, compliance, and custom statutory reporting categories.
                  </p>
                </div>

                <div className="flex flex-col gap-3">
                  {reportCatsPart2.map((cat) => (
                    <div
                      key={cat.id}
                      className="bg-[#F0F5F1] rounded-sm p-3.5 border border-[#C0C9C0]"
                    >
                      <div className="text-[12.5px] font-semibold text-[#0E4D40] mb-1.5">
                        {cat.categoryName}
                      </div>
                      <ul className="list-disc list-inside text-[11.5px] text-[#404942] grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-0.5 leading-snug">
                        {cat.reports.map((rep, rIdx) => (
                          <li key={rIdx}>{rep}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>

                <div className="bg-[#F0F5F1] border border-[#C0C9C0] rounded-sm p-3.5 text-[11.5px] text-[#404942]">
                  <div className="font-semibold text-[#181D1B] mb-1">
                    Multi-Format Export & Analytics
                  </div>
                  <p className="leading-relaxed">
                    All analytics and summary tables support export into Microsoft Excel (.xlsx),
                    PDF, and CSV formats with role-restricted access logs for audit compliance.
                  </p>
                </div>
              </section>
              {renderFooter(9)}
            </article>
          </div>

          {/* PAGE 10: 5. SERVICES FROM TEAM MYSAR (Part 1) */}
          <div className="flex flex-col items-center w-full proposal-page-wrapper">
            {renderPageBadge(9)}
            <article className={sheetClassName}>
              <section className="flex flex-col gap-4 flex-1">
                {renderHeader(10)}
                <div className="mt-1">
                  <h2 className="text-base font-bold text-[#0E4D40]">
                    5. Services from Team {brandName}
                  </h2>
                  <p className="text-[12.5px] text-[#404942] mt-1">{content.servicesIntroText}</p>
                </div>

                <div className={`grid ${isCompactPaper ? 'grid-cols-1' : 'grid-cols-2'} gap-3`}>
                  {servicesPart1.map((srv) => (
                    <div
                      key={srv.id}
                      className="bg-[#F0F5F1] rounded-sm p-3.5 border border-[#C0C9C0]"
                    >
                      <div className="text-[12.5px] font-semibold text-[#0E4D40] mb-1.5">
                        {srv.title}
                      </div>
                      <ul className="list-disc list-inside text-[11.5px] text-[#404942] space-y-0.5 leading-snug">
                        {srv.points.map((p, pIdx) => (
                          <li key={pIdx}>{p}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
              {renderFooter(10)}
            </article>
          </div>

          {/* PAGE 11: 5. SERVICES FROM TEAM MYSAR (Part 2) */}
          <div className="flex flex-col items-center w-full proposal-page-wrapper">
            {renderPageBadge(10)}
            <article className={sheetClassName}>
              <section className="flex flex-col gap-4 flex-1">
                {renderHeader(11)}
                <div className="mt-1">
                  <h2 className="text-base font-bold text-[#0E4D40]">
                    5. Services from Team {brandName} (Continued)
                  </h2>
                  <p className="text-[12.5px] text-[#404942] mt-1">
                    Ongoing technical infrastructure, compliance audits, and system maintenance.
                  </p>
                </div>

                <div className={`grid ${isCompactPaper ? 'grid-cols-1' : 'grid-cols-2'} gap-3`}>
                  {servicesPart2.map((srv, idx) => (
                    <div
                      key={srv.id}
                      className={`bg-[#F0F5F1] rounded-sm p-3.5 border border-[#C0C9C0] ${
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
                      <ul className="list-disc list-inside text-[11.5px] text-[#404942] space-y-0.5 leading-snug">
                        {srv.points.map((p, pIdx) => (
                          <li key={pIdx}>{p}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>

                <div className="bg-[#F0F5F1] border border-[#C0C9C0] rounded-sm p-3.5 text-[11.5px] text-[#404942]">
                  <div className="font-semibold text-[#181D1B] mb-1">Service Level Commitment</div>
                  <p className="leading-relaxed">
                    Team {brandName} is committed to guaranteed 99.9% platform availability,
                    high-speed query response times, and same-day priority issue resolution for
                    critical administrative and examination tasks.
                  </p>
                </div>
              </section>
              {renderFooter(11)}
            </article>
          </div>

          {/* PAGE 12: 6. PRICING & COMMERCIAL OPTIONS (TABLE ONLY — configured plans only) */}
          <div className="flex flex-col items-center w-full proposal-page-wrapper">
            {renderPageBadge(11)}
            <article className={sheetClassName}>
              <section className="flex flex-col gap-4 flex-1">
                {renderHeader(12)}
                <div className="mt-1">
                  <h2 className="text-base font-bold text-[#0E4D40]">
                    6. Pricing &amp; Commercial Options
                  </h2>
                  <p className="text-[12.5px] text-[#404942] mt-1">{content.pricingIntroText}</p>
                </div>

                <div className="overflow-x-auto border border-[#C0C9C0] rounded-sm bg-white">
                  <table className="w-full text-left border-collapse text-[12.5px]">
                    <thead>
                      <tr className="bg-[#0E4D40] text-white">
                        <th className="py-2.5 px-4 font-semibold tracking-wide">
                          Commercial Plan &amp; Scope
                        </th>
                        <th className="py-2.5 px-3 text-right w-24 font-semibold tracking-wide">
                          Students
                        </th>
                        <th className="py-2.5 px-4 text-right w-32 font-semibold tracking-wide">
                          Rate / Student
                        </th>
                        <th className="py-2.5 px-4 text-right w-36 font-semibold tracking-wide">
                          Annual Total
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#C0C9C0] text-[#181D1B]">
                      {pricingItemsToDisplay.map((item, idx) => {
                        const effectiveStudents = item.studentCount || proposal.studentCount || 0;
                        const rowTotal =
                          item.totalAmount || item.pricePerStudent * effectiveStudents;
                        return (
                          <tr
                            key={item.id || idx}
                            className={item.isPrimary ? 'bg-[#F0F5F1]' : 'bg-white'}
                          >
                            <td className="py-3 px-4 align-top">
                              <div className="font-semibold text-[#181D1B]">
                                <span>{item.pricingType}</span>
                                {item.isPrimary && (
                                  <span className="text-[#0E4D40] font-semibold"> · Selected</span>
                                )}
                              </div>
                              {item.description && (
                                <div className="text-[11.5px] text-[#404942] mt-0.5 leading-relaxed">
                                  {item.description}
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-3 text-right align-top font-mono tabular-nums text-[#404942] whitespace-nowrap">
                              {effectiveStudents.toLocaleString('en-IN')}
                            </td>
                            <td className="py-3 px-4 text-right align-top font-mono tabular-nums font-semibold text-[#0E4D40] whitespace-nowrap">
                              ₹{item.pricePerStudent} / yr
                            </td>
                            <td className="py-3 px-4 text-right align-top font-mono tabular-nums font-bold text-[#181D1B] whitespace-nowrap">
                              {formatINR(rowTotal)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
              {renderFooter(12)}
            </article>
          </div>

          {/* PAGE 13: 7. CONTACT INFORMATION */}
          <div className="flex flex-col items-center w-full proposal-page-wrapper">
            {renderPageBadge(12)}
            <article className={sheetClassName}>
              <section className="flex flex-col gap-4 flex-1">
                {renderHeader(13)}
                <div className="mt-1">
                  <h2 className="text-base font-bold text-[#0E4D40]">7. Contact Information</h2>
                  <p className="text-[13px] text-[#181D1B] mt-1.5 leading-relaxed">
                    <strong>{companyName}</strong> — {content.officeAddressLines.join(', ')}
                  </p>
                </div>

                <div className="overflow-x-auto border border-[#C0C9C0] rounded-sm">
                  <table className="w-full text-left border-collapse text-[12.5px]">
                    <thead className="bg-[#F0F5F1] border-b border-[#C0C9C0]">
                      <tr>
                        <th scope="col" className="px-4 py-2.5 font-semibold text-[#181D1B]">
                          Name
                        </th>
                        <th scope="col" className="px-4 py-2.5 font-semibold text-[#181D1B]">
                          Role
                        </th>
                        <th scope="col" className="px-4 py-2.5 font-semibold text-[#181D1B]">
                          Phone
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#C0C9C0] text-[#181D1B]">
                      {content.contactPersons.map((p, idx) => (
                        <tr key={idx}>
                          <td className="px-4 py-2.5 font-semibold">{p.name}</td>
                          <td className="px-4 py-2.5 text-[#404942]">{p.designation}</td>
                          <td className="px-4 py-2.5 font-mono tabular-nums whitespace-nowrap">
                            {p.phone}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="text-[12.5px] text-[#181D1B] leading-relaxed">
                  Email:{' '}
                  <span className="font-mono text-[#0E4D40] font-semibold">
                    {content.contactEmail || companyEmail}
                  </span>
                </div>

                <div className="space-y-1.5 text-[12px]">
                  <div className="font-semibold text-[#181D1B]">
                    Dedicated Implementation Support
                  </div>
                  <ul className="list-disc list-inside text-[#404942] space-y-0.5">
                    {content.supportPoints.map((sp, idx) => (
                      <li key={idx}>{sp}</li>
                    ))}
                  </ul>
                </div>

                <div className="bg-[#F0F5F1] border border-[#C0C9C0] rounded-sm p-3.5 text-[12px] text-[#404942] leading-relaxed">
                  <span className="font-semibold text-[#181D1B]">Closing Note: </span>
                  {replacePlaceholders(content.closingNote)}
                </div>
              </section>
              {renderFooter(13)}
            </article>
          </div>

          {/* PAGE 14: 8. CONCLUSION */}
          <div className="flex flex-col items-center w-full proposal-page-wrapper">
            {renderPageBadge(13)}
            <article className={sheetClassName}>
              <section className="flex flex-col gap-4 flex-1">
                {renderHeader(14)}
                <h2 className="text-base font-bold text-[#0E4D40] mt-1">
                  {content.conclusionTitle || '8. Conclusion'}
                </h2>

                <p className="text-[13px] leading-relaxed text-[#181D1B]">
                  {brandName} (My Student Analysis Record) is more than just an institute management
                  system — it is a comprehensive platform designed to transform the way educational
                  institutions operate, analyze, and grow.
                </p>

                {content.upcomingModules && content.upcomingModules.length > 0 && (
                  <div className="space-y-2.5 mt-1">
                    <p className="text-[12.5px] font-semibold text-[#181D1B]">
                      {content.upcomingModulesIntro ||
                        'As part of our continuous innovation, we are also introducing advanced modules including:'}
                    </p>
                    <div
                      className={`grid ${
                        isCompactPaper ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3'
                      } gap-2 text-[11.5px] text-[#404942]`}
                    >
                      {content.upcomingModules.map((item, idx) => (
                        <div
                          key={idx}
                          className="bg-[#F0F5F1] border border-[#C0C9C0] px-3 py-2 rounded-sm truncate"
                        >
                          • {item}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {content.studentAppNote && (
                  <div className="bg-[#F0F5F1] border border-[#C0C9C0] rounded-sm p-3.5 text-[12px] text-[#404942]">
                    <strong className="text-[#181D1B]">Student Mobile Experience: </strong>
                    {replacePlaceholders(content.studentAppNote)}
                  </div>
                )}

                <p className="text-[13px] leading-relaxed text-[#181D1B] mt-1">
                  We look forward to collaborating with <strong>{proposal.instituteName}</strong> in
                  building a smarter, more connected, and future-ready learning environment.
                </p>

                {content.finalCallToAction && (
                  <p className="text-[12.5px] font-semibold text-[#0E4D40] bg-[#F0F5F1] border border-[#C0C9C0] rounded-sm p-3.5">
                    {replacePlaceholders(content.finalCallToAction)}
                  </p>
                )}
              </section>
              {renderFooter(14)}
            </article>
          </div>
        </>
      )}

      {/* PAGE 15 (or Agreement Page 1): 9. PROPOSAL SUMMARY, PRICE DETAILS & AGREEMENT PERIOD */}
      <div className="flex flex-col items-center w-full proposal-page-wrapper">
        {renderPageBadge(documentMode === 'agreementOnly' ? 0 : 14)}
        <article className={sheetClassName}>
          <section className="flex flex-col gap-3.5 flex-1 text-[12px] leading-relaxed">
            {renderHeader(documentMode === 'agreementOnly' ? 1 : 15)}

            <div className="mt-0.5">
              <div className="text-[11px] font-semibold text-[#0E4D40] tracking-wider uppercase">
                Proposal for Implementation
              </div>
              <h2 className="text-lg font-bold text-[#181D1B] uppercase tracking-wide mt-0.5">
                {proposal.instituteName}
              </h2>
            </div>

            {/* 1. Proposal Summary */}
            <div className="space-y-1">
              <h3 className="text-[13px] font-bold text-[#0E4D40]">9.1 Proposal Summary</h3>
              <p className="text-[11.5px] text-[#404942] leading-relaxed">
                This proposal is submitted by <strong className="text-[#181D1B]">{companyName}</strong>{' '}
                to <strong className="text-[#181D1B]">{proposal.instituteName}</strong> for the
                implementation and provision of{' '}
                <strong className="text-[#0E4D40]">
                  {brandName} Smart RFID &amp; Integrated Campus Management System
                </strong>
                . The solution encompasses automated student and staff RFID attendance logging,
                instantaneous parent application alerts, digital identity cards, academic
                marksheets, automated fee collection workflows, and continuous maintenance support.
              </p>
            </div>

            {/* 2. Price Details */}
            <div className="space-y-1.5">
              <h3 className="text-[13px] font-bold text-[#0E4D40]">9.2 Price Details</h3>
              <div className="border border-[#C0C9C0] rounded-sm overflow-hidden bg-white">
                <table className="w-full text-[12px] border-collapse">
                  <thead>
                    <tr className="bg-[#0E4D40] text-white">
                      <th className="py-2 px-3.5 text-left font-semibold">Description</th>
                      <th className="py-2 px-3.5 text-right w-44 font-semibold">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#C0C9C0] text-[#181D1B]">
                    <tr>
                      <td className="py-2 px-3.5 font-medium">Registration Fee</td>
                      <td className="py-2 px-3.5 text-right font-mono tabular-nums font-semibold">
                        {formatINR(agreement.registrationFee ?? 30000)}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3.5 font-medium">Trial Price</td>
                      <td className="py-2 px-3.5 text-right font-mono tabular-nums font-semibold">
                        ₹{agreement.trialPrice ?? 30} / Student
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3.5 font-medium">
                        {agreement.planChosen || proposal.pricingType || 'Institute Payment'}
                      </td>
                      <td className="py-2 px-3.5 text-right font-mono tabular-nums font-semibold text-[#0E4D40]">
                        ₹{proposal.pricePerStudent || 100} / Student
                      </td>
                    </tr>
                    {agreement.hasSpecialPrice !== false && (
                      <tr className="bg-[#F0F5F1] text-[#0E4D40]">
                        <td className="py-2 px-3.5 font-semibold">
                          {agreement.specialPriceLabel || 'Institute Subscription (Special Price)'}
                        </td>
                        <td className="py-2 px-3.5 text-right font-mono tabular-nums font-bold">
                          ₹{agreement.specialPrice ?? 65} / Student
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 3. Agreement Period */}
            <div className="space-y-1.5">
              <h3 className="text-[13px] font-bold text-[#0E4D40]">9.3 Agreement Period</h3>
              <div className="bg-[#F0F5F1] border border-[#C0C9C0] rounded-sm p-3 space-y-1.5 text-[11.5px] text-[#404942]">
                {agreement.agreementClause ? (
                  agreement.agreementClause.split('\n\n').map((clause, cIdx) => (
                    <p key={cIdx}>{clause}</p>
                  ))
                ) : (
                  <p>
                    The student subscription price quoted in this proposal is applicable for a period
                    of <strong className="text-[#181D1B]">{agreement.agreementPeriod || '5 Years'}</strong>{' '}
                    from the date of commencement of the agreement.
                  </p>
                )}
              </div>
            </div>

            {/* 4. Proposal Acceptance */}
            <div className="space-y-2">
              <h3 className="text-[13px] font-bold text-[#0E4D40]">9.4 Proposal Acceptance</h3>
              <div className="bg-[#F0F5F1] border border-[#C0C9C0] rounded-sm p-3 space-y-1.5 text-[11.5px] text-[#404942]">
                {agreement.acceptanceClause ? (
                  agreement.acceptanceClause.split('\n\n').map((clause, cIdx) => (
                    <p key={cIdx}>{clause}</p>
                  ))
                ) : (
                  <p>{replacePlaceholders(content.signatoryAgreementText || '')}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-[11.5px]">
                <div className="bg-white border border-[#C0C9C0] rounded-sm p-2.5">
                  <div className="text-[10px] font-semibold text-[#404942] uppercase tracking-wider">
                    Commercial Scope &amp; Plan
                  </div>
                  <div className="font-semibold text-[#181D1B] mt-0.5 tabular-nums">
                    {proposal.studentCount} Students ·{' '}
                    {agreement.planChosen || proposal.pricingType || 'Institute Payment'}
                  </div>
                  <div className="text-[11px] text-[#404942] font-mono tabular-nums mt-0.5">
                    Agreed Rate: ₹{proposal.pricePerStudent || 100} / Student / Year
                  </div>
                </div>

                <div className="bg-white border border-[#C0C9C0] rounded-sm p-2.5">
                  <div className="text-[10px] font-semibold text-[#404942] uppercase tracking-wider">
                    Agreement Period
                  </div>
                  <div className="font-semibold text-[#181D1B] mt-0.5">
                    {agreement.agreementPeriod || '5 Years'} Duration
                  </div>
                  <div className="text-[11px] text-[#404942] mt-0.5">
                    From agreement execution date
                  </div>
                </div>

                <div className="bg-white border border-[#C0C9C0] rounded-sm p-2.5">
                  <div className="text-[10px] font-semibold text-[#404942] uppercase tracking-wider">
                    Proposal Reference
                  </div>
                  <div className="font-semibold font-mono text-[#0E4D40] mt-0.5 tabular-nums">
                    {currentProposalNo}
                  </div>
                  <div className="text-[11px] text-[#404942] font-mono tabular-nums mt-0.5">
                    Date: {formattedProposalDate || proposal.proposalDate}
                  </div>
                </div>

                <div className="bg-white border border-[#C0C9C0] rounded-sm p-2.5">
                  <div className="text-[10px] font-semibold text-[#404942] uppercase tracking-wider">
                    Client Authorized Person
                  </div>
                  <div className="font-semibold text-[#181D1B] mt-0.5 truncate">
                    {agreement.clientAuthorizedPerson ||
                      proposal.contactPerson ||
                      'Authorized Signatory'}
                  </div>
                  <div className="text-[11px] text-[#404942] mt-0.5 truncate">
                    {agreement.clientDesignation || 'Principal / Authorized Signatory'}
                  </div>
                </div>
              </div>

              <div className="bg-[#F0F5F1] border border-[#C0C9C0] rounded-sm p-2.5 text-[11px] text-[#404942] flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#0E4D40] shrink-0 mt-0.5" />
                <span>
                  Formal payment milestones, terms, and customer acceptance signature &amp; seal are
                  completed on the following page.
                </span>
              </div>
            </div>
          </section>

          {renderFooter(documentMode === 'agreementOnly' ? 1 : 15)}
        </article>
      </div>

      {/* PAGE 16 (or Agreement Page 2): PAYMENT SCHEDULE, TERMS & DUAL SIGNATURES */}
      <div className="flex flex-col items-center w-full proposal-page-wrapper">
        {renderPageBadge(documentMode === 'agreementOnly' ? 1 : 15)}
        <article className={sheetClassName}>
          <section className="flex flex-col gap-3.5 flex-1 text-[12px] leading-relaxed">
            {renderHeader(documentMode === 'agreementOnly' ? 2 : 16)}

            <div className="mt-0.5">
              <div className="text-[11px] font-semibold text-[#0E4D40] tracking-wider uppercase">
                Customer Acceptance &amp; Approval
              </div>
              <h2 className="text-lg font-bold text-[#181D1B] uppercase tracking-wide mt-0.5">
                {proposal.instituteName}
              </h2>
            </div>

            {/* 5. Payment Schedule */}
            <div className="space-y-2">
              <h3 className="text-[13px] font-bold text-[#0E4D40]">9.5 Payment Schedule</h3>
              <div className="grid grid-cols-3 gap-2">
                <div className="bg-[#F0F5F1] border border-[#C0C9C0] rounded-sm p-2.5">
                  <div className="text-[10px] font-mono font-semibold uppercase text-[#0E4D40]">
                    Milestone 1 · Registration
                  </div>
                  <div className="text-[12px] font-semibold text-[#181D1B] mt-0.5">
                    Registration Fee
                  </div>
                  <div className="text-[10.5px] text-[#404942] mt-0.5">
                    Payable at time of registration
                  </div>
                </div>
                <div className="bg-[#F0F5F1] border border-[#C0C9C0] rounded-sm p-2.5">
                  <div className="text-[10px] font-mono font-semibold uppercase text-[#0E4D40]">
                    Milestone 2 · Onboarding
                  </div>
                  <div className="text-[12px] font-semibold text-[#181D1B] mt-0.5">Balance 60%</div>
                  <div className="text-[10.5px] text-[#404942] mt-0.5">
                    Payable after onboarding
                  </div>
                </div>
                <div className="bg-[#F0F5F1] border border-[#C0C9C0] rounded-sm p-2.5">
                  <div className="text-[10px] font-mono font-semibold uppercase text-[#0E4D40]">
                    Milestone 3 · +2 Months
                  </div>
                  <div className="text-[12px] font-semibold text-[#181D1B] mt-0.5">Balance 40%</div>
                  <div className="text-[10.5px] text-[#404942] mt-0.5">
                    Payable after two months
                  </div>
                </div>
              </div>

              <div className="border border-[#C0C9C0] rounded-sm px-3.5 py-2 bg-white">
                <ol className="list-decimal list-inside space-y-1 text-[11px] text-[#181D1B]">
                  {(agreement.paymentSchedule && agreement.paymentSchedule.length > 0
                    ? agreement.paymentSchedule
                    : [
                        'Registration fee at the time of registration',
                        'Balance 60% after students onboarding, after two months balance 40% will pay.',
                      ]
                  ).map((scheduleItem, sIdx) => (
                    <li key={sIdx}>{scheduleItem}</li>
                  ))}
                </ol>
              </div>
            </div>

            {/* 6. Payment Terms */}
            <div className="space-y-1.5">
              <h3 className="text-[13px] font-bold text-[#0E4D40]">9.6 Payment Terms</h3>
              <div className="border border-[#C0C9C0] rounded-sm p-3 bg-white">
                <ol className="list-decimal list-inside space-y-1 text-[10.5px] text-[#404942] leading-relaxed">
                  {(agreement.paymentTerms && agreement.paymentTerms.length > 0
                    ? agreement.paymentTerms
                    : [
                        'Registration Fee will be included in the Trial Price and will be deducted from it.',
                        `The Trial Price is applicable only for the current academic year (${
                          agreement.trialAcademicYear || '2026–2027 Academic Year'
                        }).`,
                        'Payment shall be made according to the payment schedule specified in this proposal.',
                        `The student subscription price is based on a ${
                          agreement.agreementPeriod || 'five (5)'
                        } year agreement between the client/institution and ${companyName} (${brandName}).`,
                        'Any applicable taxes, government charges, or additional services outside the agreed scope will be charged separately.',
                        'Any additional requirements or changes to the agreed scope may be subject to additional charges.',
                        `The terms and pricing specified in this proposal are subject to the agreed ${
                          agreement.agreementPeriod || 'five-year'
                        } contract period.`,
                      ]
                  ).map((term, tIdx) => (
                    <li key={tIdx}>
                      <span className="text-[#181D1B]">{term}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>

            {/* 7. Customer Acceptance & Dual Signatories (dotted-line Forest Ledger style) */}
            <div className="space-y-2.5 pt-1">
              <h3 className="text-[13px] font-bold text-[#0E4D40]">
                9.7 Customer Acceptance &amp; Approval
              </h3>
              <p className="text-[11px] text-[#404942] leading-relaxed">
                By signing below, both parties acknowledge that they have reviewed the proposal and
                agree to proceed with the implementation of the {brandName} platform based on the
                agreed scope, commercial terms, and implementation plan.{' '}
                <span className="italic">
                  Note: A detailed Service Agreement and implementation schedule will be executed
                  separately, if applicable.
                </span>
              </p>

              <div className={`grid ${isCompactPaper ? 'grid-cols-1' : 'grid-cols-2'} gap-4`}>
                {/* Institution Signatory */}
                <div className="bg-[#F0F5F1] border border-[#C0C9C0] rounded-sm p-3.5 flex flex-col gap-2.5 text-[11px]">
                  <div>
                    <div className="text-[10px] font-semibold text-[#404942] uppercase tracking-wider">
                      For Institution
                    </div>
                    <div className="font-bold text-[#181D1B] uppercase truncate mt-0.5">
                      {proposal.instituteName}
                    </div>
                  </div>
                  <div className="border-b border-dotted border-[#707971] pb-1 text-[#404942]">
                    Name:{' '}
                    <span className="text-[#181D1B] font-semibold">
                      {agreement.clientAuthorizedPerson ||
                        proposal.contactPerson ||
                        'Authorized Signatory'}
                    </span>
                  </div>
                  <div className="border-b border-dotted border-[#707971] pb-1 text-[#404942]">
                    Designation:{' '}
                    <span className="text-[#181D1B]">
                      {agreement.clientDesignation || 'Principal / Authorized Signatory'}
                    </span>
                  </div>
                  <div className="border-b border-dotted border-[#707971] pb-1 text-[#404942]">
                    Contact / Email:
                  </div>
                  <div className="border-b border-dotted border-[#707971] pb-6 pt-1 text-[#404942]">
                    Signature &amp; Seal:
                  </div>
                  <div className="flex justify-between text-[10px] font-mono text-[#404942]">
                    <span>Date: ______________</span>
                    <span>Place: __________</span>
                  </div>
                </div>

                {/* Service Provider Signatory */}
                <div className="bg-[#F0F5F1] border border-[#0E4D40]/50 rounded-sm p-3.5 flex flex-col gap-2.5 text-[11px]">
                  <div>
                    <div className="text-[10px] font-semibold text-[#0E4D40] uppercase tracking-wider">
                      For Service Provider
                    </div>
                    <div className="font-bold text-[#181D1B] uppercase truncate mt-0.5">
                      {companyName}
                    </div>
                  </div>
                  <div className="border-b border-dotted border-[#707971] pb-1 text-[#404942]">
                    Name:{' '}
                    <span className="text-[#181D1B] font-semibold">
                      {agreement.companyAuthorizedPerson || 'Sakeer Ali V'}
                    </span>
                  </div>
                  <div className="border-b border-dotted border-[#707971] pb-1 text-[#404942]">
                    Designation:{' '}
                    <span className="text-[#181D1B]">
                      {agreement.companyDesignation || 'Director & Authorized Signatory'}
                    </span>
                  </div>
                  <div className="border-b border-dotted border-[#707971] pb-1 text-[#404942] font-mono">
                    Contact: {companyPhone}
                  </div>
                  <div className="border-b border-dotted border-[#0E4D40]/70 pb-6 pt-1 text-[#0E4D40] font-semibold">
                    Authorized Signature &amp; Seal:
                  </div>
                  <div className="flex justify-between text-[10px] font-mono text-[#404942] tabular-nums">
                    <span>Date: {formattedProposalDate || proposal.proposalDate}</span>
                    <span>Kochi, Kerala</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {renderFooter(documentMode === 'agreementOnly' ? 2 : 16)}
        </article>
      </div>
    </div>
  );
};
