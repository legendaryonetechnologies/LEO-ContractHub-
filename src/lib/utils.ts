import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, parseISO, differenceInCalendarDays, isValid } from 'date-fns';
import type { CurrencyCode } from '@/types/domain';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, currency: CurrencyCode = 'INR'): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  try {
    const locale = currency === 'INR' ? 'en-IN' : 'en-US';
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(safeAmount);
  } catch {
    return `${currency} ${safeAmount.toLocaleString('en-IN')}`;
  }
}

export function formatCompactCurrency(amount: number, currency: CurrencyCode = 'INR'): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  if (currency === 'INR') {
    if (safeAmount >= 10000000) return `₹${(safeAmount / 10000000).toFixed(2)} Cr`;
    if (safeAmount >= 100000) return `₹${(safeAmount / 100000).toFixed(2)} L`;
    if (safeAmount >= 1000) return `₹${(safeAmount / 1000).toFixed(1)} K`;
    return `₹${safeAmount.toFixed(0)}`;
  }
  if (safeAmount >= 1000000) return `${currency} ${(safeAmount / 1000000).toFixed(2)}M`;
  if (safeAmount >= 1000) return `${currency} ${(safeAmount / 1000).toFixed(1)}K`;
  return formatCurrency(safeAmount, currency);
}

export function formatDate(
  dateStr: string | undefined | null,
  dateFormat: 'DD MMM YYYY' | 'YYYY-MM-DD' | 'DD/MM/YYYY' = 'DD MMM YYYY'
): string {
  if (!dateStr) return '—';
  const parsed = parseISO(dateStr);
  if (!isValid(parsed)) return dateStr;
  if (dateFormat === 'YYYY-MM-DD') return format(parsed, 'yyyy-MM-dd');
  if (dateFormat === 'DD/MM/YYYY') return format(parsed, 'dd/MM/yyyy');
  return format(parsed, 'dd MMM yyyy');
}

export function formatDateTime(dateStr: string | undefined | null): string {
  if (!dateStr) return '—';
  const parsed = parseISO(dateStr);
  if (!isValid(parsed)) return dateStr;
  return format(parsed, 'dd MMM yyyy, HH:mm');
}

export function daysUntil(dateStr: string): number {
  const parsed = parseISO(dateStr);
  if (!isValid(parsed)) return 9999;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return differenceInCalendarDays(parsed, now);
}

export function todayISO(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

export function nowISO(): string {
  return new Date().toISOString();
}

export function generateId(prefix: string): string {
  const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `${prefix.toLowerCase()}-${Date.now().toString(36)}-${rand}`;
}

export function nextRefId(prefix: string, existingRefs: string[], year = new Date().getFullYear()): string {
  const pattern = new RegExp(`^${prefix}-${year}-(\\d+)$`);
  let max = 0;
  for (const ref of existingRefs) {
    const match = pattern.exec(ref);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > max) max = n;
    }
  }
  return `${prefix}-${year}-${String(max + 1).padStart(3, '0')}`;
}
