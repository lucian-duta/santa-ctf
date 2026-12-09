// Shared helpers for stop artwork.
export const DOMAINS = {
  1: 'General security concepts',
  2: 'Threats, vulnerabilities and mitigations',
  3: 'Security architecture',
  4: 'Security operations',
  5: 'Security program management and oversight',
};

// Hotspot attributes. hot('p') marks a problem; D marks a decoy (keyed by position, see stop-view).
export const hot = (id) => `data-hot="${id}"`;
export const D = 'data-hot="decoy"';

// A desktop-style window frame for the on-screen mock-ups.
export const win = (title, body, cls = '') =>
  `<div class="sc-win ${cls}"><div class="sc-bar"><i></i><i></i><i></i><span>${title}</span></div><div class="sc-body">${body}</div></div>`;

export const stop = (o) => ({ revealAfter: 3, ...o, domainName: DOMAINS[o.domain] });
