import React, { useState, useRef } from 'react';
import {
  X,
  Upload,
  Download,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import {
  PartyMaster,
  PartyType,
  GSTRegistrationType,
} from '../../../types/finance';
import { erpFinanceStorage } from '../../../services/finance/erpFinanceStorage';
import { validateGSTIN, GST_STATE_CODES } from '../../../utils/gstUtils';

interface PartyCsvImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingParties: PartyMaster[];
  onImported: () => void;
}

export const PARTY_CSV_TEMPLATE_HEADERS = [
  'Party Code',
  'Party Name',
  'Legal Name',
  'Type',
  'Category',
  'Contact Person',
  'Phone',
  'Email',
  'WhatsApp',
  'Billing Address',
  'City',
  'State',
  'State Code',
  'Country',
  'GSTIN',
  'PAN',
  'GST Type',
  'Place of Supply',
  'Credit Limit',
  'Credit Rule',
  'Payment Terms',
  'Opening Balance',
  'Status',
  'Notes',
];

const SAMPLE_ROWS = [
  [
    'CUST-2001',
    'Apex Public School',
    'Apex Educational Trust',
    'Customer',
    'Corporate',
    'Anil Kumar',
    '9847011223',
    'accounts@apexschool.edu.in',
    '9847011223',
    'MG Road, Edappally',
    'Kochi',
    'Kerala',
    '32',
    'India',
    '32AABCA1234F1Z5',
    'AABCA1234F',
    'Regular',
    '32-Kerala',
    '500000',
    'Warning',
    'Net 30',
    '25000',
    'Active',
    'Annual school ERP customer',
  ],
  [
    'VND-2001',
    'Prime Smart Cards Pvt Ltd',
    'Prime Smart Cards Private Limited',
    'Vendor',
    'Supplier',
    'Meera Nair',
    '9847099887',
    'billing@primesmartcards.in',
    '9847099887',
    'Industrial Estate, Kalamassery',
    'Kochi',
    'Kerala',
    '32',
    'India',
    '32AABCP5678K1Z2',
    'AABCP5678K',
    'Regular',
    '32-Kerala',
    '300000',
    'Warning',
    'Net 30',
    '-18500',
    'Active',
    'RFID student ID card supplier',
  ],
  [
    'PRT-2001',
    'Orion IT Infra Solutions',
    'Orion IT Infra Solutions LLP',
    'Customer & Vendor',
    'Enterprise',
    'Rahul Menon',
    '9447122334',
    'finance@orioninfra.in',
    '9447122334',
    'Infopark Phase 2, Kakkanad',
    'Kochi',
    'Kerala',
    '32',
    'India',
    '',
    '',
    'Unregistered',
    '32-Kerala',
    '200000',
    'Approval',
    'Net 15',
    '0',
    'Active',
    'Dual trading partner',
  ],
];

const escapeCsvField = (value: string) => {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
};

export const downloadPartyCsvTemplate = () => {
  const lines = [
    PARTY_CSV_TEMPLATE_HEADERS.map(escapeCsvField).join(','),
    ...SAMPLE_ROWS.map((row) => row.map(escapeCsvField).join(',')),
  ];
  const csvContent = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'MYSAR_Party_Master_Import_Template.csv');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

// RFC-4180 compliant CSV parser handling quoted commas, escaped quotes, and CRLF/LF
function parseCsvRows(rawText: string): string[][] {
  const text = rawText.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (char === '"' && next === '"') {
        field += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        field += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ',') {
        row.push(field.trim());
        field = '';
      } else if (char === '\r' && next === '\n') {
        row.push(field.trim());
        if (row.some((cell) => cell.length > 0)) rows.push(row);
        row = [];
        field = '';
        i++;
      } else if (char === '\n' || char === '\r') {
        row.push(field.trim());
        if (row.some((cell) => cell.length > 0)) rows.push(row);
        row = [];
        field = '';
      } else {
        field += char;
      }
    }
  }

  row.push(field.trim());
  if (row.some((cell) => cell.length > 0)) rows.push(row);
  return rows;
}

const normalizeHeader = (h: string) => h.toLowerCase().replace(/[^a-z0-9]/g, '');

const normalizePartyType = (val: string): PartyType => {
  const v = val.trim().toLowerCase();
  if (v.includes('customer') && v.includes('vendor')) return 'Customer & Vendor';
  if (v === 'both' || v === 'dual') return 'Customer & Vendor';
  if (v.includes('vendor') || v.includes('supplier')) return 'Vendor';
  return 'Customer';
};

const normalizeGstType = (val: string): GSTRegistrationType => {
  const v = val.trim().toLowerCase();
  if (v.includes('composition')) return 'Composition';
  if (v.includes('unreg')) return 'Unregistered';
  if (v.includes('sez')) return 'SEZ';
  if (v.includes('consumer')) return 'Consumer';
  return 'Regular';
};

const normalizeCreditRule = (val: string): PartyMaster['creditLimitAction'] => {
  const v = val.trim().toLowerCase();
  if (v.includes('block')) return 'Block';
  if (v.includes('approval')) return 'Approval';
  return 'Warning';
};

const normalizeStatus = (val: string): PartyMaster['status'] => {
  const v = val.trim().toLowerCase();
  if (v.includes('review')) return 'Under Review';
  if (v.includes('inactive')) return 'Inactive';
  if (v.includes('hold')) return 'On Hold';
  if (v.includes('black')) return 'Blacklisted';
  return 'Active';
};

interface ParsedPartyRow {
  rowNumber: number;
  payload: Partial<PartyMaster> & { name: string; type: PartyType };
  status: 'valid' | 'duplicate' | 'invalid';
  warning?: string;
  error?: string;
  matchedPartyId?: string;
}

export const PartyCsvImportModal: React.FC<PartyCsvImportModalProps> = ({
  isOpen,
  onClose,
  existingParties,
  onImported,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [parsedRows, setParsedRows] = useState<ParsedPartyRow[]>([]);
  const [duplicateStrategy, setDuplicateStrategy] = useState<'skip' | 'update'>('skip');
  const [parseError, setParseError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [importSummary, setImportSummary] = useState<{
    created: number;
    updated: number;
    skipped: number;
  } | null>(null);

  if (!isOpen) return null;

  const resetState = () => {
    setFileName('');
    setParsedRows([]);
    setParseError(null);
    setImportSummary(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const processFile = (file: File) => {
    setParseError(null);
    setImportSummary(null);

    if (!file.name.toLowerCase().endsWith('.csv') && file.type !== 'text/csv') {
      setParseError('Please upload a valid .csv file.');
      return;
    }

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = String(e.target?.result || '');
      const matrix = parseCsvRows(content);
      if (matrix.length < 2) {
        setParseError('The CSV file must include a header row and at least one data row.');
        setParsedRows([]);
        return;
      }

      const headers = matrix[0].map(normalizeHeader);
      const getField = (row: string[], aliases: string[]) => {
        for (const alias of aliases) {
          const idx = headers.indexOf(normalizeHeader(alias));
          if (idx !== -1 && row[idx] !== undefined) return row[idx].trim();
        }
        return '';
      };

      const rows: ParsedPartyRow[] = matrix.slice(1).map((row, idx) => {
        const name = getField(row, ['Party Name', 'Name', 'Company Name', 'Entity Name']);
        const code = getField(row, ['Party Code', 'Code', 'ID']);
        const legalName = getField(row, ['Legal Name', 'Registered Name']) || name;
        const type = normalizePartyType(getField(row, ['Type', 'Party Type']));
        const category = getField(row, ['Category', 'Group']) || (type === 'Vendor' ? 'Supplier' : 'Corporate');
        const contactPerson = getField(row, ['Contact Person', 'Contact Name', 'Contact']);
        const phone = getField(row, ['Phone', 'Mobile', 'Phone Number', 'Contact Number']);
        const whatsapp = getField(row, ['WhatsApp', 'Whatsapp Number']) || phone;
        const email = getField(row, ['Email', 'Email Address', 'E-mail']);
        const billingAddress = getField(row, ['Billing Address', 'Address']);
        const city = getField(row, ['City', 'Location']) || 'Kochi';
        const stateRaw = getField(row, ['State']) || 'Kerala';
        const stateCodeRaw = getField(row, ['State Code']);
        const country = getField(row, ['Country']) || 'India';
        const gstinRaw = getField(row, ['GSTIN', 'GST Number', 'GST']).toUpperCase();
        const panRaw = getField(row, ['PAN', 'PAN Number']).toUpperCase();
        const gstTypeRaw = getField(row, ['GST Type', 'GST Registration Type']);
        const gstType = gstTypeRaw ? normalizeGstType(gstTypeRaw) : gstinRaw ? 'Regular' : 'Unregistered';
        const stateCode =
          stateCodeRaw ||
          (gstinRaw.length >= 2 && /^\d{2}$/.test(gstinRaw.slice(0, 2))
            ? gstinRaw.slice(0, 2)
            : GST_STATE_CODES.find(
                (entry) => entry.name.toLowerCase() === stateRaw.toLowerCase()
              )?.code || '32');
        const placeOfSupply = getField(row, ['Place of Supply']) || `${stateCode}-${stateRaw}`;
        const creditLimitNum = parseFloat(getField(row, ['Credit Limit']).replace(/[,₹\s]/g, ''));
        const creditLimit = isNaN(creditLimitNum) ? 500000 : creditLimitNum;
        const creditLimitAction = normalizeCreditRule(
          getField(row, ['Credit Rule', 'Credit Limit Action'])
        );
        const paymentTerms = getField(row, ['Payment Terms', 'Terms']) || 'Net 30';
        const openingBalNum = parseFloat(
          getField(row, ['Opening Balance', 'Current Balance', 'Balance']).replace(/[,₹\s]/g, '')
        );
        const openingBalance = isNaN(openingBalNum) ? 0 : openingBalNum;
        const statusVal = normalizeStatus(getField(row, ['Status']));
        const notes = getField(row, ['Notes', 'Remarks']);

        const payload: Partial<PartyMaster> & { name: string; type: PartyType } = {
          code: code || undefined,
          name,
          legalName,
          type,
          category,
          contactPerson,
          phone,
          whatsapp,
          email,
          billingAddress,
          shippingAddress: billingAddress,
          city,
          state: stateRaw,
          stateCode,
          country,
          gstin: gstinRaw || undefined,
          pan: panRaw || (gstinRaw.length >= 12 ? gstinRaw.slice(2, 12) : undefined),
          gstType,
          placeOfSupply,
          creditLimit,
          creditLimitAction,
          paymentTerms,
          openingBalance,
          status: statusVal,
          notes,
        };

        if (!name) {
          return {
            rowNumber: idx + 2,
            payload,
            status: 'invalid',
            error: 'Missing required Party Name',
          };
        }

        let warning: string | undefined;
        if (gstinRaw) {
          const check = validateGSTIN(gstinRaw);
          if (!check.formatValid) {
            warning = 'Invalid GSTIN format';
          }
        }

        const matched = existingParties.find(
          (p) =>
            (code && p.code.toLowerCase() === code.toLowerCase()) ||
            (gstinRaw && p.gstin && p.gstin.toUpperCase() === gstinRaw) ||
            p.name.trim().toLowerCase() === name.trim().toLowerCase()
        );

        if (matched) {
          return {
            rowNumber: idx + 2,
            payload,
            status: 'duplicate',
            matchedPartyId: matched.id,
            warning: warning || `Matches ${matched.code}`,
          };
        }

        return {
          rowNumber: idx + 2,
          payload,
          status: 'valid',
          warning,
        };
      });

      setParsedRows(rows);
    };
    reader.onerror = () => setParseError('Unable to read the uploaded file.');
    reader.readAsText(file);
  };

  const validCount = parsedRows.filter((r) => r.status === 'valid').length;
  const duplicateCount = parsedRows.filter((r) => r.status === 'duplicate').length;
  const invalidCount = parsedRows.filter((r) => r.status === 'invalid').length;
  const actionableCount = validCount + (duplicateStrategy === 'update' ? duplicateCount : 0);

  const handleConfirmImport = () => {
    let created = 0;
    let updated = 0;
    let skipped = 0;

    for (const row of parsedRows) {
      if (row.status === 'invalid') {
        skipped++;
        continue;
      }
      if (row.status === 'duplicate') {
        if (duplicateStrategy === 'update' && row.matchedPartyId) {
          erpFinanceStorage.saveParty({
            ...row.payload,
            id: row.matchedPartyId,
          });
          updated++;
        } else {
          skipped++;
        }
        continue;
      }
      erpFinanceStorage.saveParty(row.payload);
      created++;
    }

    setImportSummary({ created, updated, skipped });
    onImported();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-4xl rounded-2xl border border-slate-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Import Parties from CSV
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Bulk register Customers, Vendors, and dual-trading partners into Party Master &amp; Subledgers.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* Template Download Banner */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-blue-50/70 border border-blue-200">
            <div className="text-xs text-blue-900">
              <div className="font-bold">Start with the Standard CSV Template</div>
              <div className="text-blue-700/90 mt-0.5">
                Includes all supported Party Master columns with 3 example rows (Customer, Vendor &amp; Dual).
              </div>
            </div>
            <button
              type="button"
              onClick={downloadPartyCsvTemplate}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-blue-700 bg-white hover:bg-blue-100 border border-blue-300 rounded-lg shadow-2xs transition cursor-pointer shrink-0"
            >
              <Download className="w-3.5 h-3.5" /> Download CSV Template
            </button>
          </div>

          {/* Import Success Banner */}
          {importSummary ? (
            <div className="p-6 rounded-xl bg-emerald-50 border border-emerald-200 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-emerald-900">Import Complete</h3>
                <p className="text-xs text-emerald-800 mt-1">
                  <strong>{importSummary.created}</strong> created &bull;{' '}
                  <strong>{importSummary.updated}</strong> updated &bull;{' '}
                  <strong>{importSummary.skipped}</strong> skipped
                </p>
              </div>
              <div className="flex items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={resetState}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-800 bg-white border border-emerald-300 hover:bg-emerald-100 rounded-lg transition cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Import Another File
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Upload Zone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  const dropped = e.dataTransfer.files?.[0];
                  if (dropped) processFile(dropped);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition ${
                  isDragging
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-slate-300 hover:border-blue-400 hover:bg-slate-50/70'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={(e) => {
                    const selected = e.target.files?.[0];
                    if (selected) processFile(selected);
                  }}
                />
                <Upload className="w-7 h-7 text-slate-400 mx-auto mb-2" />
                {fileName ? (
                  <div className="text-xs">
                    <span className="font-bold text-slate-900">{fileName}</span>
                    <span className="text-slate-500"> &bull; Click or drop another CSV to replace</span>
                  </div>
                ) : (
                  <div className="text-xs text-slate-600">
                    <span className="font-semibold text-blue-700">Click to browse</span> or drag and drop your CSV file here
                  </div>
                )}
              </div>

              {parseError && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{parseError}</span>
                </div>
              )}

              {/* Preview & Summary */}
              {parsedRows.length > 0 && (
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2 flex-wrap text-xs">
                      <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 font-semibold">
                        Total: {parsedRows.length}
                      </span>
                      <span className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                        New: {validCount}
                      </span>
                      {duplicateCount > 0 && (
                        <span className="px-2.5 py-1 rounded-md bg-amber-50 text-amber-800 border border-amber-200 font-semibold">
                          Duplicates: {duplicateCount}
                        </span>
                      )}
                      {invalidCount > 0 && (
                        <span className="px-2.5 py-1 rounded-md bg-red-50 text-red-700 border border-red-200 font-semibold">
                          Invalid: {invalidCount}
                        </span>
                      )}
                    </div>

                    {duplicateCount > 0 && (
                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-slate-500 font-medium">Duplicates:</span>
                        <select
                          value={duplicateStrategy}
                          onChange={(e) => setDuplicateStrategy(e.target.value as 'skip' | 'update')}
                          className="border border-slate-300 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-800 bg-white focus:outline-blue-600"
                        >
                          <option value="skip">Skip existing parties</option>
                          <option value="update">Update existing parties</option>
                        </select>
                      </div>
                    )}
                  </div>

                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <div className="overflow-x-auto max-h-64">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 sticky top-0">
                          <tr>
                            <th className="py-2 px-3 font-semibold">#</th>
                            <th className="py-2 px-3 font-semibold">Party Name</th>
                            <th className="py-2 px-3 font-semibold">Code</th>
                            <th className="py-2 px-3 font-semibold">Type</th>
                            <th className="py-2 px-3 font-semibold">Phone</th>
                            <th className="py-2 px-3 font-semibold">GSTIN</th>
                            <th className="py-2 px-3 font-semibold text-right">Opening Bal</th>
                            <th className="py-2 px-3 font-semibold">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {parsedRows.map((row) => (
                            <tr key={row.rowNumber} className="hover:bg-slate-50/70">
                              <td className="py-2 px-3 text-slate-400 font-mono">{row.rowNumber}</td>
                              <td className="py-2 px-3 font-semibold text-slate-900">
                                {row.payload.name || <span className="text-red-500 italic">Missing</span>}
                              </td>
                              <td className="py-2 px-3 font-mono text-slate-600">
                                {row.payload.code || 'Auto'}
                              </td>
                              <td className="py-2 px-3 text-slate-700">{row.payload.type}</td>
                              <td className="py-2 px-3 text-slate-600">{row.payload.phone || '—'}</td>
                              <td className="py-2 px-3 font-mono text-slate-600">
                                {row.payload.gstin || '—'}
                              </td>
                              <td className="py-2 px-3 text-right font-mono text-slate-700">
                                ₹{(row.payload.openingBalance || 0).toLocaleString('en-IN')}
                              </td>
                              <td className="py-2 px-3">
                                {row.status === 'valid' ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold text-[10.5px]">
                                    <CheckCircle2 className="w-3 h-3" /> Ready
                                    {row.warning ? ` (${row.warning})` : ''}
                                  </span>
                                ) : row.status === 'duplicate' ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-semibold text-[10.5px]">
                                    <AlertTriangle className="w-3 h-3" />
                                    {duplicateStrategy === 'update' ? 'Will Update' : 'Duplicate'}
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-50 text-red-700 border border-red-200 font-semibold text-[10.5px]">
                                    <AlertCircle className="w-3 h-3" /> {row.error}
                                  </span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        {!importSummary && (
          <div className="flex items-center justify-between px-6 py-3.5 border-t border-slate-100 bg-slate-50/70">
            <span className="text-[11px] text-slate-500">
              {parsedRows.length > 0
                ? `${actionableCount} of ${parsedRows.length} rows will be processed.`
                : 'Required column: Party Name. Optional: Party Code, Type, GSTIN, Phone, Opening Balance, etc.'}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionableCount === 0}
                onClick={handleConfirmImport}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg shadow-xs transition cursor-pointer"
              >
                Import {actionableCount > 0 ? `${actionableCount} Parties` : 'Parties'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
