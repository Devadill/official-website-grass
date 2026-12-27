'use client';

import { useEffect, useState } from 'react';

export function ScheduledCountdown({ target }: { target: string }) {
  const [remaining, setRemaining] = useState<number | null>(null);
  useEffect(() => {
    const deadline = new Date(target).getTime();
    const update = () => setRemaining(Math.max(0, deadline - Date.now()));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [target]);
  const seconds = Math.floor((remaining ?? 0) / 1000);
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;
  return <p className="border-b border-amber-200 bg-amber-50 px-5 py-3 text-sm font-semibold text-amber-900 sm:px-8" aria-live="polite">
    Terbit dalam {remaining === null ? 'menghitung…' : `${days} hari ${hours} jam ${minutes} menit ${rest} detik`}
  </p>;
}
