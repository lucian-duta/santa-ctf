// Leg 1: Leaving the North Pole. Warm-up stops from v1: one problem each, and the prompt says where to look.
import { stop, win, hot, D } from './art.js';

const P = hot('p');

export const LEG1 = [
  stop({
    id: 's01', leg: 1, problems: [{ id: 'p' }], hints: ["Look closely at who it's from. Is that really North Pole IT's domain? Compare it letter by letter."], title: "Santa's inbox", domain: '2', objective: '2.2', topic: 'Phishing (message-based threat vector)',
    prompt: 'This email says it is from North Pole IT. Click the detail that gives the real sender away.',
    art: win('Mail · Inbox', `
      <div class="sc-mail">
        <div class="sc-mail-head">
          <div class="sc-mail-subj">Urgent: your sleigh password expires today</div>
          <div class="sc-mail-from" ${P}><b>North Pole IT Service Desk</b> &lt;it-support@northpo1e-helpdesk.xyz&gt;</div>
          <div class="sc-mail-to" ${D}>To: santa@northpole.np</div>
          <div class="sc-mail-date" ${D}>23 Dec, 06:12</div>
        </div>
        <p>Dear user,</p>
        <p>Your sleigh password expires in <b>2 hours</b>. To avoid losing access on Christmas Eve, reply to this email with your current password and we will renew it for you.</p>
        <p>Kind regards,<br>IT Service Desk</p>
      </div>`),
    fix: { question: 'What should Santa do with this email?',
      options: ["Click the link but don't type anything, just to see where it goes", 'Report it as phishing and delete it, without replying or clicking', 'Reply and ask North Pole IT to confirm the email is genuine', 'Forward it to all the elves so they know to watch out for it'], answer: 1 },
    why: 'The sender domain is "northpo1e" with a number one, on a .xyz address: typosquatting a look-alike domain to impersonate a brand. Attackers add urgency so you act before you check. Report it so IT can block it for everyone.',
    answerKey: 'Spot the look-alike sender northpo1e-helpdesk.xyz. Fix: report as phishing, never reply with credentials.',
  }),
  stop({
    id: 's02', leg: 1, problems: [{ id: 'p' }], hints: ["Which object in the stable doesn't belong with hay, buckets and lanterns?"], title: 'Something in the stable', domain: '2', objective: '2.2', topic: 'Removable media and baiting',
    prompt: 'An elf found something in the reindeer stable this morning. Click what could be a trap.',
    art: `<svg class="sc-svg" viewBox="0 0 640 360" role="img" aria-label="Reindeer stable">
      <rect width="640" height="360" fill="#5b3a29"/>
      <rect y="250" width="640" height="110" fill="#8a6237"/>
      <g fill="#6d4630">${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<rect x="${i * 80}" y="0" width="74" height="250"/>`).join('')}</g>
      <g ${D}><rect x="40" y="200" width="170" height="90" rx="10" fill="#e3b85c"/><path d="M40 230h170M40 260h170" stroke="#b98d35" stroke-width="5"/></g>
      <g ${D}><path d="M470 230h90l-12 70h-66z" fill="#7d8a97"/><ellipse cx="515" cy="230" rx="45" ry="10" fill="#c7a45c"/></g>
      <g ${D}><rect x="290" y="60" width="40" height="60" rx="8" fill="#ffd27a"/><rect x="302" y="44" width="16" height="16" fill="#333"/><circle cx="310" cy="90" r="12" fill="#fff6c9"/></g>
      <g ${P}><rect x="300" y="290" width="70" height="26" rx="5" fill="#2a2f3a"/><rect x="370" y="296" width="20" height="14" fill="#c9ced6"/><path d="M335 290 l-20 -38" stroke="#e7e1d4" stroke-width="2"/><g transform="rotate(-8 300 240)"><rect x="250" y="222" width="150" height="34" rx="4" fill="#fffbe9"/><text x="260" y="244" font-size="12" font-family="Arial" fill="#c0262d" font-weight="700">NAUGHTY LIST 2026</text></g></g>
    </svg>`,
    fix: { question: 'What should the elf do with it?',
      options: ["Plug it into Santa's laptop with antivirus running to see who owns it", 'Try it on an old spare PC first, just to see what is on it', 'Hand it to the IT security team without plugging it in anywhere', 'Format it first, then keep it as a spare drive for the workshop'], answer: 2 },
    why: 'Dropping tempting USB sticks is a real attack called baiting. A stick can pretend to be a keyboard and type commands the moment it is plugged in, or carry malware someone opens out of curiosity, so unknown media goes to IT unopened.',
    answerKey: 'Spot the labelled USB stick. Fix: give it to IT, never plug it in.',
  }),
  stop({
    id: 's03', leg: 1, problems: [{ id: 'p' }], hints: ['Count the people, then count the badges.'], title: 'The workshop door', domain: '1', objective: '1.2', topic: 'Physical security (tailgating)',
    prompt: 'Only badge-holders may enter the toy workshop. Click who should not be here.',
    art: `<svg class="sc-svg" viewBox="0 0 640 360" role="img" aria-label="Workshop door">
      <rect width="640" height="360" fill="#2d4a5a"/><rect y="300" width="640" height="60" fill="#e9eef2"/>
      <rect x="230" y="70" width="180" height="232" fill="#7a4b2a"/><rect x="242" y="82" width="156" height="220" fill="#f6d68b"/>
      <g ${D}><rect x="425" y="160" width="34" height="50" rx="5" fill="#222"/><circle cx="442" cy="176" r="6" fill="#4fe0b6"/></g>
      <g ${D}><rect x="470" y="40" width="44" height="22" rx="4" fill="#d9dde2"/><circle cx="480" cy="51" r="6" fill="#333"/><rect x="510" y="46" width="22" height="8" fill="#9aa"/></g>
      <g ${D}><rect x="260" y="20" width="120" height="34" rx="4" fill="#fffbe9"/><text x="275" y="43" font-family="Arial" font-size="16" font-weight="700" fill="#c0262d">STAFF ONLY</text></g>
      <g ${D}><circle cx="300" cy="190" r="20" fill="#f2c9a0"/><path d="M280 180 l20 -45 l20 45z" fill="#2e8b57"/><rect x="282" y="210" width="36" height="70" rx="10" fill="#2e8b57"/><rect x="300" y="222" width="16" height="11" fill="#fff"/><rect x="286" y="280" width="10" height="22" fill="#3b2a1d"/><rect x="304" y="280" width="10" height="22" fill="#3b2a1d"/></g>
      <g ${P}><circle cx="362" cy="180" r="24" fill="#c7d9a1"/><path d="M332 182 q30 -70 60 0 z" fill="#4a5a2a"/><rect x="340" y="204" width="44" height="80" rx="12" fill="#4a5a2a"/><rect x="345" y="284" width="12" height="18" fill="#222"/><rect x="367" y="284" width="12" height="18" fill="#222"/><circle cx="354" cy="182" r="3" fill="#111"/><circle cx="370" cy="182" r="3" fill="#111"/></g>
    </svg>`,
    fix: { question: 'What would stop this from happening?',
      options: ['Put up a bigger "Badge holders only" sign right next to the door', 'One person per badge swipe, and staff politely challenge anyone following', 'Add a second camera so the guard can check who came in afterwards', 'Let elves sign their guests in later, as long as they vouch for them'], answer: 1 },
    why: 'Tailgating is walking in behind someone who badged in. Badge readers only work if each person swipes and staff challenge anyone without a badge. An access control vestibule (mantrap) enforces one person at a time.',
    answerKey: 'Spot the hooded stranger following the elf. Fix: one swipe per person, challenge followers.',
  }),
  stop({
    id: 's04', leg: 1, problems: [{ id: 'p' }], hints: ['Look at the edges of the monitor.'], title: "Elf Pepper's desk", domain: '4', objective: '4.6', topic: 'Identity and access management (passwords and MFA)',
    prompt: 'Elf Pepper is on a break. Click the security mistake on this desk.',
    art: `<svg class="sc-svg" viewBox="0 0 640 360" role="img" aria-label="Elf desk">
      <rect width="640" height="360" fill="#d7e3ea"/><rect y="250" width="640" height="110" fill="#9c6b43"/>
      <rect x="200" y="70" width="240" height="160" rx="10" fill="#2b2f36"/><rect x="212" y="82" width="216" height="134" fill="#4e7fa3"/><rect x="300" y="230" width="40" height="25" fill="#2b2f36"/>
      <g ${P}><rect x="410" y="90" width="72" height="62" fill="#ffe66d" transform="rotate(6 446 121)"/><text x="418" y="118" font-family="Comic Sans MS, Chalkboard, cursive" font-size="13" fill="#333" transform="rotate(6 446 121)">pw:</text><text x="418" y="136" font-family="Comic Sans MS, Chalkboard, cursive" font-size="13" fill="#333" transform="rotate(6 446 121)">Jingle26!</text></g>
      <g ${D}><rect x="220" y="275" width="200" height="40" rx="6" fill="#3a3f47"/><path d="M232 288h176M232 302h176" stroke="#5a606a" stroke-width="6" stroke-dasharray="10 4"/></g>
      <g ${D}><rect x="490" y="250" width="46" height="56" rx="6" fill="#c0262d"/><path d="M536 262 q22 10 0 30" stroke="#c0262d" stroke-width="7" fill="none"/><path d="M500 240 q6 -12 0 -20 M520 240 q6 -12 0 -20" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/></g>
      <g ${D}><rect x="70" y="230" width="60" height="40" fill="#a0522d"/><path d="M100 230 q-40 -60 0 -110 q40 50 0 110" fill="#3e8e5a"/></g>
      <g ${D}><rect x="70" y="40" width="90" height="100" fill="#fff"/><rect x="70" y="40" width="90" height="24" fill="#c0262d"/><text x="88" y="114" font-family="Georgia" font-size="40" fill="#333">23</text></g>
    </svg>`,
    fix: { question: "What's the better habit?",
      options: ['Move the note into a locked drawer and change the password monthly', 'Switch to a 16-character password and keep the note out of sight', 'Use a password manager and turn on multi-factor authentication', 'Save the password in a notes file on the desktop instead of paper'], answer: 2 },
    why: 'Anyone walking past can read a sticky note. A password manager remembers strong passwords for you, and MFA means a stolen password alone is not enough.',
    answerKey: 'Spot the sticky note with the password. Fix: password manager plus MFA.',
  }),
  stop({
    id: 's05', leg: 1, problems: [{ id: 'p' }], hints: ["What would a passer-by be able to do on Santa's desk right now?"], title: "Santa's office", domain: '5', objective: '5.6', topic: 'Security awareness (clean desk and screen locking)',
    prompt: 'Santa popped out for cookies. Click the security risk he left behind.',
    art: `<svg class="sc-svg" viewBox="0 0 640 360" role="img" aria-label="Santa's office">
      <rect width="640" height="360" fill="#3c2a4d"/><rect y="240" width="640" height="120" fill="#7b4f2c"/>
      <g ${D}><rect x="440" y="40" width="150" height="120" fill="#1b2f4a" stroke="#e8d5a9" stroke-width="8"/><path d="M515 40v120M440 100h150" stroke="#e8d5a9" stroke-width="5"/><circle cx="470" cy="70" r="3" fill="#fff"/><circle cx="560" cy="130" r="2" fill="#fff"/><circle cx="540" cy="62" r="2" fill="#fff"/></g>
      <g ${P}><path d="M200 240 l20 -110 h200 l20 110z" fill="#bfc6cf"/><rect x="226" y="140" width="188" height="92" fill="#f4f7fb"/><rect x="226" y="140" width="188" height="16" fill="#c0262d"/><text x="232" y="152" font-family="Arial" font-size="9" fill="#fff">Naughty-or-Nice admin</text><text x="236" y="176" font-family="Arial" font-size="10" fill="#333">Logged in as: santa</text><rect x="236" y="186" width="80" height="8" fill="#9aa6b2"/><rect x="236" y="200" width="140" height="8" fill="#9aa6b2"/><rect x="236" y="214" width="110" height="8" fill="#9aa6b2"/><rect x="180" y="240" width="280" height="12" rx="4" fill="#9aa3ad"/></g>
      <g ${D}><rect x="60" y="150" width="90" height="120" rx="14" fill="#8b1e24"/><rect x="66" y="270" width="12" height="50" fill="#4a2b14"/><rect x="132" y="270" width="12" height="50" fill="#4a2b14"/><path d="M80 150 q25 -40 50 0z" fill="#c0262d"/><circle cx="140" cy="120" r="9" fill="#fff"/><rect x="74" y="146" width="62" height="10" rx="5" fill="#fff"/></g>
      <g ${D}><ellipse cx="530" cy="250" rx="55" ry="12" fill="#e9eef2"/><circle cx="510" cy="242" r="13" fill="#c98b4a"/><circle cx="540" cy="244" r="13" fill="#c98b4a"/><circle cx="525" cy="234" r="13" fill="#d89a58"/></g>
    </svg>`,
    fix: { question: 'What should Santa do next time?',
      options: ['Lock the screen every time he steps away (Windows key + L)', 'Set the screen to lock by itself after 30 minutes of no use', 'Close the office door behind him whenever he goes out', 'Turn the screen away from the window so nobody can see it'], answer: 0 },
    why: 'An unlocked, logged-in admin session lets anyone act as Santa. Locking the screen takes one second and is a core habit taught in security awareness training.',
    answerKey: 'Spot the unlocked laptop logged in as santa. Fix: lock the screen when away.',
  }),
];

export const PRACTICE = stop({
  id: 'practice', leg: 1, problems: [{ id: 'p' }], hints: ['Which part of the pop-up wants you to do something?'], title: 'Practice: a pop-up', domain: '2', objective: '2.2', topic: 'Malicious downloads',
  prompt: 'This pop-up appeared while Santa was checking the weather. Click the dangerous part.',
  art: win('weather.northpole.np', `
    <div class="sc-popup">
      <div class="sc-popup-head" ${D}>Congratulations, Santa!</div>
      <div class="sc-popup-deer" ${D}>🦌⚡</div>
      <p>Your reindeer qualify for a <b>FREE turbo upgrade</b>. Offer ends in <span ${D}>00:59</span>.</p>
      <div class="sc-btn sc-btn-big" ${P}>Download reindeer-turbo.exe</div>
    </div>`),
  fix: { question: 'What should Santa do?',
    options: ['Download it but scan it afterwards', 'Close the pop-up and do not download anything', 'Download it on an elf’s computer instead', 'Share it with the other reindeer'], answer: 1 },
  why: 'Too-good-to-be-true offers with a countdown are a classic way to get you to run malware. Close it and carry on.',
  answerKey: 'Spot the .exe download button. Fix: close it, download nothing.',
});
