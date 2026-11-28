import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';

import { cn } from './cn';
import { Icon } from './icon';

/**
 * گفت‌وگوی پوشا (modal) روی پایه `<dialog>`.
 *
 * چرا `<dialog>` و نه یک `div` با z-index: مرورگر خودش تله فوکوس و لایه بالاتر از
 * همه عناصر را می‌دهد. پیاده‌سازی دستی همین دو چیز، جایی است که دسترس‌پذیری
 * معمولاً قربانی می‌شود.
 *
 * **بستن فقط عمدی است.** کلیک روی پس‌زمینه و کلید Esc گفت‌وگو را نمی‌بندند؛ یک
 * تکان کوتاه می‌دهند و همان‌جا می‌مانند. دلیلش فرم‌های این سامانه است: فرم فاکتور
 * بیست فیلد دارد و یک کلیک بیرونیِ تصادفی، همه را بی‌هیچ هشداری دور می‌ریخت. راه
 * بستن، ضربدر گوشهٔ عنوان یا دکمهٔ «انصراف» خودِ فرم است — و ضربدر همیشه هست، در
 * هر دو اندازه، تا هیچ گفت‌وگویی بی‌راهِ خروج نماند.
 *
 * جهت متن از `document.documentElement` می‌آید (سامانه راست‌به‌چپ است) و اینجا چیزی
 * بازنویسی نمی‌شود.
 */
export function Modal({
  title,
  onClose,
  children,
  size = 'default',
  toolbar,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  /**
   * `full` تمام صفحه است — برای نمایشگر فایل.
   *
   * یک اسکن A4 در یک کادر ۵۶rem خوانا نیست؛ کاربر یا باید زوم کند و دنبال متن
   * بگردد، یا فایل را دانلود کند. نمایشگر تمام‌صفحه همان کاری را می‌کند که
   * نمایشگر سیستم می‌کرد، بی آنکه کاربر از سامانه بیرون برود.
   */
  size?: 'default' | 'full';
  /** کنترل‌های کنار عنوان (زوم، صفحه، دانلود) — فقط در حالت تمام‌صفحه. */
  toolbar?: ReactNode;
}): JSX.Element {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [nudging, setNudging] = useState(false);
  /**
   * انیمیشن ورود تمام شده است؟
   *
   * بدون این، پس از هر تکان، کلاسِ انیمیشن به «ورود» برمی‌گشت و گفت‌وگو دوباره
   * کوچک و محو می‌شد — یک پرش که کاربر آن را خرابی می‌دید، نه انیمیشن.
   */
  const [entered, setEntered] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, []);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  /**
   * تکان «بسته نمی‌شوم» — پاسخِ کلیک بیرونی و Esc.
   *
   * کلاس برداشته و دوباره گذاشته می‌شود تا تکانِ دوم هم اجرا شود؛ وگرنه مرورگر
   * انیمیشنی که همان الان تمام شده را دوباره پخش نمی‌کند و کلیک دوم کاربر بی‌پاسخ
   * می‌ماند.
   *
   * فوکوس عمداً جابه‌جا **نمی‌شود**. بردنش روی ضربدر وسوسه‌انگیز بود، اما بعدش یک
   * Enter همان فرمی را می‌بست که کاربر تلاش داشت نبندد.
   */
  const nudge = useCallback((): void => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    setNudging(false);
    window.requestAnimationFrame(() => setNudging(true));
    timer.current = window.setTimeout(() => setNudging(false), 400);
  }, []);

  const closeButton = (
    <button
      type="button"
      onClick={onClose}
      aria-label={`بستن ${title}`}
      title="بستن"
      className={cn(
        'inline-flex size-8 shrink-0 items-center justify-center rounded-lg',
        'text-muted-foreground transition-all duration-150',
        'hover:bg-muted hover:text-foreground active:scale-90',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
      )}
    >
      <Icon name="close" size={16} />
    </button>
  );

  return (
    <dialog
      ref={dialog}
      // نام دسترس‌پذیر گفت‌وگو از عنوانش می‌آید؛ بدون این، صفحه‌خوان فقط «گفت‌وگو»
      // می‌گوید و کاربر نمی‌داند کدام گفت‌وگو باز شده است.
      aria-labelledby={titleId}
      // حالت کاهش حرکت، جای تکان یک خط دور کادر می‌کشد؛ CSS از همین صفت می‌خواند.
      data-nudging={nudging ? 'true' : undefined}
      onAnimationEnd={(event) => {
        if (event.target === dialog.current && event.animationName === 'dialog-in') {
          setEntered(true);
        }
      }}
      // Esc (و هر درخواست بستنِ خودِ مرورگر) گفت‌وگو را نمی‌بندد.
      onCancel={(event) => {
        event.preventDefault();
        nudge();
      }}
      onClick={(event) => {
        // هدفِ خودِ `<dialog>` یعنی پس‌زمینه؛ فرزندها هدف خودشان را دارند.
        if (event.target === dialog.current) nudge();
      }}
      className={cn(
        'border border-border bg-card text-foreground',
        'shadow-[var(--shadow-lift)]',
        'backdrop:bg-foreground/40 backdrop:backdrop-blur-sm backdrop:animate-[backdrop-in_0.24s_ease-out_both]',
        nudging
          ? 'animate-[var(--animate-dialog-nudge)]'
          : entered
            ? ''
            : 'animate-[var(--animate-dialog)]',
        size === 'full'
          ? /*
               `inset-0` و نه `100vw/100vh`.

               `<dialog>` خودش `position: fixed` است، پس چسباندنش به چهار طرف،
               دقیقاً اندازهٔ ناحیهٔ دید را می‌دهد. واحد `vw` پهنای نوار اسکرول را
               هم می‌شمارد و کادر چند ده پیکسل از صفحه بیرون می‌زند. `max-w/max-h`
               بومی `<dialog>` هم ۹۰٪ است و باید باز شود.
            */
            'inset-0 m-0 h-auto max-h-none w-auto max-w-none rounded-none'
          : 'relative m-auto w-[min(56rem,92vw)] rounded-2xl p-6',
      )}
    >
      {size === 'full' ? (
        <div className="flex h-full flex-col">
          <header className="flex shrink-0 flex-wrap items-center gap-3 border-b border-border px-4 py-2.5">
            <h3 id={titleId} className="min-w-0 flex-1 truncate text-sm font-semibold">
              {title}
            </h3>
            {toolbar}
            {closeButton}
          </header>
          <div className="min-h-0 flex-1 overflow-auto bg-muted/40">{children}</div>
        </div>
      ) : (
        <>
          {/* `pe-10` تا عنوان بلند زیر ضربدر نرود. */}
          <h3 id={titleId} className="mb-4 truncate pe-10 text-base font-semibold">
            {title}
          </h3>
          {children}
          {/*
            ضربدر در DOM **آخرین** عنصر است و با جای‌دهی مطلق سر جایش می‌نشیند.

            `showModal` فوکوس را به نخستین عنصر فوکوس‌پذیر می‌دهد؛ اگر ضربدر اول
            بود، فرم با فوکوس روی «بستن» باز می‌شد و یک Enter همان فرم را می‌بست.
            این‌طور فوکوس روی نخستین فیلد می‌نشیند و ضربدر در انتهای ترتیب Tab است.
          */}
          <div className="absolute top-4 end-4">{closeButton}</div>
        </>
      )}
    </dialog>
  );
}
