// Leg 2: Over the cities. Two problems per stop; the prompt names the kind of thing only; analysis panels appear.
import { stop, win, hot, D } from './art.js';

// ---------- s08: a 200-line auth.log, generated deterministically so every team sees the same log ----------
function authLog() {
  let seed = 2412;
  const rnd = (n) => { seed = (seed * 16807) % 2147483647; return seed % n; };
  const pad = (n) => String(n).padStart(2, '0');
  const noise = [
    () => `CRON[${3000 + rnd(900)}]: (root) CMD (/usr/local/bin/toy-inventory --sync)`,
    () => `sshd[${1200 + rnd(800)}]: Accepted publickey for elfops from 10.0.0.12 port ${40000 + rnd(9000)} ssh2`,
    () => `sshd[${1200 + rnd(800)}]: Failed password for invalid user admin from 198.51.100.${10 + rnd(80)} port ${30000 + rnd(9000)} ssh2`,
    () => `systemd[1]: Started Session ${100 + rnd(400)} of user elfops.`,
    () => `sudo: elfops : TTY=pts/1 ; PWD=/srv/toys ; USER=root ; COMMAND=/usr/bin/systemctl restart toyqueue`,
    () => `sshd[${1200 + rnd(800)}]: Disconnected from user elfops 10.0.0.12 port ${40000 + rnd(9000)}`,
    () => `kernel: [UFW BLOCK] IN=eth0 SRC=192.0.2.${rnd(250)} DST=10.0.2.20 PROTO=TCP DPT=${[23, 3389, 445][rnd(3)]}`,
    () => `systemd-logind[512]: New session ${100 + rnd(400)} of user holly.`,
  ];
  const lines = [];
  let t = 6 * 3600;
  const stamp = () => `Dec 23 ${pad(Math.floor(t / 3600))}:${pad(Math.floor(t / 60) % 60)}:${pad(t % 60)} sleigh`;
  for (let i = 0; i < 200; i++) {
    t += 3 + rnd(9);
    let text, id = 'decoy';
    if (i >= 120 && i < 158) text = `sshd[${1300 + i}]: Failed password for jingle from 203.0.113.66 port ${50000 + i} ssh2`;
    else if (i === 158) { text = 'sshd[1459]: Accepted password for jingle from 203.0.113.66 port 51122 ssh2'; id = 'login'; }
    else if (i === 163) { text = 'sudo: jingle : TTY=pts/0 ; PWD=/home/jingle ; USER=root ; COMMAND=/bin/bash'; id = 'sudo'; }
    else text = noise[rnd(noise.length)]();
    lines.push(`<div class="sc-line" data-line ${hot(id)} data-key="L${i + 1}"><span class="ln">${i + 1}</span>${stamp()} ${text}</div>`);
  }
  return lines.join('');
}

export const LEG2 = [
  stop({
    id: 's06', leg: 2, title: 'Workshop router, full settings', domain: '2', objective: '2.5', topic: 'Hardening (default credentials, remote admin, Wi-Fi encryption)',
    prompt: 'All the workshop router settings on one page. Find the 2 problems (settings that belong together count as one).',
    problems: [{ id: 'creds' }, { id: 'wep' }],
    hints: ['One problem is about who can log in to the router, and from where.', 'The other is about how the Wi-Fi traffic is protected.'],
    art: win('192.168.1.1 · Router admin · All settings', `
      <table class="sc-table">
        <tr ${D}><th>Device name</th><td>Workshop-Router</td></tr>
        <tr ${D}><th>Firmware</th><td>4.2.1 (latest)</td></tr>
        <tr ${hot('creds')}><th>Admin login</th><td>admin / admin <em>(factory default)</em></td></tr>
        <tr ${hot('creds')}><th>Remote admin (from internet)</th><td>On, port 8080</td></tr>
        <tr ${D}><th>Firewall</th><td>On</td></tr>
        <tr ${D}><th>UPnP</th><td>Off</td></tr>
        <tr ${hot('wep')}><th>Wi-Fi security</th><td>WEP (64-bit)</td></tr>
        <tr ${D}><th>DNS servers</th><td>10.0.1.53, 9.9.9.9</td></tr>
      </table>`),
    fix: { question: 'Which plan fixes this router?',
      options: ["Keep admin/admin, but turn off remote admin and hide the Wi-Fi network name (SSID)", "Set a strong unique admin password, turn off remote admin, and switch Wi-Fi to WPA3", "Switch Wi-Fi to WPA3 and move remote admin from port 8080 to a random high port", "Turn on MAC address filtering and change the Wi-Fi password, keeping WEP for old devices"], answer: 1 },
    why: 'Default logins are published online and remote admin puts that login page on the internet; WEP can be cracked in minutes. Hardening means changing defaults, turning off what you do not need, and using current encryption.',
    answerKey: 'Problems: admin/admin with remote admin on; WEP. Fix: strong password + remote admin off + WPA3.',
  }),

  stop({
    id: 's07', leg: 2, title: 'Raw email headers', domain: '4', objective: '4.5', topic: 'Email security (SPF, DKIM, DMARC)',
    prompt: 'A second "IT" email reached Santa, and this one even shows From: it@northpole.np. Find the 2 things in its raw headers that prove it did not come from North Pole IT (lines that show the same thing count as one).',
    problems: [{ id: 'envelope' }, { id: 'dmarc' }],
    hints: ['Compare the domain in From: with the domain the mail actually came from (Return-Path, Received, Message-ID).', 'Read Authentication-Results carefully. SPF passing for the attacker\'s own domain proves nothing. Which check compares against the From: domain?'],
    art: win('Show original · message headers', `
      <div class="sc-code sc-mono sc-headers">
        <div ${hot('envelope')}>Return-Path: &lt;bounce@northpo1e-helpdesk.xyz&gt;</div>
        <div ${hot('envelope')}>Received: from mail.northpo1e-helpdesk.xyz (203.0.113.77) by mx.northpole.np; Wed, 23 Dec 2026 06:12:03</div>
        <div ${hot('envelope')}>Received: from localhost (127.0.0.1) by mail.northpo1e-helpdesk.xyz; Wed, 23 Dec 2026 06:12:01</div>
        <div ${hot('dmarc')}>Authentication-Results: mx.northpole.np; spf=pass smtp.mailfrom=northpo1e-helpdesk.xyz; dkim=none; dmarc=fail (p=none) header.from=northpole.np</div>
        <div ${hot('envelope')}>From: "North Pole IT" &lt;it@northpole.np&gt;</div>
        <div ${D}>To: santa@northpole.np</div>
        <div>Subject: Action needed: confirm your sleigh account today</div>
        <div ${D}>Date: Wed, 23 Dec 2026 06:12:00 +0000</div>
        <div ${hot('envelope')}>Message-ID: &lt;8812.a1f0@mail.northpo1e-helpdesk.xyz&gt;</div>
        <div ${D}>MIME-Version: 1.0</div>
      </div>`),
    fix: { question: 'What change would have stopped this at the mail gateway?',
      options: ['Add an SPF record for northpo1e-helpdesk.xyz', 'Ask staff to reply to emails to check they are real', 'Block .xyz addresses by hand whenever one arrives', 'Set the DMARC policy for northpole.np to p=reject'], answer: 3 },
    why: 'The visible From: says northpole.np but the envelope came from a look-alike domain. SPF passed only for the attacker\'s own domain. DMARC checks that against From: and failed, but p=none only monitors. With p=reject the gateway refuses it.',
    answerKey: 'Problems: From northpole.np but sent via northpo1e-helpdesk.xyz (Return-Path/Received/Message-ID); dmarc=fail with p=none. Fix: DMARC p=reject.',
  }),

  stop({
    id: 's08', leg: 2, title: 'Log hunt', domain: '4', objective: '4.9', topic: 'Investigating with log data (brute force that worked)',
    prompt: 'The attacker got into the sleigh server. Find the line where they got in, and the line showing what they did next.',
    problems: [{ id: 'login' }, { id: 'sudo' }],
    revealAfter: 6, panels: ['filter'],
    hints: ['Filter for the attacker\'s IP address. Failed logins show the attempt; look for the moment it worked.', 'Once in, attackers try to become root. Filter for sudo and look for an unusual user and command.'],
    art: win('/var/log/auth.log (200 lines)', `<div class="sc-log sc-mono sc-scroll">${authLog()}</div>`),
    fix: { question: 'What is the best next step?',
      options: ["Delete auth.log so the attacker cannot read what was recorded about them", "Restart the SSH service so the attacker's session drops, then carry on as normal", "Disable jingle's account, block 203.0.113.66, and check what was run as root", "Reset elfops's password and block the 198.51.100.x addresses that tried admin"], answer: 2 },
    why: 'Dozens of failures from one IP followed by a success means a guessed password. The sudo to /bin/bash straight after shows a root shell. Contain the account and source, then investigate what root did.',
    answerKey: 'Line 159: Accepted password for jingle from 203.0.113.66; line 164: sudo jingle COMMAND=/bin/bash. Fix: disable account, block IP, investigate.',
  }),

  stop({
    id: 's09', leg: 2, title: 'Packet capture', domain: '4', objective: '4.5', topic: 'Secure protocols (cleartext credentials)',
    prompt: 'A capture of workshop traffic. Find the 2 packets that leak a password. The decoder below may help.',
    problems: [{ id: 'telnet' }, { id: 'http', gate: { question: 'Packet 105 (HTTP) carries a Basic authorisation header. What is Santa\'s password in it?', options: ['Sn0wfl4ke!', 'christmas', 'c2FudGE6', 'santa'], answer: 1 } }],
    panels: ['decoder'],
    hints: ['Which protocols in the list send everything as readable text?', 'The HTTP Authorization header is only encoded, not encrypted. Paste the part after "Basic" into the decoder.'],
    art: win('Packet capture · eth0', `
      <table class="sc-table sc-mono">
        <tr><th>#</th><th>Proto</th><th>Info</th></tr>
        <tr ${D}><td>101</td><td>DNS</td><td>Query A toyfactory.np</td></tr>
        <tr ${D}><td>102</td><td>TLS</td><td>Client Hello (SNI=mail.northpole.np)</td></tr>
        <tr ${hot('telnet')}><td>103</td><td>TELNET</td><td>Data: Password: Sn0wfl4ke!</td></tr>
        <tr ${D}><td>104</td><td>NTP</td><td>Time sync request</td></tr>
        <tr ${hot('http')}><td>105</td><td>HTTP</td><td>GET /admin, Authorization: Basic c2FudGE6Y2hyaXN0bWFz</td></tr>
        <tr ${D}><td>106</td><td>ARP</td><td>Who has 10.0.0.1? Tell 10.0.0.23</td></tr>
        <tr ${D}><td>107</td><td>SSH</td><td>Encrypted packet (len=96)</td></tr>
      </table>`),
    fix: { question: 'How do you fix it?',
      options: ["Replace Telnet with SSH and HTTP with HTTPS, so every session is encrypted", "Keep Telnet and HTTP, but make both passwords at least 16 characters long", "Base64-encode the HTTP password a second time before it is sent", "Move Telnet to port 2323 and the admin page to port 8080"], answer: 0 },
    why: 'Telnet and HTTP send everything as readable text. Basic auth is only Base64, which anyone can decode (santa:christmas). Encrypted protocols such as SSH and HTTPS protect the whole session.',
    answerKey: 'Packets 103 (TELNET Password: Sn0wfl4ke!) and 105 (HTTP Basic, decodes to santa:christmas). Fix: SSH + HTTPS.',
  }),

  stop({
    id: 's10', leg: 2, title: 'Password database', domain: '1', objective: '1.4', topic: 'Cryptography (hashing and salting)',
    prompt: 'How the workshop stores passwords. Find the 2 problems (rows that show the same problem count as one).',
    problems: [{ id: 'md5' }, { id: 'same' }],
    hints: ['Which algorithms here are fast and unsalted?', 'Compare the hash values themselves, not just the algorithm names.'],
    art: win('users.db', `
      <table class="sc-table sc-mono sc-small">
        <tr><th>User</th><th>Algorithm</th><th>Salt</th><th>Hash</th></tr>
        <tr ${hot('md5')}><td>santa</td><td>MD5</td><td>none</td><td>3d4fe7a00bc6fb52a91685d038733d6f</td></tr>
        <tr ${hot('same')}><td>tinsel</td><td>SHA-1</td><td>none</td><td>5baa61e4c9b93f3f0682250b6cf8331b7ee68fd8</td></tr>
        <tr ${D}><td>jingle</td><td>bcrypt</td><td>yes</td><td>$2b$12$Qe9xV1…</td></tr>
        <tr ${hot('same')}><td>sprocket</td><td>SHA-1</td><td>none</td><td>5baa61e4c9b93f3f0682250b6cf8331b7ee68fd8</td></tr>
        <tr ${D}><td>holly</td><td>Argon2id</td><td>yes</td><td>$argon2id$v=19$m=65536…</td></tr>
      </table>`),
    fix: { question: 'What should the workshop do?',
      options: ["Hide the hash column from admins and encrypt the users.db file with AES", "Switch santa from MD5 to unsalted SHA-256, and leave tinsel and sprocket on SHA-1", "Add one shared, fixed salt to every password but keep MD5 and SHA-1 for speed", "Rehash with a salted slow algorithm (bcrypt or Argon2) and force resets for santa, tinsel and sprocket"], answer: 3 },
    why: 'Unsalted fast hashes are cracked instantly from lookup tables (santa\'s is "christmas"), and identical unsalted hashes reveal a shared password. A unique salt and a slow algorithm make every guess expensive.',
    answerKey: 'Problems: santa MD5 unsalted; tinsel and sprocket identical unsalted SHA-1 hashes. Fix: bcrypt/Argon2 with salt + resets.',
  }),
];
