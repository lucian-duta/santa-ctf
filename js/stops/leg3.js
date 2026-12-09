// Leg 3: The last chimneys. Three problems or a multi-step task, no hint about where to look, heavier analysis.
import { stop, win, hot, D } from './art.js';

// ---------- s11: a 40-line web access log, generated deterministically ----------
function accessLog() {
  let seed = 1225;
  const rnd = (n) => { seed = (seed * 16807) % 2147483647; return seed % n; };
  const pages = ['/', '/toys', '/toys/rocking-horse', '/toys/robot-kit', '/toys/teddy', '/basket', '/css/site.css', '/img/sleigh.png', '/search?q=teddy', '/search?q=lego%20train', '/robots.txt', '/favicon.ico'];
  const ips = ['10.0.0.23', '192.0.2.14', '198.51.100.40', '203.0.113.9', '192.0.2.77'];
  const lines = [];
  for (let i = 0; i < 40; i++) {
    const t = `23/Dec/2026:22:${String(10 + Math.floor(i / 3)).padStart(2, '0')}:${String((i % 3) * 19 + 2).padStart(2, '0')}`;   // three requests a minute, in order
    let text, id = 'decoy';
    if (i === 17) { text = `203.0.113.66 - - [${t}] "GET /search?q=1%27%20UNION%20SELECT%20username,password%20FROM%20users-- HTTP/1.1" 500 1893`; id = 'union'; }
    else if (i === 29) { text = `203.0.113.66 - - [${t}] "GET /login?user=admin%27%20OR%20%271%27=%271&amp;pass=x HTTP/1.1" 302 0`; id = 'login'; }
    else if (i === 8) text = `192.0.2.200 - - [${t}] "GET /wp-login.php HTTP/1.1" 404 512`;
    else {
      const p = pages[rnd(pages.length)];
      text = `${ips[rnd(ips.length)]} - - [${t}] "GET ${p} HTTP/1.1" ${p === '/favicon.ico' ? 404 : 200} ${200 + rnd(9000)}`;
    }
    lines.push(`<div class="sc-line" data-line ${hot(id)} data-key="A${i + 1}"><span class="ln">${i + 1}</span>${text}</div>`);
  }
  return lines.join('');
}

const PUBLISHED = '3fffeb356c570af7e8ffe05eedfbb750e4d96f200d985f041ca12cd4b094b2f5';
const DOWNLOADED = PUBLISHED.slice(0, 39) + '1c' + PUBLISHED.slice(41);

export const LEG3 = [
  stop({
    id: 's11', leg: 3, title: 'Toy-shop web server', domain: '2', objective: '2.3', topic: 'Web vulnerabilities (SQL injection and information disclosure)',
    prompt: 'The toy-shop web server. Find the 2 SQL injection attempts in the access log, and what the site leaks when one of them fails.',
    problems: [{ id: 'union' }, { id: 'login' }, { id: 'stack' }],
    revealAfter: 6, panels: ['filter'],
    hints: ['In URLs, %27 is a quote and %20 is a space. Try filtering for %27.', 'Read the error page as an attacker would: what does it tell you about the system behind the site?'],
    art: `${win('access.log (last 40 requests)', `<div class="sc-log sc-mono sc-scroll sc-scroll-short">${accessLog()}</div>`)}
      ${win('toyshop.northpole.np/search?q=1\'...', `
        <div class="sc-errpage">
          <h4 ${D}>500 Internal Server Error</h4>
          <pre class="sc-mono" ${hot('stack')}>SQLSyntaxErrorException: You have an error in your SQL syntax; check the manual that corresponds to your MySQL server version for the right syntax to use near '--%'' at line 1
  at db.query (/srv/toyshop/lib/db.js:88)  MySQL 5.5.62-0ubuntu0.14.04.1
  query: SELECT * FROM toys WHERE name LIKE '%1' UNION SELECT username,password FROM users--%'</pre>
          <a ${D}>Back to the toy shop</a>
        </div>`, 'sc-win-gap')}`,
    fix: { question: 'How should the developers fix it?',
      options: ["Escape quotes in the search box with JavaScript in the browser, and show a friendly error page", "Block any URL containing SELECT, UNION or OR, and keep the detailed errors for debugging", "Use parameterised queries, and show a generic error page while logging the details on the server", "Turn off detailed errors and rely on a strong admin password to stop the login trick"], answer: 2 },
    why: 'A quote that breaks the query, a UNION SELECT for the users table and a classic OR \'1\'=\'1 login bypass are SQL injection; the 302 redirect suggests the bypass logged them in. The error page then hands over the query, file paths and the exact database version. Parameterised queries fix the cause; generic errors stop the leak.',
    answerKey: 'Line 18: UNION SELECT; line 30: OR \'1\'=\'1 login; the error page leaks the query and MySQL version. Fix: parameterised queries + generic errors.',
  }),

  stop({
    id: 's12', leg: 3, title: 'Sleigh portal certificate', domain: '1', objective: '1.4', topic: 'PKI (certificate validity, naming and strength)',
    prompt: 'The certificate for https://sleigh-portal.northpole.np, checked on 23 December 2026. Find the 3 problems (fields that belong together count as one).',
    problems: [{ id: 'name' }, { id: 'expired' }, { id: 'weak' }],
    hints: ['Compare every name in the certificate with the address you are visiting, letter by letter.', 'Check the dates against today, then how the certificate is signed and how big its key is.'],
    art: win('Certificate viewer · sleigh-portal.northpole.np', `
      <table class="sc-table sc-small">
        <tr ${hot('name')}><th>Subject (CN)</th><td class="sc-mono">*.northpo1e.np</td></tr>
        <tr ${hot('name')}><th>Subject Alt. Names</th><td class="sc-mono">DNS:*.northpo1e.np</td></tr>
        <tr ${D}><th>Issuer</th><td>North Pole Internal CA</td></tr>
        <tr ${D}><th>Serial number</th><td class="sc-mono">4F:0A:91:C2:7E:13</td></tr>
        <tr ${D}><th>Valid from</th><td>2024-12-01</td></tr>
        <tr ${hot('expired')}><th>Valid to</th><td>2025-12-01</td></tr>
        <tr ${hot('weak')}><th>Signature algorithm</th><td class="sc-mono">sha1WithRSAEncryption</td></tr>
        <tr ${hot('weak')}><th>Public key</th><td class="sc-mono">RSA 1024 bit</td></tr>
        <tr ${D}><th>Key usage</th><td>Digital Signature, Key Encipherment</td></tr>
        <tr ${D}><th>Extended key usage</th><td>TLS Web Server Authentication</td></tr>
      </table>`),
    fix: { question: 'What should the sleigh team do?',
      options: ["Reissue it from the internal CA for sleigh-portal.northpole.np, signed with SHA-256 and a 2048-bit or larger key", "Add this certificate to every browser's trusted list so the warning goes away, and renew it next year", "Edit the Valid to date of the existing certificate to 2027 and upload it to the portal again", "Replace it with a self-signed certificate for *.northpole.np using SHA-1 and a 4096-bit RSA key"], answer: 0 },
    why: 'The name does not match the site (northpo1e, not northpole), it expired a year ago, and SHA-1 with a 1024-bit RSA key is too weak to trust. Browsers will warn, and users who learn to click through warnings are easy to attack. A certificate for a look-alike name can also mean someone is intercepting the connection.',
    answerKey: 'Problems: name *.northpo1e.np; expired 2025-12-01; sha1 + RSA 1024. Fix: reissue from internal CA, correct name, SHA-256, 2048+ bit.',
  }),

  stop({
    id: 's13', leg: 3, title: 'Sleigh server permissions', domain: '2', objective: '2.5', topic: 'Least privilege (privilege escalation paths)',
    prompt: 'A sleigh server\'s sudo rules and file permissions. Find the 3 ways a normal user could become root.',
    problems: [{ id: 'vim' }, { id: 'suid' }, { id: 'cron' }],
    hints: ['Which programs can start a shell when they run as root? (In vim, :!sh does exactly that.)', 'In ls -l output, look for an s in the owner\'s permissions, or w for everyone, on files that root runs. (One SUID program here is normal on every Linux system: passwd needs it so you can change your own password.)'],
    art: `${win('/etc/sudoers (excerpt)', `
      <div class="sc-code sc-mono">
        <div ${D}>Defaults    env_reset</div>
        <div ${D}>root        ALL=(ALL:ALL) ALL</div>
        <div ${D}>%admin      ALL=(ALL) ALL</div>
        <div ${D}>elfops      ALL=(root) /usr/bin/systemctl restart toyqueue</div>
        <div ${hot('vim')}>elf         ALL=(ALL) NOPASSWD: /usr/bin/vim</div>
      </div>`)}
      ${win('ls -l', `
      <div class="sc-code sc-mono">
        <div ${D}>-rwsr-xr-x 1 root root   68208 /usr/bin/passwd</div>
        <div ${hot('suid')}>-rwsr-xr-x 1 root root  320160 /usr/bin/find</div>
        <div ${D}>-rw-r--r-- 1 root root    2871 /etc/passwd</div>
        <div ${D}>-rw-r----- 1 root shadow  1342 /etc/shadow</div>
        <div ${hot('cron')}>-rwxrwxrwx 1 root root     412 /etc/cron.daily/backup.sh</div>
        <div ${D}>-rwxr-xr-x 1 root root   18240 /usr/local/bin/toy-inventory</div>
      </div>`, 'sc-win-gap')}`,
    fix: { question: 'What closes all three?',
      options: ["Require a password for the vim sudo rule, remove the SUID bit from passwd, and leave the rest as it is", "Turn on logging for sudo and cron and review the logs weekly, leaving all the settings as they are", "Give every elf full sudo (with a password) so nobody needs vim or find as a workaround any more", "Remove the vim sudo rule, remove the SUID bit from find, and make backup.sh writable only by root"], answer: 3 },
    why: 'vim run through sudo can open a root shell; SUID find runs as root and can execute commands with -exec; and anyone can edit a script that root runs every day. Least privilege removes each path. passwd being SUID is normal.',
    answerKey: 'Problems: elf NOPASSWD vim; SUID /usr/bin/find; world-writable /etc/cron.daily/backup.sh. Fix: remove each.',
  }),

  stop({
    id: 's14', leg: 3, kind: 'rules', title: 'Firewall rule builder', domain: '4', objective: '4.5', topic: 'Firewall rules (order and implicit deny)',
    prompt: 'SSH brute force is coming from 198.51.100.0/24. Santa\'s admin PC (10.0.0.5) must still reach the sleigh server on port 22, and nothing else should. Build the rules, test them, then submit.',
    problems: [],
    cards: {
      A: { action: 'allow', src: '10.0.0.5/32', label: 'Allow 10.0.0.5 to port 22' },
      B: { action: 'block', src: '198.51.100.0/24', label: 'Block 198.51.100.0/24 to port 22' },
      C: { action: 'allow', src: '0.0.0.0/0', label: 'Allow any to port 22' },
      D: { action: 'block', src: '10.0.0.0/8', label: 'Block 10.0.0.0/8 to port 22' },
      E: { action: 'allow', src: '10.0.0.0/24', label: 'Allow 10.0.0.0/24 to port 22' },
    },
    hosts: [
      { ip: '10.0.0.5', label: "Santa's admin PC", expected: 'allow' },
      { ip: '198.51.100.7', label: 'Attacker', expected: 'block' },
      { ip: '10.0.0.77', label: 'Elf PC', expected: 'block' },
      { ip: '192.0.2.50', label: 'Random internet host', expected: 'block' },
    ],
    hints: ['Rules are checked top to bottom and the first match wins. Anything that matches nothing hits the default block.', 'The fewer things you allow, the better. One very specific allow may be all you need.'],
    fix: { question: '', options: [], answer: 0 },
    art: '',
    why: 'Firewalls check rules in order and stop at the first match, so a broad block above a specific allow locks out the person you meant to let in. With a default deny at the bottom, the safest list allows exactly what is needed and nothing else.',
    answerKey: 'Any list where Santa is allowed first and nothing else is allowed, e.g. [Allow 10.0.0.5] or [Allow 10.0.0.5, Block 198.51.100.0/24]. Fails: Block 10.0.0.0/8 above the allow, any "Allow any", or "Allow 10.0.0.0/24".',
  }),
  stop({
    id: 's15', leg: 3, title: 'Robot firmware update', domain: '2', objective: '2.2', topic: 'Supply chain (verifying updates)',
    prompt: 'A firmware update for the toy-assembly robots, ready to install. Find the 3 reasons not to install it.',
    problems: [{ id: 'hash' }, { id: 'sig' }, { id: 'http' }],
    hints: ['Compare the two hashes character by character. Nearly the same is not the same.', 'Where did the file come from, and how was it delivered?'],
    art: win('Firmware updater · ToyBots RX-2', `
      <table class="sc-table sc-small">
        <tr ${D}><th>Vendor</th><td>ToyBots Ltd</td></tr>
        <tr ${D}><th>Version</th><td>3.2 (released 20 Dec 2026)</td></tr>
        <tr ${D}><th>File size</th><td>8.4 MB</td></tr>
        <tr ${hot('http')}><th>Downloaded from</th><td class="sc-mono">http://mirror.toyfirmware-dl.net/robot-fw-3.2.bin</td></tr>
        <tr ${hot('hash')}><th>Published SHA-256</th><td class="sc-mono sc-hash">${PUBLISHED}</td></tr>
        <tr ${hot('hash')}><th>SHA-256 of your download</th><td class="sc-mono sc-hash">${DOWNLOADED}</td></tr>
        <tr ${hot('sig')}><th>Signature</th><td>Not verified (no signature file found)</td></tr>
        <tr ${D}><th>Release notes</th><td>Improved arm calibration, faster gift wrapping</td></tr>
      </table>`),
    fix: { question: 'What should the workshop do?',
      options: ["Install it: two characters out of 64 is a rounding difference that is normal for large files", "Do not install it. Download it from the vendor over HTTPS and check that the hash and signature match", "Install it on one robot first, and roll it out to the rest if that robot still works", "Download it again from the same mirror, and install it if the second hash matches the first"], answer: 1 },
    why: 'A hash that differs by even one character means the file is not the one the vendor published. It came over plain HTTP from an unofficial mirror and the signature was never checked, which is how tampered updates get into supply chains.',
    answerKey: 'Problems: hash mismatch (…96f2 1c d985… vs …96f2 00 d985…); signature not verified; downloaded over HTTP from a mirror. Fix: get it from the vendor over HTTPS, verify hash and signature.',
  }),
];
