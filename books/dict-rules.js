// Word rules shared by the dictionary builder and the reader.

// Turn an inflected word into possible dictionary forms (WordNet's "morphy" rules).
const RULES = [
  ['s', ''], ['ses', 's'], ['xes', 'x'], ['zes', 'z'], ['ches', 'ch'], ['shes', 'sh'], ['men', 'man'], ['ies', 'y'],
  ['es', 'e'], ['es', ''], ['ed', 'e'], ['ed', ''], ['ing', 'e'], ['ing', ''], ['ied', 'y'],
  ['er', ''], ['est', ''], ['er', 'e'], ['est', 'e'], ['ier', 'y'], ['iest', 'y'],
  ['ly', ''], ['ily', 'y'], ['ness', ''], ['iness', 'y']
];
export function lemmaCandidates(w) {
  const out = [];
  for (const [end, add] of RULES) {
    if (w.length > end.length + 1 && w.endsWith(end)) {
      const base = w.slice(0, -end.length) + add;
      out.push(base);
      // doubled consonant: stopped -> stop, bigger -> big
      if (!add && /([bdfgklmnprtz])\1$/.test(base)) out.push(base.slice(0, -1));
    }
  }
  return out;
}

// Common irregular forms.
export const IRREGULAR = Object.fromEntries(Object.entries({
  be: 'am is are was were been being', go: 'went gone goes', have: 'had has having', do: 'did done does doing',
  say: 'said says', make: 'made', take: 'took taken', come: 'came', see: 'saw seen', know: 'knew known',
  get: 'got gotten', give: 'gave given', find: 'found', think: 'thought', tell: 'told', become: 'became',
  leave: 'left', feel: 'felt', bring: 'brought', begin: 'began begun', keep: 'kept', hold: 'held', write: 'wrote written',
  stand: 'stood', hear: 'heard', mean: 'meant', meet: 'met', run: 'ran', pay: 'paid', sit: 'sat', speak: 'spoke spoken',
  lie: 'lay lain', lead: 'led', grow: 'grew grown', lose: 'lost', fall: 'fell fallen', send: 'sent', build: 'built',
  understand: 'understood', draw: 'drew drawn', break: 'broke broken', spend: 'spent', rise: 'rose risen', drive: 'drove driven',
  buy: 'bought', wear: 'wore worn', choose: 'chose chosen', seek: 'sought', throw: 'threw thrown', catch: 'caught',
  deal: 'dealt', win: 'won', forget: 'forgot forgotten', fight: 'fought', teach: 'taught', eat: 'ate eaten', sell: 'sold',
  strike: 'struck stricken', bear: 'bore borne born', swear: 'swore sworn', tear: 'tore torn', shake: 'shook shaken',
  forgive: 'forgave forgiven', hide: 'hid hidden', bite: 'bit bitten', flee: 'fled', slay: 'slew slain', seize: 'seized',
  spring: 'sprang sprung', sink: 'sank sunk', sing: 'sang sung', swim: 'swam swum', drink: 'drank drunk', ride: 'rode ridden',
  arise: 'arose arisen', awake: 'awoke awoken', bind: 'bound', bleed: 'bled', breed: 'bred', cling: 'clung', creep: 'crept',
  dig: 'dug', feed: 'fed', fly: 'flew flown', forbid: 'forbade forbidden', freeze: 'froze frozen', grind: 'ground',
  hang: 'hung', kneel: 'knelt', lay: 'laid', lend: 'lent', light: 'lit', mistake: 'mistook mistaken', sleep: 'slept',
  slide: 'slid', sling: 'slung', smite: 'smote smitten', sow: 'sown', spin: 'spun', steal: 'stole stolen', stick: 'stuck',
  sting: 'stung', stride: 'strode', strive: 'strove striven', sweep: 'swept', swing: 'swung', tread: 'trod trodden',
  weave: 'wove woven', weep: 'wept', wind: 'wound', wring: 'wrung', man: 'men', woman: 'women', child: 'children',
  foot: 'feet', tooth: 'teeth', mouse: 'mice', person: 'people', good: 'better best', bad: 'worse worst', far: 'farther further farthest furthest',
  wife: 'wives', life: 'lives', knife: 'knives', leaf: 'leaves', thief: 'thieves', wolf: 'wolves', self: 'selves', half: 'halves'
}).flatMap(([base, forms]) => forms.split(' ').map((f) => [f, base])));

// Old words common in classic books, which modern dictionaries often leave out. [meaning, alternatives]
export const ARCHAIC = {
  thee: ['you (when someone is spoken to)', ['you']], thou: ['you (as the one doing something)', ['you']],
  thy: ['your', ['your']], thine: ['yours, or "your" before a vowel', ['yours', 'your']], ye: ['you (more than one person)', ['you']],
  hath: ['has', ['has']], doth: ['does', ['does']], dost: ['do (with "thou")', ['do']], hast: ['have (with "thou")', ['have']],
  art: ['are (with "thou"); also: skill, as in "the art of war"', ['are', 'skill']], wilt: ['will (with "thou")', ['will']],
  shalt: ['shall (with "thou")', ['shall', 'will']], wouldst: ['would (with "thou")', ['would']], canst: ['can (with "thou")', ['can']],
  couldst: ['could (with "thou")', ['could']], shouldst: ['should (with "thou")', ['should']], didst: ['did (with "thou")', ['did']],
  hadst: ['had (with "thou")', ['had']], wast: ['were (with "thou")', ['were']], wert: ['were (with "thou")', ['were']],
  saith: ['says', ['says']], spake: ['spoke', ['spoke']], ere: ['before', ['before']], oft: ['often', ['often']],
  whence: ['from where', ['from where']], hence: ['from here; for this reason', ['therefore', 'from now']],
  thence: ['from there; for that reason', ['from there', 'therefore']], whither: ['to where', ['where']],
  hither: ['to here', ['here']], thither: ['to there', ['there']], wherefore: ['why; for what reason', ['why']],
  therefore: ['for that reason', ['so', 'thus']], whereby: ['by which', ['by which']], wherein: ['in which', ['in which']],
  whereof: ['of which', ['of which']], hereafter: ['from now on; in the future', ['later']], heretofore: ['until now', ['until now', 'before']],
  betwixt: ['between', ['between']], amongst: ['among', ['among']], whilst: ['while', ['while']], nay: ['no', ['no']],
  aye: ['yes', ['yes']], yea: ['yes; indeed', ['yes', 'indeed']], methinks: ['I think', ['I think']], perchance: ['perhaps', ['maybe']],
  peradventure: ['perhaps', ['maybe']], prithee: ['please (literally "I pray thee")', ['please']], verily: ['truly', ['truly', 'really']],
  forsooth: ['indeed (often sarcastic)', ['indeed']], anon: ['soon; shortly', ['soon']], albeit: ['although', ['although']],
  unto: ['to', ['to']], upon: ['on', ['on']], naught: ['nothing', ['nothing']], nought: ['nothing; zero', ['nothing']],
  aught: ['anything', ['anything']], wont: ['in the habit of (as in "he was wont to")', ['used to']], fain: ['gladly', ['gladly']],
  thereof: ['of that', ['of it']], therein: ['in that', ['in it']], thereto: ['to that', ['to it']], hitherto: ['until now', ['so far']],
  mayhap: ['perhaps', ['maybe']], whereupon: ['after which', ['then']], wherewith: ['with which', ['with which']],
  ought: ['should', ['should']], o: ['oh (a cry or address)', ['oh']]
};

export const STOP = new Set('a an the and or but of to in on at by for with from as is it its be this that these those i you he she we they me him her us them my your his our their not no so if then than'.split(' '));
