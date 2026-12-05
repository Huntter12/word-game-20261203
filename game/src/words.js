// The 40 portmanteaus BLENDSMITH forges. Every entry is hand-authored here:
// wordA + wordB fuse into blend, and every blend is genuinely a prefix of
// wordA joined to a head or tail of wordB (checked by scripts/check-blends.mjs).
// Each entry carries the definition clue the player sees, a one-line
// flavour note shown when the round is solved, and `melt` — how many
// letters of the blend come from wordA (the rest come from wordB).
// The melt is what the screenshots draw: the title screen shows one
// worked fusion, and a solved round lights up exactly the letters
// that forged the blend (see src/melt.js).
export const BLENDS = [
  { a: 'breakfast', b: 'lunch', blend: 'brunch', melt: 2, clue: 'A late-morning meal that is both breakfast and lunch.', flavour: 'Served best with orange juice and no alarm clock.' },
  { a: 'smoke', b: 'fog', blend: 'smog', melt: 2, clue: 'Thick, dirty haze hanging over a city.', flavour: 'London’s famous pea-souper, bottled.' },
  { a: 'motor', b: 'hotel', blend: 'motel', melt: 2, clue: 'A roadside hotel for motorists.', flavour: 'Park outside your door, sleep, drive on.' },
  { a: 'spoon', b: 'fork', blend: 'spork', melt: 2, clue: 'A spoon with fork tines — one utensil, two jobs.', flavour: 'The cutlery drawer’s greatest compromise.' },
  { a: 'friend', b: 'enemy', blend: 'frenemy', melt: 2, clue: 'A friend who is also a rival.', flavour: 'Smiles at your party, envies your promotion.' },
  { a: 'glamour', b: 'camping', blend: 'glamping', melt: 4, clue: 'Camping with a proper bed and a kettle.', flavour: 'The great outdoors, with thread count.' },
  { a: 'brother', b: 'romance', blend: 'bromance', melt: 3, clue: 'A close, affectionate friendship between men.', flavour: 'Two bros, one unbreakable bond.' },
  { a: 'web', b: 'seminar', blend: 'webinar', melt: 3, clue: 'A seminar held over the web.', flavour: 'Slides, a chat box, and someone on mute.' },
  { a: 'information', b: 'commercial', blend: 'infomercial', melt: 4, clue: 'A long TV ad dressed up as a programme.', flavour: 'But wait — there’s more!' },
  { a: 'chill', b: 'relax', blend: 'chillax', melt: 5, clue: 'To chill out and relax at the same time.', flavour: 'The official verb of a Sunday afternoon.' },
  { a: 'net', b: 'etiquette', blend: 'netiquette', melt: 3, clue: 'Good manners for life online.', flavour: 'Don’t shout in caps. Ever.' },
  { a: 'video', b: 'log', blend: 'vlog', melt: 1, clue: 'A video diary posted online.', flavour: 'Day 47: still talking to a camera.' },
  { a: 'pod', b: 'cast', blend: 'podcast', melt: 3, clue: 'An audio show you can download and play anywhere.', flavour: 'Radio, freed from the radio.' },
  { a: 'costume', b: 'play', blend: 'cosplay', melt: 3, clue: 'Dressing up as a character from fiction.', flavour: 'Sewn with love, worn with pride.' },
  { a: 'chocolate', b: 'alcoholic', blend: 'chocoholic', melt: 5, clue: 'Someone addicted to chocolate.', flavour: 'One square is never one square.' },
  { a: 'bombay', b: 'hollywood', blend: 'bollywood', melt: 2, clue: 'India’s Hindi film industry, based in Bombay.', flavour: 'Song, dance, drama — all in one take.' },
  { a: 'mock', b: 'documentary', blend: 'mockumentary', melt: 4, clue: 'A fake documentary played for laughs.', flavour: 'Real cameras, invented facts.' },
  { a: 'education', b: 'entertainment', blend: 'edutainment', melt: 3, clue: 'Learning disguised as entertainment.', flavour: 'You didn’t notice you were studying.' },
  { a: 'information', b: 'entertainment', blend: 'infotainment', melt: 4, clue: 'News and facts served as entertainment.', flavour: 'The headlines, with a laugh track.' },
  { a: 'bride', b: 'godzilla', blend: 'bridezilla', melt: 5, clue: 'A bride whose wedding demands turn monstrous.', flavour: 'The bouquet is thrown. Run.' },
  { a: 'emotion', b: 'icon', blend: 'emoticon', melt: 4, clue: 'A typed face made of punctuation, like :-)', flavour: 'Feelings, in ASCII.' },
  { a: 'binary', b: 'digit', blend: 'bit', melt: 2, clue: 'The smallest unit of computer data, a 0 or a 1.', flavour: 'Eight of these make a byte.' },
  { a: 'modulator', b: 'demodulator', blend: 'modem', melt: 2, clue: 'The box that turns computer signals into phone-line signals and back.', flavour: 'The sound of the early internet dialling in.' },
  { a: 'gigantic', b: 'enormous', blend: 'ginormous', melt: 2, clue: 'Huge beyond huge — gigantic and enormous at once.', flavour: 'Too big for just one adjective.' },
  { a: 'hungry', b: 'angry', blend: 'hangry', melt: 1, clue: 'Angry because you are hungry.', flavour: 'Feed immediately. Approach with snacks.' },
  { a: 'stay', b: 'vacation', blend: 'staycation', melt: 4, clue: 'A holiday spent at home instead of travelling.', flavour: 'Same bed, zero jet lag.' },
  { a: 'television', b: 'marathon', blend: 'telethon', melt: 4, clue: 'A long TV broadcast raising money for charity.', flavour: 'Hours of television, one good cause.' },
  { a: 'frozen', b: 'yogurt', blend: 'froyo', melt: 3, clue: 'Frozen yogurt, the lighter soft-serve.', flavour: 'Swirled, sprinkled, slightly smug.' },
  { a: 'guess', b: 'estimate', blend: 'guesstimate', melt: 5, clue: 'A rough guess dressed up as an estimate.', flavour: 'Accurate to within a shrug.' },
  { a: 'fantastic', b: 'fabulous', blend: 'fantabulous', melt: 5, clue: 'Fantastic and fabulous at the same time.', flavour: 'Too wonderful for one word.' },
  { a: 'oxford', b: 'cambridge', blend: 'oxbridge', melt: 2, clue: 'Oxford and Cambridge, the two old universities, as one.', flavour: 'Eight centuries of rivalry, one word.' },
  { a: 'alcohol', b: 'pop', blend: 'alcopop', melt: 4, clue: 'A sweet, fizzy alcoholic drink.', flavour: 'Soda pop, all grown up.' },
  { a: 'biology', b: 'electronic', blend: 'bionic', melt: 3, clue: 'A body part that is part biology, part machine.', flavour: 'Better, stronger, rechargeable.' },
  { a: 'camera', b: 'recorder', blend: 'camcorder', melt: 3, clue: 'A camera that records video.', flavour: 'Every family holiday, 1987–2005.' },
  { a: 'documentary', b: 'drama', blend: 'docudrama', melt: 4, clue: 'A drama based on real events.', flavour: 'Based on a true story — mostly.' },
  { a: 'television', b: 'broadcast', blend: 'telecast', melt: 4, clue: 'A programme broadcast on television.', flavour: 'Live from everywhere, all at once.' },
  { a: 'fan', b: 'magazine', blend: 'fanzine', melt: 3, clue: 'A small magazine made by fans, for fans.', flavour: 'Photocopied passion.' },
  { a: 'helicopter', b: 'airport', blend: 'heliport', melt: 4, clue: 'A landing pad for helicopters.', flavour: 'An airport, shrunk to a circle.' },
  { a: 'pulsating', b: 'star', blend: 'pulsar', melt: 4, clue: 'A spinning star that beams radio pulses.', flavour: 'A lighthouse, light-years away.' },
  { a: 'simultaneous', b: 'broadcast', blend: 'simulcast', melt: 5, clue: 'A programme broadcast on several channels at once.', flavour: 'Everywhere, all at the same time.' },
];

/**
 * True when `blend` is a genuine fusion: a non-empty prefix of wordA
 * joined to a non-empty head or tail of wordB (both are real
 * portmanteau forms: brunch takes lunch's tail, modem takes
 * demodulator's head). Used by the build-time check script so no entry
 * can slip in with a blend that is not really its two parents fused.
 */
export function isTrueBlend(entry) {
  const a = entry.a.toLowerCase();
  const b = entry.b.toLowerCase();
  const blend = entry.blend.toLowerCase();
  for (let cut = 1; cut < blend.length; cut += 1) {
    const head = blend.slice(0, cut);
    const tail = blend.slice(cut);
    if (a.startsWith(head) && (b.endsWith(tail) || b.startsWith(tail))) return true;
  }
  return false;
}
