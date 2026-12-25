// Every world is an independent piece: its own canvas, renderer, input and clock.
// A world module exports  mount(host, ctx) -> { dispose(), canvas? }  (may be async).
//   weight  relative chance of being picked. 1 is ordinary, .01 is "one visit in a hundred".
//   stay    [shortest, longest] seconds the director leaves a visitor there.
//   touch   true: only on touch screens.
//   name    shown only in the private gallery, never on the site.
export const WORLDS = [
  { id: 'zoo', name: 'The original piece', weight: 2, stay: [70, 260], load: () => import('./worlds/zoo.js') },
  { id: 'potato', name: 'The All-New Potato', weight: 1, stay: [58, 66], load: () => import('./worlds/potato.js') },
  { id: 'static', name: 'Every Pixel Once', weight: 1, stay: [150, 260], load: () => import('./worlds/static.js') },
  { id: 'fly', name: 'Inside the Glass', weight: .06, touch: true, stay: [170, 240], load: () => import('./worlds/fly.js') },
  { id: 'section', name: 'Section A-A', weight: 1, stay: [80, 190], load: () => import('./worlds/section.js') },
  { id: 'lamp', name: 'The Lamp and the Colonnade', weight: 1, stay: [130, 280], load: () => import('./worlds/lamp.js') },
  { id: 'kollage', name: 'Kollage', weight: 1.3, stay: [70, 150], load: () => import('./worlds/kollage.js') },
  { id: 'pause', name: 'Pause', weight: 1.2, stay: [80, 170], load: () => import('./worlds/pause.js') },
  { id: 'nio', name: 'Nio', weight: 1, stay: [60, 80], load: () => import('./worlds/nio.js') },
  { id: 'kopia', name: 'Kopia', weight: 1, stay: [50, 110], load: () => import('./worlds/kopia.js') },
  { id: 'gif', name: 'The Old Site', weight: 1, stay: [45, 100], load: () => import('./worlds/gif.js') },
];
