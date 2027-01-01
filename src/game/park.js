// A park with a sign at its gate: no litter, and no warp portals, please. One layout three times over, every bend of it the same: as it ought to be; when
// something's wrong; and what comes of it ( LATER in tracks.js, routeOf in race.js: which lap is on which).
//   park( lay )  → [ Sunny Meadows, the same gone odd, the same gone to hell ]     mood: 0, 1, 2
const ramp = ( s, gap = 22 ) => ( { s, len: 11, rise: 2.8, gap } );
/** rocks out of the sky, the mark where each will land there before it: [ s, u ] */
const meteors = ( every, ...l ) => l.map( ( [ s, u ], i ) => ( { kind: 'bomb', look: 'meteor', s, u, r: 3.4, every, phase: ( i * 0.37 ) % 1, up: 46 } ) );
const sheep = ( every, ...l ) => l.map( ( [ s, u, by ], i ) => ( { kind: 'cross', s, u, by, every: every + ( i % 3 ) * 0.7, phase: ( i * 0.29 ) % 1, r: 1.4 } ) );
const spouts = ( every, ...l ) => l.map( ( [ s, u ], i ) => ( { kind: 'geyser', s, u, r: 2.6, up: 17, every, phase: ( i * 0.4 ) % 1 } ) );
const imps = ( ...l ) => l.map( ( [ s, u, by, every ], i ) => ( { kind: 'bat', s, u, by, every, phase: ( i * 0.37 ) % 1, r: 1.3 } ) );
const BEND = [ 6.5, 8.4, 14.8, 21.1, 24.1, 25.8, 26.5, 26.2, 24.8, 22.2, 15.3, 8.3, 6.5 ];
const BANK = 30, SPAN = 150; // m: from the river to where the road's as it was; the bridge
const runes = ( every, ...l ) => l.map( ( [ s, u, phase, r = 3.6 ] ) => ( { kind: 'rune', s, u, r, every, phase } ) );
/** rows of them across, every other one alight at a time */
const rows = ( every, us, ...at ) => at.flatMap( ( s, j ) => us.map( ( u, i ) => ( { kind: 'rune', s, u, r: 3.6, every, phase: ( ( i + j ) % 2 ) * 0.5 } ) ) );
// ---- what's under it all. Closed by itself, by its own two free ones: it comes up just over the river from where it went down
const rail = { coaster: true };
export const below = [
	{ dive: 90, r: 30, w: 8, ...rail }, { plunge: 170, twist: 450, w: 8, shaft: true, ...rail, coins: [ { s: 10, n: 30, u: 0, sway: 4, gap: 5 } ] }, { dive: - 90, r: 46, w: 10, ...rail, pads: [ { s: 50, len: 7 } ] },
	// (the forecourt: runes, rank on rank)
	{ go: 60, w: 24, field: true, boxes: [ { s: 48, us: [ - 15, - 9, - 3, 3, 9, 15 ] } ] },
	{ go: 250, turn: - 60, w: 24, field: true, y: - 244, hazards: [ ...rows( 4, [ - 20, - 10, 0, 10, 20 ], 50, 92, 134, 176, 218 ), ...sheep( 5, [ 72, 0, 14 ], [ 156, 0, 14 ] ) ], coins: [ { s: 44, n: 8, u: - 5 }, { s: 86, n: 8, u: 5 }, { s: 128, n: 8, u: - 5 }, { s: 170, n: 8, u: 5 }, { s: 212, n: 8, u: 0 } ], pads: [ { s: 112, len: 7, u: 0, w: 3 }, { s: 196, len: 7, u: - 10, w: 2.6 } ] },
	{ go: 50, w: 9, field: true },
	// (over on its back, and round and down like that)
	{ go: 100, tip: 180, w: 9, y: - 248, ...rail, coins: [ { s: 14, n: 18, u: 0, sway: 3, gap: 4 } ], pads: [ { s: 84, len: 7 } ] },
	{ go: 400, turn: 270, tip: 180, w: 10, y: - 292, ...rail, hazards: runes( 4, [ 60, - 5, 0 ], [ 60, 5, 0.5 ], [ 120, 5, 0.25 ], [ 120, - 5, 0.75 ], [ 180, - 5, 0.5 ], [ 180, 5, 0 ], [ 240, 5, 0.75 ], [ 240, - 5, 0.25 ], [ 300, 0, 0, 4 ], [ 345, - 5, 0.5 ], [ 345, 5, 0 ] ), coins: [ { s: 20, n: 26, u: 0, sway: 5, gap: 5 }, { s: 200, n: 26, u: 0, sway: - 5, gap: 5 } ], boxes: [ { s: 210, us: [ - 6, 0, 6 ] } ], pads: [ { s: 96, len: 7, u: 4, w: 2.2 }, { s: 276, len: 7, u: - 4, w: 2.2 } ] },
	{ go: 100, tip: 360, w: 9, y: - 292, ...rail },
	{ free: true, w: 10, tip: 360, ...rail, pads: [ { s: 20, len: 7 } ] },
	// (a loop; and along a wall, things coming across it)
	{ loop: 27, over: 26, w: 9, ...rail }, { go: 60, w: 9, ...rail, boxes: [ { s: 34 } ] },
	{ go: 80, tip: 270, w: 9, y: - 284, ...rail }, { go: 220, turn: - 100, tip: 270, w: 9.5, y: - 278, ...rail, hazards: [ ...imps( [ 50, 0, 7, 4.6 ], [ 150, 0, 7, 5 ] ), ...runes( 3.6, [ 90, - 4.5, 0 ], [ 104, 4.5, 0.4 ], [ 186, 4.5, 0.2 ], [ 200, - 4.5, 0.6 ] ) ], coins: [ { s: 30, n: 30, u: 0, sway: 5, gap: 5.4 } ], pads: [ { s: 120, len: 7 } ] }, { go: 80, tip: 360, w: 9, y: - 286, ...rail },
	// (over what's left of a bridge, through burning hoops)
	{ free: true, w: 10, tip: 360, ...rail, ramps: [ ramp( 60, 24 ) ], hoops: [ { s: 84, u: 0, h: 4.4, r: 3.4, fire: true, coins: 6 } ], pads: [ { s: 38, len: 7 } ] },
	// (round and round, down the inside of a funnel)
	{ spiral: [ 74, 40 ], turns: - 1.25, y: - 352, w: 9.5, ...rail, hazards: runes( 4, [ 90, 4.5, 0 ], [ 150, - 4.5, 0.3 ], [ 210, 4.5, 0.6 ], [ 270, - 4.5, 0.9 ], [ 330, 4.5, 0.2 ] ), coins: [ { s: 40, n: 30, u: 0, sway: - 4, gap: 5 }, { s: 230, n: 24, u: 0, sway: 4, gap: 5 } ], boxes: [ { s: 180, us: [ - 5, 0, 5 ] } ] },
	{ go: 120, turn: - 110, w: 9, y: - 358, ...rail, pads: [ { s: 100, len: 7 } ] }, { go: 60, w: 8, y: - 358, ...rail, pads: [ { s: 30, len: 7 } ] },
	// (and out, the way fire goes)
	{ dive: - 90, r: 46, w: 8, ...rail, pads: [ { s: 24, len: 7 }, { s: 60, len: 7 } ] }, { plunge: 358 + 6 - 46 - 30, twist: - 360, w: 8, shaft: true, ...rail, pads: [ 20, 60, 100, 140, 180, 220, 260 ].map( ( s ) => ( { s, len: 7 } ) ), coins: [ { s: 12, n: 38, u: 0, sway: 4, gap: 6 } ] }, { dive: 90, r: 30, w: 9, ...rail, ramps: [] }
];
const layout = ( m, fixed = [] ) => { let j = 0; return stretches( m ).map( ( q, i, l ) => ( fixed.length && q.free && ! below.includes( q ) ? { ...q, free: false, go: fixed[ j ++ ] } : q ) ); };
const stretches = ( m ) => { const by = ( ...l ) => l[ m ], hell = m === 2; return [
	// (in at the gate, past the sign, and under the first windmill)
	{ go: 170, w: 10, boxes: [ { s: 78 } ], pads: [ { s: 124, len: 7 } ], sights: [ { kind: 'ranger', s: 38, u: 20 }, { kind: 'cottage', s: 84, u: - 25 }, { kind: 'cottage', s: 112, u: 27 } ] },
	{ go: 95, turn: 75, w: 9.5, coins: [ { s: 16, n: 16, u: 5 } ] },
	{ go: 150, w: 10, hazards: by( [], [], meteors( 6, [ 124, - 4 ], [ 130, 5 ] ) ), sights: [ { kind: 'mill', s: 76 } ], coins: [ { s: 30, n: 7, u: - 4 }, { s: 84, n: 7, u: 4 } ], pads: [ { s: 62, len: 7 } ] },
	// (over the hills, with the sheep)
	{ go: 60, w: 28, field: true, boxes: [ { s: 50, us: [ - 18, - 11, - 4, 4, 11, 18 ] } ] },
	{ go: 340, turn: 25, w: 28, field: true, mounds: [ { s: 52, u: 0, r: 17, h: 4 }, { s: 118, u: - 15, r: 17, h: 4.4 }, { s: 130, u: 16, r: 16, h: 4 }, { s: 194, u: 1, r: 18, h: 4.8 }, { s: 262, u: - 14, r: 17, h: 4.2 }, { s: 272, u: 15, r: 16, h: 4 } ],
		rocks: [ [ 24, 15 ], [ 28, - 17 ], [ 88, 5 ], [ 92, - 25 ], [ 158, - 4 ], [ 164, 24 ], [ 226, 8 ], [ 230, - 20 ], [ 304, 2 ] ].map( ( [ s, u ] ) => ( { s, u, r: 1.4 } ) ),
		hazards: [ ...sheep( by( 13, 13, 5.6 ), [ 84, - 8, 7 ], [ 160, 9, 8 ], [ 228, - 6, 9 ], [ 306, 12, 7 ], [ 308, - 12, 7 ] ), ...by( [], [], [ ...meteors( 5.4, [ 92, 15 ], [ 152, - 16 ], [ 236, 20 ], [ 300, - 2 ] ), ...spouts( 4, [ 166, - 15 ], [ 96, - 5 ] ) ] ) ],
		springs: hell ? [] : [ { s: 166, u: - 15, r: 2.6, up: 17 } ],
		coins: [ { s: 38, n: 9, u: 0, arc: 2.6 }, { s: 106, n: 9, u: - 15, arc: 2.6 }, { s: 118, n: 9, u: 16, arc: 2.6 }, { s: 180, n: 10, u: 1, arc: 3 }, { s: 250, n: 9, u: - 14, arc: 2.6 }, { s: 260, n: 9, u: 15, arc: 2.6 } ], pads: [ { s: 74, len: 7, u: 8, w: 2.4 }, { s: 150, len: 7, u: 4, w: 2.4 }, { s: 222, len: 7, u: 0, w: 2.4 }, { s: 318, len: 7, u: 0, w: 3 } ], sights: [ { kind: 'board', id: 0, s: 30, u: 39 } ] },
	{ go: 50, w: 9, field: true },
	// (up into the hills: left, and right)
	{ go: 115, turn: - 95, w: 9, y: 9, coins: [ { s: 22, n: 20, u: - 5 } ] },
	{ go: 40, w: 9, boxes: [ { s: 22 } ] },
	{ go: 160, turn: 140, w: 9, y: 17, coins: [ { s: 34, n: 26, u: 5 } ] },
	// (the ridge: nothing to see here; then a crack; then no road at all)
	{ go: 350, w: 9.5, y: 17, ...( hell ? { hazards: [ ...meteors( 5.2, [ 168, - 4 ], [ 176, 4 ], [ 300, 0 ] ), ...imps( [ 214, 0, 7, 5 ] ), ...rows( 3.8, [ - 6.4, 0, 6.4 ], 246, 276 ) ], boxes: [ { s: 192 } ] } : { boxes: [ { s: 210 } ] } ), ramps: hell ? [ ramp( 76 ) ] : [], holes: m === 1 ? [ { s: 88, len: 5, u: - 4, w: 2.4, crack: true } ] : [], pads: [ { s: 54, len: 7 } ], coins: [ ...( hell ? [ { s: 88, n: 7, u: 0, arc: 2.4, h: 1.6 } ] : [ { s: 74, n: 9, u: 3 } ] ), { s: 140, n: 8, u: - 3 } ], sights: [ { kind: 'board', id: 1, s: 40, u: 18 } ] },
	{ go: 130, turn: - 75, w: 9, y: 1.4, coins: [ { s: 24, n: 22, u: - 5 } ] },
	// (the big lake)
	{ go: 70, y: - 0.6, w: 16, sea: true, boxes: [ { s: 56, us: [ - 10, - 5, 5, 10 ], h: 0.6 } ] },
	{ go: 330, turn: 75, w: 17, sea: true, waves: [ { s: 30, len: 280, every: by( 80, 70, 62 ), high: by( 1, 1.3, 1.6 ), speed: by( 4, 5, 7 ) } ],
		rocks: hell ? [ [ 66, 2 ], [ 128, - 9 ], [ 190, 7 ], [ 250, - 3 ] ].map( ( [ s, u ] ) => ( { s, u, r: 1.8, look: 'spire' } ) ) : [], hazards: hell ? [ ...spouts( 4, [ 92, - 7 ], [ 158, 4 ], [ 222, - 8 ] ), ...imps( [ 110, 4, 9, 6 ], [ 206, 0, 11, 6.6 ] ), ...meteors( 6, [ 142, 11 ], [ 268, 8 ] ) ] : [],
		coins: [ { s: 34, n: 8, u: 8 }, { s: 98, n: 8, u: 6 }, { s: 152, n: 8, u: - 5 }, { s: 212, n: 8, u: 4 }, { s: 266, n: 8, u: - 5 } ], pads: [ { s: 20, len: 7, u: 0, w: 2.6 }, { s: 116, len: 7, u: 5, w: 2.6 }, { s: 200, len: 7, u: - 3, w: 2.6 }, { s: 290, len: 7, u: 0, w: 2.6 } ] },
	{ go: 70, y: 1.2, w: 9.5, sea: true },
	// (round a pond; or over it: by a boardwalk, and when that's gone, on what the lava has for a skin)
	{ go: 80, w: 8, y: 3.4, pads: [ { s: 26, len: 7 } ], shorts: [ { s: 50, len: 180, us: BEND, w: hell ? 3.2 : 3.6, look: hell ? 'crust' : 'boards', coins: 14, ...( hell ? { kick: [ [ 0.3, 0.38 ], [ 0.62, 0.7 ] ] } : {} ) } ], sights: [ { kind: 'board', id: 2, s: 12, u: - 17 } ] },
	{ go: 115, turn: 125, w: 8, coins: [ { s: 24, n: 20, u: - 4.5 } ], hazards: hell ? meteors( 5, [ 50, - 3 ], [ 88, 3 ] ) : [] },
	{ go: 60, w: 9, y: 4.5, boxes: [ { s: 36 } ] },
	// (a long way straight on; and hell has something up there for it, from here to the river)
	{ free: true, w: hell ? 11 : 9, y: 5, boss: hell, coins: [ { s: 30, n: 9, u: 4 }, { s: 330, n: 12, u: 0, sway: 5 } ], ...( hell ? { hazards: [ ...rows( 4, [ - 7.4, 0, 7.4 ], 150, 186 ), ...rows( 4, [ - 7.4, 0, 7.4 ], 430, 466 ) ], ramps: [ { s: 236, len: 12, rise: 3 } ], hoops: [ { s: 264, u: 0, h: 4.4, r: 3.4, fire: true, coins: 6 } ], pads: [ { s: 214, len: 7 }, { s: 400, len: 7 } ], boxes: [ { s: 112 } ] } : { pads: [ { s: 250, len: 7 } ] } ) },
	// (the wood: along the ground, or up among the crowns. That's seen better days, by the last lap)
	{ boss: hell, go: 70, w: 15, y: 5, pads: [ { s: 50, len: 7, u: - 5, w: 2.6 } ] },
	{ boss: hell, go: 280, turn: - 30, w: 15, y: 5, decks: hell ? [ { s: 10, len: 112, at: [ [ 0, 9, - 0.1, 3.4 ], [ 0.42, 9, 5.4, 3.4 ], [ 0.88, 9.4, 6, 3.6 ], [ 1, 9.4, 7.4, 3.6 ] ] }, { s: 140, len: 120, at: [ [ 0, 9.4, 5, 4 ], [ 0.5, 8.6, 5, 3.6 ], [ 1, 9, - 0.1, 3.6 ] ] } ] : [ { s: 10, len: 250, at: [ [ 0, 9, - 0.1, 3.4 ], [ 0.2, 9, 5.4, 3.4 ], [ 0.5, 9.4, 6.2, 3.6 ], [ 0.8, 8.6, 5.4, 3.4 ], [ 1, 9, - 0.1, 3.4 ] ] } ],
		rocks: [ [ 42, - 9 ], [ 78, - 1 ], [ 84, - 14 ], [ 126, - 6 ], [ 172, - 12 ], [ 176, 0 ], [ 224, - 5 ] ].map( ( [ s, u ] ) => ( { s, u, r: 1.4, look: hell ? 'burnt' : 'round' } ) ), hazards: [ ...sheep( by( 12, 12, 5.4 ), [ 104, - 8, 5 ], [ 200, - 7, 6 ] ), ...( hell ? meteors( 5.6, [ 58, - 7 ], [ 148, - 4 ], [ 240, - 11 ] ) : [] ) ],
		coins: [ { s: 62, n: 10, u: 9 }, { s: hell ? 168 : 130, n: 12, u: 9 }, { s: 54, n: 6, u: - 4, low: true }, { s: 196, n: 7, u: - 2, low: true } ], boxes: [ { s: 92, us: [ 7.4, 11 ] }, { s: 150, us: [ - 11, - 4 ], low: true } ], pads: [ { s: 100, len: 7, u: - 11, w: 2.2 }, { s: 250, len: 7, u: - 6, w: 2.4 } ] },
	{ go: 60, w: 9.5, boss: hell },
	{ boss: hell, go: 105, turn: 90, w: 9.5, coins: [ { s: 18, n: 18, u: 5 } ] },
	{ boss: hell, go: 120, turn: - 105, w: 9.5, coins: [ { s: 24, n: 20, u: - 5 } ] },
	// (the farm; and a windmill that stands too near the road)
	{ boss: hell, go: 290, w: 10.5, y: 5, ramps: hell ? [ ramp( 198, 24 ) ] : [ { s: 198, len: 10, rise: 2.4, u: 5, w: 3 } ], hazards: [ { kind: 'wheel', look: 'mill', s: 112, u: 0, hub: by( 12.4, 12, 11.6 ), r: 11, spokes: 4, every: by( 22, 18, 12 ) }, ...sheep( by( 12, 12, 5 ), [ 60, 0, 7 ], ...( hell ? [] : [ [ 160, 0, 7 ] ] ) ), ...( hell ? imps( [ 152, 0, 8, 5 ] ) : [] ) ],
		boxes: [ { s: 138 } ], coins: [ { s: 76, n: 7, u: 5 }, hell ? { s: 211, n: 7, u: 0, arc: 2.4, h: 1.6 } : { s: 154, n: 7, u: - 4 } ], pads: [ { s: 16, len: 7 }, { s: 178, len: 7, u: hell ? 0 : 5, w: 2.6 } ], sights: [ { kind: 'cottage', s: 36, u: 27 }, { kind: 'cottage', s: 176, u: - 28 }, { kind: 'board', id: 3, s: 84, u: - 19 } ] },
	// (and here, on the last lap only, the ground has opened: there's a way through)
	{ boss: hell, go: 80, w: 8, y: 6, ...( hell ? { shorts: [ { s: 50, len: 180, us: BEND, w: 3.2, look: 'crust', coins: 16, kick: [ [ 0.2, 0.28 ], [ 0.45, 0.53 ], [ 0.7, 0.78 ] ] } ] } : {} ) },
	{ boss: hell, go: 115, turn: 125, w: 8, coins: [ { s: 24, n: 20, u: - 4.5 } ], hazards: hell ? imps( [ 62, - 2, 5, 5 ] ) : [] },
	{ boss: hell, free: true, w: 9.5, y: 6, boxes: [ { s: 26 } ] },
	// (the river, and the bridge over it. On the last lap it's out, and what runs there isn't water: nose down, straight through that, and below)
	...( hell ? [ { go: BANK, w: 9, y: 6, pads: [ { s: 4, len: 7 } ], sights: [ { kind: 'board', id: 4, s: 4, u: - 17 } ], gorge: { s: BANK, on: SPAN / 2, half: SPAN / 2 + 4, long: 260 } }, ...below, { go: BANK, w: 9.5, y: 6 } ]
		: [ { go: BANK, w: 9.5, y: 6, sights: [ { kind: 'board', id: 4, s: 4, u: - 17 } ], gorge: { s: BANK, on: SPAN / 2, half: SPAN / 2 + 4, long: 260 } }, { go: SPAN, w: 9.5, y: 6, span: true, coins: [ { s: 30, n: 16, u: 0, sway: 5 } ], holes: m ? [ { s: 92, len: 5, u: 4.4, w: 2.4 } ] : [], pads: [ { s: 50, len: 7, u: - 4, w: 2.6 } ] }, { go: BANK, w: 9.5, y: 6 } ] ),
	{ go: 75, turn: 10, w: 10, y: 4, coins: [ { s: 14, n: 12, u: 5 } ] },
	{ go: 100, w: 10, y: 4, pads: [ { s: 8, len: 7 } ] }
]; };
/** (what's above is the same to the metre: the last one's own free ones are as long as the first's came out) */
export const park = ( lay ) => {

	const SIZE = { w: 10, y: 4 }, l = layout( 0 ), calm = lay( l, SIZE ), fixed = l.flatMap( ( q, i ) => ( q.free ? [ calm.marks[ i + 1 ] - calm.marks[ i ] ] : [] ) );
	return [ [ 'Sunny Meadows', 'park', 0x8fe05a, 'A quiet drive in the country. Please don\'t litter' ], [ 'Sunny Meadows?', 'uneasy', 0xffb04a, '' ], [ 'Sunny Meadows :)', 'hell', 0xff3a1a, '' ] ]
		.map( ( [ name, theme, tint, about ], mood ) => ( { name, theme, tint, about, mood, seed: 47, water: - 0.6, land: 'hills', high: 30, by: mood === 2 ? { bomb: 'Meteor!', cross: 'Rammed!', bat: 'Forked!', rune: 'Incinerated!', beam: 'Glared at!', fire: 'Fireball!', bite: 'Chomped!' } : { cross: 'Baa!' }, ...( mood ? { hidden: true } : { later: [ 1, 2 ] } ), ...( mood === 2 ? { under: - 8, rush: 0.5 } : {} ), ...( mood ? lay( layout( mood, mood === 2 ? fixed : [] ), SIZE ) : calm ) } ) );

};
