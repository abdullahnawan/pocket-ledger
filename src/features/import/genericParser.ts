import Papa from 'papaparse';

import { assignOccurrenceIndexes } from '@/features/import/assignOccurrenceIndexes';
import { bankColumnsToAmountCents } from '@/features/import/parseAmount';
import { parseBankDate } from '@/features/import/parseDate';
import { detectBank, findHeader, getPreset } from '@/features/import/presets';
import type {
  BankId,
  ColumnMapper,
  ParseCsvResult,
  ParsedImportRow,
} from '@/features/import/types';

export function parseCsvText(
  text: string,
  options?: { bank?: BankId; mapper?: ColumnMapper },
): ParseCsvResult {
  const parsed = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (header) => header.trim(),
  });

  const headers = parsed.meta.fields?.filter(Boolean) ?? [];
  const bank = options?.bank ?? detectBank(headers) ?? 'generic';
  const preset = getPreset(bank);
  const mapper = options?.mapper ?? preset?.mapper;

  if (!mapper) {
    const rows: ParsedImportRow[] = (parsed.data ?? []).map((_, index) => ({
      rowNumber: index + 2,
      occurredOn: null,
      amountCents: null,
      merchantRaw: '',
      occurrenceIndex: 0,
      errors: ['Choose a bank preset or map columns.'],
    }));
    return { bank, headers, rows, validRows: [] };
  }

  const dateHeader = findHeader(headers, mapper.date);
  const descHeader = findHeader(headers, mapper.description);
  const desc2Header = mapper.description2 ? findHeader(headers, mapper.description2) : null;
  const amountHeader = mapper.amount ? findHeader(headers, mapper.amount) : null;
  const debitHeader = mapper.debit ? findHeader(headers, mapper.debit) : null;
  const creditHeader = mapper.credit ? findHeader(headers, mapper.credit) : null;

  const mappedRows: ParsedImportRow[] = (parsed.data ?? []).map((record, index) => {
    const rowNumber = index + 2;
    const errors: string[] = [];

    if (!dateHeader || !descHeader) {
      errors.push('Required columns missing.');
    }

    const dateRaw = dateHeader ? (record[dateHeader] ?? '') : '';
    const descRaw = descHeader ? (record[descHeader] ?? '') : '';
    const desc2Raw = desc2Header ? (record[desc2Header] ?? '') : '';
    const merchantRaw = [descRaw, desc2Raw]
      .map((part) => part.trim())
      .filter(Boolean)
      .join(' ')
      .trim();

    const isBlankRow =
      !dateRaw.trim() &&
      !merchantRaw &&
      !(amountHeader && (record[amountHeader] ?? '').trim()) &&
      !(debitHeader && (record[debitHeader] ?? '').trim()) &&
      !(creditHeader && (record[creditHeader] ?? '').trim());

    if (isBlankRow) {
      return {
        rowNumber,
        occurredOn: null,
        amountCents: null,
        merchantRaw: '',
        occurrenceIndex: 0,
        errors: ['Blank row'],
      };
    }

    const occurredOn = parseBankDate(dateRaw);
    if (!occurredOn) {
      errors.push('Bad date');
    }

    const amountCents = bankColumnsToAmountCents({
      amountRaw: amountHeader ? record[amountHeader] : undefined,
      debitRaw: debitHeader ? record[debitHeader] : undefined,
      creditRaw: creditHeader ? record[creditHeader] : undefined,
      amountSign: bank === 'generic' ? 'ledger' : 'bankSigned',
    });
    if (amountCents === null) {
      errors.push('Bad amount');
    }

    if (!merchantRaw) {
      errors.push('Missing description');
    }

    return {
      rowNumber,
      occurredOn,
      amountCents,
      merchantRaw,
      occurrenceIndex: 0,
      errors,
    };
  });

  // Drop pure blank rows from the result set used for import counts.
  const rows = assignOccurrenceIndexes(
    mappedRows.filter((row) => !(row.errors.length === 1 && row.errors[0] === 'Blank row')),
  );
  const validRows = rows.filter(
    (row) => row.errors.length === 0 && row.occurredOn && row.amountCents !== null,
  );

  return { bank, headers, rows, validRows };
}
