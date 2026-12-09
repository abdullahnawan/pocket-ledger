import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { parseCsvText } from '@/features/import/genericParser';
import { detectBank } from '@/features/import/presets';

const fixtures = join(__dirname, '..', '__fixtures__');

function load(name: string): string {
  return readFileSync(join(fixtures, name), 'utf8');
}

describe('detectBank', () => {
  it('detects RBC from CAD$ / Description 1', () => {
    expect(detectBank(['Transaction Date', 'Description 1', 'CAD$'])).toBe('rbc');
  });

  it('detects Scotiabank from Withdrawals/Deposits', () => {
    expect(detectBank(['Date', 'Description', 'Withdrawals', 'Deposits'])).toBe('scotiabank');
  });

  it('detects BMO when Amount+Balance without debit/credit', () => {
    expect(detectBank(['Date', 'Description', 'Amount', 'Balance'])).toBe('bmo');
  });
});

describe('parseCsvText bank fixtures', () => {
  it('parses RBC spending and income signs', () => {
    const result = parseCsvText(load('rbc.csv'));
    expect(result.bank).toBe('rbc');
    expect(result.validRows).toHaveLength(3);
    expect(result.validRows[0]).toMatchObject({
      occurredOn: '2026-12-01',
      amountCents: 450,
      merchantRaw: 'TIM HORTONS TORONTO',
    });
    expect(result.validRows[2]?.amountCents).toBe(-150000);
  });

  it('parses TD debit/credit and quoted commas; assigns occurrence indexes', () => {
    const result = parseCsvText(load('td.csv'));
    expect(result.bank).toBe('td');
    expect(result.validRows).toHaveLength(4);
    expect(result.validRows[0]).toMatchObject({
      merchantRaw: 'TIM HORTONS',
      amountCents: 450,
      occurrenceIndex: 0,
    });
    expect(result.validRows[1]).toMatchObject({
      merchantRaw: 'TIM HORTONS',
      amountCents: 450,
      occurrenceIndex: 1,
    });
    expect(result.validRows[2]).toMatchObject({
      merchantRaw: 'COFFEE, AGAIN',
      amountCents: 325,
      occurrenceIndex: 0,
    });
    expect(result.validRows[3]?.amountCents).toBe(-200000);
  });

  it('parses Scotiabank, CIBC, and BMO fixtures', () => {
    expect(parseCsvText(load('scotiabank.csv')).validRows[0]?.amountCents).toBe(6520);
    expect(parseCsvText(load('cibc.csv')).validRows.map((row) => row.amountCents)).toEqual([
      1199, -500,
    ]);
    expect(parseCsvText(load('bmo.csv')).validRows.map((row) => row.amountCents)).toEqual([
      4218, -12,
    ]);
  });

  it('supports a generic column mapper and flags bad dates / blank rows', () => {
    const result = parseCsvText(load('generic.csv'), {
      bank: 'generic',
      mapper: { date: 'Txn Date', description: 'Merchant', amount: 'Spend' },
    });
    expect(result.validRows).toHaveLength(1);
    expect(result.validRows[0]).toMatchObject({
      occurredOn: '2026-12-09',
      amountCents: 1234,
      merchantRaw: 'Corner Store',
    });
    expect(result.rows.some((row) => row.errors.includes('Bad date'))).toBe(true);
  });
});
