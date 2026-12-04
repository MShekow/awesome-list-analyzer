import type { HealthSignals, Settings, Verdict } from './messages';

function monthsBack(now: Date, months: number): Date {
  const d = new Date(now.getTime());
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() - months);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return d;
}

export function classify(signals: HealthSignals, settings: Settings, now: Date): Verdict {
  let health: Verdict['health'];
  if (signals.archived) health = 'dead';
  else if (!signals.lastCommit) health = 'unknown';
  else {
    const t = new Date(signals.lastCommit).getTime();
    if (t >= monthsBack(now, settings.health.healthyMaxMonths).getTime()) health = 'healthy';
    else if (t >= monthsBack(now, settings.health.agingMaxMonths).getTime()) health = 'aging';
    else health = 'dead';
  }
  const { knownMinStars, popularMinStars } = settings.popularity;
  const popularity =
    signals.stars >= popularMinStars ? 'popular' : signals.stars >= knownMinStars ? 'known' : 'niche';
  return { health, popularity };
}
