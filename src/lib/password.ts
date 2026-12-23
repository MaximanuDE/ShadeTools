/**
 * Password + passphrase generation. All randomness comes from
 * `crypto.getRandomValues` with rejection sampling (no modulo bias).
 */

/** Fixed local list of 256 words → exactly 8 bits of entropy per word. */
// Lookup tables stay compact (prettier-ignore): rows are easier to scan than one entry per line.
// prettier-ignore
export const WORDLIST: readonly string[] = [
  "acorn", "adobe", "agile", "alert", "alloy", "amber", "anchor", "angle", "apple", "arbor",
  "arena", "armor", "arrow", "ashen", "aspen", "atlas", "aurora", "autumn", "avenue", "azure",
  "badge", "bakery", "balsa", "bamboo", "banjo", "barley", "basil", "basket", "beacon", "beetle",
  "bellow", "berry", "birch", "bison", "blanket", "blaze", "bloom", "blossom", "bluff", "bolt",
  "bonfire", "boulder", "breeze", "bridge", "bright", "bristle", "bronze", "brook", "bucket", "bugle",
  "cabin", "cable", "cactus", "camp", "candle", "canoe", "canyon", "cargo", "carrot", "cascade",
  "castle", "cedar", "cellar", "cement", "chalk", "chapel", "cherry", "chestnut", "chime", "cinder",
  "circuit", "clay", "cliff", "cloak", "clover", "coast", "cobalt", "cocoa", "comet", "compass",
  "copper", "coral", "corner", "cotton", "cove", "coyote", "crane", "crater", "crest", "cricket",
  "crimson", "crystal", "cub", "current", "cypress", "dagger", "daisy", "dawn", "delta", "denim",
  "desert", "dewdrop", "diamond", "dock", "dolphin", "domino", "dove", "dragon", "drift", "drum",
  "dune", "dusk", "eagle", "ebony", "echo", "eclipse", "ember", "emerald", "engine", "estate",
  "falcon", "feather", "fennel", "ferry", "fiber", "field", "finch", "fjord", "flame", "flare",
  "flint", "forest", "forge", "fossil", "fountain", "fox", "frost", "galaxy", "garden", "garnet",
  "gazebo", "geyser", "ginger", "glacier", "glade", "glider", "goblet", "granite", "grape", "gravel",
  "grove", "gull", "hamlet", "harbor", "harvest", "hazel", "heather", "hemlock", "heron", "hickory",
  "hollow", "honey", "horizon", "hornbeam", "hummus", "hyacinth", "iceberg", "indigo", "inlet", "iris",
  "island", "ivory", "jasper", "jasmine", "jetty", "jewel", "juniper", "jute", "kelp", "kestrel",
  "kettle", "knoll", "lagoon", "lantern", "laurel", "lentil", "lichen", "lilac", "lily", "linden",
  "lodge", "loft", "lotus", "lumber", "lunar", "lupine", "magma", "magnet", "mango", "manor",
  "maple", "marble", "marsh", "meadow", "mesa", "meteor", "millet", "mimosa", "mineral", "mint",
  "mirage", "mist", "moraine", "mosaic", "moss", "mountain", "myrtle", "nebula", "needle", "nest",
  "nickel", "nomad", "nutmeg", "oasis", "oatmeal", "obsidian", "ocean", "olive", "opal", "orbit",
  "orchard", "orchid", "osprey", "otter", "outpost", "paddle", "palm", "pantry", "papaya", "parsley",
  "pasture", "peak", "pearl", "pebble", "pecan", "pepper", "petal", "pewter", "pigeon", "pillar",
  "pine", "pinnacle", "plaza", "plum", "pond", "poppy",
];

export const POOLS = {
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  lower: 'abcdefghijklmnopqrstuvwxyz',
  numbers: '0123456789',
  symbols: '!@#$%^&*()-_=+[]{};:,.?',
} as const;

export type PoolId = keyof typeof POOLS;

const AMBIGUOUS = new Set('l1IO0');

/** Uniform integer in [0, maxExclusive) via rejection sampling. */
export function randomInt(maxExclusive: number): number {
  if (maxExclusive <= 0) throw new RangeError('maxExclusive must be positive');
  const limit = Math.floor(0x1_0000_0000 / maxExclusive) * maxExclusive;
  const buf = new Uint32Array(1);
  let value: number;
  do {
    crypto.getRandomValues(buf);
    value = buf[0]!;
  } while (value >= limit);
  return value % maxExclusive;
}

export interface Generated {
  text: string;
  /** Bits of entropy from the genuinely random choices only. */
  entropy: number;
}

export interface CharacterOptions {
  length: number;
  sets: Record<PoolId, boolean>;
  excludeAmbiguous: boolean;
}

/** Share of all strings that contain every set at least once (inclusion–exclusion). */
function validShare(pools: string[][], total: number, length: number): number {
  let share = 0;
  for (let mask = 0; mask < 1 << pools.length; mask++) {
    const missing = pools.filter((_, i) => mask & (1 << i));
    const left = total - missing.reduce((sum, set) => sum + set.length, 0);
    share += (missing.length % 2 ? -1 : 1) * (left / total) ** length;
  }
  return share;
}

export function generateCharacters({ length, sets, excludeAmbiguous }: CharacterOptions): Generated {
  const pools = (Object.keys(POOLS) as PoolId[])
    .filter((id) => sets[id])
    .map((id) => [...POOLS[id]].filter((ch) => !excludeAmbiguous || !AMBIGUOUS.has(ch)));
  const pool = pools.flat();
  if (!pool.length || length < pools.length) return { text: '', entropy: 0 };

  // Every selected set has to show up. Redrawing the whole password (instead of
  // patching characters in) keeps all valid passwords equally likely.
  let chars: string[];
  do {
    chars = Array.from({ length }, () => pool[randomInt(pool.length)]!);
  } while (!pools.every((set) => chars.some((ch) => set.includes(ch))));

  return { text: chars.join(''), entropy: length * Math.log2(pool.length) + Math.log2(validShare(pools, pool.length, length)) };
}

export interface PassphraseOptions {
  words: number;
  separator: string;
  capitalize: boolean;
  appendNumber: boolean;
}

export function generatePassphrase({ words, separator, capitalize, appendNumber }: PassphraseOptions): Generated {
  const picked = Array.from({ length: words }, () => {
    const word = WORDLIST[randomInt(WORDLIST.length)]!;
    return capitalize ? word[0]!.toUpperCase() + word.slice(1) : word;
  });
  let text = picked.join(separator);
  if (appendNumber) text += String(randomInt(100)).padStart(2, '0');
  // Separator, capitalization and the appended number are fixed presentation
  // choices — only the word picks count, so the estimate stays conservative.
  return { text, entropy: words * Math.log2(WORDLIST.length) };
}

export type StrengthLevel = 'none' | 'weak' | 'fair' | 'good' | 'strong';

export function classifyStrength(bits: number): { level: StrengthLevel; percent: number } {
  if (!bits) return { level: 'none', percent: 0 };
  if (bits < 40) return { level: 'weak', percent: Math.max(6, (bits / 40) * 25) };
  if (bits < 60) return { level: 'fair', percent: 25 + ((bits - 40) / 20) * 25 };
  if (bits < 80) return { level: 'good', percent: 50 + ((bits - 60) / 20) * 25 };
  return { level: 'strong', percent: Math.min(100, 75 + ((bits - 80) / 40) * 25) };
}

/** Character class for colorizing the output. */
export function charKind(ch: string): 'letter' | 'digit' | 'symbol' {
  if (/[0-9]/.test(ch)) return 'digit';
  if (/[a-z]/i.test(ch)) return 'letter';
  return 'symbol';
}
