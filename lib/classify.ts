import type { HealthSignals, Settings, Verdict } from './messages';

const DAY_MS = 86_400_000;

export function classify(signals: HealthSignals, settings: Settings, now: Date): Verdict {
  let health: Verdict['health'];
  if (signals.archived) health = 'dead';
  else if (!signals.lastCommit) health = 'unknown';
  else {
    const age = Math.floor((now.getTime() - new Date(signals.lastCommit).getTime()) / DAY_MS);
    if (age <= settings.health.healthyMaxDays) health = 'healthy';
    else if (age <= settings.health.agingMaxDays) health = 'aging';
    else health = 'dead';
  }
  const popularity = (1 + settings.popularity.thresholds.filter((t) => t <= signals.stars).length) as Verdict['popularity'];
  return { health, popularity };
}
