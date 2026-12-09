// The voice-over script, one entry per scene. Each scene lasts as long as its recording (public/voiceover/<id>.mp3),
// or, until it is recorded, an estimate from its word count. VOICEOVER.md is the same script, for recording.
export type SceneId = 's01' | 's02' | 's03' | 's04' | 's05' | 's06' | 's07' | 's08' | 's09' | 's10' | 's11';

export const SCRIPT: { id: SceneId; title: string; line: string }[] = [
  { id: 's01', title: 'Cold open', line: "It's the twenty-third of December, and Santa's about to take off. But this year, someone's been busy." },
  { id: 's02', title: 'The mission', line: "For weeks, a group called the Krampus Collective has been probing every North Pole system: the workshop network, Santa's inbox, the sleigh servers. At every stop on tonight's route, something is wrong. You're Santa's security crew. Your job: find it, and fix it." },
  { id: 's03', title: 'Getting started', line: 'One computer per team. Open the game, type your team name and click Take off. The clock starts straight away, and it keeps running, so make every minute count.' },
  { id: 's04', title: 'How a stop works', line: "Each stop shows you something from Santa's world: an email, a router, a log. Click the problem. Get it first time for a hundred points. Every wrong click costs you: seventy, then fifty, and after three misses we show you, for thirty. Then pick the fix, for up to a hundred more. Every stop ends with a short card on why it matters, and which Security Plus objective it covers." },
  { id: 's05', title: 'Hints and skipping', line: "Stuck? A hint costs a quarter of that stop's points. Or skip it, but a skip scores nothing, and you can't come back to it." },
  { id: 's06', title: 'The route', line: "The route has three legs, and it gets harder as you go. Leg one is a warm-up. In leg two, each stop hides two problems. In leg three, three, and nobody tells you where to look. You don't have to go in order: click any marker at the top to fly there, and come back later. Your progress is saved." },
  { id: 's07', title: 'Leg two example', line: "Here's leg two. The attacker got into the sleigh server, and you've got two hundred lines of logs. Use the filter: type the attacker's address, and the break-in jumps out." },
  { id: 's08', title: 'Leg three example', line: 'Leg three gets technical. Here you build a firewall: choose the rules, put them in the right order, and test them before you commit. Careful: the first matching rule wins.' },
  { id: 's09', title: 'The mini-games', line: 'Between the legs are four mini-games. Firewall rush: allow or block every packet before it hits the wall. DDoS defence: read the traffic and place the right protection before each wave. Network zones: put every device in the right segment. And the finale: a ransomware attack, where every decision counts. Not happy with your score? Try again. Only your best attempt counts.' },
  { id: 's10', title: 'Scoring and finishing', line: "There are five thousand eight hundred and fifty points on the route. Highest score wins; on a tie, the fastest team. When time's called, click Finish now, copy your score code, and send it to your instructor." },
  { id: 's11', title: 'Outro', line: 'Spot it. Fix it. Save Christmas. Good luck, crew.' },
];

// About 140 words a minute, plus a breath at each end.
export const estimateSeconds = (line: string) => Math.round((line.split(/\s+/).length / 2.35 + 1.6) * 10) / 10;
