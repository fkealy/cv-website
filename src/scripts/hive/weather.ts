// The weather over the meadow. Each day has its own, and it only changes how
// things look: the light, the sky, the haze, the wind and the colour of the
// grass, all together. It's worked out from the day, never from Math.random,
// so it can't change how a day plays out.

export type Look = {
  /** multiplied into the sky photo, the light from the sky and the sun */
  sky: string; hemi: string; hemiI: number; sun: string; sunI: number;
  /** how high the sun is: 1 as usual, lower for long light */
  high: number;
  /** what the distance fades to, how much of that, and where it starts and ends */
  haze: string; hazeK: number; near: number; far: number;
  /** haze standing on the horizon, over the sky */
  veil: number;
  /** cloud shadows, how fast the wind goes, how hard it leans on the grass */
  cloud: number; wind: number; gust: number;
  /** multiplied into the grass */
  grass: string;
  /** how much of the low sun gets through, first thing and at sundown */
  low: number;
};
export type WeatherKey = 'fair' | 'mist' | 'breezy' | 'heavy' | 'golden';
type Weather = { morning: string; am: Look; pm: Look };

const FAIR: Look = { sky: '#ffffff', hemi: '#ffffff', hemiI: 1, sun: '#ffffff', sunI: 1, high: 1, haze: '#ffffff', hazeK: 0, near: 30, far: 330, veil: 0, cloud: 1, wind: 1, gust: 1, grass: '#ffffff', low: 0.8 };
const look = (l: Partial<Look>): Look => ({ ...FAIR, ...l });

export const WEATHER: Record<WeatherKey, Weather> = {
  fair: { morning: 'Morning: out for nectar', am: FAIR, pm: FAIR },
  // white and still, with the trees half gone. It burns off by midday
  mist: {
    morning: 'A misty morning',
    am: look({ sky: '#e4e2dc', hemi: '#f2efe6', hemiI: 1.12, sun: '#ffe9c8', sunI: 0.62, high: 0.7, haze: '#cfd0c6', hazeK: 0.92, near: 7, far: 88, veil: 0.92, cloud: 0, wind: 0.45, gust: 0.35, grass: '#dfe6dc', low: 0.45 }),
    pm: look({ sun: '#ffe6c4', sunI: 1.1, haze: '#c79a72', hazeK: 0.35, near: 24, far: 240, veil: 0.25, cloud: 0.5, wind: 0.7, gust: 0.7 }),
  },
  // big clouds going over fast, and the grass rolling
  breezy: {
    morning: 'Bright and breezy',
    am: look({ sky: '#cfe6ff', hemi: '#d2e6ff', hemiI: 1.12, sun: '#fff6e6', sunI: 1.25, high: 1.15, cloud: 1.35, wind: 1.9, gust: 1.7, grass: '#dcf2dc' }),
    pm: look({ sunI: 1.1, cloud: 1.2, wind: 1.6, gust: 1.5 }),
  },
  // dark sky, bright grass: rain's on its way and never quite gets here
  heavy: {
    morning: "Rain's about",
    am: look({ sky: '#7f8896', hemi: '#c3cede', hemiI: 0.92, sun: '#ffe2a8', sunI: 0.62, haze: '#5f6873', hazeK: 0.8, near: 18, far: 170, veil: 0.5, cloud: 0.5, wind: 1.4, gust: 1.35, grass: '#c3cfba', low: 0.1 }),
    pm: look({ sky: '#8d8794', hemi: '#c9c6d6', hemiI: 0.95, sun: '#ffc68c', sunI: 0.8, haze: '#4b454e', hazeK: 0.6, near: 20, far: 200, veil: 0.35, cloud: 0.5, wind: 1.5, gust: 1.4, grass: '#eceec0', low: 0.5 }),
  },
  // low sun all day, everything lit from behind
  golden: {
    morning: 'A golden morning',
    am: look({ sky: '#ffe2b4', hemi: '#ffe8c4', hemiI: 0.95, sun: '#ffc878', sunI: 1.35, high: 0.5, haze: '#e8b878', hazeK: 0.65, near: 16, far: 190, veil: 0.5, cloud: 0.4, wind: 0.7, gust: 0.8, grass: '#f0f0e6', low: 1 }),
    pm: look({ sky: '#ffdcb0', sun: '#ffb868', sunI: 1.3, high: 0.7, haze: '#b06a3c', hazeK: 0.5, near: 20, far: 230, veil: 0.3, cloud: 0.5, wind: 0.7, gust: 0.8, grass: '#f2ede2', low: 1 }),
  },
};

// Every 5 days has one of each, in an order of its own, so there's never the
// same again for a while. Day 1 is always fair: there's enough to look at
const KEYS: WeatherKey[] = ['breezy', 'mist', 'golden', 'heavy', 'fair'];
export const weatherOf = (day: number, colony = ''): WeatherKey => {
  if (day <= 1) return 'fair';
  const n = day - 2, week = Math.floor(n / KEYS.length), left = [...KEYS];
  let s = (week * 104729) % 233280;
  for (const c of colony) s = (s * 31 + c.charCodeAt(0)) % 233280;
  const order: WeatherKey[] = [];
  while (left.length) { s = (s * 9301 + 49297) % 233280; order.push(left.splice(Math.floor((s / 233280) * left.length), 1)[0]); }
  return order[n % KEYS.length];
};
