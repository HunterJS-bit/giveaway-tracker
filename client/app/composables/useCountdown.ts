interface CountdownEntry {
  endDate: string;
  timeLeft: string;
}

type EndDate = string | null | undefined;

let clientTimer: ReturnType<typeof setInterval> | null = null;

const timeLeftFrom = (endDate: EndDate, now: number): string => {
  if (!endDate) return 'Aktuelno';

  const end = new Date(endDate).getTime();
  if (Number.isNaN(end)) return 'Aktuelno';
  const diff = end - now;

  if (diff <= 0) {
    return 'Završeno';
  }

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

  if (days > 0) {
    return `${days}d ${hours}h`;
  } else if (hours > 0) {
    return `${hours}h ${minutes}m`;
  } else {
    return `${minutes}m`;
  }
};

export const useCountdown = () => {
  const countdowns = useState<Map<string, CountdownEntry>>('countdowns', () => new Map());
  // Stored in useState so SSR's timestamp is serialized into the Nuxt payload
  // and reused on initial client hydration — no text mismatch on SWR pages.
  const nowTs = useState<number>('countdown-now-ts', () => Date.now());

  const getTimeLeft = (endDate: EndDate): string => timeLeftFrom(endDate, nowTs.value);

  const ensureClientTimer = () => {
    if (!import.meta.client || clientTimer) return;
    clientTimer = setInterval(() => {
      const now = Date.now();
      nowTs.value = now;
      countdowns.value.forEach((entry) => {
        entry.timeLeft = timeLeftFrom(entry.endDate, now);
      });
    }, 30000);
  };

  const registerCountdown = (id: string, endDate: EndDate) => {
    if (!endDate || Number.isNaN(new Date(endDate).getTime())) return;

    countdowns.value.set(id, {
      endDate,
      timeLeft: timeLeftFrom(endDate, nowTs.value),
    });

    ensureClientTimer();
  };

  const unregisterCountdown = (id: string) => {
    countdowns.value.delete(id);

    if (import.meta.client && countdowns.value.size === 0 && clientTimer) {
      clearInterval(clientTimer);
      clientTimer = null;
    }
  };

  const getCountdown = (id: string) => {
    const entry = countdowns.value.get(id);
    return entry ? timeLeftFrom(entry.endDate, nowTs.value) : '';
  };

  return {
    nowTs,
    registerCountdown,
    unregisterCountdown,
    getCountdown,
    getTimeLeft,
  };
};
