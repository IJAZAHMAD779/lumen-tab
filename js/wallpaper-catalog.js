// Bundled wallpaper scenes: each depth wallpaper has its full background, transparent
// foreground cut-out, thumbnail, and a clock position tuned to the composition.
export const BUILTINS = {
  builtin: { name: 'Mountains', bg: 'assets/wallpaper.jpg', fg: 'assets/wallpaper-fg.webp', thumb: 'assets/wallpaper-thumb.jpg' },
  dusk: { name: 'Dusk', bg: 'assets/wallpaper-dusk.jpg', fg: 'assets/wallpaper-dusk-fg.webp', thumb: 'assets/wallpaper-dusk-thumb.jpg', clockTop: 20, clockFade: 30 },
  glen: { name: 'Glen', bg: 'assets/wallpaper-glen.jpg', fg: 'assets/wallpaper-glen-fg.webp', thumb: 'assets/wallpaper-glen-thumb.jpg', clockTop: 13.5, clockFade: 20 },
  mist: { name: 'Mist', bg: 'assets/wallpaper-mist.jpg', fg: 'assets/wallpaper-mist-fg.webp', thumb: 'assets/wallpaper-mist-thumb.jpg', clockTop: 10, clockFade: 20 },
  aurora: { name: 'Aurora', bg: 'assets/wallpaper-aurora.jpg', fg: 'assets/wallpaper-aurora-fg.webp', thumb: 'assets/wallpaper-aurora-thumb.jpg', clockTop: 13, clockFade: 20 },
  alpenglow: { name: 'Alpenglow', bg: 'assets/wallpaper-alpenglow.jpg', fg: 'assets/wallpaper-alpenglow-fg.webp', thumb: 'assets/wallpaper-alpenglow-thumb.jpg', clockTop: 15, clockFade: 20 },
  redwood: { name: 'Redwood', bg: 'assets/wallpaper-redwood.jpg', fg: 'assets/wallpaper-redwood-fg.webp', thumb: 'assets/wallpaper-redwood-thumb.jpg', clockTop: 13, clockFade: 15 },
  canyon: { name: 'Canyon', bg: 'assets/wallpaper-canyon.jpg', fg: 'assets/wallpaper-canyon-fg.webp', thumb: 'assets/wallpaper-canyon-thumb.jpg', clockTop: 17, clockFade: 20 },
  coast: { name: 'Sea Glass', bg: 'assets/wallpaper-coast.jpg', fg: 'assets/wallpaper-coast-fg.webp', thumb: 'assets/wallpaper-coast-thumb.jpg', clockTop: 15, clockFade: 20 },
  sakura: { name: 'Sakura', bg: 'assets/wallpaper-sakura.jpg', fg: 'assets/wallpaper-sakura-fg.webp', thumb: 'assets/wallpaper-sakura-thumb.jpg', clockTop: 14, clockFade: 20 },
  lavender: { name: 'Lavender', bg: 'assets/wallpaper-lavender.jpg', fg: 'assets/wallpaper-lavender-fg.webp', thumb: 'assets/wallpaper-lavender-thumb.jpg', clockTop: 18, clockFade: 20 },
  fjord: { name: 'Fjord', bg: 'assets/wallpaper-fjord.jpg', fg: 'assets/wallpaper-fjord-fg.webp', thumb: 'assets/wallpaper-fjord-thumb.jpg', clockTop: 13, clockFade: 20 },
  winter: { name: 'Winter', bg: 'assets/wallpaper-winter.jpg', fg: 'assets/wallpaper-winter-fg.webp', thumb: 'assets/wallpaper-winter-thumb.jpg', clockTop: 14, clockFade: 20 },
  solstice: { name: 'Solstice', bg: 'assets/wallpaper-solstice.jpg', fg: 'assets/wallpaper-solstice-fg.webp', thumb: 'assets/wallpaper-solstice-thumb.jpg', clockTop: 14, clockFade: 16 },
};

export const BUILTIN_WALLPAPER_IDS = [
  'dusk', 'glen', 'mist', 'builtin',
  'aurora', 'alpenglow', 'redwood', 'canyon', 'coast', 'sakura', 'lavender', 'fjord', 'winter', 'solstice',
];
