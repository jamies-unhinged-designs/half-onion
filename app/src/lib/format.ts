import { daysBetween, type IsoDate, type Reason, type Suggestion } from '@half-onion/core';
import { t } from './i18n.ts';

export function daysLabel(days: number): string {
  if (days < 0) return t('days.past');
  if (days === 0) return t('days.0');
  if (days === 1) return t('days.1');
  return t('days.n', { n: days });
}

export function reasonText(reason: Reason): string {
  switch (reason.kind) {
    case 'shelf':
      return reason.days < 0
        ? t('reason.check', { food: reason.foodName.toLowerCase() })
        : t('reason.shelf', { food: reason.foodName.toLowerCase(), days: daysLabel(reason.days) });
    case 'staple':
      return t('reason.staple', { food: reason.foodName.toLowerCase() });
    default:
      return t('reason.none');
  }
}

export function missingText(s: Suggestion): string | null {
  return s.missingRoles.length ? t('tonight.missing', { role: t(`role.${s.missingRoles[0]}`) }) : null;
}

export function money(amount: number, currency: string, locale: string): string {
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount);
  } catch {
    return `${currency} ${amount}`;
  }
}

export function daysFrom(today: IsoDate, date: IsoDate): number {
  return daysBetween(today, date);
}
