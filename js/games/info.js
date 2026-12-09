// What each mini-game covers, for the briefing slides and the instructor's answer key.
import { DOMAINS } from '../stops/art.js';

const info = (o) => ({ ...o, domainName: DOMAINS[o.domain] });

export const GAME_INFO = {
  fw: info({ title: 'Firewall rush', domain: '4', objective: '4.5', topic: 'Firewall rules and implicit deny',
    answerKey: 'Decide each packet against the rule sheet (first match wins). Tricky ones: SSH from 10.0.3.5 (outside 10.0.0.0/24), DNS over TCP, 443 to the wrong host, DNS from 172.16.4.4 (not 10/8).' }),
  ddos: info({ title: 'DDoS defence', domain: '2', objective: '2.4', topic: 'DDoS indicators and resilient architecture',
    answerKey: 'Wave 1 UDP amplification: upstream UDP filtering (edge). Wave 2 SYN flood: SYN cookies (perimeter). Wave 3 UDP again + HTTP GET flood from 40 IPs: keep the UDP filtering, add rate limiting (in front of the server). Wave 4 SYN flood + Slowloris: keep SYN cookies, swap rate limiting for the reverse proxy with timeouts. Uses at most 7 of 10 coins.' }),
  zones: info({ title: 'Network zones', domain: '3', objective: '3.2', topic: 'Segmentation, security zones and device placement',
    answerKey: 'DMZ: website, mail relay, VPN gateway. Staff: Santa\'s laptop, elf PCs, printer. OT: robots, robot controller. Guest: visitor phones. Payments: card-payment server. Allow Internet→DMZ and Staff→DMZ; deny Guest→Staff, Guest→Payments, Internet→OT, OT→Internet.' }),
  ir: info({ title: 'Incident response', domain: '4', objective: '4.8', topic: 'Incident response process',
    answerKey: 'Scope (check EDR/logs) → isolate, powered on → capture memory and disk images with chain of custody → remove malware and close RDP → restore from the offline backup and verify → report and update the playbook.' }),
};
