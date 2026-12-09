// The 19 parts of Santa's route, in order: three legs of stops with mini-games between them.
const stop = (id, leg) => ({ id, type: 'stop', leg, max: { 1: 150, 2: 300, 3: 400 }[leg] });
const game = (id, leg, max) => ({ id, type: 'game', leg, max });

export const ROUTE = [
  stop('s01', 1), stop('s02', 1), stop('s03', 1), stop('s04', 1), stop('s05', 1),
  game('fw', 1, 300),
  stop('s06', 2), stop('s07', 2), stop('s08', 2), stop('s09', 2), stop('s10', 2),
  game('ddos', 2, 400),
  stop('s11', 3), stop('s12', 3), stop('s13', 3), stop('s14', 3), stop('s15', 3),
  game('zones', 3, 400),
  game('ir', 3, 500),
];

export const LEGS = [
  { leg: 1, title: 'Leaving the North Pole', first: 0, intro: 'One problem per stop. Click it, then pick the fix.' },
  { leg: 2, title: 'Over the cities', first: 6, intro: 'Two problems per stop. Use the filter and decoder: selecting and copying text is free.' },
  { leg: 3, title: 'The last chimneys', first: 12, intro: 'Three problems or a multi-step task per stop, with much less help on where to look.' },
];

export const partIndex = (id) => ROUTE.findIndex((p) => p.id === id);
