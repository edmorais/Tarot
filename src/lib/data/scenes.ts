// What each card actually shows, per deck, so the narrators describe the card
// in front of you. Every scene is a lowercase clause with no final period:
// the narrators set it after "See it:", "In the picture," or "On the card:".
import { pipImage, type CardDef, type Suit } from './cards';
import type { DeckId } from './decks';

const NUM = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

// ── Tarot de Marseille (Jean Dodal) ──

const MARSEILLE_MAJORS = [
  'a ragged wanderer strides along with a bundle on a stick over his shoulder, a small animal tugging at his breeches',
  'a juggler in a wide-brimmed hat stands at a little table of cups, dice and knives, a wand held lightly in one hand',
  'a woman in a tall papal crown sits wrapped in a heavy cloak, an open book on her lap',
  'a crowned empress sits facing us, a shield with an eagle in one arm and a sceptre in the other',
  'a bearded emperor sits in profile with his legs crossed, a sceptre raised and an eagle shield at his feet',
  'a crowned pope raises his hand in blessing over two small tonsured figures, a triple cross beside him',
  'a young man stands between two women, one with her hand on his shoulder, while a winged Cupid aims an arrow from a blazing sun',
  'a crowned figure rides a square chariot under a canopy, drawn by two horses pulling different ways',
  'a crowned woman sits upright between two pillars, a sword raised in one hand and level scales in the other',
  'a hooded old man walks bent over his staff, holding up a lantern half hidden in his cloak',
  'a wheel on a crank turns while strange animal figures climb and fall, a crowned sphinx perched on top',
  'a woman in a broad hat calmly opens the jaws of a lion with her bare hands',
  'a young man hangs by one foot between two lopped trees, hands behind his back, his face serene',
  'a skeleton swings a scythe through dark earth where heads and hands lie among new shoots',
  'a winged woman pours a stream from one jug into another without spilling a drop',
  'a horned, bat-winged devil stands on a pedestal, two small horned figures tied by ropes at its feet',
  'the crowned top of a tower is blown away by a plume of fire, two figures tumbling to the ground',
  'a naked woman kneels by a stream pouring water from two jugs, under one great star and seven smaller ones',
  'a moon with a face in profile drips droplets over two dogs howling between two towers, a crayfish in the pool below',
  'a great sun with a face shines on two children standing together before a low wall',
  'an angel blows a trumpet from the clouds as figures rise naked from an open grave',
  'a dancer holding a wand turns within an oval wreath, the four living creatures in the corners',
];

const MARSEILLE_OBJ: Record<Suit, string> = {
  wands: 'a heavy wooden staff',
  cups: 'a tall covered cup',
  swords: 'a long sword',
  pentacles: 'a golden coin',
};

function marseilleCourt(card: CardDef) {
  const obj = MARSEILLE_OBJ[card.suit as Suit];
  switch (card.rank) {
    case 11: return `a young valet in a broad hat stands holding ${obj}`;
    case 12: return `an armoured rider sits a prancing horse, ${obj} held high`;
    case 13: return `a crowned queen sits on her throne, ${obj} in her hand`;
    default: return `a crowned king sits enthroned with his legs crossed, ${obj} at his side`;
  }
}

// ── Celestial: constellations, planets and celestial bodies ──

const CELESTIAL_MAJORS = [
  'a wanderer drawn in stars strides toward the edge of a cliff, bundle on a staff and a small dog at heel, while a comet streaks overhead',
  'a winged staff, twined by two serpents, stands within the quick orbits of Mercury, a lemniscate above and the four elements below',
  'a crescent moon sleeps between a pale pillar and a dark one, the moon’s phases arched above and still water at its foot',
  'Venus burns as the morning star above the great rose that its path traces around the earth, under a crown of twelve stars',
  'Aries, the ram, stands in his curled fleece, his ridged horn coiled around a burning star',
  'the great bull of Taurus looks straight out, a red star burning in one eye, a star on the tip of each horn and the Pleiades between them',
  'the twins of Gemini stand hand in hand, a star above each head, the sun on one side and the moon on the other',
  'the crab of Cancer lifts both its claws, the Beehive cluster glowing in its shell',
  'the lion of Leo raises one paw, bright Regulus at his heart and a lemniscate above him',
  'a cloaked wanderer stands among the peaks, a staff in one hand and in the other a lantern lit by the star Spica',
  'banded Jupiter turns at the centre of the zodiac wheel, its four great moons strung out in a line',
  'the scales of Libra hang level from an upright sword, a heart in one pan and a feather in the other',
  'a figure hangs by one foot from a bough, calm and haloed, above a dark sea',
  'the scorpion of Scorpio raises its sting, red Antares burning at its heart',
  'the drawn bow of Sagittarius points to the sky, while a stream of starlight pours from one cup to another below it',
  'the sea-goat of Capricorn rears up, horned in front and scaled behind, its fishtail curling high',
  'lightning strikes the crown from a stone tower as stars fall around it, while red Mars looks on',
  'one great star shines among seven smaller ones, and two urns pour starlight into the water below',
  'two fish swim apart, bound by a single cord, beneath the sleeping face of the moon',
  'the sun looks out with a calm face, crowned with rays, the planets turning on their rings around it',
  'a trumpet sounds beneath the burst of a new star, while four small stars rise toward it',
  'ringed Saturn turns within a wreath of laurel, the four royal stars burning at the corners of the sky',
];

const GOLD_OBJ: Record<Suit, [string, string]> = {
  wands: ['a golden staff', 'golden staves'],
  cups: ['a golden cup', 'golden cups'],
  swords: ['a golden sword', 'golden swords'],
  pentacles: ['a golden pentacle', 'golden pentacles'],
};

function celestialMinor(card: CardDef) {
  const [one, many] = GOLD_OBJ[card.suit as Suit];
  if (card.rank === 1) return `${one} stands alone at the centre of a ring of light`;
  if (card.rank <= 10) return `${NUM[card.rank]} ${many} are joined by fine lines, like the stars of a constellation`;
  switch (card.rank) {
    case 11: return `the morning star shines over the mountains, above ${one} standing on the horizon`;
    case 12: return `a comet streaks across the sky past ${one}`;
    case 13: return `a crescent moon sleeps with its face turned to ${one}, attended by small stars`;
    default: return `${one} sits at the heart of a blazing sun`;
  }
}

// ── Art Nouveau: the language of flowers ──

const NOUVEAU_MAJORS = [
  'a white rose opens on its stem while a butterfly lifts away into the air',
  'an iris, messenger of the gods, rises tall above the four tools of the craft',
  'a lotus opens on still water between two reeds, a crescent moon above',
  'a ripe pomegranate splits open between two sheaves of wheat',
  'a sprig of oak, heavy with acorns, stands beneath a golden crown',
  'two flowering keys, one gold and one silver, cross above an olive branch',
  'a red rose and a white grow on stems that twine together beneath a heart',
  'a laurel wreath of victory circles a turning wheel',
  'a sunflower spreads its petals like a lion’s mane, a looping vine above it',
  'snowdrops bloom in the snow beneath a lantern hung from a bare branch',
  'a passionflower opens like a wheel, its corona of fine filaments turning',
  'a sword stands upright as the stem of a living balance, a red poppy resting level in each pan',
  'a single flower hangs upside down, glowing, among the trailing strands of a weeping willow',
  'a poppy, the flower of sleep, blooms while a butterfly leaves its chrysalis',
  'water is poured from one cup to another among water lilies, a tall iris standing beside them',
  'a thorned bramble twists into a binding loop around a cluster of ripe berries',
  'lightning splits an oak in two, its leaves and acorns falling',
  'a star-of-Bethlehem flower blooms beneath seven smaller ones, dew falling',
  'a moonflower opens at night under the crescent, a moth drawn to its pale face',
  'a great sunflower turns its face to the light',
  'three Easter lilies rise together, their trumpets lifted',
  'a laurel wreath holds the four flowers of the elements: the rose, the lily, the iris and the poppy',
];

const SUIT_FLOWER: Record<Suit, string> = { wands: 'lily', cups: 'water lily', swords: 'iris', pentacles: 'sunflower' };
const INK_OBJ: Record<Suit, [string, string]> = {
  wands: ['a staff', 'staves'],
  cups: ['a cup', 'cups'],
  swords: ['a sword', 'swords'],
  pentacles: ['a pentacle', 'pentacles'],
};

function nouveauMinor(card: CardDef) {
  const suit = card.suit as Suit;
  const [one, many] = INK_OBJ[suit];
  const flower = SUIT_FLOWER[suit];
  const a = flower === 'iris' ? 'an' : 'a';
  if (card.rank === 1) return `${one} stands inside a garland of roses and lilies`;
  if (card.rank <= 10) return `${NUM[card.rank]} ${many} ${card.rank === 10 ? 'crowd' : 'grow'} around a climbing vine of ${flower} blossoms`;
  switch (card.rank) {
    case 11: return `${a} ${flower} bud, still closed, rises on its stem above ${one}`;
    case 12: return `${a} ${flower} bends in the wind above ${one}, a bud following behind it`;
    case 13: return `${a} ${flower} in full bloom, a bud at either side, rises above ${one}`;
    default: return `${a} ${flower} in full bloom wears a golden crown, two smaller flowers beside it, above ${one}`;
  }
}

/** The scene on this card, in this deck. */
export function sceneFor(card: CardDef, deck: DeckId): string {
  switch (deck) {
    case 'marseille':
      if (card.arcana === 'major') return MARSEILLE_MAJORS[card.rank];
      return card.rank > 10 ? marseilleCourt(card) : pipImage(card);
    case 'celestial':
      return card.arcana === 'major' ? CELESTIAL_MAJORS[card.rank] : celestialMinor(card);
    case 'nouveau':
      return card.arcana === 'major' ? NOUVEAU_MAJORS[card.rank] : nouveauMinor(card);
    default:
      return card.image;
  }
}
