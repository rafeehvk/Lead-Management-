import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Download,
  Printer,
  Mail,
  Edit,
  Send,
  Loader2,
  ExternalLink,
  CheckCircle2,
  ZoomIn,
  ZoomOut,
  CreditCard,
  X,
} from 'lucide-react';
import { Proposal, Settings } from '../types';
import { printProposalDocument, formatINR } from '../utils/pdfGenerator';
import { PrintableProposalDocument, ProposalPaperSize } from './PrintableProposalDocument';
import { ProposalPaymentDashboard } from './ProposalPaymentDashboard';
import { getProposalPaymentTracking, getPaymentBadgeClass } from '../utils/paymentScheduleUtils';

interface ProposalPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  proposal: Proposal | null;
  settings: Settings;
  onEdit: () => void;
  onSendEmail?: (proposal: Proposal, emailTo?: string) => void;
  onUpdateProposal?: (updated: Proposal) => void;
  initialMode?: 'full' | 'agreementOnly' | 'payment';
}

export const ProposalPreviewModal: React.FC<ProposalPreviewModalProps> = ({
  isOpen,
  onClose,
  proposal,
  settings,
  onEdit,
  onSendEmail,
  onUpdateProposal,
  initialMode = 'full',
}) => {
  const [documentMode, setDocumentMode] = useState<'full' | 'agreementOnly' | 'payment'>(
    initialMode
  );
  const [paperSize, setPaperSize] = useState<ProposalPaperSize>('A4');
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState('');
  const [exportSuccess, setExportSuccess] = useState(false);
  const [showEmailDialog, setShowEmailDialog] = useState(false);
  const [emailTo, setEmailTo] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [emailError, setEmailError] = useState('');
  const [emailSentSuccess, setEmailSentSuccess] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [isPrintMode, setIsPrintMode] = useState(false);

  useEffect(() => {
    if (initialMode) {
      setDocumentMode(initialMode);
    }
  }, [initialMode, proposal?.id]);

  useEffect(() => {
    if (proposal) {
      const companyName = settings?.companyName || 'Casbiro Solutions Private Limited';
      const brandName = settings?.brandName || 'MYSAR';
      const website = settings?.website || 'https://mysar.in';
      const email = settings?.email || 'support@casbiro.com';
      const phone = settings?.phone || '+91 7994 807 907';

      setEmailTo(proposal.leadEmail || '');
      setEmailError('');
      setEmailSubject(`${brandName} Proposal for Implementation - ${proposal.instituteName}`);
      setEmailBody(
        `Dear ${proposal.contactPerson || 'Respected Management'},\n\n` +
          `Greetings from ${companyName}.\n\n` +
          `Please find our official Proposal for Implementation (${proposal.proposalNumber}) for ${proposal.instituteName}.\n\n` +
          `Scope: ${proposal.pricingType || 'School Premium'} at ₹${proposal.pricePerStudent}/student/year for ${proposal.studentCount} students (Total: ${formatINR(proposal.totalAmount)}/year).\n\n` +
          `Our team provides complete onboarding, training, and continuous technical support.\n\n` +
          `Warm regards,\n` +
          `Team ${brandName} | ${companyName}\n` +
          `Phone: ${phone}\n` +
          `Email: ${email} | ${website}`
      );
    }
  }, [proposal, settings]);

  if (!isOpen || !proposal) return null;

  const paymentTracking = getProposalPaymentTracking(proposal);

  const triggerPrintWithPaperLayout = () => {
    if (documentMode === 'payment') {
      setDocumentMode('full');
    }

    const previousZoom = zoom;
    const originalTitle = document.title;
    const sanitizedName = (proposal.instituteName || 'Proposal').replace(/[^a-zA-Z0-9_-]/g, '_');
    const prefix =
      documentMode === 'agreementOnly' ? 'MYSAR_Agreement_Contract' : 'MYSAR_Proposal';
    const pdfFilename = `${prefix}_${(proposal.proposalNumber || 'DOC').replace(/\//g, '_')}_${sanitizedName}`;

    setIsExporting(true);
    setExportProgress(`Preparing ${paperSize} Print / PDF...`);
    setExportSuccess(false);
    setIsPrintMode(true);
    setZoom(100);

    document.title = pdfFilename;
    document.body.classList.add('proposal-print-active');

    const docEl = document.getElementById('mysar-proposal-printable-document');
    if (docEl) {
      docEl.classList.add(
        'proposal-sheet-print-mode',
        'proposal-sheet-a4-print',
        'pdf-export-mode'
      );
    }

    const cleanupAfterPrint = () => {
      document.body.classList.remove('proposal-print-active');
      const currentDocEl = document.getElementById('mysar-proposal-printable-document');
      if (currentDocEl) {
        currentDocEl.classList.remove(
          'proposal-sheet-print-mode',
          'proposal-sheet-a4-print',
          'pdf-export-mode'
        );
      }
      document.title = originalTitle;
      setIsPrintMode(false);
      setZoom(previousZoom);
      setIsExporting(false);
      setExportProgress('');
      setExportSuccess(true);
      setTimeout(() => setExportSuccess(false), 3500);
      window.removeEventListener('afterprint', cleanupAfterPrint);
    };

    window.addEventListener('afterprint', cleanupAfterPrint);

    setTimeout(() => {
      try {
        window.print();
      } catch (err) {
        console.error('window.print error, falling back to iframe print:', err);
        printProposalDocument('mysar-proposal-printable-document');
      } finally {
        setTimeout(() => {
          if (document.body.classList.contains('proposal-print-active')) {
            cleanupAfterPrint();
          }
        }, 1200);
      }
    }, 200);
  };

  const handleSendDirectEmail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailTo.trim()) {
      setEmailError('Please enter a valid recipient email address.');
      return;
    }
    setEmailError('');

    if (onSendEmail) {
      onSendEmail(proposal, emailTo);
    }

    setEmailSentSuccess(true);
    setTimeout(() => {
      setEmailSentSuccess(false);
      setShowEmailDialog(false);
    }, 2200);
  };

  const handleJumpToSection = (pageIdx: number) => {
    const docEl = document.getElementById('mysar-proposal-printable-document');
    if (!docEl) return;
    const pages = docEl.querySelectorAll('.proposal-page');
    if (pages[pageIdx]) {
      pages[pageIdx].scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const mailtoHref = emailTo.trim()
    ? `mailto:${encodeURIComponent(emailTo.trim())}?subject=${encodeURIComponent(
        emailSubject
      )}&body=${encodeURIComponent(emailBody)}`
    : undefined;

  return (
    <div className="proposal-preview-modal-root fixed inset-0 z-50 flex flex-col bg-[#EAEFEB] overflow-hidden">
      {/* Sticky Top Document Toolbar */}
      <header className="proposal-preview-modal-topbar no-print sticky top-0 z-20 bg-white border-b border-[#C0C9C0] px-4 sm:px-6 py-3 flex flex-col gap-2.5 shrink-0">
        {/* Primary Row: Back + Title + Paper Size + Primary Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="Back to Proposals"
              title="Back to Proposals"
              className="inline-flex items-center justify-center w-9 h-9 rounded-sm border border-[#C0C9C0] bg-white text-[#181D1B] hover:bg-[#F0F5F1] transition-colors shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base sm:text-lg font-bold text-[#181D1B] tracking-tight truncate">
                  Commercial Proposal PDF
                </h1>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-sm bg-[#F0F5F1] text-[#0E4D40] font-semibold border border-[#C0C9C0] tabular-nums whitespace-nowrap">
                  {proposal.proposalNumber} · v{proposal.version || 1}
                </span>
              </div>
              <p className="text-xs text-[#404942] truncate">
                {proposal.instituteName} •{' '}
                {documentMode === 'payment'
                  ? '3-Stage Milestone Payment Tracking'
                  : documentMode === 'agreementOnly'
                  ? `${paperSize} Agreement (2 Pages)`
                  : `${paperSize} Page-by-Page Print Design (16 Pages)`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <select
              aria-label="Paper size"
              value={paperSize}
              onChange={(e) => setPaperSize(e.target.value as ProposalPaperSize)}
              className="rounded-sm border border-[#C0C9C0] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#181D1B] cursor-pointer focus:outline-none focus:border-[#0E4D40] whitespace-nowrap"
            >
              <option value="A4">Paper: A4 (210 × 297 mm)</option>
              <option value="A5">Paper: A5 (148 × 210 mm)</option>
              <option value="Letter">Paper: Letter (8.5 × 11 in)</option>
            </select>

            <button
              type="button"
              onClick={onEdit}
              title={`Edit proposal and create v${(proposal.version || 1) + 1}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-[#C0C9C0] bg-white hover:bg-[#F0F5F1] text-xs font-semibold text-[#181D1B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Edit className="w-3.5 h-3.5 text-[#404942]" />
              <span>Edit (v{(proposal.version || 1) + 1})</span>
            </button>

            <button
              type="button"
              onClick={triggerPrintWithPaperLayout}
              title="Print Proposal Document"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-[#C0C9C0] bg-white hover:bg-[#F0F5F1] text-xs font-semibold text-[#181D1B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-[#404942]" />
              <span>Print</span>
            </button>

            <button
              type="button"
              onClick={() => setShowEmailDialog((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-[#C0C9C0] bg-[#F0F5F1] hover:bg-[#E5E9E5] text-xs font-semibold text-[#0E4D40] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Email</span>
            </button>

            <button
              type="button"
              onClick={triggerPrintWithPaperLayout}
              disabled={isExporting}
              title="Save & Download Proposal PDF"
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-sm bg-[#0E4D40] hover:bg-[#0B3E34] text-white text-xs font-semibold transition-colors disabled:opacity-70 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isExporting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  <span>{exportProgress || 'Generating PDF...'}</span>
                </>
              ) : exportSuccess ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Downloaded!</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>Download PDF</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Secondary Bar: View Mode Tabs + Payment Summary + Page Jump + Zoom */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-[#E5E9E5]">
          <div className="flex items-center flex-wrap gap-2">
            <div className="flex items-center bg-[#F0F5F1] p-0.5 rounded-sm border border-[#C0C9C0]">
              <button
                type="button"
                onClick={() => setDocumentMode('full')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-sm transition-colors whitespace-nowrap cursor-pointer ${
                  documentMode === 'full'
                    ? 'bg-[#0E4D40] text-white'
                    : 'text-[#404942] hover:text-[#181D1B]'
                }`}
              >
                Full Proposal (16 Pages)
              </button>
              <button
                type="button"
                onClick={() => setDocumentMode('agreementOnly')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-sm transition-colors whitespace-nowrap cursor-pointer ${
                  documentMode === 'agreementOnly'
                    ? 'bg-[#0E4D40] text-white'
                    : 'text-[#404942] hover:text-[#181D1B]'
                }`}
              >
                Agreement (2 Pages)
              </button>
              <button
                type="button"
                onClick={() => setDocumentMode('payment')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-sm transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  documentMode === 'payment'
                    ? 'bg-[#0E4D40] text-white'
                    : 'text-[#404942] hover:text-[#181D1B]'
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Payment Status</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setDocumentMode('payment')}
              title="Open 3-Stage Payment Status Dashboard"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-[11px] font-semibold border transition cursor-pointer whitespace-nowrap ${getPaymentBadgeClass(
                paymentTracking.overallPaymentStatus
              )}`}
            >
              <span>{paymentTracking.overallPaymentStatus}</span>
              <span className="font-mono tabular-nums">
                ({formatINR(paymentTracking.totalPaidAmount)} /{' '}
                {formatINR(paymentTracking.totalAgreedAmount)})
              </span>
            </button>
          </div>

          {documentMode !== 'payment' && (
            <div className="flex items-center gap-2 flex-wrap">
              <select
                aria-label="Jump to page"
                onChange={(e) => handleJumpToSection(Number(e.target.value))}
                defaultValue="0"
                className="text-xs bg-white border border-[#C0C9C0] text-[#181D1B] rounded-sm px-2.5 py-1 font-medium cursor-pointer focus:outline-none focus:border-[#0E4D40]"
              >
                {documentMode === 'full' ? (
                  <>
                    <option value="0">Page 1 • Cover Page</option>
                    <option value="1">Page 2 • Table of Contents</option>
                    <option value="2">Page 3 • 1. About Company</option>
                    <option value="3">Page 4 • 2. About MYSAR</option>
                    <option value="4">Page 5 • 3. Modules (Part 1)</option>
                    <option value="5">Page 6 • 3. Modules (Part 2)</option>
                    <option value="6">Page 7 • 3. Modules (Part 3)</option>
                    <option value="7">Page 8 • 4. Reports (Part 1)</option>
                    <option value="8">Page 9 • 4. Reports (Part 2)</option>
                    <option value="9">Page 10 • 5. Services (Part 1)</option>
                    <option value="10">Page 11 • 5. Services (Part 2)</option>
                    <option value="11">Page 12 • 6. Pricing &amp; Options</option>
                    <option value="12">Page 13 • 7. Contact Information</option>
                    <option value="13">Page 14 • 8. Conclusion</option>
                    <option value="14">Page 15 • 9. Agreement &amp; Price Details</option>
                    <option value="15">Page 16 • Payment Terms &amp; Signatures</option>
                  </>
                ) : (
                  <>
                    <option value="0">Page 1 • Agreement &amp; Price Details</option>
                    <option value="1">Page 2 • Payment Terms &amp; Signatures</option>
                  </>
                )}
              </select>

              <div className="flex items-center bg-[#F0F5F1] rounded-sm p-0.5 border border-[#C0C9C0]">
                <button
                  type="button"
                  onClick={() => setZoom((prev) => Math.max(prev - 10, 60))}
                  disabled={zoom <= 60}
                  title="Zoom Out"
                  className="p-1 text-[#404942] hover:text-[#181D1B] disabled:opacity-40 hover:bg-white rounded-sm transition cursor-pointer"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom(100)}
                  title="Reset to 100%"
                  className="px-2 text-[11px] font-mono font-semibold text-[#181D1B] min-w-[44px] text-center hover:bg-white rounded-sm transition tabular-nums cursor-pointer"
                >
                  {zoom}%
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((prev) => Math.min(prev + 10, 140))}
                  disabled={zoom >= 140}
                  title="Zoom In"
                  className="p-1 text-[#404942] hover:text-[#181D1B] disabled:opacity-40 hover:bg-white rounded-sm transition cursor-pointer"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Scrollable Document Canvas */}
      <main className="proposal-preview-scroll-area flex-1 overflow-y-auto overflow-x-auto px-3 sm:px-6 py-6 bg-[#EAEFEB] flex flex-col items-center">
        {/* Email Dispatch Card */}
        {showEmailDialog && (
          <div className="no-print mb-6 p-5 rounded-sm bg-white border border-[#0E4D40] shadow-md w-full max-w-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#C0C9C0] mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-sm bg-[#F0F5F1] text-[#0E4D40] border border-[#C0C9C0] flex items-center justify-center">
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#181D1B]">Send Proposal to Institution</h2>
                  <p className="text-xs text-[#404942]">
                    Dispatch commercial proposal via Gmail / Google Apps Script or default mail
                    client
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowEmailDialog(false)}
                aria-label="Close email panel"
                className="text-[#404942] hover:text-[#181D1B] p-1 rounded-sm hover:bg-[#F0F5F1] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSendDirectEmail} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#181D1B] mb-1">
                  Recipient Email
                </label>
                <input
                  type="email"
                  required
                  value={emailTo}
                  onChange={(e) => {
                    setEmailTo(e.target.value);
                    if (emailError) setEmailError('');
                  }}
                  placeholder="principal@institution.edu"
                  className="w-full bg-[#F6FAF6] border border-[#C0C9C0] rounded-sm px-3 py-2 text-xs text-[#181D1B] focus:outline-none focus:border-[#0E4D40] focus:bg-white"
                />
                {emailError && <p className="text-[11px] text-[#BA1A1A] mt-1">{emailError}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#181D1B] mb-1">
                  Subject Line
                </label>
                <input
                  type="text"
                  required
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  className="w-full bg-[#F6FAF6] border border-[#C0C9C0] rounded-sm px-3 py-2 text-xs text-[#181D1B] focus:outline-none focus:border-[#0E4D40] focus:bg-white font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#181D1B] mb-1">
                  Message Body
                </label>
                <textarea
                  rows={4}
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                  className="w-full bg-[#F6FAF6] border border-[#C0C9C0] rounded-sm px-3 py-2 text-xs text-[#181D1B] focus:outline-none focus:border-[#0E4D40] focus:bg-white font-mono text-[11px]"
                />
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                {mailtoHref ? (
                  <a
                    href={mailtoHref}
                    className="text-xs text-[#404942] hover:text-[#0E4D40] font-semibold inline-flex items-center gap-1 hover:underline"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open in Mail App</span>
                  </a>
                ) : (
                  <span className="text-xs text-[#707971]">
                    Enter a recipient email to open in mail app
                  </span>
                )}

                <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                  <button
                    type="button"
                    onClick={() => setShowEmailDialog(false)}
                    className="px-3.5 py-1.5 text-xs border border-[#C0C9C0] rounded-sm text-[#404942] hover:bg-[#F0F5F1] font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 text-xs bg-[#0E4D40] hover:bg-[#0B3E34] text-white font-semibold rounded-sm inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send via GAS / Gmail</span>
                  </button>
                </div>
              </div>

              {emailSentSuccess && (
                <div className="text-xs font-semibold text-[#0E4D40] bg-[#F0F5F1] p-2.5 rounded-sm flex items-center justify-center gap-1.5 border border-[#C0C9C0]">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Proposal successfully dispatched to {emailTo}!</span>
                </div>
              )}
            </form>
          </div>
        )}

        {/* Payment Dashboard or Paper Document Canvas */}
        {documentMode === 'payment' ? (
          <div className="w-full max-w-5xl pb-10">
            <ProposalPaymentDashboard proposal={proposal} onUpdateProposal={onUpdateProposal} />
          </div>
        ) : (
          <div
            className="proposal-zoom-container transition-transform duration-150 origin-top flex flex-col items-center w-full"
            style={{ transform: isPrintMode ? 'none' : `scale(${zoom / 100})` }}
          >
            <PrintableProposalDocument
              proposal={proposal}
              settings={settings}
              id="mysar-proposal-printable-document"
              showPageBadges={!isPrintMode}
              documentMode={documentMode}
              isPrintMode={isPrintMode}
              paperSize={paperSize}
              onJumpToPage={handleJumpToSection}
              className={
                isPrintMode ? 'proposal-sheet-print-mode proposal-sheet-a4-print' : ''
              }
            />
          </div>
        )}
      </main>
    </div>
  );
};
