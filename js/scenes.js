// The 16 stops on Santa's route, plus a practice scene for the briefing.
// Every visible item a player might click is marked data-hot="correct" (exactly one) or data-hot="decoy".
// Objective numbers follow CompTIA Security+ SY0-701.

const DOMAINS = {
  1: 'General security concepts',
  2: 'Threats, vulnerabilities and mitigations',
  3: 'Security architecture',
  4: 'Security operations',
  5: 'Security program management and oversight',
};

const C = 'data-hot="correct"';
const D = 'data-hot="decoy"';

// A desktop-style window frame for the on-screen mock-ups.
const win = (title, body, cls = '') =>
  `<div class="sc-win ${cls}"><div class="sc-bar"><i></i><i></i><i></i><span>${title}</span></div><div class="sc-body">${body}</div></div>`;

const scene = (o) => ({ ...o, domainName: DOMAINS[o.domain] });

export const SCENES = [
  scene({
    id: 's01', title: "Santa's inbox", domain: '2', objective: '2.2', topic: 'Phishing (message-based threat vector)',
    prompt: 'This email says it is from North Pole IT. Click the detail that gives the real sender away.',
    art: win('Mail · Inbox', `
      <div class="sc-mail">
        <div class="sc-mail-head">
          <div class="sc-mail-subj" ${D}>Urgent: your sleigh password expires today</div>
          <div class="sc-mail-from" ${C}><b>North Pole IT Service Desk</b> &lt;it-support@northpo1e-helpdesk.xyz&gt;</div>
          <div class="sc-mail-to" ${D}>To: santa@northpole.np</div>
          <div class="sc-mail-date" ${D}>23 Dec, 06:12</div>
        </div>
        <p>Dear user,</p>
        <p>Your sleigh password expires in <b>2 hours</b>. To avoid losing access on Christmas Eve, reply to this email with your current password and we will renew it for you.</p>
        <p>Kind regards,<br>IT Service Desk</p>
      </div>`),
    fix: { question: 'What should Santa do with this email?',
      options: ['Reply with his password so he does not get locked out', 'Forward it to all the elves as a warning', 'Report it as phishing and delete it, without replying', 'Ask the sender to call him first'], answer: 2 },
    why: 'The sender domain is "northpo1e" with a number one, on a .xyz address. Attackers register look-alike domains and add urgency so you act before you check.',
    answerKey: 'Spot the look-alike sender northpo1e-helpdesk.xyz. Fix: report as phishing, never reply with credentials.',
  }),

  scene({
    id: 's02', title: 'Something in the stable', domain: '2', objective: '2.2', topic: 'Removable media and baiting',
    prompt: 'An elf found something in the reindeer stable this morning. Click what could be a trap.',
    art: `<svg class="sc-svg" viewBox="0 0 640 360" role="img" aria-label="Reindeer stable">
      <rect width="640" height="360" fill="#5b3a29"/>
      <rect y="250" width="640" height="110" fill="#8a6237"/>
      <g fill="#6d4630">${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<rect x="${i * 80}" y="0" width="74" height="250"/>`).join('')}</g>
      <g ${D}><rect x="40" y="200" width="170" height="90" rx="10" fill="#e3b85c"/><path d="M40 230h170M40 260h170" stroke="#b98d35" stroke-width="5"/></g>
      <g ${D}><path d="M470 230h90l-12 70h-66z" fill="#7d8a97"/><ellipse cx="515" cy="230" rx="45" ry="10" fill="#c7a45c"/></g>
      <g ${D}><rect x="290" y="60" width="40" height="60" rx="8" fill="#ffd27a"/><rect x="302" y="44" width="16" height="16" fill="#333"/><circle cx="310" cy="90" r="12" fill="#fff6c9"/></g>
      <g ${C}><rect x="300" y="290" width="70" height="26" rx="5" fill="#2a2f3a"/><rect x="370" y="296" width="20" height="14" fill="#c9ced6"/><path d="M335 290 l-20 -38" stroke="#e7e1d4" stroke-width="2"/><g transform="rotate(-8 300 240)"><rect x="250" y="222" width="150" height="34" rx="4" fill="#fffbe9"/><text x="260" y="244" font-size="12" font-family="Arial" fill="#c0262d" font-weight="700">NAUGHTY LIST 2026</text></g></g>
    </svg>`,
    fix: { question: 'What should the elf do with it?',
      options: ["Plug it into Santa's laptop to find out who owns it", 'Hand it to the IT security team without plugging it in', 'Try it in an old spare PC first', 'Keep it as a spare drive'], answer: 1 },
    why: 'Dropping tempting USB sticks is a real attack called baiting. One plug-in can run malware automatically, so unknown media goes to IT unopened.',
    answerKey: 'Spot the labelled USB stick. Fix: give it to IT, never plug it in.',
  }),

  scene({
    id: 's03', title: 'The workshop door', domain: '1', objective: '1.2', topic: 'Physical security (tailgating)',
    prompt: 'Only badge-holders may enter the toy workshop. Click who should not be here.',
    art: `<svg class="sc-svg" viewBox="0 0 640 360" role="img" aria-label="Workshop door">
      <rect width="640" height="360" fill="#2d4a5a"/><rect y="300" width="640" height="60" fill="#e9eef2"/>
      <rect x="230" y="70" width="180" height="232" fill="#7a4b2a"/><rect x="242" y="82" width="156" height="220" fill="#f6d68b"/>
      <g ${D}><rect x="425" y="160" width="34" height="50" rx="5" fill="#222"/><circle cx="442" cy="176" r="6" fill="#4fe0b6"/></g>
      <g ${D}><rect x="470" y="40" width="44" height="22" rx="4" fill="#d9dde2"/><circle cx="480" cy="51" r="6" fill="#333"/><rect x="510" y="46" width="22" height="8" fill="#9aa"/></g>
      <g ${D}><rect x="260" y="20" width="120" height="34" rx="4" fill="#fffbe9"/><text x="275" y="43" font-family="Arial" font-size="16" font-weight="700" fill="#c0262d">STAFF ONLY</text></g>
      <g ${D}><circle cx="300" cy="190" r="20" fill="#f2c9a0"/><path d="M280 180 l20 -45 l20 45z" fill="#2e8b57"/><rect x="282" y="210" width="36" height="70" rx="10" fill="#2e8b57"/><rect x="300" y="222" width="16" height="11" fill="#fff"/><rect x="286" y="280" width="10" height="22" fill="#3b2a1d"/><rect x="304" y="280" width="10" height="22" fill="#3b2a1d"/></g>
      <g ${C}><circle cx="362" cy="180" r="24" fill="#c7d9a1"/><path d="M332 182 q30 -70 60 0 z" fill="#4a5a2a"/><rect x="340" y="204" width="44" height="80" rx="12" fill="#4a5a2a"/><rect x="345" y="284" width="12" height="18" fill="#222"/><rect x="367" y="284" width="12" height="18" fill="#222"/><circle cx="354" cy="182" r="3" fill="#111"/><circle cx="370" cy="182" r="3" fill="#111"/></g>
    </svg>`,
    fix: { question: 'What would stop this from happening?',
      options: ['A bigger "Staff only" sign', 'Prop the door open so the camera sees more', 'Switch the badge reader off during busy hours', 'One person per badge swipe, and staff politely challenge anyone following'], answer: 3 },
    why: 'Tailgating is walking in behind someone who badged in. Badge readers only work if each person swipes and staff challenge anyone without a badge.',
    answerKey: 'Spot the hooded stranger following the elf. Fix: one swipe per person, challenge followers.',
  }),

  scene({
    id: 's04', title: "Elf Pepper's desk", domain: '4', objective: '4.6', topic: 'Identity and access management (passwords and MFA)',
    prompt: "Elf Pepper's desk. Click the security slip.",
    art: `<svg class="sc-svg" viewBox="0 0 640 360" role="img" aria-label="Elf desk">
      <rect width="640" height="360" fill="#d7e3ea"/><rect y="250" width="640" height="110" fill="#9c6b43"/>
      <rect x="200" y="70" width="240" height="160" rx="10" fill="#2b2f36"/><rect x="212" y="82" width="216" height="134" fill="#4e7fa3"/><rect x="300" y="230" width="40" height="25" fill="#2b2f36"/>
      <g ${C}><rect x="410" y="90" width="72" height="62" fill="#ffe66d" transform="rotate(6 446 121)"/><text x="418" y="118" font-family="Comic Sans MS, Chalkboard, cursive" font-size="13" fill="#333" transform="rotate(6 446 121)">pw:</text><text x="418" y="136" font-family="Comic Sans MS, Chalkboard, cursive" font-size="13" fill="#333" transform="rotate(6 446 121)">Jingle26!</text></g>
      <g ${D}><rect x="220" y="275" width="200" height="40" rx="6" fill="#3a3f47"/><path d="M232 288h176M232 302h176" stroke="#5a606a" stroke-width="6" stroke-dasharray="10 4"/></g>
      <g ${D}><rect x="490" y="250" width="46" height="56" rx="6" fill="#c0262d"/><path d="M536 262 q22 10 0 30" stroke="#c0262d" stroke-width="7" fill="none"/><path d="M500 240 q6 -12 0 -20 M520 240 q6 -12 0 -20" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/></g>
      <g ${D}><rect x="70" y="230" width="60" height="40" fill="#a0522d"/><path d="M100 230 q-40 -60 0 -110 q40 50 0 110" fill="#3e8e5a"/></g>
      <g ${D}><rect x="70" y="40" width="90" height="100" fill="#fff"/><rect x="70" y="40" width="90" height="24" fill="#c0262d"/><text x="88" y="114" font-family="Georgia" font-size="40" fill="#333">23</text></g>
    </svg>`,
    fix: { question: "What's the better habit?",
      options: ['Use a password manager and turn on multi-factor authentication', 'Hide the note under the keyboard instead', 'Pick a shorter password that is easier to remember', 'Share one password with the whole team'], answer: 0 },
    why: 'Anyone walking past can read a sticky note. A password manager remembers strong passwords for you, and MFA means a stolen password alone is not enough.',
    answerKey: 'Spot the sticky note with the password. Fix: password manager plus MFA.',
  }),

  scene({
    id: 's05', title: "Santa's office", domain: '5', objective: '5.6', topic: 'Security awareness (clean desk and screen locking)',
    prompt: 'Santa popped out for cookies. Click what he left behind.',
    art: `<svg class="sc-svg" viewBox="0 0 640 360" role="img" aria-label="Santa's office">
      <rect width="640" height="360" fill="#3c2a4d"/><rect y="240" width="640" height="120" fill="#7b4f2c"/>
      <g ${D}><rect x="440" y="40" width="150" height="120" fill="#1b2f4a" stroke="#e8d5a9" stroke-width="8"/><path d="M515 40v120M440 100h150" stroke="#e8d5a9" stroke-width="5"/><circle cx="470" cy="70" r="3" fill="#fff"/><circle cx="560" cy="130" r="2" fill="#fff"/><circle cx="540" cy="62" r="2" fill="#fff"/></g>
      <g ${C}><path d="M200 240 l20 -110 h200 l20 110z" fill="#bfc6cf"/><rect x="226" y="140" width="188" height="92" fill="#f4f7fb"/><rect x="226" y="140" width="188" height="16" fill="#c0262d"/><text x="232" y="152" font-family="Arial" font-size="9" fill="#fff">Naughty-or-Nice admin</text><text x="236" y="176" font-family="Arial" font-size="10" fill="#333">Logged in as: santa</text><rect x="236" y="186" width="80" height="8" fill="#9aa6b2"/><rect x="236" y="200" width="140" height="8" fill="#9aa6b2"/><rect x="236" y="214" width="110" height="8" fill="#9aa6b2"/><rect x="180" y="240" width="280" height="12" rx="4" fill="#9aa3ad"/></g>
      <g ${D}><rect x="60" y="150" width="90" height="120" rx="14" fill="#8b1e24"/><rect x="66" y="270" width="12" height="50" fill="#4a2b14"/><rect x="132" y="270" width="12" height="50" fill="#4a2b14"/><path d="M80 150 q25 -40 50 0z" fill="#c0262d"/><circle cx="140" cy="120" r="9" fill="#fff"/><rect x="74" y="146" width="62" height="10" rx="5" fill="#fff"/></g>
      <g ${D}><ellipse cx="530" cy="250" rx="55" ry="12" fill="#e9eef2"/><circle cx="510" cy="242" r="13" fill="#c98b4a"/><circle cx="540" cy="244" r="13" fill="#c98b4a"/><circle cx="525" cy="234" r="13" fill="#d89a58"/></g>
    </svg>`,
    fix: { question: 'What should Santa do next time?',
      options: ['Turn the screen brightness down', 'Close the lid halfway', 'Lock the screen every time he steps away (Windows key + L)', 'Ask an elf to keep an eye on it'], answer: 2 },
    why: 'An unlocked, logged-in admin session lets anyone act as Santa. Locking the screen takes one second and is a core habit taught in security awareness training.',
    answerKey: 'Spot the unlocked laptop logged in as santa. Fix: lock the screen when away.',
  }),

  scene({
    id: 's06', title: 'Workshop router settings', domain: '2', objective: '2.5', topic: 'Hardening (default credentials)',
    prompt: 'The workshop router admin page. Click the setting an attacker would try first.',
    art: win('192.168.1.1 · Router admin', `
      <table class="sc-table">
        <tr ${D}><th>Device name</th><td>Workshop-Router</td></tr>
        <tr ${D}><th>Firmware</th><td>4.2.1 (up to date)</td></tr>
        <tr ${C}><th>Admin login</th><td>admin / admin <em>(factory default)</em></td></tr>
        <tr ${D}><th>Firewall</th><td>On</td></tr>
        <tr ${D}><th>Time zone</th><td>North Pole (UTC+0)</td></tr>
      </table>`),
    fix: { question: 'How do you fix it?',
      options: ['Rename the router to something boring', 'Change it to a long, unique admin password', 'Hide the router behind the tree', 'Turn the firewall off and on again'], answer: 1 },
    why: 'Default logins like admin/admin are published in manuals and tried automatically by attackers. Changing default credentials is one of the first hardening steps.',
    answerKey: 'Spot admin/admin factory default. Fix: set a strong unique admin password.',
  }),

  scene({
    id: 's07', title: 'Workshop Wi-Fi', domain: '4', objective: '4.1', topic: 'Wireless security (WPA3)',
    prompt: "The workshop Wi-Fi settings. Click the setting that's dangerously out of date.",
    art: win('192.168.1.1 · Wireless', `
      <table class="sc-table">
        <tr ${D}><th>Network name</th><td>Workshop-Elves</td></tr>
        <tr ${D}><th>Band</th><td>5 GHz</td></tr>
        <tr ${D}><th>Channel</th><td>Auto</td></tr>
        <tr ${C}><th>Security</th><td>WEP (64-bit)</td></tr>
        <tr ${D}><th>Guest network</th><td>Off</td></tr>
      </table>`),
    fix: { question: 'What should it be set to?',
      options: ['Hide the network name instead', 'A longer WEP key', 'Channel 11', 'WPA3 (or WPA2 for older devices)'], answer: 3 },
    why: 'WEP was broken years ago and can be cracked in minutes with free tools. WPA3 is the current standard for Wi-Fi encryption.',
    answerKey: 'Spot Security: WEP. Fix: switch to WPA3.',
  }),

  scene({
    id: 's08', title: 'Network traffic', domain: '4', objective: '4.5', topic: 'Secure protocols (Telnet vs SSH)',
    prompt: "A capture of the workshop's network traffic. Click the packet that should worry you.",
    art: win('Packet capture · eth0', `
      <table class="sc-table sc-mono">
        <tr><th>#</th><th>Protocol</th><th>Info</th></tr>
        <tr ${D}><td>41</td><td>DNS</td><td>Query A toyfactory.np</td></tr>
        <tr ${D}><td>42</td><td>TLS</td><td>Client Hello (SNI=mail.northpole.np)</td></tr>
        <tr ${C}><td>43</td><td>TELNET</td><td>Data: PASS Sn0wfl4ke!</td></tr>
        <tr ${D}><td>44</td><td>NTP</td><td>Time sync request</td></tr>
        <tr ${D}><td>45</td><td>ARP</td><td>Who has 10.0.0.1? Tell 10.0.0.23</td></tr>
      </table>`),
    fix: { question: 'How do you fix it?',
      options: ['Replace Telnet with SSH', 'Use a stronger Telnet password', 'Move Telnet to a different port', 'Only use Telnet at night'], answer: 0 },
    why: 'Telnet sends everything, passwords included, as readable text. SSH does the same job but encrypts the whole session.',
    answerKey: 'Spot the TELNET packet with PASS Sn0wfl4ke!. Fix: use SSH.',
  }),

  scene({
    id: 's09', title: 'Login log', domain: '2', objective: '2.4', topic: 'Indicators of malicious activity (brute force)',
    prompt: 'The sleigh server login log. Click the line that shows someone guessing passwords.',
    art: win('auth.log', `
      <div class="sc-log sc-mono">
        <div ${D}>06:00:01 cron: daily toy-inventory job started</div>
        <div ${D}>06:02:17 Accepted publickey for elfops from 10.0.0.12</div>
        <div ${C}>06:03:00 Failed password for santa from 203.0.113.66 <b>(repeated 312 times in 4 min)</b></div>
        <div ${D}>06:09:45 session opened for user pepper</div>
        <div ${D}>06:10:02 Disk check: 41% used</div>
      </div>`),
    fix: { question: 'What is the best response?',
      options: ['Rotate the log file so it does not fill up', 'Restart the server', 'Turn on account lockout and MFA, and block 203.0.113.66', 'Nothing, the password held'], answer: 2 },
    why: 'Hundreds of failures from one address in minutes is a brute-force attack. Lockout and MFA stop guessing from working, and blocking the IP cuts the attacker off.',
    answerKey: 'Spot 312 failed logins from 203.0.113.66. Fix: lockout + MFA + block IP.',
  }),

  scene({
    id: 's10', title: 'Password database', domain: '1', objective: '1.4', topic: 'Cryptography (hashing and salting)',
    prompt: "How the workshop stores passwords. Click the account that's easy to crack.",
    art: win('users.db', `
      <table class="sc-table sc-mono">
        <tr><th>User</th><th>Algorithm</th><th>Salt</th><th>Hash</th></tr>
        <tr ${D}><td>pepper</td><td>bcrypt</td><td>yes</td><td>$2b$12$Qe9…</td></tr>
        <tr ${C}><td>santa</td><td>MD5</td><td>none</td><td>3d4fe7a00bc6fb52…</td></tr>
        <tr ${D}><td>jingle</td><td>Argon2id</td><td>yes</td><td>$argon2id$v=19…</td></tr>
        <tr ${D}><td>sprocket</td><td>bcrypt</td><td>yes</td><td>$2b$12$L1x…</td></tr>
      </table>`),
    fix: { question: "How should Santa's password be stored?",
      options: ['Run MD5 on it twice', 'With a slow, salted hash like bcrypt or Argon2', 'Base64-encode it', 'Store it in a hidden column'], answer: 1 },
    why: 'Unsalted MD5 is fast to compute, so common passwords are looked up instantly in online tables (this one is "christmas"). Slow, salted hashes make every guess expensive.',
    answerKey: 'Spot santa: MD5, no salt. Fix: bcrypt/Argon2 with salt.',
  }),

  scene({
    id: 's11', title: 'The "secret" message', domain: '1', objective: '1.4', topic: 'Cryptography (encoding is not encryption)',
    prompt: "Is this message really protected? Click the part that isn't.",
    art: win('Elf Chat', `
      <div class="sc-chat">
        <div class="sc-chat-name" ${D}>Sprocket (Sleigh Ops)</div>
        <div class="sc-bubble">Sending the launch code, it's encrypted so don't worry!</div>
        <div class="sc-bubble sc-mono" ${C}>TGF1bmNoIGNvZGU6IFJVRE9MUEgtMjQxMg==</div>
        <div class="sc-chat-meta"><span ${D}>06:41</span> <span ${D}>Read by 37 elves</span></div>
      </div>`),
    fix: { question: 'How should the code be sent?',
      options: ['With real encryption, for example an end-to-end encrypted app. Base64 is just encoding', 'Base64-encode it twice', 'Split it across two messages', 'Send it as a screenshot instead'], answer: 0 },
    why: 'That text is Base64, which anyone can decode in seconds: it reads "Launch code: RUDOLPH-2412". Encoding changes the format, but only encryption with a key keeps it secret.',
    answerKey: 'Spot the Base64 string. Fix: use real encryption (e.g. AES/E2EE).',
  }),

  scene({
    id: 's12', title: 'Naughty-or-Nice search', domain: '2', objective: '2.3', topic: 'Web vulnerabilities (SQL injection)',
    prompt: 'Someone made the search show every hidden record. Click what they did.',
    art: win('nice-list.northpole.np/search', `
      <div class="sc-web">
        <div class="sc-web-logo" ${D}>Naughty-or-Nice Lookup</div>
        <div class="sc-search"><span class="sc-input sc-mono" ${C}>' OR 1=1 --</span><span class="sc-btn" ${D}>Search</span></div>
        <table class="sc-table">
          <tr><th>Name</th><th>Status</th></tr>
          <tr ${D}><td>Amira K.</td><td>Nice</td></tr>
          <tr ${D}><td>Tom B.</td><td>Naughty (hidden)</td></tr>
        </table>
        <div class="sc-foot">Showing 4,812 of 4,812 records</div>
      </div>`),
    fix: { question: 'How should the developers fix it?',
      options: ['Block the letter O in searches', 'Add a CAPTCHA to the search box', 'Hide the search box on mobile', 'Use parameterised queries and check input on the server'], answer: 3 },
    why: "The quote breaks out of the database query and OR 1=1 makes every row match. Parameterised queries treat input as data, never as part of the query.",
    answerKey: "Spot the search input ' OR 1=1 --. Fix: parameterised queries / server-side validation.",
  }),

  scene({
    id: 's13', title: 'Workshop website source', domain: '2', objective: '2.3', topic: 'Application vulnerabilities (secrets in client code)',
    prompt: "The workshop website's source code, which any visitor can open. Click what shouldn't be there.",
    art: win('view-source:workshop.northpole.np', `
      <div class="sc-code sc-mono">
        <div ${D}>&lt;!DOCTYPE html&gt;</div>
        <div ${D}>&lt;title&gt;Toy Workshop&lt;/title&gt;</div>
        <div ${D}>&lt;link rel="stylesheet" href="/css/main.css"&gt;</div>
        <div ${C} class="sc-cmt">&lt;!-- TODO remove: admin login tinsel / tinsel123 --&gt;</div>
        <div ${D}>&lt;script src="/js/app.js"&gt;&lt;/script&gt;</div>
        <div ${D}>&lt;img src="/img/logo.png" alt="Workshop logo"&gt;</div>
      </div>`),
    fix: { question: 'What should the developers do?',
      options: ['Minify the HTML so it is harder to read', 'Remove the comment and change that password straight away', 'Disable right-click on the site', 'Move the comment to the bottom of the page'], answer: 1 },
    why: "Everything sent to the browser is public, comments included. Secrets never belong in client-side code, and a leaked password must be changed, not just hidden.",
    answerKey: 'Spot the HTML comment with tinsel/tinsel123. Fix: remove it and rotate the password.',
  }),

  scene({
    id: 's14', title: 'Toy order form', domain: '4', objective: '4.1', topic: 'Application security (server-side validation)',
    prompt: "An elf's toy order went through with Santa-level approval. Click what they tampered with.",
    art: win('DevTools · Elements', `
      <div class="sc-code sc-mono">
        <div ${D}>&lt;form action="/order" method="post"&gt;</div>
        <div ${D}>&nbsp;&nbsp;&lt;input name="toy" value="Rocking horse"&gt;</div>
        <div ${D}>&nbsp;&nbsp;&lt;input name="qty" value="2"&gt;</div>
        <div ${C} class="sc-edit">&nbsp;&nbsp;&lt;input type="hidden" name="role" value="santa"&gt;</div>
        <div ${D}>&nbsp;&nbsp;&lt;button&gt;Order&lt;/button&gt;</div>
        <div>&lt;/form&gt;</div>
      </div>`),
    fix: { question: 'How should the workshop fix it?',
      options: ['Make the hidden field read-only', 'Rename the field to something less obvious', "Check the user's role on the server; never trust values sent by the browser", 'Add JavaScript that blocks editing'], answer: 2 },
    why: "Hidden fields are only hidden from view: anyone can edit them in DevTools. The server must decide who the user is and what they're allowed to do.",
    answerKey: 'Spot the hidden role field set to santa. Fix: server-side authorization.',
  }),

  scene({
    id: 's15', title: 'Sleigh server scan', domain: '4', objective: '4.3', topic: 'Vulnerability management (patching)',
    prompt: 'A port scan of the sleigh server. Click the service that is the weak spot.',
    art: win('Terminal · scan sleigh.northpole.np', `
      <div class="sc-log sc-mono">
        <div>PORT     STATE  SERVICE  VERSION</div>
        <div ${C}>21/tcp   open   ftp      vsftpd 2.3.4</div>
        <div ${D}>22/tcp   open   ssh      OpenSSH 9.6</div>
        <div ${D}>80/tcp   open   http     nginx 1.25</div>
        <div ${D}>443/tcp  open   https    nginx 1.25</div>
      </div>`),
    fix: { question: 'What should the sleigh team do?',
      options: ['Update vsftpd, and turn FTP off if nobody needs it', 'Hide the version number in the banner', 'Move FTP to port 2121', 'Restart the server every week'], answer: 0 },
    why: 'vsftpd 2.3.4 shipped with a famous backdoor (CVE-2011-2523) that gives anyone a shell. Patch known-vulnerable software and close services you do not use.',
    answerKey: 'Spot 21/tcp vsftpd 2.3.4. Fix: patch/update and close unused ports.',
  }),

  scene({
    id: 's16', title: 'Gift-list server', domain: '3', objective: '3.4', topic: 'Resilience and recovery (backups)',
    prompt: 'The gift-list server has been hit. Click the sign of what attacked it.',
    art: `<div class="sc-desk">
      <div class="sc-desk-banner" ${D}>Merry Christmas from IT</div>
      <div class="sc-icons"><span ${D}><em>🗑️</em>Bin</span><span ${D}><em>🖨️</em>Printer</span></div>
      <div class="sc-ransom" ${C}><b>YOUR GIFT LISTS ARE ENCRYPTED</b><br>Pay 50 BTC within 24 hours or Christmas is cancelled.<br><span class="sc-mono">Wallet: 1KrAmPuS…</span></div>
      <div class="sc-clock" ${D}>23:58</div>
    </div>`,
    fix: { question: 'What is the right response?',
      options: ['Pay quickly so the presents are not late', 'Disconnect the server, then restore from an offline backup', 'Restart and hope it goes away', 'Rename the files back'], answer: 1 },
    why: 'This is ransomware. Paying funds the attackers and does not guarantee your data back; isolating the machine and restoring from a backup they could not reach does.',
    answerKey: 'Spot the ransom note. Fix: isolate the host and restore from an offline backup.',
  }),
];

export const PRACTICE = scene({
  id: 'practice', title: 'Practice: a pop-up', domain: '2', objective: '2.2', topic: 'Malicious downloads',
  prompt: 'This pop-up appeared while Santa was checking the weather. Click the dangerous part.',
  art: win('weather.northpole.np', `
    <div class="sc-popup">
      <div class="sc-popup-head" ${D}>Congratulations, Santa!</div>
      <div class="sc-popup-deer" ${D}>🦌⚡</div>
      <p>Your reindeer qualify for a <b>FREE turbo upgrade</b>. Offer ends in <span ${D}>00:59</span>.</p>
      <div class="sc-btn sc-btn-big" ${C}>Download reindeer-turbo.exe</div>
    </div>`),
  fix: { question: 'What should Santa do?',
    options: ['Download it but scan it afterwards', 'Close the pop-up and do not download anything', 'Download it on an elf’s computer instead', 'Share it with the other reindeer'], answer: 1 },
  why: 'Too-good-to-be-true offers with a countdown are a classic way to get you to run malware. Close it and carry on.',
  answerKey: 'Spot the .exe download button. Fix: close it, download nothing.',
});
