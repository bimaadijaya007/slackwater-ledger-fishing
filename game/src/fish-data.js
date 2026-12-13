// The estuary's fish: 20 original species plus junk. Zones: shallows, reeds,
// channel, wreck. Hours are the active window; fight style drives the battle AI.
export const SPECIES = [
  { id: 'sprat', name: 'Copper Sprat', zones: ['shallows'], hours: [6, 20], wMin: 0.08, wMax: 0.35, price: 26, rarity: 1, fight: 'dart', strength: 0.12, shape: 'slim', pattern: 'plain', colors: { body: '#c97e3f', belly: '#f2d8ae', fin: '#a85f28', mark: '#8a4d1e' }, blurb: 'Flashing little coins of the shallows.' },
  { id: 'dace', name: 'Glass Dace', zones: ['shallows', 'reeds'], hours: [6, 18], wMin: 0.15, wMax: 0.6, price: 30, rarity: 1, fight: 'dart', strength: 0.18, shape: 'slim', pattern: 'stripe', colors: { body: '#9fc6c9', belly: '#eef6f2', fin: '#6fa3a8', mark: '#3d7d8c' }, blurb: 'Nearly transparent until it turns.' },
  { id: 'perch', name: 'Reed Perch', zones: ['reeds'], hours: [6, 19], wMin: 0.3, wMax: 1.4, price: 38, rarity: 2, fight: 'runner', strength: 0.34, shape: 'deep', pattern: 'bars', colors: { body: '#5d8a4a', belly: '#e8e4b8', fin: '#d97b2f', mark: '#33502a' }, blurb: 'Striped bully of the reed beds.' },
  { id: 'gudgeon', name: 'Mud Gudgeon', zones: ['shallows', 'reeds'], hours: [7, 20], wMin: 0.2, wMax: 0.9, price: 24, rarity: 1, fight: 'diver', strength: 0.22, shape: 'round', pattern: 'spots', colors: { body: '#8a7a52', belly: '#ded2ae', fin: '#6e6040', mark: '#574a30' }, blurb: 'Lives nose-down in the silt.' },
  { id: 'bream', name: 'Amber Bream', zones: ['reeds', 'channel'], hours: [8, 18], wMin: 0.8, wMax: 3.2, price: 34, rarity: 2, fight: 'brute', strength: 0.42, shape: 'deep', pattern: 'plain', colors: { body: '#c9a24a', belly: '#f4e4b8', fin: '#a87f30', mark: '#8a6420' }, blurb: 'A slow gold disc that pulls like a door.' },
  { id: 'pike', name: 'Sluice Pike', zones: ['reeds', 'channel'], hours: [6, 12], wMin: 1.2, wMax: 5.5, price: 52, rarity: 3, fight: 'runner', strength: 0.62, shape: 'long', pattern: 'spots', colors: { body: '#4a6e4e', belly: '#dfe6c4', fin: '#38543c', mark: '#cfe0a8' }, blurb: 'Dawn ambusher. Teeth like fence staples.' },
  { id: 'trout', name: 'Ember Trout', zones: ['channel'], hours: [6, 11], wMin: 0.6, wMax: 2.8, price: 64, rarity: 3, fight: 'jumper', strength: 0.55, shape: 'slim', pattern: 'spots', colors: { body: '#7a5a48', belly: '#f0dcc0', fin: '#c95f2f', mark: '#e8930c' }, blurb: 'Leaps first, thinks later.' },
  { id: 'catfish', name: 'Whisker Catfish', zones: ['channel', 'wreck'], hours: [16, 20], wMin: 2.0, wMax: 9.0, price: 44, rarity: 3, fight: 'brute', strength: 0.7, shape: 'round', pattern: 'plain', colors: { body: '#4e5a6e', belly: '#c9cfd8', fin: '#3a4456', mark: '#2c3442' }, blurb: 'All moustache and stubbornness.' },
  { id: 'eel', name: 'Lantern Eel', zones: ['channel', 'wreck'], hours: [17, 20], wMin: 0.5, wMax: 2.2, price: 72, rarity: 4, fight: 'diver', strength: 0.58, shape: 'eel', pattern: 'glow', colors: { body: '#2e4a4a', belly: '#9fd8c9', fin: '#1f3636', mark: '#7ef0c9' }, blurb: 'Its flank-lights blink in slow code.' },
  { id: 'flounder', name: 'Harbour Flounder', zones: ['shallows', 'channel'], hours: [9, 17], wMin: 0.5, wMax: 2.4, price: 40, rarity: 2, fight: 'diver', strength: 0.38, shape: 'flat', pattern: 'spots', colors: { body: '#7d6a4a', belly: '#e8dfc8', fin: '#63543a', mark: '#a8895a' }, blurb: 'A doormat with opinions.' },
  { id: 'mullet', name: 'Silver Mullet', zones: ['shallows', 'reeds'], hours: [10, 19], wMin: 0.7, wMax: 3.0, price: 36, rarity: 2, fight: 'jumper', strength: 0.48, shape: 'slim', pattern: 'stripe', colors: { body: '#aebfc6', belly: '#f2f6f8', fin: '#8298a2', mark: '#5d7d8a' }, blurb: 'Jumps at shadows, boats, ideas.' },
  { id: 'sturgeon', name: 'Old Sturgeon', zones: ['channel', 'wreck'], hours: [6, 20], wMin: 6, wMax: 18, price: 58, rarity: 4, fight: 'brute', strength: 0.85, shape: 'long', pattern: 'plain', colors: { body: '#5a6058', belly: '#d8dcd0', fin: '#454a44', mark: '#39403a' }, blurb: 'Older than the jetty. Acts like it.' },
  { id: 'koi', name: 'Pilgrim Koi', zones: ['reeds'], hours: [9, 16], wMin: 1.0, wMax: 4.0, price: 120, rarity: 5, fight: 'runner', strength: 0.5, shape: 'round', pattern: 'patches', colors: { body: '#f2ede2', belly: '#faf6ea', fin: '#e8e0cc', mark: '#d94f2f' }, blurb: 'Escaped from somewhere grand, years ago.' },
  { id: 'bass', name: 'Breakwater Bass', zones: ['channel', 'wreck'], hours: [7, 19], wMin: 1.0, wMax: 4.6, price: 56, rarity: 3, fight: 'runner', strength: 0.66, shape: 'deep', pattern: 'stripe', colors: { body: '#3f6e7e', belly: '#e6eef0', fin: '#2e5462', mark: '#22424e' }, blurb: 'Runs for the wreck the second it is hooked.' },
  { id: 'goby', name: 'Jetty Goby', zones: ['wreck', 'shallows'], hours: [6, 20], wMin: 0.1, wMax: 0.45, price: 22, rarity: 1, fight: 'dart', strength: 0.1, shape: 'round', pattern: 'bars', colors: { body: '#6e7a6a', belly: '#dde2d2', fin: '#55624f', mark: '#3c4a38' }, blurb: 'Tiny landlord of every piling.' },
  { id: 'ray', name: 'Estuary Ray', zones: ['channel'], hours: [12, 20], wMin: 3, wMax: 11, price: 62, rarity: 4, fight: 'diver', strength: 0.8, shape: 'flat', pattern: 'spots', colors: { body: '#5e6e7a', belly: '#eef2f2', fin: '#48565f', mark: '#c9d8de' }, blurb: 'A flying carpet that hates being flown.' },
  { id: 'salmon', name: 'Cinder Salmon', zones: ['channel', 'reeds'], hours: [6, 10], wMin: 1.8, wMax: 6.5, price: 78, rarity: 4, fight: 'jumper', strength: 0.74, shape: 'slim', pattern: 'spots', colors: { body: '#8a5a52', belly: '#f2ddd2', fin: '#6e453e', mark: '#3a2a28' }, blurb: 'Runs upstream at dawn, burning orange.' },
  { id: 'tench', name: 'Velvet Tench', zones: ['reeds', 'shallows'], hours: [15, 20], wMin: 0.9, wMax: 3.4, price: 46, rarity: 3, fight: 'brute', strength: 0.52, shape: 'round', pattern: 'plain', colors: { body: '#3e5e3a', belly: '#cfe0ae', fin: '#2e482c', mark: '#d94f2f' }, blurb: 'Green velvet, red eyes, dusk feeder.' },
  { id: 'kingfisher_bait', name: 'Azure Shiner', zones: ['shallows', 'reeds'], hours: [8, 15], wMin: 0.12, wMax: 0.5, price: 48, rarity: 3, fight: 'dart', strength: 0.2, shape: 'slim', pattern: 'stripe', colors: { body: '#2f7fc9', belly: '#e8f2fa', fin: '#22649e', mark: '#ffd94a' }, blurb: 'Blue enough to argue with the sky.' },
  { id: 'leviathan', name: 'Slackwater Leviathan', zones: ['wreck'], hours: [18, 20], wMin: 14, wMax: 30, price: 160, rarity: 5, fight: 'brute', strength: 0.97, shape: 'long', pattern: 'glow', colors: { body: '#24384e', belly: '#8fb6c9', fin: '#182838', mark: '#ffd94a' }, blurb: 'The ledger has one page left for this.' },
  { id: 'moonfish', name: 'Moonfish', zones: ['channel', 'wreck'], hours: [18, 20], wMin: 1.5, wMax: 5.0, price: 110, rarity: 5, fight: 'jumper', strength: 0.68, shape: 'deep', pattern: 'glow', colors: { body: '#c9d4e6', belly: '#f6f9fd', fin: '#9fb2cc', mark: '#7ef0c9' }, blurb: 'Rises with the moon, silver as a coin.' },
];

export const JUNK = [
  { id: 'boot', name: 'Sodden Boot', price: 2, rarity: 1, shape: 'boot', blurb: 'Left foot. Always the left foot.' },
  { id: 'can', name: 'Rusted Tin', price: 1, rarity: 1, shape: 'can', blurb: 'Once held beans. Now holds secrets.' },
  { id: 'bottle', name: 'Message Bottle', price: 15, rarity: 2, shape: 'bottle', blurb: 'The note reads: "fish more."' },
];

export const speciesById = (id) => SPECIES.find((s) => s.id === id) || JUNK.find((s) => s.id === id);

// Baits: affinity multiplies species weights by tag match (zone or rarity band).
export const BAITS = [
  { id: 'worm', name: 'Garden Worm', cost: 1, pack: 10, packCost: 8, desc: 'Honest. Everything nibbles.', affinity: {} },
  { id: 'shrimp', name: 'Brine Shrimp', cost: 3, pack: 8, packCost: 20, desc: 'Shallows & reeds love it.', affinity: { shallows: 1.8, reeds: 1.6 } },
  { id: 'spinner', name: 'Copper Spinner', cost: 5, pack: 6, packCost: 26, desc: 'Flash for hunters: pike, bass, trout.', affinity: { hunter: 2.6 } },
  { id: 'glowgrub', name: 'Glow Grub', cost: 6, pack: 6, packCost: 32, desc: 'Dusk magic for rare deep fish.', affinity: { rare: 3.0, channel: 1.5, wreck: 1.5 } },
  { id: 'royal', name: 'Royal Roe', cost: 10, pack: 4, packCost: 38, desc: 'Koi & legends cannot resist.', affinity: { rare: 5.0 } },
];

export const RODS = [
  { name: 'Bamboo Cane', cost: 0, power: 0.55, biteWindow: 0.85, desc: 'Grandfather\'s. Bends like a rumour.' },
  { name: 'Reedwood Rod', cost: 60, power: 0.75, biteWindow: 1.0, desc: 'Longer casts, kinder strike window.' },
  { name: 'Carbon Ledger', cost: 160, power: 0.95, biteWindow: 1.15, desc: 'Feather-light, casts to the wreck.' },
  { name: 'Tidecaller', cost: 380, power: 1.15, biteWindow: 1.3, desc: 'The estuary answers when it flexes.' },
];
export const LINES = [
  { name: 'Twine', cost: 0, strength: 62, desc: 'Snaps if you bully it.' },
  { name: 'Braided Line', cost: 50, strength: 82, desc: 'Forgives a hard run.' },
  { name: 'Harbour Cable', cost: 140, strength: 105, desc: 'Nearly unbreakable. Nearly.' },
];
export const CREELS = [
  { name: 'Small Creel', cost: 0, capacity: 8, desc: 'Holds 8 fish.' },
  { name: 'Wicker Creel', cost: 70, capacity: 14, desc: 'Holds 14 fish.' },
  { name: 'Cold Box', cost: 180, capacity: 24, desc: 'Holds 24 fish, keeps them fresh.' },
];
export const LANTERN = { name: 'Boat Lantern', cost: 90, desc: 'Dusk bite rate +60%, fireflies included.' };
