'use client';

import { useEffect, useRef, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { CalendarBlank } from '@phosphor-icons/react/dist/csr/CalendarBlank';
import { X } from '@phosphor-icons/react/dist/csr/X';
import { DoodleArrow } from '@/components/ui/doodles';
import { analyticsAttributes } from '@/lib/analytics';

const calLink = 'pradeep-tarakar-jaheuz/30min';
const bookingUrl = `https://cal.com/${calLink}`;
const bookingTitle = 'Pick a time';
const callDuration = '30-min call';
type BookingTheme = 'light' | 'dark';

function BookingCalendar({ theme }: { theme: BookingTheme }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'unavailable'>('loading');

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let active = true;
    let removeListeners: (() => void) | undefined;
    const onUnavailable = () => {
      window.clearTimeout(timeout);
      if (active) setStatus('unavailable');
    };
    const timeout = window.setTimeout(onUnavailable, 15000);
    const onReady = () => {
      window.clearTimeout(timeout);
      container.querySelector('iframe')?.setAttribute('title', 'Schedule a call with Pradeep');
      if (active) setStatus('ready');
    };

    async function mountCalendar(element: HTMLDivElement) {
      const { getCalApi } = await import('@calcom/embed-react');
      if (!active) return;
      const cal = await getCalApi({ namespace: 'portfolio-call' });
      if (!active) return;

      cal('on', { action: 'linkReady', callback: onReady });
      cal('on', { action: 'linkFailed', callback: onUnavailable });
      removeListeners = () => {
        cal('off', { action: 'linkReady', callback: onReady });
        cal('off', { action: 'linkFailed', callback: onUnavailable });
      };

      cal('inline', {
        elementOrSelector: element,
        calLink,
        config: { theme, layout: 'month_view' },
      });
      cal('ui', {
        theme,
        cssVarsPerTheme: {
          light: {
            'cal-brand': '#efda78',
            'cal-brand-emphasis': '#dcc457',
            'cal-brand-text': '#302d2a',
          },
          dark: {
            'cal-brand': '#efac6a',
            'cal-brand-emphasis': '#ffc987',
            'cal-brand-text': '#24211f',
          },
        },
      });
    }

    void mountCalendar(container).catch(onUnavailable);

    return () => {
      active = false;
      window.clearTimeout(timeout);
      removeListeners?.();
    };
  }, [theme]);

  return (
    <div className="booking-calendar">
      {status !== 'ready' && (
        <p className="booking-status" role="status">
          {status === 'loading'
            ? 'Loading available times…'
            : 'The calendar couldn’t load here. Choose “Open in Cal.com” to book.'}
        </p>
      )}
      <div ref={containerRef} hidden={status === 'unavailable'} />
    </div>
  );
}

export function CallBooking() {
  const [theme, setTheme] = useState<BookingTheme | null>(null);

  function handleOpenChange(open: boolean) {
    if (!open) {
      setTheme(null);
      return;
    }
    setTheme(document.documentElement.dataset.edition === 'midnight' ? 'dark' : 'light');
  }

  return (
    <Dialog.Root open={theme !== null} onOpenChange={handleOpenChange}>
      <Dialog.Trigger
        className="contact-tab contact-booking"
        {...analyticsAttributes('contact_clicked', {
          location: 'contact',
          platform: 'calcom',
          destination: bookingUrl,
        })}
      >
        <CalendarBlank size={28} weight="duotone" aria-hidden="true" />
        <span className="contact-booking-label">
          <strong>{bookingTitle}</strong>
          <small>{callDuration}</small>
        </span>
        <DoodleArrow />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="menu-overlay" />
        <Dialog.Content className="booking-dialog">
          <div className="booking-heading">
            <div>
              <Dialog.Title>{bookingTitle}</Dialog.Title>
              <Dialog.Description className="mono">{callDuration}</Dialog.Description>
            </div>
            <Dialog.Close aria-label="Close booking calendar">
              <X size={20} aria-hidden="true" />
            </Dialog.Close>
            <a className="booking-fallback" href={bookingUrl} target="_blank" rel="noreferrer">
              Open in Cal.com <DoodleArrow />
            </a>
          </div>
          {theme && <BookingCalendar theme={theme} />}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
