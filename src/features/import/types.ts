export type BankId = 'rbc' | 'td' | 'scotiabank' | 'cibc' | 'bmo' | 'generic';

export type ColumnMapper = {
  date: string;
  description: string;
  /** Single signed amount column (bank sign: negative = money out). */
  amount?: string;
  debit?: string;
  credit?: string;
  description2?: string;
};

export type ParsedImportRow = {
  rowNumber: number;
  occurredOn: string | null;
  amountCents: number | null;
  merchantRaw: string;
  occurrenceIndex: number;
  errors: string[];
};

export type ParseCsvResult = {
  bank: BankId;
  headers: string[];
  rows: ParsedImportRow[];
  validRows: ParsedImportRow[];
};
