// What a track is made of, by s ( along ), u ( across ) and h ( over it ): its floor wherever there's one, holes, bridges over it, hills,
// waves, and what's in the way or throws you up. Only asked about, never changed: anything that moves goes by one clock ( clock.t, s ), the
// same for everyone in a race, so nobody has to be told. No three.js.
//
//   decks:   [ { s, len, at: [ [ k (0 … 1), u, h, w ], … ], solid? } ]       another road over the first: a bridge, a way up along a wall
//   blasters: [ { s, us, h } ]     boxes with a blaster in them (items.js)
//   ramps:   [ { s, len, rise, gap?, u?, w? } ]                     no u: right across; gap: then no road for so far
//   holes:   [ { s, len, u, w } ]    open: [ { s, len } ] (no walls: over the edge)          both: down, and out for a moment
//              ( every, phase: a piece of a bridge that falls and is put back: there's a hole only while C.fallen( q ) )
//   rides:   [ { s, len, u, h, w, speed, long, gap } ]   trains going the way you go, one after another on a rail at u, each long m and gap m behind the last: their roofs, h up, are a floor. With rise: trucks with a ramp for a back, so much higher at the front: off it they fly. With tip: [ m, up ]: a ramp on the front of the roof, and kick: m of boost before it, to leap the gap by
//   mounds:  [ { s, u, r, h } ]      hills to jump off            springs: [ { s, u, r, up } ]    thrown up at up m/s
//   shorts:  [ { s, len, us, w, look?, gap?, rise?, caps?, coins?, kick?: [ [ k, k ] ] (boosts on it) } ]        a way off the road, over the inside of a bend, and a drop on both sides: us: how far across,
//              at even steps along it (drawn smooth: near them, not through them). A deck ( gap: [ k, k ]: none there, and up by rise before it, and land: how wide where they come down ), or caps: up, and it's small bouncy ones. The wall's open only
//              where it leaves and comes back ( q.open( s ) ); between, a rail on each side holds them ( q.wide( s ): how far from its middle )
//   rocks:   [ { s, u, r, look?, h? } ]  to go round (look: which of props.js's, if not the place's own; h: its middle's that high, in the way of who flies; tall: a tower, however high they are)
//   bouncy:  [ { s, len, up? } ]     no road, only caps ( C.caps: [ { s, u, r, up } ] ), side by side, some missing: up you go, wherever you land
//   waves:   [ { s, len, every, high, speed } ]                              coming at you
//   hazards: [ { kind: 'cross', s, u, by, every, r } ]                      to and fro across      (every: s)
//            [ { kind: 'roll', s, len, u, by, every, r } ]                  down the road at you, one every so often
//            [ { kind: 'stomp', s, u, r, every, phase } ]                   down on you: don't be under it
//            [ { kind: 'geyser', s, u, r, up, every, phase } ]              up with you: be on it
//            [ { kind: 'chase', s, len, u, by, every, r } ]                 down the road the way you go: len / every m/s
//            [ { kind: 'swing', s, u, r, every, phase, reach? } ]           to and fro over the road from HANG up: low only in the middle of it (reach: rad, if not REACH)
//            [ { kind: 'spikes', s, u, r, every, phase } ]                  up out of the floor, and gone again; they peep out first
//            [ { kind: 'twister', s, u, by, every, r, up } ]                to and fro across, and up with you
//            [ { kind: 'mine', s, u, r, by?, every? } ]                    lying there; throws you up
//            [ { kind: 'swan', s, len, u, by, every, r } ]                  round and round on the water, len long and by to either side
//            [ { kind: 'train', s, len, u, by, every, r } ]                 a car of a runaway train, down the track at you on one side of it, on the other the next time
//            [ { kind: 'crossing', s, u, by, every, way, r } ]              a car of a train straight across the road, from by m to one side to by m to the other ( way: + to the right )
//            [ { kind: 'wheel', s, u, hub, r, spokes, every } ]             a great wheel across the way, turning, its hub so high: to be jumped through, between two spokes ( C.wheel )
//            [ { kind: 'comet', s, u, h, by, every, r } ]                a rock with a tail, to and fro across, h up: in the way of who flies
//            [ { kind: 'car', s, len, u, way, every, r } ]                  traffic, on one line all along: the way you go, or at you ( way: + 1, - 1 )
//            [ { kind: 'die', s, u, by, every, r } ]                        a die rolled to and fro across
//            [ { kind: 'orb', s, len, u, by, every, r } ]                   a roulette wheel's ball, round and round: len long, by to either side
//            [ { kind: 'slot', s, every } ]                                 a slot machine right across: three reels, one of them down at a time ( C.reel ): through there, it pays ( C.slot )
//            [ { kind: 'flipper', s, u, side, long, every, phase } ]        a pinball flipper, on a pin at u, reaching in from that side; in its way there's a throw in it ( C.arm )
//            [ { kind: 'ghost' | 'bat' | 'coffin', s, u, h?, by, every, r } ]  to and fro across, as 'cross'
//            [ { kind: 'waltz', s, len, u, by, every, r } ]                 a pair of ghosts dancing round and round, as an 'orb' goes
//            [ { kind: 'axe', s, u, side, every, phase, r } ]               a suit of armour at that side of the road lets its axe fall across it, its blade coming down at u
//            [ { kind: 'hand', s, u, r, every, phase } ]                    up out of the ground, as 'spikes'
//            [ { kind: 'rune', s, u, r, every, phase } ]                    a circle on the floor: it glows for WARN s, then it's a pillar of fire for BURN s
//            [ { kind: 'jelly', … } ] a jellyfish, as 'ghost'; [ { kind: 'clam', … } ] a great clam that snaps shut, as 'hand'; [ { kind: 'arm', … } ] an octopus's, as 'axe' (deep-view.js)
//   spins:   [ { s, r, rate } ]     a table that turns, about the road's middle at s: it takes whoever's on it round, rad/s
//   songs:   [ { s, name } ]        from there on that's what plays, not the place's own
//   walls:   [ { s, len, n, every, u?, by, gate } ]                       n of them, one after another down the road at you, right across it, each with a hole gate m to
//              either side of its middle, somewhere else each time ( kind: 'wall' ): through it, or through the wall
//   blimps:  [ { s, len, n, every, phase?, abreast?, u?, by?, r?, up?, side? } ]             an airship: along over the road, up m high, dropping n times abreast bombs as it goes, by m to either
//              side; then back round beside it, and again. Each bomb is a hazard ( kind: 'bomb' ): it falls for FALL s, and where it lands r m go up for BLAST s
//   winds:   [ { s, len, u, h, r?, round?, turns? } ]                      in the air, a stream that carries whoever's in it, fast; its middle goes round turns times, round m out
//   gales:   [ { s, len, side, every?, phase?, push? } ]                   a great fan beside the road, blowing across it toward side ( + right ), and not, and again
//   createCourse( T, def )  → { surf( s, u, h, o ) → { h, kind } (kind: ROAD, SEA, FIELD, DECK; h null: none), … }
const { max, min, abs, cos, sin, atan2, hypot, PI, floor, sign } = Math;
export const clock = { t: 0 }, ROAD = 0, SEA = 1, FIELD = 2, DECK = 3, STEP_UP = 0.6;
export const WAYS = [ - 1, - 0.5, 0, 0.5, 1 ], FOAM = 6.5; // where a wall's hole can be; m: how high it is
export const WARN = 1.3, BURN = 0.75; // s: a rune glows, then burns
export const FALL = 1.5, BLAST = 0.35, OVER = 0.62; // s, s; how much of its round a blimp is over the road
export const LONG_WAVE = 9, SIDES = 0.9, HANG = 11, REACH = 1.05; // (HANG: m, what a swing hangs from; REACH: how far it swings, rad)  // m: a wave, from its crest to where it's flat; a kart, from its middle to its side
const FLOATS = new Set( [ 'ghost', 'bat', 'coffin', 'jelly' ] ), SHAKE = 0.5, FELL = 0.62, BACK = 0.94; // (of its round: a piece of bridge shakes, falls, is back)
const CUT = 32, ease = ( k ) => k * k * ( 3 - 2 * k ), mod = ( v, n ) => ( v % n + n ) % n;

/** where a blimp is at t: { s, u, h } (its corners rounded off) */
export function airship( q, t = clock.t, o = {} ) {

	o.s = o.u = o.h = 0;
	for ( let i = - 3; i <= 3; i ++ ) { const a = ( t + i * 0.3 ) / q.every + q.phase, k = a - Math.floor( a ), j = ( k - OVER ) / ( 1 - OVER ), out = j > 0 ? sin( PI * j ) : 0; o.s += ( q.s + q.len * ( j > 0 ? 0.5 + 0.5 * cos( PI * j ) : k / OVER ) ) / 7; o.u += ( q.u + q.side * 58 * out ) / 7; o.h += ( q.up + 10 * out ) / 7; }
	return o;

}
/** how hard a gale blows at t, 0 … 1 */
export const blows = ( q, t = clock.t ) => { const a = t / ( q.every ?? 4 ) + ( q.phase ?? 0 ), k = ( a - Math.floor( a ) ) * ( q.every ?? 4 ), on = ( q.every ?? 4 ) * 0.5; return max( 0, min( 1, k * 3, ( on - k ) * 3 ) ); };

/** a piece of a bridge that falls: { fallen, shake (0 … 1), drop (0 … 1: how far gone) } at t */
export const crumble = ( q, t = clock.t, o = {} ) => { const a = t / q.every + ( q.phase ?? 0 ), k = a - Math.floor( a ); o.fallen = k > FELL && k < BACK; o.shake = k > SHAKE && k < FELL ? ( k - SHAKE ) / ( FELL - SHAKE ) : 0; o.drop = k < FELL ? 0 : k < BACK ? min( 1, ( k - FELL ) * q.every / 0.9 ) : 0; o.back = k > BACK ? ( 1 - k ) / ( 1 - BACK ) : 0; return o; };
/** a slot machine's i-th reel ( 0 … 2, from the left ) at t: how far down it is, 0 … 1. The next is down before the last comes up: there's always a way */
export const reel = ( q, i, t = clock.t ) => { const n = REELS.length, a = ( t / q.every + ( q.phase ?? 0 ) ) * n, j = floor( a ), k = a - j, on = REELS[ mod( j, n ) ] === i, next = REELS[ mod( j + 1, n ) ] === i, was = REELS[ mod( j - 1, n ) ] === i; return on ? 1 : next ? ease( max( 0, min( 1, ( k - 0.8 ) / 0.18 ) ) ) : was ? 1 - ease( min( 1, k / 0.18 ) ) : 0; };
/** which of its reels is at u */
export const column = ( q, u ) => max( 0, min( 2, floor( ( u / q.half + 1 ) * 1.5 ) ) );
const REELS = [ 1, 0, 2, 1, 2, 0 ];
/** a flipper at t: how far it's swung, 0 … 1, and is it swinging? Down it lies the way the road goes, up against it: { s, u } its tip's from its pin */
export const arm = ( q, t = clock.t, o = {} ) => { const a = t / q.every + ( q.phase ?? 0 ), k = ( a - floor( a ) ) * q.every; o.k = k < 0.16 ? k / 0.16 : k < 0.5 ? 1 : k < 0.9 ? 1 - ( k - 0.5 ) / 0.4 : 0; o.fast = k < 0.2; const A = 0.5 - o.k; o.s = q.long * sin( A ); o.u = - q.side * q.long * cos( A ); return o; };
const gone = ( q ) => ! q.every || crumble( q, clock.t, piece ).fallen, piece = {};

export function createCourse( T, def ) {

	const L = T.L, wrap = ( s ) => mod( s, L );
	const ramps = ( def.ramps ?? [] ).map( ( r ) => ( { ...r, s: wrap( r.s ) } ) ), holes = ( def.holes ?? [] ).map( ( r ) => ( { ...r, s: wrap( r.s ) } ) );
	for ( const r of ramps ) if ( r.gap ) holes.push( { s: r.s + r.len, len: r.gap, u: r.u ?? 0, w: r.w ?? 99, over: true } );
	/** off a lip to trains, v m/s: how hard up, so as to come down on a roof wherever they've got to, not in a gap (g: how fast they fall) */
	const aim = ( s, h, v, g ) => { for ( const r of def.rides ?? [] ) { const each = r.long + r.gap; for ( const slim of [ 0, 1 ] ) for ( const up of [ 8, 9.5, 6.5, 11, 5, 12.5, 3.5, 14, 2, 0.5 ] ) { const t = ( up + Math.sqrt( up * up + 2 * g * max( 0, h - r.h ) ) ) / g, p = mod( s + v * t - r.s - ( clock.t + t ) * r.speed, each ); if ( slim ? p > 1 && p < r.long - 1 : p > 4 && p < r.long - 9 ) return up; } } return 9; };
	// (bridges, and ramps: the same thing, a floor over the floor)
	const tops = [
		...( def.decks ?? [] ).map( ( d ) => { const o = {}; const at = ( s ) => { const k = max( 0, min( 1, ( s - d.s ) / d.len ) ); let i = 0; while ( i < d.at.length - 2 && k > d.at[ i + 1 ][ 0 ] ) i ++; const a = d.at[ i ], b = d.at[ i + 1 ], e = ease( ( k - a[ 0 ] ) / ( b[ 0 ] - a[ 0 ] ) ); o.u = a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * e; o.h = a[ 2 ] + ( b[ 2 ] - a[ 2 ] ) * e; o.w = a[ 3 ] + ( b[ 3 ] - a[ 3 ] ) * e; return o; }; return { ...d, s: wrap( d.s ), at, pts: d.at, kind: DECK, ...( d.kick ? { kick: ( s ) => s > wrap( d.s ) + d.len - d.kick, aim } : {} ) }; } ), // (kick: the last so many m of it a boost)
		...ramps.map( ( r ) => { const o = { u: r.u ?? 0, w: r.w ?? 99, h: 0 }; return { ...r, ramp: true, solid: true, kind: ROAD, at: ( s ) => { o.h = r.rise * ( s - r.s ) / r.len; if ( r.w === undefined ) o.w = T.eave( s ) ? T.at( s ).w + 0.7 : 99; /* (none on a roof's slopes) */ return o; } }; } )
	];
	// (trains to ride: their roofs, wherever they've got to. While the track's being made there are none, so that where its coins hang doesn't hang on when that was)
	let made = false; for ( const r of def.rides ?? [] ) { const o = { u: r.u, h: r.h, w: r.w }, each = r.long + r.gap; tops.push( { ...r, s: wrap( r.s ), kind: DECK, solid: true, train: true, pts: [ [ 0, r.u, r.h, r.w ] ], to( s ) { return r.long - mod( s - this.s - clock.t * r.speed, each ); } /* (how far to its front) */, kick( s ) { return !! r.kick && this.to( s ) < r.kick + r.tip[ 0 ]; }, at: r.tip ? function ( s ) { o.h = r.h + r.tip[ 1 ] * max( 0, 1 - max( 0, this.to( s ) ) / r.tip[ 0 ] ); return o; } : r.rise ? function ( s ) { o.h = r.h + r.rise * min( 1, mod( s - this.s - clock.t * r.speed, each ) / r.long ); return o; } : () => o, here( s ) { return made && mod( s - this.s - clock.t * r.speed, each ) < r.long; } } ); }
	// (shortcuts: u runs smoothly through its us; what's to drive on is only there from where it's off the road)
	const base = ( s ) => T.S[ floor( wrap( s ) / T.STEP ) % T.N ], shorts = ( def.shorts ?? [] ).map( ( d ) => {

		const q = { h: 0, w: 2.4, coins: 0, ...d, s: wrap( d.s ), side: sign( d.us[ d.us.length >> 1 ] ) }, l = d.us, n = l.length - 1, p = ( i ) => l[ max( 0, min( n, i ) ) ];
		q.u = ( s ) => { const x = max( 0, min( n, ( s - q.s ) / q.len * n ) ), i = min( n - 1, floor( x ) ), t = x - i, a = p( i - 1 ), b = p( i ), c = p( i + 1 ), e = p( i + 2 ); return ( ( 1 - t ) ** 3 * a + ( 3 * t ** 3 - 6 * t * t + 4 ) * b + ( - 3 * t ** 3 + 3 * t * t + 3 * t + 1 ) * c + t ** 3 * e ) / 6; };
		const off = ( s ) => abs( q.u( s ) ) + q.w > base( s ).w; q.from = q.s; while ( ! off( q.from ) ) q.from += 0.5; q.to = q.s + q.len; while ( ! off( q.to ) ) q.to -= 0.5;
		const down = q.gap ? q.s + q.len * q.gap[ 1 ] : 0; q.rim = q.caps ? 0.9 * ( q.w + 1 ) : 0;
		q.wide = ( s ) => q.rim || ( ! q.land || s < q.s + q.len * q.gap[ 0 ] ? q.w : q.land + ( q.w - q.land ) * max( 0, min( 1, ( s - down - 85 ) / 45 ) ) );
		q.edge = ( s ) => { const b = base( s ); return b.brink ? b.w + 0.7 : b.wall; }; q.open = ( s ) => abs( q.u( s ) ) - q.wide( s ) < q.edge( s ) + 1.6;
		q.over = ( s ) => !! q.gap && s > q.s + q.len * q.gap[ 0 ] && s < down; 
		// (which way it points there, against the road, and how sharply it bends in all, + right)
		q.far = ( s ) => max( 0.35, 1 - base( s ).kr * q.u( s ) ); q.aim = ( s ) => atan2( ( q.u( s + 2 ) - q.u( s - 2 ) ) / 4, q.far( s ) ); q.bend = ( s ) => ( base( s ).kr + ( q.aim( s + 3 ) - q.aim( s - 3 ) ) / 6 ) / q.far( s ); return q;

	} ), short = ( s ) => { for ( const q of shorts ) if ( s >= q.s && s < q.s + q.len ) return q; return null; };
	for ( const q of shorts ) if ( ! q.caps ) {

		const part = ( s, e, up ) => { const o = {}; tops.push( { s, len: e - s, short: q, look: q.look, ...( q.kick ? { kick: ( x ) => q.kick.some( ( [ a, b ] ) => x > q.s + q.len * a && x < q.s + q.len * b ) } : {} ), kind: DECK, pts: [ [ 0, q.u( s ), 0, q.w ] ], at( x ) { o.u = q.u( x ); o.w = q.wide( x ); o.h = 0.04 + ( up ? q.rise * max( 0, 1 - ( e - x ) / 12 ) : 0 ); return o; } } ); };
		if ( q.gap ) { part( q.from, q.s + q.len * q.gap[ 0 ], true ); part( q.s + q.len * q.gap[ 1 ], q.to ); } else part( q.from, q.to );

	}
	// (caps: row after row, every other one half a cap over; what's left out is by where it is, so the same for everyone)
	const CAP = 5.6, HIGH = 1.1, bouncy = def.bouncy ?? [], caps = bouncy.flatMap( ( q ) => { const l = [], rows = Math.round( ( q.len - 2 * CAP ) / 7.4 ), wide0 = T.at( q.s + q.len / 2 ).wall, n = Math.max( 1, Math.round( wide0 / 4.4 ) ); for ( let i = 0; i <= rows; i ++ ) for ( let j = 0; j <= n - i % 2; j ++ ) { if ( i > 2 && i < rows - 1 && ( i * 7 + j * 5 ) % 11 === 3 ) continue; l.push( { s: q.s + CAP - 1.5 + ( q.len - 2 * CAP + 3 ) * i / rows, u: ( j - ( n - i % 2 ) / 2 ) * 2 * ( wide0 - 2 ) / n, r: CAP, up: q.up ?? 9.5, cap: true } ); } return l; } );
	for ( const q of shorts ) if ( q.caps ) { const R = q.w + 1, clear = ( s ) => abs( q.u( s ) ) + q.rim < base( s ).wall + 0.4; let a = q.from, z = q.to; while ( clear( a ) ) a += 0.5; while ( clear( z ) ) z -= 0.5; const n = Math.round( ( z - a ) / ( R * 1.05 ) ); for ( let i = 0; i <= n; i ++ ) { const s = a + ( z - a ) * i / n; caps.push( { s, u: q.u( s ), r: R, up: q.caps, cap: true, short: q } ); } }
	const blimps = ( def.blimps ?? [] ).map( ( q ) => ( { u: 0, by: 6, r: 3.6, up: 23, side: 1, phase: 0, abreast: 1, ...q } ) ), winds = ( def.winds ?? [] ).map( ( q ) => ( { r: 4, round: 0, turns: 0, ...q } ) ), gales = def.gales ?? [];
	const bombs = blimps.flatMap( ( q ) => Array.from( { length: q.n * q.abreast }, ( _, j ) => { const i = Math.floor( j / q.abreast ), k = ( i + 0.5 + 0.5 * ( j % q.abreast ) / q.abreast ) / q.n; return { kind: 'bomb', s: q.s + q.len * k, u: q.u + q.by * sin( i * 2.4 + 0.6 + PI * 2 * ( j % q.abreast ) / q.abreast ), r: q.r, every: q.every, phase: q.phase + 1 - OVER * k, up: q.up }; } ) );
	const foams = ( def.walls ?? [] ).flatMap( ( q ) => Array.from( { length: q.n }, ( _, i ) => ( { kind: 'wall', u: 0, gate: 3.2, ...q, i, r: 1, phase: i / q.n } ) ) );
	const lists = { caps, tops, holes, mounds: def.mounds ?? [], springs: def.springs ?? [], rocks: def.rocks ?? [], hazards: [ ...( def.hazards ?? [] ), ...bombs, ...foams ].map( ( q, id ) => ( { by: 0, len: 0, phase: 0, every: 4, ...q, id, ...( q.kind === 'slot' ? { half: T.at( q.s ).wall } : {} ) } ) ) };
	// (in cuts along it: only what's near is looked at)
	const cuts = Array.from( { length: Math.ceil( L / CUT ) + 1 }, () => ( { caps: [], tops: [], holes: [], mounds: [], springs: [], rocks: [], hazards: [] } ) ), n = cuts.length;
	for ( const [ k, l ] of Object.entries( lists ) ) for ( const q of l ) { const r = q.r ?? 0; for ( let i = floor( ( q.s - r - 4 ) / CUT ); i <= floor( ( q.s + ( q.len ?? 0 ) + r + 4 ) / CUT ); i ++ ) cuts[ mod( i, Math.ceil( L / CUT ) ) ][ k ].push( q ); }
	const near = ( s ) => cuts[ min( n - 1, floor( s / CUT ) ) ];
	const seas = def.sea ?? [], fields = def.field ?? [], opens = def.open ?? [], airs = def.air ?? [], waves = def.waves ?? [], inside = ( l, s ) => { for ( const q of l ) if ( s >= q.s && s < q.s + q.len ) return q; return null; };
	const du = ( s, a, b ) => T.across( s, a - b ); // (how far across, the short way: a cave goes right round)
	const wide = ( s ) => T.S[ floor( s / T.STEP ) % T.N ].w;
	/** how high the waves lift the sea there */
	const swell = ( s, t = clock.t ) => { let h = 0; for ( const q of waves ) if ( s >= q.s && s < q.s + q.len ) { const x = mod( s - q.s + t * q.speed + q.every / 2, q.every ) - q.every / 2; if ( abs( x ) < LONG_WAVE ) h = max( h, q.high * ( 0.5 + 0.5 * cos( PI * x / LONG_WAVE ) ) * max( 0, min( 1, ( s - q.s ) / 12, ( q.s + q.len - s ) / 12 ) ) ); } return h; };
	const out = { h: 0, kind: ROAD, top: null };
	const C = {
		now: () => clock.t, ...lists, shorts, blimps, winds, gales, short: ( s ) => short( wrap( s ) ), seas, fields, opens, airs, waves, near: ( s ) => near( wrap( s ) ), swell: ( s, t ) => swell( wrap( s ), t ), inside,
		/** the floor there, for whoever is at h: the highest that's not over them */
		surf( s, u = 0, h = Infinity, o = out ) {

			s = wrap( s ); const c = near( s ), sea = inside( seas, s ), air = inside( airs, s ); o.kind = sea ? SEA : inside( fields, s ) ? FIELD : ROAD; o.h = 0; o.top = null; o.slope = 0;
			if ( air && ! air.w || ( opens.length && abs( u ) > wide( s ) + 0.7 && inside( opens, s ) ) ) { const e = air ? 0 : T.eave( s ); if ( ! e || c.holes.some( ( q ) => q.w > 50 && s >= q.s && s < q.s + q.len ) ) o.h = null; else { o.slope = u > 0 ? e : - e; o.h = - e * ( abs( u ) - wide( s ) - 0.7 ); } }
			else for ( const q of c.holes ) if ( s >= q.s && s < q.s + q.len && abs( du( s, u, q.u ) ) < q.w && gone( q ) ) { o.h = null; break; }
			const way = shorts.length ? short( s ) : null; if ( way && u * way.side > way.edge( s ) && ! ( way.open( s ) && s > way.from && s < way.to && u * way.side < abs( way.u( s ) ) ) ) { o.h = null; for ( const m of c.caps ) { const d = hypot( m.s - s, m.u - u ) / m.r; if ( m.short && d < 1 ) o.h = max( o.h ?? - 9, - HIGH * m.r / CAP * d * d ); } }
			if ( bouncy.length && inside( bouncy, s ) ) { o.h = null; for ( const m of c.caps ) { const d = hypot( m.s - s, m.u - u ) / m.r; if ( d < 1 ) o.h = max( o.h ?? - 9, - HIGH * d * d ); } return o; }
			if ( o.h === 0 ) { if ( sea ) o.h = swell( s ); for ( const m of c.mounds ) { const d = hypot( m.s - s, du( s, m.u, u ) ) / m.r; if ( d < 1 ) o.h = max( o.h, m.h * ( 0.5 + 0.5 * cos( PI * d ) ) ); } }
			for ( const q of c.tops ) if ( s >= q.s && s < q.s + q.len && ( ! q.train || q.here( s ) ) ) { const a = q.at( s ); if ( abs( u - a.u ) < a.w + 0.3 && a.h <= h + STEP_UP && ( o.h === null || a.h >= o.h ) ) { o.h = a.h; o.kind = q.ramp ? o.kind === SEA ? ROAD : o.kind : DECK; o.top = q; } }
			return o;

		},
		/** well inside a hole in the road ( its very edge is forgiven ) */
		pit( s, u ) { s = wrap( s ); for ( const q of near( s ).holes ) if ( ! q.over && s > q.s + 1.2 && s < q.s + q.len - 0.6 && abs( du( s, u, q.u ) ) < q.w - 0.5 && gone( q ) ) return q; return null; },
		floor: ( s, u = 0, h = Infinity ) => C.surf( s, u, h ).h,
		/** what's in the way, beside: { u: where it stops, side } or null (the side of a ramp, or of a bridge that's too low to go under) */
		block( s, u, h, o ) { s = wrap( s ); const way = shorts.length ? short( s ) : null, x = way ? u * way.side : 0; if ( way && h > - 0.5 && x > way.edge( s ) + 1.2 && ! way.open( s ) && ! way.over( s ) ) { const least = abs( way.u( s ) ) - way.wide( s ) + SIDES; if ( x < least ) { o.deep = false; o.side = way.side; o.u = way.side * least; return o; } } for ( const q of near( s ).tops ) if ( s >= q.s + 1 && s < q.s + q.len && ( ! q.train || q.here( s ) ) ) { const a = q.at( s ); if ( a.h > h + STEP_UP && ( q.solid || a.h < h + 2.3 ) && abs( u - a.u ) < a.w + SIDES ) { o.deep = !! q.train; o.side = u < a.u ? - 1 : 1; o.u = a.u + o.side * ( a.w + SIDES ); return o; } } return null; },
		/** a rock they're in, or null */
		rock( s, u, h ) { s = wrap( s ); for ( const q of near( s ).rocks ) if ( q.h !== undefined ? hypot( q.s - s, q.u - u, q.h - h - 0.7 ) < q.r + 0.7 : ( q.tall || h < q.r * 1.6 ) && hypot( q.s - s, du( s, q.u, u ) ) < q.r + SIDES ) return q; return null; },
		spring( s, u, h ) { s = wrap( s ); if ( h < 0.7 ) { for ( const q of near( s ).springs ) if ( hypot( q.s - s, du( s, q.u, u ) ) < q.r ) return q; for ( const q of near( s ).caps ) if ( ! ( q.short && u * q.short.side < q.short.edge( s ) ) /* (not from the road) */ && hypot( q.s - s, q.u - u ) < q.r ) return q; } return null; },
		/** where a hazard is at t: { s, u, h, on } */
		where( q, t = clock.t, o = {} ) {

			const a = t / q.every + q.phase, k = a - floor( a ); o.s = q.s; o.u = q.u ?? 0; o.h = 0; o.on = true; o.k = k; o.n = floor( a );
			if ( q.kind === 'cross' || q.kind === 'die' || q.kind === 'twister' || q.kind === 'comet' || FLOATS.has( q.kind ) ) { o.h = q.h ?? 0; o.u += q.by * sin( a * PI * 2 ); o.v = cos( a * PI * 2 ); }
			else if ( q.kind === 'roll' ) { o.s = q.s + q.len * ( 1 - k ); o.u += q.by * sin( k * PI * 2 + floor( a ) * 2.4 ); }
			else if ( q.kind === 'wall' ) { o.s = q.s + q.len * ( 1 - k ); o.way = mod( o.n * 3 + q.i * 2 + ( mod( o.n, 7 ) > 3 ? 1 : 0 ), 5 ); o.u += q.by * WAYS[ o.way ]; o.on = k > 0.05 && k < 0.95; o.h = - FOAM * ( 1 - ease( max( 0, min( 1, k * 20, ( 1 - k ) * 20 ) ) ) ); }
			else if ( q.kind === 'train' ) { o.s = q.s + q.len * ( 1 - k ); o.u += q.by * ( mod( o.n, 2 ) ? 1 : - 1 ); o.on = k > 0.02 && k < 0.98; }
			else if ( q.kind === 'crossing' ) { o.u += q.way * q.by * ( 2 * k - 1 ); o.on = k > 0.02 && k < 0.98; }
			else if ( q.kind === 'car' ) { o.s = q.s + q.len * ( q.way > 0 ? k : 1 - k ); o.on = k > 0.02 && k < 0.98; }
			else if ( q.kind === 'swan' || q.kind === 'orb' || q.kind === 'waltz' ) { o.s = q.s + q.len * ( 0.5 + 0.5 * sin( a * PI * 2 ) ); o.u += q.by * cos( a * PI * 2 ); }
			else if ( q.kind === 'mine' && q.by ) o.u += q.by * sin( a * PI * 2 );
			else if ( q.kind === 'stomp' || q.kind === 'axe' || q.kind === 'arm' ) { const up = 7; o.h = k < 0.55 ? up : k < 0.62 ? up * ( 1 - ( ( k - 0.55 ) / 0.07 ) ** 2 ) : k < 0.78 ? 0 : up * ease( ( k - 0.78 ) / 0.22 ); }
			else if ( q.kind === 'chase' ) { o.s = q.s + q.len * k; o.u += q.by * sin( k * PI * 2 + floor( a ) * 2.4 ); }
			else if ( q.kind === 'swing' ) { o.a = ( q.reach ?? REACH ) * sin( a * PI * 2 ); o.u += HANG * sin( o.a ); o.h = HANG * ( 1 - cos( o.a ) ); }
			else if ( q.kind === 'spikes' || q.kind === 'hand' || q.kind === 'clam' ) o.on = k > 0.6 && k < 0.92;
			else if ( q.kind === 'bomb' ) { const t = o.t = k * q.every; o.on = t > FALL && t < FALL + BLAST; o.h = t < FALL ? q.up * ( 1 - ( t / FALL ) ** 2 ) : 0; }
			else if ( q.kind === 'rune' ) { const t = o.t = k * q.every; o.on = t > WARN && t < WARN + BURN; }
			else if ( q.kind === 'geyser' ) { o.on = k > 0.5; o.h = o.on ? 1 : 0; }
			return o;

		},
		/** the hazard they're in, or null */
		danger( s, u, h ) { s = wrap( s ); for ( const q of near( s ).hazards ) { if ( q.kind === 'wall' || q.kind === 'wheel' || q.kind === 'slot' || q.kind === 'flipper' ) continue; const o = C.where( q, clock.t, spot ); if ( o.on && hypot( gap( o.s, s ), du( s, o.u, u ) ) < q.r + SIDES * 0.7 && ( q.kind === 'geyser' || q.kind === 'spikes' || q.kind === 'hand' || q.kind === 'clam' ? h < 1.2 : h < o.h + q.r * 1.7 && h > o.h - 1.6 ) ) return q; } return null; },
		/** a wall they're at: { q, through: at its hole? }, or null */
		foam( s, u, h ) { s = wrap( s ); for ( const q of near( s ).hazards ) if ( q.kind === 'wall' ) { const o = C.where( q, clock.t, spot ); if ( o.on && abs( gap( o.s, s ) ) < 1 && h < FOAM ) return { q, through: abs( u - o.u ) < q.gate - 0.5 }; } return null; },
		/** is a wheel's spoke there at t? */
		spoke( q, u, h, t = clock.t ) { const x = u - ( q.u ?? 0 ), y = h + 0.7 - q.hub, each = PI * 2 / q.spokes, a = mod( atan2( x, y ) - ( t / q.every + ( q.phase ?? 0 ) ) * PI * 2 + each / 2, each ) - each / 2; return hypot( x, y ) * abs( sin( a ) ) < 1; },
		/** a wheel they go through, from s − ds to s: { q, through: between its spokes? }, or null */
		wheel( s, ds, u, h ) { s = wrap( s ); for ( const q of near( s ).hazards ) if ( q.kind === 'wheel' && s >= q.s && s - ds < q.s && h > - 1 ) return { q, through: ! C.spoke( q, u, h ) }; return null; },
		/** a slot machine they go through, from s − ds to s: { q, through: where a reel's down? }, or null */
		slot( s, ds, u, h ) { s = wrap( s ); for ( const q of near( s ).hazards ) if ( q.kind === 'slot' && s >= q.s && s - ds < q.s && h < 5 ) return { q, through: reel( q, column( q, u ) ) > 0.7 }; return null; },
		/** the bit of a flipper they're in, as a rock of its own: { s, u, r, fling: is it swinging?, side }, or null */
		flip( s, u, h ) { s = wrap( s ); if ( h < 1.7 ) for ( const q of near( s ).hazards ) if ( q.kind === 'flipper' ) { const a = arm( q, clock.t, spot ), k = max( 0, min( 1, ( ( s - q.s ) * a.s + ( u - q.u ) * a.u ) / ( q.long * q.long ) ) ), x = q.s + a.s * k, y = q.u + a.u * k; if ( hypot( x - s, y - u ) < 0.7 + SIDES ) return { s: x, u: y, r: 0.7, fling: a.fast, side: q.side }; } return null; },
		/** what plays there, where the track has songs of its own; or null */
		song: def.songs?.length ? ( s ) => { s = wrap( s ); let n = def.songs.at( - 1 ).name; for ( const q of def.songs ) if ( q.s <= s ) n = q.name; return n; } : null,
		/** the turning table they're on, or null */
		spin( s, u ) { s = wrap( s ); for ( const q of def.spins ?? [] ) if ( hypot( s - q.s, u ) < q.r ) return q; return null; },
		/** the stream there: { q, u, h, r, du, dh (how its middle goes, a metre along) }, or null */
		wind( s, o = {} ) { s = wrap( s ); const q = winds.length ? inside( winds, s ) : null; if ( ! q ) return null; const a = PI * 2 * q.turns * ( s - q.s ) / q.len, w = PI * 2 * q.turns / q.len; o.q = q; o.r = q.r; o.u = q.u + q.round * sin( a ); o.h = q.h - q.round * cos( a ); o.du = q.round * w * cos( a ); o.dh = q.round * w * sin( a ); return o; },
		/** how fast a gale takes them across there now, m/s, + right */
		gale( s ) { s = wrap( s ); let v = 0; for ( const q of gales ) if ( s >= q.s && s < q.s + q.len ) v += q.side * ( q.push ?? 7 ) * blows( q ); return v; },
		/** the ways that part from it within far m ahead: { q (a bridge, or a stretch of air), ahead, u, w } */
		lanes( s, far = 60 ) { s = wrap( s ); const l = []; for ( const q of tops ) if ( ! q.ramp && ! q.short && ! q.train && ! q.exit && q.s >= s && q.s < s + far ) l.push( { q, ahead: q.s - s, u: q.pts[ 0 ][ 1 ], w: q.pts[ 0 ][ 3 ] } ); for ( const q of airs ) if ( q.w && ! q.land && q.s >= s && q.s < s + far ) l.push( { q, ahead: q.s - s, u: q.u ?? 0, w: q.w } ); return l; },
		/** on, from s, to where it's safe to be put: { s, u } */
		/** is there a hole within r of there? */
		pits: ( s, u, r = 0 ) => ( def.holes ?? [] ).some( ( q ) => s > q.s - r && s < q.s + q.len + r && abs( du( s, u, q.u ) ) < q.w + r ),
		firm( s ) {

			{ const w = wrap( s ); if ( inside( bouncy, w ) ) { const on = caps.filter( ( q ) => q.s > w - 1 ).sort( ( a, b ) => a.s - b.s || abs( a.u ) - abs( b.u ) )[ 0 ]; if ( on ) return { s: s + on.s - w, u: on.u }; } } // (on to the next cap)

			for ( let q = s; q < s + 400; q += 2 ) { if ( inside( airs, wrap( q ) ) && ! inside( airs, wrap( q ) ).w ) return { s: q, u: 0 }; for ( const u of [ 0, 3, - 3, 6, - 6, 10, - 10, 15, - 15 ] ) { if ( abs( u ) > wide( wrap( q ) ) - 1.5 ) break; let ok = true; for ( let a = - 3; ok && a <= 14; a ++ ) for ( const b of [ - 1.6, 0, 1.6 ] ) if ( C.surf( q + a, u + b, 0.1, firm ).h === null || C.rock( q + a, u + b, 0 ) || C.block( q + a, u + b, 0, block ) ) { ok = false; break; } if ( ok ) return { s: q, u }; } }
			return { s, u: 0 };

		}
	}, spot = {}, firm = {}, block = {}, gap = ( a, b ) => mod( a - b + L / 2, L ) - L / 2;
	void sign;
	// (a row of coins is a promise: it goes round holes and rocks, and there's none straight on from its end either. us: how far across each was to be → where it is)
	const CLEAR = 46, bad = ( s, u, m ) => { s = wrap( s ); if ( inside( def.bouncy ?? [], s ) ) return [ - 1, 0, 1 ].some( ( x ) => C.surf( s, u + x * m, Infinity, {} ).h === null ); if ( C.pits( s, u, m ) && C.surf( s, u, Infinity, {} ).kind !== DECK ) return true; for ( const q of near( s ).rocks ) if ( q.h === undefined && hypot( q.s - s, du( s, q.u, u ) ) < q.r + m + 0.6 ) return true; return false; };
	const safe = ( s0, g, us, m = 2.4 ) => {

		const n = us.length, on = n > 1 ? ( us[ n - 1 ] - us[ n - 2 ] ) / g : 0, clear = ( i, u ) => { const s = s0 + i * g, b = base( s ); if ( ! T.round( s ) && abs( u ) > b.wall - 1.8 && abs( u ) > abs( us[ i ] ) ) return false; if ( abs( u - us[ i ] ) > 0.1 && [ - 1.5, 1.5 ].some( ( x ) => C.surf( s, u + x, Infinity, {} ).h === null ) ) return false; for ( let x = - g / 2; x < ( i === n - 1 ? CLEAR : g / 2 ); x += 0.8 ) if ( bad( s + x, x > g / 2 ? u + on * ( x - x * x / 120 ) : u, m ) ) return false; return true; };
		if ( us.every( ( u, i ) => clear( i, u ) ) ) return us;
		const M = 28, W = 2 * M + 1, off = ( j ) => ( j - M ) * 0.5, most = Math.ceil( g * 0.3 / 0.5 ), from = []; let cost = null; // (the least far from where it was to be, and never turning sharply)
		for ( let i = 0; i < n; i ++ ) { const now = new Float64Array( W ).fill( Infinity ), by = new Int16Array( W ); for ( let j = 0; j < W; j ++ ) { if ( ! clear( i, us[ i ] + off( j ) ) ) continue; let c = i ? Infinity : 0; if ( i ) for ( let p = max( 0, j - most ); p <= min( W - 1, j + most ); p ++ ) { const v = cost[ p ] + 3 * ( off( j ) - off( p ) ) ** 2; if ( v < c ) { c = v; by[ j ] = p; } } now[ j ] = c + 0.05 * off( j ) ** 2; } cost = now; from.push( by ); }
		let j = cost.indexOf( min( ...cost ) ); if ( cost[ j ] === Infinity ) return m > 1 ? safe( s0, g, us, m - 0.5 ) : us; const l = []; for ( let i = n - 1; i >= 0; i -- ) { l[ i ] = us[ i ] + off( j ); j = from[ i ][ j ]; } return l;

	};
	// ---- coins in rows, boxes side by side: each where it hangs, over whatever's there ( low: under a bridge )
	C.coins = ( def.coins ?? [] ).flatMap( ( { s, n = 6, gap: g = 3.2, u = 0, u2 = u, h = 0, arc = 0, sway = 0, low } ) => safe( s, g, Array.from( { length: n }, ( _, i ) => { const k = n > 1 ? i / ( n - 1 ) : 0; return u + ( u2 - u ) * k + sway * sin( k * PI * 2 ); } ) ).map( ( to, i ) => { const k = n > 1 ? i / ( n - 1 ) : 0, at = wrap( s + i * g ), x = T.across( at, to ), f = C.surf( at, x, low ? 1 : Infinity, {} ).h ?? 0; return { s: at, u: x, h: f + 0.8 + h + arc * sin( PI * k ) }; } ) );
	for ( const q of shorts ) for ( let i = 0; i < q.coins; i ++ ) { const s = q.from + 4 + ( q.to - q.from - 8 ) * i / ( q.coins - 1 ), u = q.u( s ); C.coins.push( { s: wrap( s ), u, h: ( C.surf( s, u, Infinity, {} ).h ?? 3 ) + ( q.caps ? 1.6 : 0.8 ) } ); }
	[ C.boxes, C.blasters ] = [ def.boxes ?? [], def.blasters ?? [] ].map( ( l ) => l.flatMap( ( { s, us = [ - 4.5, - 1.5, 1.5, 4.5 ], h = 0, low } ) => us.map( ( u ) => ( { s: wrap( s ), u, h: ( C.surf( s, u, low ? 1 : Infinity, {} ).h ?? 0 ) + 1 + h } ) ) ) );
	made = true; return C;

}
