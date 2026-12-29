// A kart on a track, 120 steps a second. It lives in the track's own measure (track.js): s along, u across, h over it. Driving
// moves it by the road's bends exactly, and u, h are kept between the walls and under the ceiling, so it can't leave. No three.js.
//
//   const k = newKart( d, u )            d: how far it's come, m, from the line (its lap: lapOf( T, k ))
//   stepKart( T, k, { steer (−1 … 1, + right), gas, brake, drift }, DT, { bump } )
//   k: { d, s, u, h, a (which way it points, from the road's; + right), v (that way), w (sideways), vh, ground, slide (drifting: −1, 0, 1),
//        charge (s), level (0 … 3), boost (s left), out (s since it fell), hit (how hard the wall was, this step), … }
import { CEIL } from './track.js';
const { sin, cos, abs, min, max, sign, sqrt, hypot, atan2, exp } = Math;
export const DT = 1 / 120, TOP = 30, HALF = 0.95; // s; m/s; m: from its middle to its side
const ACC = 15, BRAKE = 36, BACK = 9, G = 26, GRIP = 10, SLIDE = 2.7, ICE = 0.3, HOP = 3.4, OUT = 1.3;
export const LEVELS = [ 0.75, 1.7, 2.9 ], GIVES = [ 0.65, 1.15, 1.9 ]; // s: of drifting for a blue, an orange, a pink spark; of boost, each gives
export const FAST = 1.36; // (a boost: this much over the top)
export const LINK = 0.4, KEPT = 0.85; // s: from letting go to drifting the other way, for it to count as one drift; how much of its charge is kept
const SWING = 0.24, SWINGS = 1.7; // s, rad/s: its tail coming round then
const BASE = 0.98, MOD = 0.68; // rad/s: how fast a drift turns, and how much steering makes it more or less
export const turnRate = ( v ) => 2.5 * min( 1, abs( v ) / 6 ) / ( 1 + abs( v ) * 0.045 );

export const newKart = ( d = 0, u = 0 ) => ( { d, s: d, u, h: 0, a: 0, v: 0, w: 0, vh: 0, ground: true, air: 0, slide: 0, charge: 0, level: 0, boost: 0, held: false, out: 0, safe: d, hit: 0, landed: 0, padded: false, gave: 0, steer: 0, pace: 1, spin: 0, last: null, swing: 0, linked: false, ghost: 0 } );
export const lapOf = ( T, k ) => T.lap( k.d );

const at = {};
export function stepKart( T, k, i, dt = DT ) {

	k.hit = k.landed = k.gave = 0; k.linked = false; k.swing = max( 0, k.swing - dt ); if ( k.last && ( k.last.t += dt ) > LINK ) k.last = null; k.ghost = max( 0, k.ghost - dt );
	if ( k.out ) { // (in the water: lifted back to where it was last on the road)

		k.out += dt; k.vh -= G * dt; k.h = max( - 9, k.h + k.vh * dt );
		if ( k.out > OUT ) { const { safe } = k; Object.assign( k, newKart( safe, 0 ), { pace: k.pace, v: 12, ghost: 1.6 } ); k.s = T.wrap( safe ); }
		return;

	}
	T.at( k.d, at ); k.s = T.wrap( k.d );
	const verge = k.ground && abs( k.u ) > at.w + 0.3, floor = T.floor( k.s );
	k.steer += ( max( - 1, min( 1, i.steer ) ) - k.steer ) * min( 1, dt * 12 );
	const st = k.steer;

	// ---- drifting: a hop as it's asked for, then round the way it was steered for as long as it's held; let go, it gives a boost
	if ( i.drift && ! k.held && k.ground && k.v > 8 ) { k.vh = HOP; k.ground = false; k.held = true; }
	if ( ! i.drift ) { if ( k.slide ) { k.last = { t: 0, slide: k.slide, charge: k.charge, had: k.boost, gives: k.level ? GIVES[ k.level - 1 ] : 0 }; if ( k.level ) { k.boost = max( k.boost, GIVES[ k.level - 1 ] ); k.gave = k.level; } k.slide = 0; } k.held = false; k.charge = 0; k.level = 0; }
	if ( k.held && ! k.slide && k.v > 12 && abs( i.steer ) > 0.3 ) {

		// (let go, and at once round the other way: the same drift goes on, with most of its charge; the boost it gave is put back in it)
		k.slide = sign( i.steer ); const l = k.last; k.last = null;
		if ( l && l.slide === - k.slide ) { k.charge = l.charge * KEPT; if ( l.gives && k.boost <= l.gives ) k.boost = max( 0, l.had - l.t ); k.swing = SWING; k.linked = true; }

	}
	if ( k.slide && k.ground ) {

		k.charge += dt * ( st * k.slide > 0.3 ? 1.25 : st * k.slide < - 0.3 ? 0.65 : 1 ); k.level = LEVELS.filter( ( t ) => k.charge > t ).length;
		if ( k.v < 9 ) { k.slide = 0; k.charge = 0; k.level = 0; }

	}

	// ---- turning: its nose turns, and which way it moves follows as well as the tyres grip
	let rate = k.slide ? k.slide * BASE + st * MOD : st * turnRate( k.v ) * ( k.v < 0 ? - 1 : 1 );
	if ( k.swing ) rate += k.slide * SWINGS;
	if ( k.spin > 0 ) { k.spin -= dt; rate = 0; }
	if ( ! k.ground && ! k.swing ) rate *= 0.45;
	const t = rate * dt, c = cos( t ), sn = sin( t ), v0 = k.v * c + k.w * sn; k.w = k.w * c - k.v * sn; k.v = v0; k.a += t;
	if ( k.ground ) { const was = k.w; k.w *= exp( - ( k.slide ? SLIDE : GRIP ) * ( 1 - ( 1 - ICE ) * T.ice( k.d ) ) * dt ); if ( k.v > 0 ) k.v = sqrt( k.v * k.v + ( was * was - k.w * k.w ) * 0.92 ); }

	// ---- going
	k.boost = max( 0, k.boost - dt ); k.padded = k.ground && T.pad( k.s, k.u ); if ( k.padded ) k.boost = max( k.boost, 1.1 );
	const top = TOP * k.pace * ( k.boost ? FAST : verge ? 0.52 : 1 );
	if ( k.ground ) {

		if ( i.brake ) k.v = k.v > 0.5 ? max( 0, k.v - BRAKE * dt ) : max( - BACK, k.v - ACC * dt );
		else if ( k.v > top ) k.v += ( top - k.v ) * min( 1, dt * ( verge ? 3 : 1.6 ) );
		else if ( k.boost ) k.v += 46 * dt * ( 1.05 - k.v / top );
		else if ( i.gas && k.spin <= 0 ) k.v += ACC * i.gas * dt * ( 1.04 - ( max( 0, k.v ) / top ) ** 2 );
		else k.v -= sign( k.v ) * min( abs( k.v ), 6 * dt );
		k.v -= G * at.f[ 1 ] * cos( k.a ) * 0.35 * dt;

	}

	// ---- along the road, by its bends: the way it points is told from the road's, which turns under it
	let along = k.v * cos( k.a ) - k.w * sin( k.a ), over = k.v * sin( k.a ) + k.w * cos( k.a );
	const ds = along * dt / max( 0.35, 1 - at.kr * k.u );
	k.d += ds; k.u += over * dt; k.a -= at.kr * ds; k.a = atan2( sin( k.a ), cos( k.a ) );

	// ---- the walls: along them, slower
	const wall = T.wall( k.d ) - HALF;
	if ( abs( k.u ) > wall ) {

		const side = sign( k.u ); k.u = side * wall;
		if ( over * side > 0 ) {

			k.hit = abs( over ); over *= - 0.22; along *= max( 0.55, 1 - k.hit * 0.022 );
			if ( cos( k.a ) > 0 && k.a * side > 0 ) k.a *= exp( - 14 * dt ) * ( k.hit > 4 ? 0.75 : 1 );
			if ( k.hit > 9 && k.slide ) { k.slide = 0; k.charge = 0; k.level = 0; }
			k.v = along * cos( k.a ) + over * sin( k.a ); k.w = over * cos( k.a ) - along * sin( k.a );

		}

	}

	// ---- up and down: off a ramp's end, or a crest taken fast; never higher than the ceiling
	const next = T.floor( k.d ), lift = - G * at.pull - ( at.ride > 0 ? 0 : at.kv * along * along ); // (held to a wall or a ceiling, however it bends)
	if ( k.ground ) {

		if ( next === null || floor === null || next < k.h - 0.4 ) { k.ground = false; const r = T.ramp( k.d ), g = r && k.s < r.s + r.len + 2 ? r : null; k.vh = g && along > 0 ? along * g.rise / g.len : 0; }
		else if ( lift > 0 ) { k.ground = false; k.vh = 0; k.h = next; } else { k.h = next; k.vh = 0; k.air = 0; if ( abs( k.u ) < at.w ) k.safe = k.d; }

	}
	if ( ! k.ground ) {

		k.air += dt; k.vh += min( lift, - 4 ) * dt; k.h += k.vh * dt;
		if ( k.h > CEIL ) { k.h = CEIL; k.vh = min( 0, k.vh ); }
		if ( next === null ) { if ( k.h < - 1.4 ) { k.out = dt; k.v = k.w = 0; k.slide = 0; k.charge = 0; k.level = 0; k.boost = 0; const g = T.ramp( k.d ); if ( g ) k.safe = k.d - k.s + g.s + g.len + g.gap + 3; } }
		else if ( k.h <= next ) { if ( k.h < next - 1 && k.vh < 0 ) k.v *= 0.6; k.landed = - k.vh; k.h = next; k.vh = 0; k.ground = true; k.air = 0; }

	}
	k.s = T.wrap( k.d );

}

/** two karts in one another: mine moved by its half, and knocked aside. → how hard, or 0 */
export function bump( T, k, o ) {

	const ds = T.gap( k.d, o.d ), du = k.u - o.u;
	if ( k.out || k.ghost || abs( k.h - o.h ) > 1.4 || abs( ds ) > 2.3 || abs( du ) > 1.9 ) return 0;
	const px = 1.9 - abs( du ), ps = 2.3 - abs( ds );
	if ( px < ps * 1.4 ) { const side = du < 0 ? - 1 : 1, into = max( 0, ( ( o.vu ?? 0 ) - speedOver( k ) ) * side ); k.u += side * px * 0.5; push( k, 0, side * ( into * 0.55 + 1.2 ) ); return into + 1; }
	const side = ds < 0 ? - 1 : 1, into = max( 0, ( ( o.vd ?? 0 ) - speedAlong( k ) ) * side ); k.d += side * ps * 0.5; push( k, side * into * 0.5, 0 ); return into;

}
export const speedAlong = ( k ) => k.v * cos( k.a ) - k.w * sin( k.a ), speedOver = ( k ) => k.v * sin( k.a ) + k.w * cos( k.a );
const push = ( k, along, over ) => { k.v += along * cos( k.a ) + over * sin( k.a ); k.w += over * cos( k.a ) - along * sin( k.a ); };

// ---- a driver of its own: keeps to the inside of the bend ahead, and drifts round the sharp ones
export function createDriver( { skill = 1, lane = 0 } = {} ) {

	const o = {}, i = { steer: 0, gas: 1, brake: false, drift: false };
	return ( T, k ) => {

		const v = max( 4, k.v ), look = 7 + v * 0.5;
		let ahead = 0, sharp = 0; for ( let q = 0; q < 5; q ++ ) { const c = T.at( k.d + v * ( 0.15 + q * 0.22 ), o ).kr; ahead += c / 5; if ( abs( c ) > abs( sharp ) ) sharp = c; }
		T.at( k.d + v * 0.1, o );
		const to = max( - 1, min( 1, ahead * 26 ) ) * o.w * 0.55 * skill + lane * ( 1 - min( 1, abs( ahead ) * 26 ) ), want = atan2( to - k.u, look ), going = atan2( speedOver( k ), max( 1, speedAlong( k ) ) );
		const rate = o.kr * v + ( want - going ) * 3.2, tight = abs( sharp ) * v;
		if ( ! k.held ) i.drift = k.ground && skill > 0.5 && tight > 0.72 && k.v > 20 && abs( rate ) > 0.55 && sign( rate ) === sign( sharp );
		else if ( k.slide ) i.drift = ! ( tight < 0.42 || rate * k.slide < - 0.1 || ( k.level >= 2 && tight < 0.6 ) );
		else i.drift = k.air < 0.6 && ! k.ground;
		i.steer = k.slide ? ( rate - k.slide * BASE ) / MOD : i.drift ? sign( sharp ) : rate / max( 0.3, turnRate( v ) );
		i.steer = max( - 1, min( 1, i.steer ) ); i.brake = false; i.gas = 1;
		return i;

	};

}
export const speedOf = ( k ) => hypot( k.v, k.w );
