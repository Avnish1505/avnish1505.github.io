// What the startup playground shows for one company. The page uses it at build time for the opening
// answer, and the browser uses it again for every change.
import type { StartupInput, StartupModel } from './startup-model';

export interface Setting {
  year: number;
  wait: number;
  country: string;
  region: string;
  category: string;
  /** Power of ten, in US dollars. */
  fund: number;
  rounds: number;
  span: number;
}

export const presets: Record<string, Setting> = {
  bay: { year: 2007, wait: 12, country: 'USA', region: 'SF Bay Area', category: 'Software', fund: 6.7, rounds: 2, span: 12 },
  berlin: { year: 2009, wait: 6, country: 'DEU', region: 'Berlin', category: 'E-Commerce', fund: 6, rounds: 1, span: 0 },
  boston: { year: 2001, wait: 24, country: 'USA', region: 'Boston', category: 'Biotechnology', fund: 7.6, rounds: 5, span: 60 },
  bangalore: { year: 2010, wait: 18, country: 'IND', region: 'Bangalore', category: 'Mobile', fund: 5.7, rounds: 1, span: 0 },
};

export const YEARS = { from: 1985, to: 2011 };
export const PLOT = { left: 40, right: 505, top: 12, bottom: 155 };
export const plotX = (year: number) => PLOT.left + ((year - YEARS.from) / (YEARS.to - YEARS.from)) * (PLOT.right - PLOT.left);
export const plotY = (p: number) => PLOT.bottom - p * (PLOT.bottom - PLOT.top);

const MONTH = 365.25 / 12;
const pct = (p: number) => `${(p * 100).toFixed(1)}%`;
const money = (v: number) => (v >= 1e6 ? `$${+(v / 1e6).toPrecision(2)}M` : `$${Math.round(v / 1e3)}K`);

const toInput = (s: Setting): StartupInput => ({
  founded_year: s.year,
  time_to_first_funding_days: Math.round(s.wait * MONTH),
  country_code: s.country,
  region: s.region,
  primary_category: s.category,
  funding_total_usd: 10 ** s.fund,
  funding_rounds: s.rounds,
  funding_span_days: Math.round(s.span * MONTH),
});

/** `moved` is the input that just changed, and `before` is the leaky model's answer until then. */
export function view(model: StartupModel, s: Setting, moved?: keyof Setting, before?: number) {
  const v = toInput(s);
  const clean = model.predict('clean', v), full = model.predict('full', v);

  const gap = Math.abs(full - clean) * 100;
  let says: string;
  if (before !== undefined && (moved === 'fund' || moved === 'rounds' || moved === 'span')) {
    says = `Only the leaky model reacts to funding. ${full === before
      ? 'This step didn’t cross any of its thresholds.'
      : `It moved from ${pct(before)} to ${pct(full)}, on information nobody has while the company is still running.`}`;
  } else if (gap < 1) {
    says = 'The two models agree here. Move the funding sliders to see what the leak adds.';
  } else {
    says = `The funding fields move the answer ${gap.toFixed(0)} points ${full > clean ? 'up' : 'down'}. They were recorded after the company had already succeeded or failed.`;
  }

  const country = model.meta.countries.find(([code]) => code === s.country)?.[1] ?? s.country;
  const names: Record<string, string> = {
    founded_year: `Founded in ${s.year}`,
    time_to_first_funding_days: `First funding after ${s.wait} months`,
    country_code: country,
    region: s.region === 'UNKNOWN' ? 'Region not listed' : s.region,
    primary_category: s.category,
  };
  const parts = model.explain('clean', v).sort((a, b) => Math.abs(b.value) - Math.abs(a.value));
  const most = Math.max(1, Math.abs(parts[0].value));
  const why = parts.map(({ input, value }) => {
    const width = (Math.abs(value) / most) * 50;
    return {
      name: names[input],
      down: value < 0,
      width: `${width.toFixed(2)}%`,
      left: `${(value < 0 ? 50 - width : 50).toFixed(2)}%`,
      said: Math.abs(value) < 0.005 ? 'no effect' : `pushed it ${value > 0 ? 'up' : 'down'} by ${Math.abs(value).toFixed(2)}`,
    };
  });

  let path = '';
  for (let y = YEARS.from; y <= YEARS.to; y++) {
    path += `${path ? 'L' : 'M'}${plotX(y).toFixed(1)} ${plotY(model.predict('clean', { ...v, founded_year: y })).toFixed(1)}`;
  }

  return {
    clean: pct(clean),
    full: pct(full),
    leaky: full,
    country,
    says,
    why,
    path,
    x: plotX(s.year).toFixed(1),
    y: plotY(clean).toFixed(1),
    out: { year: String(s.year), wait: String(s.wait), fund: money(v.funding_total_usd), rounds: String(s.rounds), span: String(s.span) },
  };
}
