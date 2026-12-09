import type { BankId, ColumnMapper } from '@/features/import/types';

export type BankPreset = {
  id: BankId;
  label: string;
  mapper: ColumnMapper;
  /** Header names that strongly identify this bank (case-insensitive). */
  fingerprint: string[];
};

export const BANK_PRESETS: BankPreset[] = [
  {
    id: 'rbc',
    label: 'RBC',
    fingerprint: ['account type', 'cheque number', 'description 1', 'cad$'],
    mapper: {
      date: 'Transaction Date',
      description: 'Description 1',
      description2: 'Description 2',
      amount: 'CAD$',
    },
  },
  {
    id: 'td',
    label: 'TD',
    fingerprint: ['debit', 'credit', 'balance'],
    mapper: {
      date: 'Date',
      description: 'Description',
      debit: 'Debit',
      credit: 'Credit',
    },
  },
  {
    id: 'scotiabank',
    label: 'Scotiabank',
    fingerprint: ['withdrawals', 'deposits'],
    mapper: {
      date: 'Date',
      description: 'Description',
      debit: 'Withdrawals',
      credit: 'Deposits',
    },
  },
  {
    id: 'cibc',
    label: 'CIBC',
    fingerprint: ['debit', 'credit'],
    mapper: {
      date: 'Date',
      description: 'Description',
      debit: 'Debit',
      credit: 'Credit',
    },
  },
  {
    id: 'bmo',
    label: 'BMO',
    fingerprint: ['amount', 'balance'],
    mapper: {
      date: 'Date',
      description: 'Description',
      amount: 'Amount',
    },
  },
];

function normalizeHeader(header: string): string {
  return header.trim().toLowerCase();
}

export function detectBank(headers: string[]): BankId | null {
  const set = new Set(headers.map(normalizeHeader));

  // RBC is distinctive.
  if (set.has('cad$') || set.has('description 1')) {
    return 'rbc';
  }
  if (set.has('withdrawals') && set.has('deposits')) {
    return 'scotiabank';
  }
  // BMO: Date, Description, Amount, Balance (no debit/credit).
  if (set.has('amount') && set.has('balance') && !set.has('debit') && !set.has('credit')) {
    return 'bmo';
  }
  if (set.has('debit') && set.has('credit')) {
    // TD and CIBC look similar — prefer TD when Balance is present.
    if (set.has('balance')) {
      return 'td';
    }
    return 'cibc';
  }
  return null;
}

export function getPreset(bank: BankId): BankPreset | null {
  return BANK_PRESETS.find((preset) => preset.id === bank) ?? null;
}

export function findHeader(headers: string[], wanted: string): string | null {
  const target = normalizeHeader(wanted);
  return headers.find((header) => normalizeHeader(header) === target) ?? null;
}
