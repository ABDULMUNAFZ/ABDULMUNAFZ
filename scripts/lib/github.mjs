// Live numbers for the profile: the public contribution calendar and repo
// totals. Both work without a token (a token only raises the rate limit).

const UA = { "User-Agent": "profile-readme-builder" };

/** Parse GitHub's public contributions page into [{date, count, level}]. */
export function parseCalendar(html) {
  const tips = new Map();
  for (const m of html.matchAll(/for="(contribution-day-component-[\d-]+)"[^>]*>([^<]*)<\/tool-tip>/g)) {
    const n = m[2].match(/^(\d[\d,]*)/);
    tips.set(m[1], n ? Number(n[1].replace(/,/g, "")) : 0);
  }
  const days = [];
  for (const m of html.matchAll(/data-date="([\d-]+)" id="(contribution-day-component-[\d-]+)" data-level="(\d)"/g)) {
    days.push({ date: m[1], count: tips.get(m[2]) ?? 0, level: Number(m[3]) });
  }
  days.sort((a, b) => a.date.localeCompare(b.date));
  if (days.length < 300) throw new Error(`contribution calendar looks wrong (${days.length} days)`);
  return days;
}

export async function fetchCalendar(login) {
  const res = await fetch(`https://github.com/users/${login}/contributions`, { headers: UA });
  if (!res.ok) throw new Error(`contributions page: HTTP ${res.status}`);
  return parseCalendar(await res.text());
}

export async function fetchRepos(login, token = process.env.GITHUB_TOKEN) {
  const headers = { ...UA, Accept: "application/vnd.github+json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`https://api.github.com/users/${login}/repos?per_page=100&type=owner`, { headers });
  if (!res.ok) throw new Error(`repos API: HTTP ${res.status}`);
  const repos = (await res.json()).filter((r) => !r.fork);
  return {
    repos: repos.length,
    stars: repos.reduce((s, r) => s + r.stargazers_count, 0),
  };
}

export function summarise(days) {
  const total = days.reduce((s, d) => s + d.count, 0);
  const active = days.filter((d) => d.count > 0).length;
  let best = 0;
  let run = 0;
  for (const d of days) {
    run = d.count > 0 ? run + 1 : 0;
    best = Math.max(best, run);
  }
  // current streak: today may still be empty without breaking it
  let i = days.length - 1;
  if (i >= 0 && days[i].count === 0) i--;
  let current = 0;
  for (; i >= 0 && days[i].count > 0; i--) current++;
  const peak = days.reduce((m, d) => (d.count > m.count ? d : m), { count: 0, date: "" });
  return { total, active, best, current, peak, average: days.length ? total / days.length : 0, from: days[0]?.date, to: days.at(-1)?.date };
}
