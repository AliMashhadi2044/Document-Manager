import { describe, expect, it } from 'vitest';

import { emptyItemsDraft, invoiceTaxDefaults } from './items-fields';
import { emptyUtilityDraft } from './utility-fields';
import { FALLBACK_TAX_RATE_BP } from './tax-fields';

/**
 * پیش‌فرض مالیات باید به **همهٔ** خانواده‌های فاکتور برسد.
 *
 * رگرسیونی که این آزمون می‌بندد: فرم انشعابات نرخ ۱۰٪ را در خودش ثابت نوشته بود و
 * تنظیم سازمان را نادیده می‌گرفت، در حالی که فاکتور عادی و ستاد از آن پیروی
 * می‌کردند. سازمانی که نرخش را ۹٪ گذاشته بود، دو جور فاکتور می‌ساخت.
 */
describe('پیش‌فرض مالیات فاکتور', () => {
  const org = (taxRateBp: number | null) => ({
    taxMode: 'PERCENT' as const,
    taxRateBp,
    taxAmount: '',
  });

  it('نرخ تنظیم‌شدهٔ سازمان بر نرخ سال مالی و بر ۱۰٪ مقدم است', () => {
    expect(invoiceTaxDefaults(org(900), 800).rateBp).toBe(900);
    // صفر درصد یک انتخاب است، نه «تنظیم نشده»؛ نباید به ۱۰٪ برگردد.
    expect(invoiceTaxDefaults(org(0), 800).rateBp).toBe(0);
  });

  it('بدون تنظیم سازمان، نرخ سال مالی و سپس ۱۰٪', () => {
    expect(invoiceTaxDefaults(org(null), 800).rateBp).toBe(800);
    expect(invoiceTaxDefaults(org(null), null).rateBp).toBe(FALLBACK_TAX_RATE_BP);
  });

  it('در حالت «مبلغ» هم نرخ پر می‌ماند، تا بازگشت به «درصدی» ۱۰٪ نشود', () => {
    const tax = invoiceTaxDefaults({ taxMode: 'AMOUNT', taxRateBp: 900, taxAmount: '150000' }, null);
    expect(tax.mode).toBe('AMOUNT');
    expect(tax.rateBp).toBe(900);
    expect(tax.amount).toBe('150000');
  });

  it('فرم خالی انشعابات و فرم خالی ردیف‌ها همان مالیات داده‌شده را می‌گیرند', () => {
    const tax = invoiceTaxDefaults(org(900), null);

    expect(emptyUtilityDraft(tax).tax).toEqual(tax);
    expect(emptyItemsDraft({ tax, unitId: '' }).invoiceTax).toEqual(tax);
    expect(emptyItemsDraft({ tax, unitId: '' }).items[0]?.tax).toEqual(tax);
  });
});
