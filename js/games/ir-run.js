// Mini-game 4 (finale), Incident response. Ransomware on the gift-list server: six decisions, in the right order.
// Pure. A wrong pick scores 0 for the turn, spreads the infection, and the right action is then taken so the story continues.
export const MAX_POINTS = 500;
const RIGHT = 80, COMPLETE = 20;

export const IR = {
  cards: {
    scope: { text: 'Check the EDR alerts and logs to confirm what is affected', why: 'You can\'t contain what you haven\'t scoped: confirm which hosts are infected first.' },
    isolate: { text: 'Isolate the infected hosts from the network, keeping them powered on', why: 'Cutting the network stops the spread while keeping memory evidence intact.' },
    evidence: { text: 'Capture memory and image the disks, recording the chain of custody', why: 'Evidence must be preserved before anything is changed, and handled so it stays trustworthy.' },
    eradicate: { text: 'Remove the malware and close the way in (RDP open to the internet)', why: 'If the entry point stays open, the attackers simply come back.' },
    recover: { text: 'Restore from the offline backup and check it is clean before going live', why: 'An offline backup is out of the attackers\' reach; verify it before trusting it.' },
    lessons: { text: 'Write the incident report and update the playbook', why: 'Lessons learned turns one bad night into a better defence next time.' },
    pay: { text: 'Pay the ransom so Christmas is not late', why: 'Paying funds the attackers, marks you as a payer, and doesn\'t guarantee you get the data back.' },
    poweroff: { text: 'Power off the gift-list server', why: 'Powering off destroys the evidence in memory, such as encryption keys and attacker connections.' },
    reboot: { text: 'Reboot the affected machines and hope it clears', why: 'Ransomware survives a reboot, and you lose volatile evidence.' },
    emailall: { text: 'Email the ransom note to all staff as a warning', why: 'It spreads panic and possibly the malware; communicate through the incident plan instead.' },
    wipe: { text: 'Wipe the server straight away', why: 'Wiping before imaging destroys the evidence you need to understand the attack.' },
    restoreover: { text: 'Restore the backup over the infected server as it is', why: 'Restoring onto a system that still has the malware and the open entry point gets you reinfected.' },
    deletelogs: { text: 'Delete the logs now that it is over', why: 'Logs are evidence and the basis of the lessons learned; keep them.' },
    restorefirst: { text: 'Restore service first and close Remote Desktop next week', why: 'Bringing systems back while the way in is still open invites the attackers straight back in.' },
    onlinebackup: { text: 'Restore last night\'s online backup straight onto the live server', why: 'Online backups are often encrypted by the same ransomware, and restoring without checking can bring the malware back.' },
    blame: { text: 'Find the elf who left Remote Desktop open and discipline them', why: 'A blame hunt hides what really went wrong. Lessons learned fixes the process and the playbook.' },
  },
  turns: [
    { situation: '23:58. A ransom note has appeared on the gift-list server. EDR is alerting on other hosts too.', phase: 'Detection and analysis', right: 'scope', options: ['pay', 'scope', 'reboot', 'emailall'] },
    { situation: 'EDR confirms three infected hosts: the gift-list server, the file server and the toy database. It is spreading.', phase: 'Containment', right: 'isolate', options: ['poweroff', 'pay', 'isolate', 'reboot'] },
    { situation: 'The spread has stopped. The police and your insurer will want to know exactly what happened.', phase: 'Containment: preserve evidence (digital forensics)', right: 'evidence', options: ['wipe', 'evidence', 'poweroff', 'emailall'] },
    { situation: 'Evidence is safe. Analysis shows the attackers got in through Remote Desktop exposed to the internet.', phase: 'Eradication', right: 'eradicate', options: ['restoreover', 'restorefirst', 'reboot', 'eradicate'] },
    { situation: 'The malware is gone and RDP is closed. Gift lists are still encrypted.', phase: 'Recovery', right: 'recover', options: ['recover', 'onlinebackup', 'emailall', 'restoreover'] },
    { situation: 'Everything is back. It is 04:30 and the last deliveries are due before sunrise.', phase: 'Lessons learned', right: 'lessons', options: ['deletelogs', 'blame', 'reboot', 'lessons'] },
  ],
  hosts: [
    { id: 'gift', label: 'Gift-list server', infected: true },
    { id: 'files', label: 'File server', infected: true },
    { id: 'toydb', label: 'Toy database', infected: true },
    { id: 'elf1', label: 'Elf PC 1' },
    { id: 'elf2', label: 'Elf PC 2' },
    { id: 'dc', label: 'Domain controller' },
    { id: 'elf3', label: 'Elf PC 3' },
    { id: 'backup', label: 'Offline backup', offline: true },
  ],
};

export function createIrRun(config = IR, snapshot = null) {
  const initial = () => Object.fromEntries(config.hosts.map((h) => [h.id, h.infected ? 'infected' : 'ok']));
  const s = snapshot ? { ...snapshot, hosts: { ...snapshot.hosts }, log: [...snapshot.log] }
    : { phase: 'intro', turn: 0, score: 0, hosts: initial(), log: [] };

  const spread = () => {
    const next = config.hosts.find((h) => !h.offline && s.hosts[h.id] === 'ok');
    if (next) s.hosts[next.id] = 'infected';
  };
  // What the right action does to the network map, whether the team picked it or it was taken for them.
  const apply = (action) => {
    const set = (from, to) => { for (const id in s.hosts) if (from.includes(s.hosts[id])) s.hosts[id] = to; };
    if (action === 'isolate') set(['infected'], 'isolated');
    if (action === 'eradicate' || action === 'recover') set(['infected', 'isolated'], 'clean');
  };

  const run = {
    get phase() { return s.phase; },
    start() { if (s.phase === 'intro') s.phase = 'play'; },
    turn: () => s.turn,
    situation: () => config.turns[Math.min(s.turn, config.turns.length - 1)].situation,
    options: () => config.turns[Math.min(s.turn, config.turns.length - 1)].options.map((id) => ({ id, text: config.cards[id].text })),

    choose(i) {
      if (s.phase !== 'play') return null;
      const t = config.turns[s.turn];
      const picked = t.options[i];
      if (!picked) return null;
      const right = picked === t.right;
      if (right) s.score += RIGHT;
      else if (s.turn < config.turns.length - 1) spread();
      apply(t.right);
      s.log.push({ turn: s.turn + 1, picked, right });
      s.turn++;
      if (s.turn >= config.turns.length) { s.score += COMPLETE; s.phase = 'done'; }
      return {
        right, picked, rightId: t.right,
        explanation: config.cards[picked].why, rightText: config.cards[t.right].text, rightWhy: config.cards[t.right].why,
        infected: Object.values(s.hosts).filter((v) => v === 'infected').length,
      };
    },

    hosts: () => config.hosts.map((h) => ({ ...h, state: s.hosts[h.id] })),
    log: () => [...s.log],
    end() { if (s.phase === 'play') s.phase = 'done'; },
    skip() { if (s.phase !== 'done') s.phase = 'skipped'; },
    isDone: () => s.phase === 'done',
    banked: () => (s.phase === 'skipped' ? 0 : s.score),
    hintsUsed: () => 0,
    snapshot: () => ({ ...s, hosts: { ...s.hosts }, log: [...s.log] }),
  };
  return run;
}
