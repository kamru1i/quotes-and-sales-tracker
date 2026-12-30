import { FileType } from '@/types';

export const ACTIVE_FILE_TYPES: readonly FileType[] = [
  'Quote',
  'Requote',
  'Requote Van',
  'Requote Bike',
  'Review',
  'Individual Review',
  'Other Site',
  'Van',
  'Bike',
  'Sale',
] as const;

export const ALL_FILE_TYPES: readonly FileType[] = [
  'Quote',
  'Requote',
  'Requote Van',
  'Requote Bike',
  'Review',
  'Review Van',
  'Review Bike',
  'Individual Review',
  'Other Site',
  'Van',
  'Bike',
  'Sale',
] as const;

export const LEGACY_FILE_TYPES = new Set<string>(['Review Van', 'Review Bike']);

export const MAIN_BRANCHES: readonly string[] = [
  'ADI',
  'RIDE',
  'PRIDE',
  'AQ',
  'BC',
  'GET',
  'SORT',
  'BRISTOL',
  'MK',
  'BI',
  'EAZY',
  'NOTTS',
  'SHEFFIELD',
  'NN',
  'MIDDLESURE',
  'IRESURE',
  'SWANDRIVE',
] as const;

export const ALL_BRANCHES: readonly string[] = [
  'ADI',
  'RIDE',
  'PRIDE',
  'PRIDE COMPARE',
  'AQ',
  'BC',
  'GET',
  'SORT',
  'BRISTOL',
  'MK',
  'BI',
  'EAZY',
  'EAZY COMPARE',
  'NOTTS',
  'SHEFFIELD',
  'NN',
  'MIDDLESURE',
  'IRESURE',
  'SWANDRIVE',
] as const;

export const MONTHS_LIST: ReadonlyArray<{ val: string; name: string }> = [
  { val: '01', name: 'January' },
  { val: '02', name: 'February' },
  { val: '03', name: 'March' },
  { val: '04', name: 'April' },
  { val: '05', name: 'May' },
  { val: '06', name: 'June' },
  { val: '07', name: 'July' },
  { val: '08', name: 'August' },
  { val: '09', name: 'September' },
  { val: '10', name: 'October' },
  { val: '11', name: 'November' },
  { val: '12', name: 'December' },
] as const;

const SALE_STATUS_SUFFIX_REGEX = / \[(SOLD|UNSOLD)\]$/;

/**
 * Strips trailing " [SOLD]" or " [UNSOLD]" status suffix from a file name.
 */
export const stripSaleSuffix = (fileName: string): string =>
  fileName.replace(SALE_STATUS_SUFFIX_REGEX, '');

/**
 * Formats a typed numeric string into DD-MM-YYYY and returns a valid ISO date
 * (YYYY-MM-DD) when the input represents a real calendar date.
 */
export const parseTypedDateInput = (
  rawValue: string,
): { formatted: string; isoDate: string; year?: string; month?: string } => {
  const clean = rawValue.replace(/\D/g, '');
  let formatted = '';
  if (clean.length > 0) formatted += clean.substring(0, 2);
  if (clean.length > 2) formatted += `-${clean.substring(2, 4)}`;
  if (clean.length > 4) formatted += `-${clean.substring(4, 8)}`;

  if (formatted.length === 10) {
    const [dayStr, monthStr, yearStr] = formatted.split('-');
    const day = parseInt(dayStr, 10);
    const month = parseInt(monthStr, 10);
    const year = parseInt(yearStr, 10);

    if (day >= 1 && day <= 31 && month >= 1 && month <= 12 && year >= 1900 && year <= 2100) {
      const dateObj = new Date(year, month - 1, day);
      if (
        dateObj.getFullYear() === year &&
        dateObj.getMonth() === month - 1 &&
        dateObj.getDate() === day
      ) {
        const yyyy = String(year);
        const mm = String(month).padStart(2, '0');
        const dd = String(day).padStart(2, '0');
        return { formatted, isoDate: `${yyyy}-${mm}-${dd}`, year: yyyy, month: mm };
      }
    }
  }

  return { formatted, isoDate: '' };
};

/**
 * Safely extracts a human-readable message from an unknown caught error value.
 */
export const getErrorMessage = (err: unknown, fallback = 'An unexpected error occurred.'): string => {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === 'object' && err !== null && 'message' in err) {
    const msg = (err as { message?: unknown }).message;
    if (typeof msg === 'string' && msg.trim()) return msg;
  }
  if (typeof err === 'string' && err.trim()) return err;
  return fallback;
};
