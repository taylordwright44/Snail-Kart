// A kart on a track, 120 steps a second. It lives in the track's own measure (track.js): s along, u across, h over it. Driving
// moves it by the road's bends exactly, and u, h are kept between the walls and under the ceiling, so it can't leave: where there's no
// wall or no floor it falls, and is put back further on. No three.js.
//
//   const k = newKart( d, u )            d: how far it's come, m, from the line (its lap: lapOf( T, k ))
//   stepKart( T, k, { steer (−1 … 1, + right), gas, brake, drift, trick (0, or a flip that way, as k.flip), lift (−1 … 1: flying, down or up) }, DT )
//   k: { d, s, u, h, a (which way it points, from the road's; + right), v (that way), w (sideways), vh, ground, slide (drifting: −1, 0, 1),
//        mode (0 a kart, 1 a boat, 2 a plane), tow (in someone's slipstream), draft (s: how long), charge (s), level (0 … 3), boost (s left),
//        big (up in the air for long enough), trick (s left of a flip), flip (which: 1 right, 2 left, 3 over, 4 back), tricks (how many so far),
//        dip (on the sea, 0 … 1: ready to leap), coins, dizzy, star, bubble, slime, ghost (s left of each), out (s since it fell), … }
//   what happened in this step: hit, landed, gave, linked, turned, hooped, sprung, leapt, did (flips landed), botched, hurt, popped
//   strike( k, by ) → true if it told: spun round, coins lost
import { SEA, ROAD } from './course.js';
import { tuned } from './tune.js';
export { createDriver } from './driver.js';
const { sin, cos, abs, min, max, sign, sqrt, hypot, atan2, exp } = Math;
export const DT = 1 / 120, TOP = 36, HALF = 0.95; // s; m/s; m: from its middle to its side
export const G = 26, SLIDES = { MID: 0.78, IN: 0.92, OUT: 0.72, LEAN: 5 }; // m/s²; rad/s: how fast a drift turns with the wheel let go, how much more steered into it, how much less steered out of it (nearly straight on); how fast the wheel can go over in one, a second: a tap is a little, held is all of it
const ACC = 19, BRAKE = 36, BACK = 9, GRIP = 10, SLIDE = 5.5, ICE = 0.3, WET = 0.42, FLY = 0.5, CLIMB = 11, HOP = 3.4, OUT = 1.3, LOW = 2.7; // (LOW: over the chains beside the road, where that's to be landed on)
export const LEVELS = [ 0.75, 1.7, 2.9 ], GIVES = [ 1, 1.75, 2.8 ]; // s: of drifting for a blue, an orange, a pink spark; of boost, each gives
export const FAST = 1.36; // (a boost: this much over the top)
const KEEPS = { salt: 0.5, else: 0.74 }, CRAWL = { salt: 9, else: 14 }; // hit: how much of its speed it keeps at once; m/s: it slides on, slowing to this and no slower
const CREST = 5, STICK = 0.03; // m/s: over a hill they stay down till it rises no faster than this, so every hill throws them alike; how much faster than they'd fall it has to drop away
export const LINK = 0.4, KEPT = 0.85; // s: from letting go to drifting the other way, for it to count as one drift; how much of its charge is kept
export const FLIP = 0.42, FLIPS = ( n ) => min( 3, 0.55 + 0.6 * n ); // s: a flip; of boost for n of them landed
const ASIDE = 13; // m/s: across, at most, in a flip to the side
export const COINS = 100, RICH = ( n ) => 0.07 * sqrt( n / COINS ), LOST = ( n, k = 1 ) => min( n, max( 3, Math.round( n * 0.15 ) ) * k ); // at most; how much faster so many make it (the first few tell the most); how many a knock costs
// slipstreams: how near behind someone, m, and how nearly in line; s in one for a boost, how long that is; how much faster in one; s till the next can begin
export const TOW = { from: 2.4, to: 21, wide: 1.7, full: 1.15, gives: 1.5, more: 0.07, rest: 3 };
const RUSH = 0.22; // how much faster a river takes them
const SWING = 0.24, SWINGS = 1.7; // s, rad/s: its tail coming round then
/** how fast a drift turns, by how far it's steered into ( + ) or out of it ( − ); and the other way about */
export const arc = ( x, turn = 1 ) => max( 0.04, SLIDES.MID + x * ( x > 0 ? SLIDES.IN : SLIDES.OUT ) * turn ), arcFor = ( rate, turn = 1 ) => ( rate - SLIDES.MID ) / ( ( rate > SLIDES.MID ? SLIDES.IN : SLIDES.OUT ) * turn );
export const turnRate = ( v ) => 2.5 * min( 1, abs( v ) / 6 ) / ( 1 + abs( v ) * 0.045 );

const PLAIN = tuned();
/** tune: from tune.js */
export const newKart = ( d = 0, u = 0, tune = PLAIN ) => ( { tune,
	d, s: d, u, h: 0, a: 0, v: 0, w: 0, vh: 0, ground: true, air: 0, slide: 0, charge: 0, level: 0, boost: 0, held: false, was: false, out: 0, steer: 0, pace: 1, spin: 0, last: null, swing: 0, ghost: 0, mode: 0, wings: false, tow: 0, draft: 0, rest: 0,
	big: false, trick: 0, flip: 0, tricks: 0, turns: 0, dip: 0, soft: 0, coins: 0, items: [], knock: 0, bashed: 0, hopped: false, sunk: false, blown: false, thru: 0, gift: 0, holed: false, fired: false, wheeled: false, reel: 0, crawl: 0, shoved: 0, won: false, dizzy: 0, star: 0, bubble: 0, slime: 0, shield: SHIELD,
	hit: 0, landed: 0, gave: 0, linked: false, turned: false, hooped: false, slung: false, padded: false, sprung: 0, leapt: false, did: 0, botched: false, hurt: null, popped: false
} );
export const lapOf = ( T, k ) => T.lap( k.d );
/** put on the road at the first firm place from d on, stood still or going */
export function putBack( T, k, d = k.d, v = 14 ) { const p = T.firm( d ), { pace, coins, items, shield } = k; Object.assign( k, newKart( p.s, p.u, k.tune ), { pace, coins, items, shield, v, ghost: 1.8 } ); k.s = T.wrap( k.d ); return k; }
/** a boost, s: longer for a kart tuned for it */
export const give = ( k, s ) => { k.boost = max( k.boost, s * k.tune.boost ); };
/** what a kart has against blasters: it's the last of so many bolts that spins it; then they're all back (items.js) */
export const SHIELD = 3;
/** hit by something. → did it tell? */
export function strike( k, by = 'item' ) {

	if ( k.star || k.ghost || k.dizzy || k.out ) return false;
	if ( k.bubble ) { k.bubble = 0; k.ghost = 0.7; k.popped = true; return false; }
	const hard = by === 'salt';
	Object.assign( k, { dizzy: ( hard ? 1.7 : 1.05 ) * k.tune.daze, slide: 0, charge: 0, level: 0, boost: 0, trick: 0, tricks: 0, dip: 0, held: false, v: k.v * ( hard ? KEEPS.salt : KEEPS.else ), w: k.w * 0.3 - sign( k.u ) * 2.5, hurt: by, crawl: hard ? CRAWL.salt : CRAWL.else } ); k.coins -= LOST( k.coins, hard ? 2 : 1 ); if ( ( by === 'mine' || by === 'bomb' || by === 'wheel' ) && k.mode !== 2 ) { launch( k, 9 ); k.big = false; } return true; // (a mine throws them up, and so does a bomb; a wheel's spoke, on over the gap)

}

const at = {}, sf = {}, bl = {}, wind = {};
const SLATES = 3; // m/s down a slope as steep as it's wide
export function stepKart( T, k, i, dt = DT ) {

	k.hit = k.landed = k.gave = k.sprung = k.did = 0; k.burst = k.holed = k.wheeled = k.fired = k.linked = k.turned = k.hooped = k.leapt = k.botched = k.popped = k.won = k.paid = k.flung = k.dinged = k.ramped = false; k.shoved = 0; k.hurt = null; k.swing = max( 0, k.swing - dt ); if ( k.last && ( k.last.t += dt ) > LINK ) k.last = null;
	for ( const q of [ 'ghost', 'star', 'bubble', 'slime', 'soft', 'knock', 'bashed', 'reel', 'thru', 'ding' ] ) if ( k[ q ] ) k[ q ] = max( 0, k[ q ] - dt );
	if ( k.dizzy && ! ( k.dizzy = max( 0, k.dizzy - dt ) ) ) k.ghost = max( k.ghost, 1.4 );
	const tap = i.drift && ! k.was; k.was = !! i.drift;
	if ( k.out ) { // (fallen: lifted back to where there's road again)

		k.out += dt; k.vh -= G * dt; k.h = min( T.lid( k.d ), max( - 9, k.h + k.vh * dt ) );
		if ( k.out > OUT ) { k.coins -= LOST( k.coins ); putBack( T, k ); }
		return;

	}
	if ( i.lost ) { putBack( T, k, k.d + 4 ); return; }
	T.frame( k.d, k.u, at ); k.s = T.wrap( k.d ); T.surf( k.d, k.u, k.h, sf );
	// (the road gives way to water, or to nothing: it changes as it goes. Where flying's for who wants to, they come in by its gate)
	const air = T.air( k.d ); if ( ! air ) k.wings = false; else if ( ! k.wings && ( ! air.w || ( T.into( k.d, air ) < 10 && abs( k.u - ( air.u ?? 0 ) ) < air.w ) ) ) k.wings = true;
	const mode = k.wings ? 2 : sf.kind === SEA && k.h < ( sf.h ?? 0 ) + 6 ? 1 : 0, sea = mode === 1, fly = mode === 2; if ( mode !== k.mode ) { k.mode = mode; k.turned = true; k.dip = 0; } if ( fly ) { k.ground = false; k.air = 0; k.spin = 0; k.trick = k.tricks = 0; k.big = false; }
	const on = ( k.ground || fly ) && ! k.dizzy; // (something to push against)
	const verge = ! mode && k.ground && sf.kind === ROAD && ! sf.top && ! sf.slope && abs( k.u ) > at.w + 0.3 && ! k.star && ! ( T.short( k.d )?.side === sign( k.u ) ); /* (off the road for a shortcut: as good as road) */ k.rough = verge;
	const ask = k.dizzy ? 0 : max( - 1, min( 1, i.steer ) ); if ( k.slide ) k.steer += max( - SLIDES.LEAN * dt, min( SLIDES.LEAN * dt, ask - k.steer ) ); else k.steer += ( ask - k.steer ) * min( 1, dt * 12 );
	const st = k.steer;

	// ---- in the air: a flip for each press; landed, they give a boost
	if ( ! k.ground && ! fly ) {

		// (by a stick pushed: only where there's time to bring it round, else it's just steering)
		const push = i.trick && ( () => { const f = T.floor( k.d, k.u, k.h ), up = k.vh; return f === null || ( up + sqrt( max( 0, up * up + 2 * G * ( k.h - f ) ) ) ) / G > k.trick + FLIP; } )();
		if ( ( tap || push ) && k.big && k.air > 0.05 && k.trick < 0.1 && ! k.dizzy ) { k.trick += FLIP; k.flip = push && ! tap ? i.trick : i.steer > 0.3 ? 1 : i.steer < - 0.3 ? 2 : i.brake ? 4 : 3; k.turns ++; }
		if ( k.trick && k.flip < 3 ) k.u += ( k.flip === 1 ? 1 : - 1 ) * ASIDE * sin( Math.PI * min( 1, k.trick / FLIP ) ) * dt; // (one to the side takes it that way: about 3½ m, and no further once it's round)
		if ( k.trick ) { k.trick = max( 0, k.trick - dt ); if ( ! k.trick ) k.tricks ++; }

	}
	// ---- on the sea, held: crouched for a leap; let go, up it goes, the higher off a wave
	if ( sea && k.ground && ! k.dizzy ) { if ( i.drift ) k.dip = min( 1, k.dip + dt / 0.75 ); else if ( k.dip > 0.12 ) { k.vh = min( 19, max( 0, k.vh ) + 6 + 6.8 * k.dip ); k.h += 0.05; k.ground = false; k.big = true; k.leapt = true; k.dip = 0; } else k.dip = 0; }

	// ---- drifting: a hop as it's asked for, then round the way it was steered for as long as it's held; let go, it gives a boost
	if ( i.drift && ! k.held && on && ! sea && k.v > 8 ) { if ( ! fly && ! k.soft ) { k.vh = HOP; k.ground = false; k.hopped = true; } k.held = true; }
	if ( ! i.drift || sea ) { if ( k.slide ) { k.last = { t: 0, slide: k.slide, charge: k.charge, had: k.boost, gives: k.level ? GIVES[ k.level - 1 ] * k.tune.boost : 0 }; if ( k.level ) { give( k, GIVES[ k.level - 1 ] ); k.gave = k.level; } k.slide = 0; } k.held = false; k.charge = 0; k.level = 0; }
	if ( k.held && ! k.slide && k.v > 12 && abs( i.steer ) > 0.3 && ! k.trick ) {

		// (let go, and at once round the other way: the same drift goes on, with most of its charge; the boost it gave is put back in it)
		k.slide = sign( i.steer ); k.steer = k.slide * min( 0.3, abs( k.steer ) ); /* (it begins wide, and is brought in) */ const l = k.last; k.last = null;
		if ( l && l.slide === - k.slide ) { k.charge = l.charge * KEPT; if ( l.gives && k.boost <= l.gives ) k.boost = max( 0, l.had - l.t ); k.swing = SWING; k.linked = true; }

	}
	if ( k.slide && on ) {

		k.charge += dt * k.tune.charge * ( 1 + ( st * k.slide > 0 ? 0.3 : 0.5 ) * st * k.slide ); k.level = LEVELS.filter( ( t ) => k.charge > t ).length;
		if ( k.v < 9 ) { k.slide = 0; k.charge = 0; k.level = 0; }

	}

	// ---- turning: its nose turns, and which way it moves follows as well as the tyres grip
	let rate = k.slide ? k.slide * arc( k.steer * k.slide, k.tune.turn ) : st * turnRate( k.v ) * k.tune.turn * ( k.v < 0 ? - 1 : 1 );
	if ( k.swing ) rate += k.slide * SWINGS;
	if ( k.spin > 0 ) { k.spin -= dt; rate = 0; }
	if ( ! on && ! k.swing && ! k.light ) rate *= 0.45;
	const t = rate * dt, c = cos( t ), sn = sin( t ), v0 = k.v * c + k.w * sn; k.w = k.w * c - k.v * sn; k.v = v0; k.a += t;
	if ( k.ground || fly || k.light ) { const was = k.w; k.w *= exp( - ( k.slide ? SLIDE : GRIP * ( sea ? WET : fly ? FLY : 1 ) ) * ( k.knock ? 0.35 : 1 ) * ( 1 - ( 1 - ICE * k.tune.hold ) * ( sf.top ? 0 : T.ice( k.d, k.u ) ) ) * ( k.slime ? 0.25 : 1 ) * dt ); if ( k.v > 0 ) k.v = sqrt( k.v * k.v + ( was * was - k.w * k.w ) * 0.92 ); }

	// ---- going
	k.boost = max( 0, k.boost - dt ); k.padded = ( k.ground || ( ! fly && ! k.sunk && k.h - ( sf.h ?? 9 ) < 0.9 ) ) && ( sf.top ? k.ground && !! sf.top.kick?.( T.wrap( k.d ) ) : T.pad( k.d, k.u, HALF ) ) && ! k.dizzy; /* (a wheel on it will do, and so will a drift's hop over it) */ if ( k.padded ) give( k, 1.6 );
	const top = TOP * k.pace * k.tune.speed * ( k.star ? 1.3 : k.boost ? FAST * k.tune.fast : verge ? k.tune.rough : 1 + TOW.more * k.tow ) * ( 1 + RICH( k.coins ) ) * ( k.slime ? 0.6 : 1 ) * ( k.blown ? 1.1 : 1 ) * ( sea && at.flow ? 1 + RUSH * at.flow : 1 ) * ( at.rush && on && ! fly ? 1 + at.rush * ( at.still ? 0.3 : at.coast ? max( 0, - at.f[ 1 ] ) : 0 ) : 1 ), gas = fly ? 1 : i.gas;
	if ( k.dizzy ) { if ( k.ground && k.v > k.crawl ) k.v = max( k.crawl, k.v - 15 * dt ); else if ( k.v < 0 ) k.v = min( 0, k.v + 16 * dt ); } else if ( on ) {

		if ( i.brake && ! fly ) k.v = k.v > 0.5 ? max( 0, k.v - BRAKE * dt ) : max( - BACK, k.v - ACC * dt );
		else if ( k.v > top ) k.v += ( top - k.v ) * min( 1, dt * ( verge || k.slime ? 3 : 1 ) ); // (a boost's speed is let go of slowly)
		else if ( k.boost || k.star ) k.v += 46 * dt * ( 1.05 - k.v / top );
		else if ( gas && k.spin <= 0 ) k.v += ACC * k.tune.acc * ( k.reel ? 0.35 : 1 ) * gas * dt * ( 1.05 - max( 0, k.v ) / top ); // (quick off the line, the last of it a while coming)
		else k.v -= sign( k.v ) * min( abs( k.v ), 6 * dt );
		if ( ! at.still ) k.v -= G * at.f[ 1 ] * cos( k.a ) * ( at.coast && at.f[ 1 ] * cos( k.a ) < 0 ? 0.9 : 0.35 ) * dt; // (down a coaster's drop: faster and faster)

	}

	if ( k.ground && sf.top?.train && k.v * cos( k.a ) < sf.top.speed ) k.v += ( sf.top.speed - k.v ) * min( 1, dt * 5 ); // (on a train: at least as fast as it goes)

	// ---- along the road, by its bends: the way it points is told from the road's, which turns under it
	let along = k.v * cos( k.a ) - k.w * sin( k.a ), over = k.v * sin( k.a ) + k.w * cos( k.a );
	const ds = along * dt / max( 0.35, at.far ), moved = () => { k.v = along * cos( k.a ) + over * sin( k.a ); k.w = over * cos( k.a ) - along * sin( k.a ); };
	k.d += ds; k.u += over * dt; if ( k.dizzy ) k.a *= exp( - 2.5 * dt ); else k.a -= at.kr * ds; // (spinning, it slides on round the bend: hit is no reason to be over the edge)
	k.a = atan2( sin( k.a ), cos( k.a ) );

	// ---- the wind: a stream in the air takes them along with it, round and round if it goes so (steered hard enough, they're out of it); a gale, across
	k.blown = false; if ( fly ) { const q = T.wind( k.d, wind ); if ( q && hypot( k.u - q.u, k.h - q.h ) < q.r ) { k.blown = true; give( k, 0.3 ); k.u += q.du * ds + ( q.u - k.u ) * 2.4 * dt; k.h += q.dh * ds + ( q.h - k.h ) * 2.4 * dt; } } else if ( ! k.star ) k.u += T.gale( k.d ) * dt; if ( k.ground && sf.slope ) k.u += sf.slope * SLATES * dt; // (down a roof's side, slowly, unless they steer up it)

	// ---- the walls: along them, slower
	// (in a cave there are none: over the top, and down the other side)
	const tube = T.round( k.d ); if ( tube && abs( k.u ) > Math.PI * tube ) k.u -= sign( k.u ) * 2 * Math.PI * tube;
	const wall = tube ? Infinity : ( fly && air.land ? T.span( k.d ) : T.wall( k.d, k.u ) ) - HALF, b = fly ? null : T.block( k.d, k.u, k.h, bl ), at1 = abs( k.u ) > wall ? sign( k.u ) : b && ( b.deep || abs( b.u - k.u ) < 2.5 ) && abs( b.u ) < wall ? - b.side : 0;
	if ( at1 ) {

		const side = at1; k.u = abs( k.u ) > wall ? side * wall : b.deep ? k.u + max( - 34 * dt, min( 34 * dt, b.u - k.u ) ) : b.u; /* (a train come up on: put aside, not in one go) */
		if ( over * side > 0 && fly ) { over = 0; if ( k.a * side > 0 ) k.a *= exp( - 6 * dt ); moved(); } // (nothing to run into up there: it's just the edge)
		else if ( over * side > 0 ) {

			k.hit = abs( over ); over *= - 0.28; along *= max( 0.7, 1 - k.hit * 0.013 ); if ( along > - 3 ) along = max( along, k.hit * 0.42 ); // (scraped along it; straight at it, thrown round the way it was going)
			if ( cos( k.a ) > 0 && k.a * side > 0 ) k.a *= exp( - 14 * dt ) * ( k.hit > 12 ? 0.4 : k.hit > 4 ? 0.75 : 1 );
			if ( k.hit > 9 && k.slide ) { k.slide = 0; k.charge = 0; k.level = 0; }
			moved();

		}

	}
	// ---- what stands in the way, what throws it up, what hits it
	const table = k.ground && ! fly ? T.spin( k.d, k.u ) : null; if ( table ) { const x = - T.gap( k.d - k.s + table.s, k.d ) * table.rate * dt, y = - k.u * table.rate * dt, most = T.wall( k.d ) - HALF; k.d += y; k.u = max( - most, min( most, k.u + x ) ); k.a += table.rate * dt; } // (carried round)
	const rock = T.rock( k.d, k.u, k.h ) ?? T.flip( k.d, k.u, k.h ); if ( rock ) {

		const x = - T.gap( k.d - k.s + rock.s, k.d ), y = T.across( k.d, k.u - rock.u ), l = hypot( x, y ) || 1, nx = x / l, ny = y / l, into = along * nx + over * ny, deep = rock.r + 0.92 - l;
		k.d += nx * deep; k.u += ny * deep; if ( into < 0 ) { if ( k.star ) k.hit = 2; else { k.hit = - into; const way = sign( ny ) || 1; along += k.hit * ( 1.1 * nx + 0.5 * abs( ny ) ); over += k.hit * ( 1.1 * ny - 0.5 * nx * way ); over = max( - 13, min( 13, over ) ); /* (off it to the side, and on) */ if ( k.slide && k.hit > 9 ) { k.slide = 0; k.charge = 0; k.level = 0; } moved(); } }
		if ( tube && abs( k.u ) > Math.PI * tube ) k.u -= sign( k.u ) * 2 * Math.PI * tube;
		if ( rock.bump ) { over = max( - 17, min( 17, over + ny * 9 ) ); moved(); k.dinged = true; if ( ! k.ding ) { k.ding = 0.5; k.coins = min( COINS, k.coins + 1 ); } } // (a pinball bumper: off it harder, and it scores)
		if ( rock.fling && ! k.star ) { launch( k, 8 ); over = - rock.side * 15; along = max( along, 16 ); moved(); k.flung = true; }
		if ( rock.fling !== undefined || rock.bump ) { const most = T.wall( k.d, k.u ) - HALF; k.u = max( - most, min( most, k.u ) ); }
		if ( rock.h !== undefined ) { const most = T.wall( k.d, k.u ) - HALF; k.u = max( - most, min( most, k.u ) ); } // (between a balloon and the edge)

	}
	const up = ! fly && k.ground && ! sf.top && T.spring( k.d, k.u, k.h ), bad = fly ? null : T.danger( k.d, k.u, k.h );
	if ( up ) { launch( k, up.up ); k.light = !! up.short; if ( k.light ) k.big = false; /* (a small cap: they can steer from one to the next; no time to flip) */ if ( up.cap && ! k.dizzy ) k.v = max( k.v, min( k.v + 5, TOP * k.pace * k.tune.speed * 1.02 ) ); } else if ( bad?.kind === 'geyser' || bad?.kind === 'twister' ) { if ( k.vh < bad.up * 0.7 ) launch( k, bad.up ); } else if ( bad ) { if ( strike( k, bad.kind ) !== false && ( k.hurt === 'train' && ! bad.by || k.hurt === 'car' ) ) k.w = ( k.u >= bad.u ? 1 : - 1 ) * 20; } // (a train on its line: off it, to the side they were nearer)

	// ---- up and down: off whatever drops away from under it faster than it falls; never higher than the ceiling
	// (over a hole, and not hopping it: it's in, and there's no driving out the far side)
	if ( ! fly && ! k.sunk && k.h < ( k.hopped ? - 0.3 : 0.02 ) && k.vh <= 0 && T.pit( k.d, k.u ) ) { k.sunk = true; k.ground = false; k.v *= 0.35; k.w *= 0.35; k.vh = - 5; }
	const truck = k.ground && sf.top?.rise ? sf.top : null, tip = k.ground && sf.top?.leap && k.h > sf.top.leap ? sf.top : null, next = k.sunk ? null : T.surf( k.d, k.u, k.h, sf ).h, lift = - G * at.pull - ( at.ride > 0 ? 0 : at.kv * along * along ); // (held to a wall or a ceiling, however it bends)
	if ( fly ) { // (up and down as it's asked, level if not)

		const most = T.top( k.d ), low = fly && air.land && abs( k.u ) > T.wall( k.d ) - 1.2 ? LOW : max( 0, next ?? 0 ), ask = max( - 1, min( 1, i.lift ?? 0 ) ); k.vh += ( ask * CLIMB - k.vh ) * min( 1, dt * 4 ); k.h += k.vh * dt;
		if ( k.h > most ) { k.h = min( T.lid( k.d ), max( most, k.h - 16 * dt ) ); k.vh = min( 0, k.vh ); } if ( k.h < low ) { if ( air.w && ask < - 0.5 && next !== null && low < LOW && T.into( k.d, air ) > ( air.land ? 2 : 25 ) ) { k.wings = false; k.ground = true; } k.h = low; k.vh = max( 0, k.vh ); }

	} else if ( k.ground ) {

		const on2 = k.h + ( k.vh + min( lift, 0 ) * dt ) * dt; if ( lift > 0 && next !== null ) { k.ground = false; k.vh = 0; k.h = next; }
		else if ( next > 0.2 && ! sea && ! sf.top && ! k.soft && ! k.dizzy && k.vh <= CREST + 1 && k.vh > 0 && k.vh + lift * dt > ( next - k.h ) / dt + STICK * dt * 120 ) { k.ground = false; k.vh += lift * dt; k.h += k.vh * dt; k.big = true; } // (over a hill's top faster than it can be held to it)
		else if ( next === null || on2 > next + ( k.soft && next > 0.2 ? 0.2 : 0.015 ) ) { k.ground = false; if ( next === null ) k.vh = max( 0, k.vh ); if ( truck && k.h > truck.rise * 0.7 && along > truck.speed + 4 ) { k.vh = max( k.vh, 8.5 ); k.ramped = true; } if ( tip && ! k.dizzy ) { k.vh = tip.aim ? tip.aim( T.wrap( k.d ), k.h, along, - lift ) : max( k.vh, 9 ); k.ramped = true; } k.big = k.vh > 3.9; } // (off a truck's ramp: up, however it was caught)
		else { const v = next - k.h > 0.3 ? 0 : ( next - k.h ) / dt; k.vh = v > k.vh ? min( v, k.vh + 110 * dt, 14 ) : max( v, - 20 ); k.h = next; k.air = 0; }

	}
	if ( ! k.ground && ! fly ) {

		k.air += dt; k.vh += min( lift, - 4 ) * dt; k.h += k.vh * dt; if ( next !== null && k.h - next > 1.8 ) k.big = true;
		const lid = T.lid( k.d ); if ( k.h > lid ) { k.h = lid; k.vh = min( 0, k.vh ); }
		if ( next === null ) { if ( k.h < - 1.4 ) { Object.assign( k, { sunk: false, out: dt, v: 0, w: 0, slide: 0, charge: 0, level: 0, boost: 0, trick: 0, tricks: 0, dizzy: 0 } ); } }
		else if ( k.h <= next ) {

			if ( k.h < next - 1 && k.vh < 0 ) k.v *= 0.6; k.landed = - k.vh; k.hopped = false; k.h = next; k.vh = 0; k.ground = true; k.air = 0; k.soft = 0.12; k.big = false; k.light = false;
			// (all of them brought round: a boost; caught half way: it stumbles)
			if ( k.trick > 0.12 ) { k.botched = true; k.v *= 0.78; } else { if ( k.trick ) k.tricks ++; if ( k.tricks ) { k.did = k.tricks; give( k, FLIPS( k.tricks ) ); } } k.trick = k.tricks = 0;

		}

	}
	const hoop = ds > 0 && T.hooped( k.d, ds, k.u, k.h ); if ( hoop ) { k.hooped = true; k.fired = !! hoop.fire; give( k, hoop.fire ? 2 : 1.4 ); k.coins = min( COINS, k.coins + ( hoop.coins ?? 0 ) ); if ( hoop.item ) k.gift ++; }
	// (a great wheel: between its spokes, a boost)
	const wheel = ds > 0 && T.wheel( k.d, ds, k.u, k.h ); if ( wheel ) { if ( wheel.through ) { k.wheeled = true; give( k, 1.6 ); } else strike( k, 'wheel' ); }
	// (a slot machine: where its reel's down, it pays out)
	const slot = ds > 0 && ! fly && T.slot( k.d, ds, k.u, k.h ); if ( slot ) { if ( slot.through ) { k.paid = true; give( k, 1.2 ); k.coins = min( COINS, k.coins + 7 ); } else if ( strike( k, 'slot' ) === false && ! k.star && ! k.ghost ) k.v *= 0.6; }
	// (a wall of foam: through its hole, a boost; through the wall itself, a knock)
	const foam = ! fly && ! k.thru && T.foam( k.d, k.u, k.h ); if ( foam ) { k.thru = 0.5; if ( foam.through ) { k.holed = true; give( k, 1.2 ); } else { strike( k, 'wall' ); k.burst = true; } }
	k.s = T.wrap( k.d );

}
/** thrown up */
export const launch = ( k, up ) => { k.vh = up; k.h += 0.05; k.ground = false; k.big = true; k.sprung = up; k.air = 0; if ( k.slide ) { k.slide = 0; k.held = false; k.charge = 0; k.level = 0; } };

const KNOCK = 9, SHOVE = 0.28, HARD = 1.35, BASH = 0.55, SLIP = 20 * DT; // (s: the winner's boost; m a step: how fast they're parted) // m/s: across, at most, by a bump; s: sliding from one, before the next can tell; how much more a boost puts behind it
/** two karts in one another, o: { d, u, h, vd, vu, m (its mass), b (boosting?) }. They bounce apart, across, each the less the heavier it is, and
    slip round one another: nobody's held behind anybody. Once for each meeting it's settled who had more behind it, by mass and by how fast it came:
    the winner ( k.won: how hard ) keeps its speed and gets a short boost, the loser ( k.shoved ) is a bit slower; hard enough, coins change hands too. → how hard, or 0 */
export function bump( T, k, o ) {

	const ds = T.gap( k.d, o.d ), du = T.across( k.d, k.u - o.u );
	if ( k.out || k.ghost || abs( k.h - o.h ) > 1.4 || abs( ds ) > 2.3 || abs( du ) > 1.9 ) return 0;
	const mk = k.tune.mass * ( k.star ? 5 : k.boost ? HARD : 1 ), mo = ( o.m ?? 1 ) * ( o.b ? HARD : 1 ), part = mo / ( mk + mo ), px = 1.9 - abs( du ), ps = 2.3 - abs( ds );
	const away = sign( du ) || ( ds < 0 ? - 1 : 1 ), beside = px < ps * 1.4, over = speedOver( k ) * away; k.u += away * part * min( px, SLIP );
	if ( k.knock ) return 0;
	const face = beside ? away : ds < 0 ? - 1 : 1, own = - face * ( beside ? speedOver( k ) : speedAlong( k ) ), its = face * ( ( beside ? o.vu : o.vd ) ?? 0 ), into = max( 0, its + own ); if ( ! beside && into < 0.5 ) return 0;
	k.knock = SHOVE * max( 0.75, min( 1.5, mo / mk ) );
	// (from behind it's what one is faster by that tells, from the side how fast each came)
	const a = mk * ( 6 + ( beside ? max( 0, own ) : face < 0 ? into : 0 ) ), b = mo * ( 6 + ( beside ? max( 0, its ) : face > 0 ? into : 0 ) ), won = into < 1 ? 0 : k.star || a > b * 1.08 ? 1 : b > a * 1.08 ? - 1 : 0, hard = into >= 3;
	let along = 0; const v = max( 0, speedAlong( k ) );
	if ( won > 0 ) { k.won = into; if ( hard ) k.coins = min( COINS, k.coins + 2 ); if ( ! k.bashed ) { k.bashed = 1.2; give( k, BASH ); } }
	else if ( won < 0 ) { k.shoved = into; k.reel = hard ? min( 1.2, 0.5 * mo / mk ) : 0.25; if ( hard ) k.coins -= min( k.coins, 3 ); along = - 0.1 * v - ( ! beside && face < 0 ? 0.6 * min( into, 14 ) : 0 ); }
	else if ( ! beside ) along = face * 0.4 * min( into, 14 );
	push( k, along, away * ( max( over, min( KNOCK, over + part * ( beside ? 1.8 * into + 3.6 : 0.9 * into + 5 ) ) ) - over ) ); return beside ? into + 1 : into;

}
/** behind someone, in the air they've already parted: a little faster, and after a while of it a boost. others: as for bump */
export function draft( T, k, others, dt = DT ) {

	let best = 0; k.slung = false; k.rest = max( 0, k.rest - dt );
	if ( ! k.out && ! k.rest && ! k.boost && k.v > 15 ) for ( const o of others ) { const ds = T.gap( o.d, k.d ); if ( ds > TOW.from && ds < TOW.to && abs( T.across( k.d, o.u - k.u ) ) < TOW.wide && abs( o.h - k.h ) < 1.8 && o.vd > 12 ) best = max( best, 1 - 0.5 * ( ds - TOW.from ) / ( TOW.to - TOW.from ) ); }
	k.tow += ( ( best ? 1 : 0 ) - k.tow ) * min( 1, dt * 8 ); k.draft = best ? k.draft + dt * best : max( 0, k.draft - dt * 2 );
	if ( k.draft > TOW.full ) { k.draft = 0; give( k, TOW.gives ); k.rest = TOW.gives + TOW.rest; k.slung = true; }

}
export const speedAlong = ( k ) => k.v * cos( k.a ) - k.w * sin( k.a ), speedOver = ( k ) => k.v * sin( k.a ) + k.w * cos( k.a );
const push = ( k, along, over ) => { k.v += along * cos( k.a ) + over * sin( k.a ); k.w += over * cos( k.a ) - along * sin( k.a ); };
export const speedOf = ( k ) => hypot( k.v, k.w );
