// Mini-game 3, Network zones. Part 1: place every device in the right network segment. Part 2: decide which zones may talk.
// Pure. Points only ever build up, at each check.
export const MAX_POINTS = 400;
const PLACE_RIGHT = 25, PLACE_FIXED = 10, FLOW_RIGHT = 25;

export const ZONES = {
  zones: [
    { id: 'dmz', label: 'Internet-facing (DMZ)', text: 'Services the public must reach' },
    { id: 'staff', label: 'Staff', text: 'Elves\' and Santa\'s everyday devices' },
    { id: 'ot', label: 'Workshop machines (OT)', text: 'Machines that build the toys' },
    { id: 'guest', label: 'Guest Wi-Fi', text: 'Visitors\' own devices' },
    { id: 'pay', label: 'Payments', text: 'Card data: kept apart (PCI DSS)' },
  ],
  devices: [
    { id: 'website', label: 'Public website', icon: 'globe', zone: 'dmz' },
    { id: 'mail', label: 'Mail relay', icon: 'mail', zone: 'dmz' },
    { id: 'vpn', label: 'VPN gateway', icon: 'lock-keyhole', zone: 'dmz' },
    { id: 'laptop', label: "Santa's laptop", icon: 'laptop', zone: 'staff' },
    { id: 'elfpc', label: 'Elf PCs', icon: 'monitor', zone: 'staff' },
    { id: 'printer', label: 'Office printer', icon: 'printer', zone: 'staff' },
    { id: 'robots', label: 'Toy-assembly robots', icon: 'bot', zone: 'ot' },
    { id: 'controller', label: 'Robot controller', icon: 'sliders-horizontal', zone: 'ot' },
    { id: 'phones', label: 'Visitor phones', icon: 'smartphone', zone: 'guest' },
    { id: 'payment', label: 'Card-payment server', icon: 'credit-card', zone: 'pay' },
  ],
  flows: [
    { id: 'internet-dmz', from: 'Internet', to: 'DMZ', allow: true, why: 'The public has to reach the website and mail relay.' },
    { id: 'staff-dmz', from: 'Staff', to: 'DMZ', allow: true, why: 'Staff publish to the website and send mail.' },
    { id: 'guest-staff', from: 'Guest Wi-Fi', to: 'Staff', allow: false, why: 'Visitors\' devices are untrusted.' },
    { id: 'guest-pay', from: 'Guest Wi-Fi', to: 'Payments', allow: false, why: 'Card data must never be reachable from untrusted networks.' },
    { id: 'internet-ot', from: 'Internet', to: 'Workshop machines (OT)', allow: false, why: 'Industrial controllers should never be reachable from the internet.' },
    { id: 'ot-internet', from: 'Workshop machines (OT)', to: 'Internet', allow: false, why: 'OT machines have no reason to start internet connections; it is a common path for attackers.' },
  ],
};

export function createZonesRun(config = ZONES, snapshot = null) {
  const s = snapshot
    ? { ...snapshot, placed: { ...snapshot.placed }, flagged: [...snapshot.flagged], flows: { ...snapshot.flows } }
    : { phase: 'intro', part: 1, checks: 0, placed: {}, flagged: [], flows: {}, score: 0, flowResult: null };
  const zoneOf = (id) => config.devices.find((d) => d.id === id)?.zone;

  const run = {
    get phase() { return s.phase; },
    start() { if (s.phase === 'intro') s.phase = 'play'; },
    part: () => s.part,

    place(device, zone) {
      if (s.phase !== 'play' || s.part !== 1 || !zoneOf(device) || !config.zones.some((z) => z.id === zone)) return false;
      if (s.checks > 0 && !s.flagged.includes(device)) return false;   // after the first check only flagged devices move
      s.placed[device] = zone;
      return true;
    },
    placement: (device) => s.placed[device] ?? null,
    flaggedIds: () => [...s.flagged],
    allPlaced: () => config.devices.every((d) => s.placed[d.id]),

    check() {
      if (s.phase !== 'play' || s.part !== 1 || !run.allPlaced()) return null;
      if (s.checks === 0) {
        const wrong = config.devices.filter((d) => s.placed[d.id] !== d.zone).map((d) => d.id);
        const points = (config.devices.length - wrong.length) * PLACE_RIGHT;
        s.score += points;
        s.flagged = wrong;
        s.flaggedAt = Object.fromEntries(wrong.map((id) => [id, s.placed[id]]));   // where they were when flagged
        s.checks = 1;
        if (!wrong.length) s.part = 2;
        return { right: config.devices.length - wrong.length, wrong, points };
      }
      // Nothing flagged has moved: don't spend the second chance on a stray click (or a second teammate's click).
      if (s.flaggedAt && s.flagged.every((id) => s.placed[id] === s.flaggedAt[id])) return { unchanged: true };
      const fixed = s.flagged.filter((id) => s.placed[id] === zoneOf(id));
      const points = fixed.length * PLACE_FIXED;
      s.score += points;
      s.checks = 2;
      s.part = 2;
      return { right: fixed.length, wrong: s.flagged.filter((id) => !fixed.includes(id)), points };
    },

    setFlow(id, allow) { if (s.phase === 'play' && s.part === 2 && config.flows.some((f) => f.id === id)) s.flows[id] = !!allow; },
    flow: (id) => (id in s.flows ? s.flows[id] : null),
    checkFlows() {
      if (s.phase !== 'play' || s.part !== 2) return null;
      const right = config.flows.filter((f) => s.flows[f.id] === f.allow).length;
      const points = right * FLOW_RIGHT;
      s.score += points;
      s.flowResult = { right, points };
      s.phase = 'done';
      return { right, points };
    },
    flowResult: () => s.flowResult,

    end() { if (s.phase === 'play') s.phase = 'done'; },
    skip() { if (s.phase !== 'done') s.phase = 'skipped'; },
    isDone: () => s.phase === 'done',
    banked: () => (s.phase === 'skipped' ? 0 : s.score),
    hintsUsed: () => 0,
    snapshot: () => ({ ...s, placed: { ...s.placed }, flagged: [...s.flagged], flows: { ...s.flows } }),
  };
  return run;
}
