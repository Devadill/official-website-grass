'use client';

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';

const DEFAULT_SITE_KEY = '0x4AAAAAAHD6_h79ypdNKCvT';
const TURNSTILE_ACTION = 'login';

declare global {
  interface Window {
    turnstile?: {
      render(
        container: HTMLElement,
        options: { sitekey: string; action: string; theme?: 'light' | 'dark' | 'auto' },
      ): string;
      reset(widgetId?: string): void;
      remove(widgetId?: string): void;
    };
  }
}

export type TurnstileHandle = {
  reset(): void;
};

export const Turnstile = forwardRef<TurnstileHandle>(function Turnstile(_props, ref) {
  const host = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || DEFAULT_SITE_KEY;

  useImperativeHandle(ref, () => ({
    reset() {
      if (widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current);
    },
  }), []);

  useEffect(() => {
    let cancelled = false;
    let script: HTMLScriptElement | null = null;

    const renderWidget = () => {
      if (script) script.dataset.loaded = 'true';
      if (cancelled || !host.current || !window.turnstile || widgetId.current) return;
      try {
        widgetId.current = window.turnstile.render(host.current, {
          sitekey: siteKey,
          action: TURNSTILE_ACTION,
          theme: 'light',
        });
        setFailed(false);
      } catch {
        setFailed(true);
      }
    };

    const handleError = () => {
      if (script) script.dataset.failed = 'true';
      if (!cancelled) setFailed(true);
    };

    if (window.turnstile) {
      renderWidget();
    } else {
      script = document.querySelector<HTMLScriptElement>('script[data-cloudflare-turnstile]');
      if (script && (script.dataset.loaded === 'true' || script.dataset.failed === 'true')) {
        setFailed(true);
        script = null;
      } else if (!script) {
        script = document.createElement('script');
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.async = true;
        script.defer = true;
        script.dataset.cloudflareTurnstile = 'true';
      }
      script?.addEventListener('load', renderWidget);
      script?.addEventListener('error', handleError);
      if (script && !script.isConnected) document.head.appendChild(script);
    }

    return () => {
      cancelled = true;
      script?.removeEventListener('load', renderWidget);
      script?.removeEventListener('error', handleError);
      if (widgetId.current && window.turnstile) {
        window.turnstile.remove(widgetId.current);
        widgetId.current = undefined;
      }
    };
  }, [siteKey]);

  return (
    <div className="flex flex-col items-center gap-2">
      <div ref={host} />
      {failed && (
        <p className="text-xs text-red-700">Widget keamanan gagal dimuat. Muat ulang halaman lalu coba lagi.</p>
      )}
    </div>
  );
});
