// A kart on a track, 120 steps a second. It lives in the track's own measure (track.js): s along, u across, h over it. Driving
// moves it by the road's bends exactly, and u, h are kept between the walls and under the ceiling, so it can't leave: where there's no
// wall or no floor it falls, and is put back further on. No three.js.
//
//   const k = newKart( d, u )            d: how far it's come, m, from the line (its lap: lapOf( T, k ))
//   stepKart( T, k, { steer (−1 … 1, + right), gas, brake, drift, lift (−1 … 1: flying, down or up) }, DT )
//   k: { d, s, u, h, a (which way it points, from the road's; + right), v (that way), w (sideways), vh, ground, slide (drifting: −1, 0, 1),
//        mode (0 a kart, 1 a boat, 2 a plane), tow (in someone's slipstream), draft (s: how long), charge (s), level (0 … 3), boost (s left),
//        big (up in the air for long enough), trick (s left of a flip), flip (which: 1 right, 2 left, 3 over, 4 back), tricks (how many so far),
//        dip (on the sea, 0 … 1: ready to leap), coins, dizzy, star, bubble, slime, ghost (s left of each), out (s since it fell), … }
//   what happened in this step: hit, landed, gave, linked, turned, hooped, sprung, leapt, did (flips landed), botched, hurt, popped
//   strike( k, by ) → true if it told: spun round, coins lost
import { CEIL } from './track.js';
import { SEA, ROAD } from './course.js';
import { tuned } from './tune.js';
export { createDriver } from './driver.js';
const { sin, cos, abs, min, max, sign, sqrt, hypot, atan2, exp } = Math;
export const DT = 1 / 120, TOP = 36, HALF = 0.95; // s; m/s; m: from its middle to its side
export const G = 26, SLIDES = { BASE: 0.98, MOD: 0.68 }; // m/s²; rad/s: how fast a drift turns, and how much steering makes it more or less
const ACC = 19, BRAKE = 36, BACK = 9, GRIP = 10, SLIDE = 2.7, ICE = 0.3, WET = 0.42, FLY = 0.5, CLIMB = 11, HOP = 3.4, OUT = 1.3;
export const LEVELS = [ 0.75, 1.7, 2.9 ], GIVES = [ 0.65, 1.15, 1.9 ]; // s: of drifting for a blue, an orange, a pink spark; of boost, each gives
export const FAST = 1.36; // (a boost: this much over the top)
export const LINK = 0.4, KEPT = 0.85; // s: from letting go to drifting the other way, for it to count as one drift; how much of its charge is kept
export const FLIP = 0.42, FLIPS = ( n ) => min( 2.2, 0.35 + 0.45 * n ); // s: a flip; of boost for n of them landed
export const COINS = 100, RICH = ( n ) => 0.07 * sqrt( n / COINS ), LOST = ( n, k = 1 ) => min( n, max( 3, Math.round( n * 0.15 ) ) * k ); // at most; how much faster so many make it (the first few tell the most); how many a knock costs
// slipstreams: how near behind someone, m, and how nearly in line; s in one for a boost, how long that is; how much faster in one; s till the next can begin
export const TOW = { from: 2.4, to: 21, wide: 1.7, full: 1.15, gives: 0.95, more: 0.07, rest: 3 };
const SWING = 0.24, SWINGS = 1.7; // s, rad/s: its tail coming round then
const { BASE, MOD } = SLIDES;
export const turnRate = ( v ) => 2.5 * min( 1, abs( v ) / 6 ) / ( 1 + abs( v ) * 0.045 );

const PLAIN = tuned();
/** tune: from tune.js */
export const newKart = ( d = 0, u = 0, tune = PLAIN ) => ( { tune,
	d, s: d, u, h: 0, a: 0, v: 0, w: 0, vh: 0, ground: true, air: 0, slide: 0, charge: 0, level: 0, boost: 0, held: false, was: false, out: 0, steer: 0, pace: 1, spin: 0, last: null, swing: 0, ghost: 0, mode: 0, wings: false, tow: 0, draft: 0, rest: 0,
	big: false, trick: 0, flip: 0, tricks: 0, turns: 0, dip: 0, soft: 0, coins: 0, items: [], knock: 0, reel: 0, shoved: 0, won: false, dizzy: 0, star: 0, bubble: 0, slime: 0,
	hit: 0, landed: 0, gave: 0, linked: false, turned: false, hooped: false, slung: false, padded: false, sprung: 0, leapt: false, did: 0, botched: false, hurt: null, popped: false
} );
export const lapOf = ( T, k ) => T.lap( k.d );
/** put on the road at the first firm place from d on, stood still or going */
export function putBack( T, k, d = k.d, v = 14 ) { const p = T.firm( d ), { pace, coins, items } = k; Object.assign( k, newKart( p.s, p.u, k.tune ), { pace, coins, items, v, ghost: 1.8 } ); k.s = T.wrap( k.d ); return k; }
/** a boost, s: longer for a kart tuned for it */
export const give = ( k, s ) => { k.boost = max( k.boost, s * k.tune.boost ); };
/** hit by something. → did it tell? */
export function strike( k, by = 'item' ) {

	if ( k.star || k.ghost || k.dizzy || k.out ) return false;
	if ( k.bubble ) { k.bubble = 0; k.ghost = 0.7; k.popped = true; return false; }
	const hard = by === 'salt';
	Object.assign( k, { dizzy: ( hard ? 1.7 : 1.05 ) * k.tune.daze, slide: 0, charge: 0, level: 0, boost: 0, trick: 0, tricks: 0, dip: 0, held: false, v: k.v * ( hard ? 0.2 : 0.45 ), w: k.w * 0.3, hurt: by } ); k.coins -= LOST( k.coins, hard ? 2 : 1 ); return true;

}

const at = {}, sf = {}, bl = {};
export function stepKart( T, k, i, dt = DT ) {

	k.hit = k.landed = k.gave = k.sprung = k.did = 0; k.linked = k.turned = k.hooped = k.leapt = k.botched = k.popped = k.won = false; k.shoved = 0; k.hurt = null; k.swing = max( 0, k.swing - dt ); if ( k.last && ( k.last.t += dt ) > LINK ) k.last = null;
	for ( const q of [ 'ghost', 'star', 'bubble', 'slime', 'soft', 'knock', 'reel' ] ) if ( k[ q ] ) k[ q ] = max( 0, k[ q ] - dt );
	if ( k.dizzy && ! ( k.dizzy = max( 0, k.dizzy - dt ) ) ) k.ghost = max( k.ghost, 1.4 );
	const tap = i.drift && ! k.was; k.was = !! i.drift;
	if ( k.out ) { // (fallen: lifted back to where there's road again)

		k.out += dt; k.vh -= G * dt; k.h = min( CEIL, max( - 9, k.h + k.vh * dt ) );
		if ( k.out > OUT ) { k.coins -= LOST( k.coins ); putBack( T, k ); }
		return;

	}
	if ( i.lost ) { putBack( T, k, k.d + 4 ); return; }
	T.at( k.d, at ); k.s = T.wrap( k.d ); T.surf( k.d, k.u, k.h, sf );
	// (the road gives way to water, or to nothing: it changes as it goes. Where flying's for who wants to, they come in by its gate)
	const air = T.air( k.d ); if ( ! air ) k.wings = false; else if ( ! k.wings && ( ! air.w || ( T.into( k.d, air ) < 10 && abs( k.u - ( air.u ?? 0 ) ) < air.w ) ) ) k.wings = true;
	const mode = k.wings ? 2 : sf.kind === SEA && k.h < ( sf.h ?? 0 ) + 6 ? 1 : 0, sea = mode === 1, fly = mode === 2; if ( mode !== k.mode ) { k.mode = mode; k.turned = true; k.dip = 0; } if ( fly ) { k.ground = false; k.air = 0; k.spin = 0; k.trick = k.tricks = 0; k.big = false; }
	const on = ( k.ground || fly ) && ! k.dizzy; // (something to push against)
	const verge = ! mode && k.ground && sf.kind === ROAD && ! sf.top && abs( k.u ) > at.w + 0.3 && ! k.star;
	k.steer += ( ( k.dizzy ? 0 : max( - 1, min( 1, i.steer ) ) ) - k.steer ) * min( 1, dt * 12 );
	const st = k.steer;

	// ---- in the air: a flip for each press; landed, they give a boost
	if ( ! k.ground && ! fly ) {

		if ( tap && k.big && k.air > 0.05 && k.trick < 0.1 && ! k.dizzy ) { k.trick += FLIP; k.flip = i.steer > 0.3 ? 1 : i.steer < - 0.3 ? 2 : i.brake ? 4 : 3; k.turns ++; }
		if ( k.trick ) { k.trick = max( 0, k.trick - dt ); if ( ! k.trick ) k.tricks ++; }

	}
	// ---- on the sea, held: crouched for a leap; let go, up it goes, the higher off a wave
	if ( sea && k.ground && ! k.dizzy ) { if ( i.drift ) k.dip = min( 1, k.dip + dt / 0.75 ); else if ( k.dip > 0.12 ) { k.vh = min( 17, max( 0, k.vh ) + 5 + 5.5 * k.dip ); k.h += 0.05; k.ground = false; k.big = true; k.leapt = true; k.dip = 0; } else k.dip = 0; }

	// ---- drifting: a hop as it's asked for, then round the way it was steered for as long as it's held; let go, it gives a boost
	if ( i.drift && ! k.held && on && ! sea && k.v > 8 ) { if ( ! fly && ! k.soft ) { k.vh = HOP; k.ground = false; } k.held = true; }
	if ( ! i.drift || sea ) { if ( k.slide ) { k.last = { t: 0, slide: k.slide, charge: k.charge, had: k.boost, gives: k.level ? GIVES[ k.level - 1 ] * k.tune.boost : 0 }; if ( k.level ) { give( k, GIVES[ k.level - 1 ] ); k.gave = k.level; } k.slide = 0; } k.held = false; k.charge = 0; k.level = 0; }
	if ( k.held && ! k.slide && k.v > 12 && abs( i.steer ) > 0.3 && ! k.trick ) {

		// (let go, and at once round the other way: the same drift goes on, with most of its charge; the boost it gave is put back in it)
		k.slide = sign( i.steer ); const l = k.last; k.last = null;
		if ( l && l.slide === - k.slide ) { k.charge = l.charge * KEPT; if ( l.gives && k.boost <= l.gives ) k.boost = max( 0, l.had - l.t ); k.swing = SWING; k.linked = true; }

	}
	if ( k.slide && on ) {

		k.charge += dt * k.tune.charge * ( st * k.slide > 0.3 ? 1.25 : st * k.slide < - 0.3 ? 0.65 : 1 ); k.level = LEVELS.filter( ( t ) => k.charge > t ).length;
		if ( k.v < 9 ) { k.slide = 0; k.charge = 0; k.level = 0; }

	}

	// ---- turning: its nose turns, and which way it moves follows as well as the tyres grip
	let rate = k.slide ? k.slide * BASE + st * MOD * k.tune.turn : st * turnRate( k.v ) * k.tune.turn * ( k.v < 0 ? - 1 : 1 );
	if ( k.swing ) rate += k.slide * SWINGS;
	if ( k.spin > 0 ) { k.spin -= dt; rate = 0; }
	if ( ! on && ! k.swing ) rate *= 0.45;
	const t = rate * dt, c = cos( t ), sn = sin( t ), v0 = k.v * c + k.w * sn; k.w = k.w * c - k.v * sn; k.v = v0; k.a += t;
	if ( k.ground || fly ) { const was = k.w; k.w *= exp( - ( k.slide ? SLIDE : GRIP * ( sea ? WET : fly ? FLY : 1 ) ) * ( k.knock ? 0.35 : 1 ) * ( 1 - ( 1 - ICE * k.tune.hold ) * ( sf.top ? 0 : T.ice( k.d ) ) ) * ( k.slime ? 0.25 : 1 ) * dt ); if ( k.v > 0 ) k.v = sqrt( k.v * k.v + ( was * was - k.w * k.w ) * 0.92 ); }

	// ---- going
	k.boost = max( 0, k.boost - dt ); k.padded = k.ground && ! sf.top && T.pad( k.s, k.u ) && ! k.dizzy; if ( k.padded ) give( k, 1.1 );
	const top = TOP * k.pace * k.tune.speed * ( k.star ? 1.3 : k.boost ? FAST * k.tune.fast : verge ? k.tune.rough : 1 + TOW.more * k.tow ) * ( 1 + RICH( k.coins ) ) * ( k.slime ? 0.6 : 1 ), gas = fly ? 1 : i.gas;
	if ( k.dizzy ) { if ( k.ground ) k.v -= sign( k.v ) * min( abs( k.v ), 16 * dt ); } else if ( on ) {

		if ( i.brake && ! fly ) k.v = k.v > 0.5 ? max( 0, k.v - BRAKE * dt ) : max( - BACK, k.v - ACC * dt );
		else if ( k.v > top ) k.v += ( top - k.v ) * min( 1, dt * ( verge || k.slime ? 3 : 1.6 ) );
		else if ( k.boost || k.star ) k.v += 46 * dt * ( 1.05 - k.v / top );
		else if ( gas && k.spin <= 0 ) k.v += ACC * k.tune.acc * ( k.reel ? 0.35 : 1 ) * gas * dt * ( 1.04 - ( max( 0, k.v ) / top ) ** 2 );
		else k.v -= sign( k.v ) * min( abs( k.v ), 6 * dt );
		k.v -= G * at.f[ 1 ] * cos( k.a ) * 0.35 * dt;

	}

	// ---- along the road, by its bends: the way it points is told from the road's, which turns under it
	let along = k.v * cos( k.a ) - k.w * sin( k.a ), over = k.v * sin( k.a ) + k.w * cos( k.a );
	const ds = along * dt / max( 0.35, 1 - at.kr * k.u ), moved = () => { k.v = along * cos( k.a ) + over * sin( k.a ); k.w = over * cos( k.a ) - along * sin( k.a ); };
	k.d += ds; k.u += over * dt; k.a -= at.kr * ds; k.a = atan2( sin( k.a ), cos( k.a ) );

	// ---- the walls: along them, slower
	const wall = T.wall( k.d ) - HALF, b = fly ? null : T.block( k.d, k.u, k.h, bl ), at1 = abs( k.u ) > wall ? sign( k.u ) : b && abs( b.u - k.u ) < 2.5 && abs( b.u ) < wall ? - b.side : 0;
	if ( at1 ) {

		const side = at1; k.u = abs( k.u ) > wall ? side * wall : b.u;
		if ( over * side > 0 && fly ) { over = 0; if ( k.a * side > 0 ) k.a *= exp( - 6 * dt ); moved(); } // (nothing to run into up there: it's just the edge)
		else if ( over * side > 0 ) {

			k.hit = abs( over ); over *= - 0.22; along *= max( 0.55, 1 - k.hit * 0.022 );
			if ( cos( k.a ) > 0 && k.a * side > 0 ) k.a *= exp( - 14 * dt ) * ( k.hit > 4 ? 0.75 : 1 );
			if ( k.hit > 9 && k.slide ) { k.slide = 0; k.charge = 0; k.level = 0; }
			moved();

		}

	}
	// ---- what stands in the way, what throws it up, what hits it
	const rock = T.rock( k.d, k.u, k.h ); if ( rock ) {

		const x = - T.gap( k.d - k.s + rock.s, k.d ), y = k.u - rock.u, l = hypot( x, y ) || 1, nx = x / l, ny = y / l, into = along * nx + over * ny, deep = rock.r + 0.92 - l;
		k.d += nx * deep; k.u += ny * deep; if ( into < 0 ) { if ( k.star ) k.hit = 2; else { k.hit = - into; along -= 1.35 * into * nx; over -= 1.35 * into * ny; if ( abs( ny ) < 0.35 ) over += 5 * ( sign( ny ) || 1 ); if ( k.slide && k.hit > 9 ) { k.slide = 0; k.charge = 0; k.level = 0; } moved(); } }

	}
	const up = ! fly && k.ground && ! sf.top && T.spring( k.d, k.u, k.h ), bad = fly ? null : T.danger( k.d, k.u, k.h );
	if ( up ) launch( k, up.up ); else if ( bad?.kind === 'geyser' ) { if ( k.vh < bad.up * 0.7 ) launch( k, bad.up ); } else if ( bad ) strike( k, bad.kind );

	// ---- up and down: off whatever drops away from under it faster than it falls; never higher than the ceiling
	const next = T.surf( k.d, k.u, k.h, sf ).h, lift = - G * at.pull - ( at.ride > 0 ? 0 : at.kv * along * along ); // (held to a wall or a ceiling, however it bends)
	if ( fly ) { // (up and down as it's asked, level if not)

		const most = T.top( k.d ), low = max( 0, next ?? 0 ), ask = max( - 1, min( 1, i.lift ?? 0 ) ); k.vh += ( ask * CLIMB - k.vh ) * min( 1, dt * 4 ); k.h += k.vh * dt;
		if ( k.h > most ) { k.h = min( CEIL, max( most, k.h - 16 * dt ) ); k.vh = min( 0, k.vh ); } if ( k.h < low ) { if ( air.w && ask < - 0.5 && next !== null && T.into( k.d, air ) > 25 ) { k.wings = false; k.ground = true; } k.h = low; k.vh = max( 0, k.vh ); }
		if ( ds > 0 && T.hooped( k.d, ds, k.u, k.h ) ) { k.hooped = true; give( k, 1 ); }

	} else if ( k.ground ) {

		const on2 = k.h + ( k.vh + min( lift, 0 ) * dt ) * dt; if ( lift > 0 && next !== null ) { k.ground = false; k.vh = 0; k.h = next; }
		else if ( next === null || on2 > next + 0.015 ) { k.ground = false; if ( next === null ) k.vh = max( 0, k.vh ); k.big = k.vh > 3.9; }
		else { const v = next - k.h > 0.3 ? 0 : ( next - k.h ) / dt; k.vh = v > k.vh ? min( v, k.vh + 110 * dt, 14 ) : max( v, - 20 ); k.h = next; k.air = 0; }

	}
	if ( ! k.ground && ! fly ) {

		k.air += dt; k.vh += min( lift, - 4 ) * dt; k.h += k.vh * dt; if ( next !== null && k.h - next > 1.8 ) k.big = true;
		if ( k.h > CEIL ) { k.h = CEIL; k.vh = min( 0, k.vh ); }
		if ( next === null ) { if ( k.h < - 1.4 ) { Object.assign( k, { out: dt, v: 0, w: 0, slide: 0, charge: 0, level: 0, boost: 0, trick: 0, tricks: 0, dizzy: 0 } ); } }
		else if ( k.h <= next ) {

			if ( k.h < next - 1 && k.vh < 0 ) k.v *= 0.6; k.landed = - k.vh; k.h = next; k.vh = 0; k.ground = true; k.air = 0; k.soft = 0.12; k.big = false;
			// (all of them brought round: a boost; caught half way: it stumbles)
			if ( k.trick > 0.12 ) { k.botched = true; k.v *= 0.78; } else { if ( k.trick ) k.tricks ++; if ( k.tricks ) { k.did = k.tricks; give( k, FLIPS( k.tricks ) ); } } k.trick = k.tricks = 0;

		}

	}
	k.s = T.wrap( k.d );

}
/** thrown up */
export const launch = ( k, up ) => { k.vh = up; k.h += 0.05; k.ground = false; k.big = true; k.sprung = up; k.air = 0; if ( k.slide ) { k.slide = 0; k.held = false; k.charge = 0; k.level = 0; } };

const KNOCK = 9, SHOVE = 0.28, HARD = 1.35; // m/s: across, at most, by a bump; s: sliding from one, before the next can tell; how much more a boost puts behind it
/** two karts in one another, o: { d, u, h, vd, vu, m (its mass), b (boosting?) }. Mine is moved by its part, the less the heavier it is, and once for
    each meeting knocked away: the harder they met, the further. Whoever was run into loses a few coins ( k.shoved ) and takes a while to get going again, longer the heavier the other was; whoever ran into them
    takes some ( k.won ). → how hard, or 0 */
export function bump( T, k, o ) {

	const ds = T.gap( k.d, o.d ), du = k.u - o.u;
	if ( k.out || k.ghost || abs( k.h - o.h ) > 1.4 || abs( ds ) > 2.3 || abs( du ) > 1.9 ) return 0;
	const mk = k.tune.mass * ( k.star ? 5 : k.boost ? HARD : 1 ), mo = ( o.m ?? 1 ) * ( o.b ? HARD : 1 ), part = mo / ( mk + mo ), px = 1.9 - abs( du ), ps = 2.3 - abs( ds );
	const told = ( into, theirs, own ) => { k.knock = SHOVE * max( 0.75, min( 1.5, mo / mk ) ); if ( into < 3 || k.star ) return; if ( theirs * mo > ( own + 2 ) * mk * 1.25 ) { k.shoved = into; k.reel = min( 1.2, 0.5 * mo / mk ); k.coins -= min( k.coins, 3 ); } else if ( own * mk > ( theirs + 2 ) * mo * 1.25 ) { k.won = true; k.coins = min( COINS, k.coins + 2 ); } };
	if ( px < ps * 1.4 ) {

		const side = du < 0 ? - 1 : 1, over = speedOver( k ) * side, theirs = ( o.vu ?? 0 ) * side, into = max( 0, theirs - over ); k.u += side * px * part; if ( k.knock ) return 0;
		push( k, 0, side * ( max( over, min( KNOCK, over + part * ( 1.8 * into + 3.6 ) ) ) - over ) ); told( into, max( 0, theirs ), max( 0, - over ) ); return into + 1;

	}
	const side = ds < 0 ? - 1 : 1, along = speedAlong( k ) * side, theirs = ( o.vd ?? 0 ) * side, into = max( 0, theirs - along ); k.d += side * ps * part; if ( k.knock || into < 0.5 ) return 0;
	const away = du < 0 ? - 1 : 1, over = speedOver( k ) * away;
	// (from behind: the one in front thrown on and aside, the one behind held up)
	push( k, side * min( into, 14 ) * 1.2 * part, side > 0 && into > 3 ? away * ( max( over, min( KNOCK, over + into * 1.1 * part ) ) - over ) : 0 ); told( into, side > 0 ? into : 0, side < 0 ? into : 0 ); return into;

}
/** behind someone, in the air they've already parted: a little faster, and after a while of it a boost. others: as for bump */
export function draft( T, k, others, dt = DT ) {

	let best = 0; k.slung = false; k.rest = max( 0, k.rest - dt );
	if ( ! k.out && ! k.rest && ! k.boost && k.v > 15 ) for ( const o of others ) { const ds = T.gap( o.d, k.d ); if ( ds > TOW.from && ds < TOW.to && abs( o.u - k.u ) < TOW.wide && abs( o.h - k.h ) < 1.8 && o.vd > 12 ) best = max( best, 1 - 0.5 * ( ds - TOW.from ) / ( TOW.to - TOW.from ) ); }
	k.tow += ( ( best ? 1 : 0 ) - k.tow ) * min( 1, dt * 8 ); k.draft = best ? k.draft + dt * best : max( 0, k.draft - dt * 2 );
	if ( k.draft > TOW.full ) { k.draft = 0; give( k, TOW.gives ); k.rest = TOW.gives + TOW.rest; k.slung = true; }

}
export const speedAlong = ( k ) => k.v * cos( k.a ) - k.w * sin( k.a ), speedOver = ( k ) => k.v * sin( k.a ) + k.w * cos( k.a );
const push = ( k, along, over ) => { k.v += along * cos( k.a ) + over * sin( k.a ); k.w += over * cos( k.a ) - along * sin( k.a ); };
export const speedOf = ( k ) => hypot( k.v, k.w );
