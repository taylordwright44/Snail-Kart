// A track: a closed ribbon. Everything on it is placed by how far along ( s, m ), how far across ( u, m: + is right ) and how high
// over it ( h, m ), never by x, y, z: so nothing can ever be anywhere but on the course (kart.js). No three.js.
//
//   const T = createTrack( { name, theme, points: [ [ x, y, z, w? ], … ], pads, ramps } )
//     points: what the middle goes through, round and round; w: half the road's width from there on; a fifth, [ x, y, z ]: which way
//       is up for whoever drives there (none: the sky). Leaning over, the road holds them to it: a wall, a loop, a ceiling (q.ride)
//     pads: [ { s, len, u?, w? } ]                speed pads (no u: right across)
//     ice: [ { s, len, from?, to? } ]             tyres hardly hold there (from u to u: only there, a canal beside the way)
//     rush: how much faster it lets them go down a drop, for how steep it is; and a third of that all along a still tube
//     span: [ { s, len } ]                        a bridge: clear of the ground. under: lower than that it's deep in the ground, and the land above knows nothing of it
//     high: m                                     over that it stands clear of the ground (q.off: so does whatever holds you)
//     sea: [ { s, len, river? } ]                 no road but water, at height def.water: a boat there. A river: as high as the road would be, and faster
//     air: [ { s, len } ]                         no road at all: it flies, up and down as well (T.top: how high)
//       ( with { u, w }: only for who comes in within w of u; the rest stay down )
//     hoops: [ { s, u, h, r?, fire?, coins?, item? } ]   to go through for a boost, in the air, off a ramp or on the water; and for coins, and something from a box
//     coaster: [ { s, len } ]                     a roller coaster's: it holds whoever's on it however it falls, leans far into its bends, and downhill they're faster
//     field: [ { s, len } ]                       open ground, no road; and all the rest that's on it, over it or in the way: course.js
//     tube: [ { s, len, r } ]                     a cave to drive anywhere in: open ground that curls up over CURL m till its edges meet
//       overhead, r m round, and at the end uncurls ( still: up it and down it are as level; mech: one flies in it, mech.js ). u goes on right round it: up a wall, over the ceiling, down the other
//     bouncy: [ { s, len } ]                      no road but the caps of great mushrooms (course.js): each throws whoever lands on it on
//     (a big one is laid out by stretches: lay.js)
//   T.at( s, o )      → { x, y, z, f, r, n, kr, kv, w, wall }    f ahead, r right, n up; kr, kv: how it bends to the right, and up, 1/m
//   T.frame( s, u )   → as at, but for whoever is over there at u: in a cave that's another way up; far: how long a metre along is there
//   T.round( s )      how big round a cave is, where it's closed (else 0)     T.across( s, du ): from one u to another, the short way round
//   T.lid( s )        how high anyone gets over the ground
//   T.place( s, u, h )  → [ x, y, z ]       T.surf, T.floor, …: what's there to drive on, or in the way (course.js)
//   T.leg( s )        → { T, from, i }: a race's laps can be on different tracks (route.js); a track alone is all one
//   T.wall( s )       how far across anyone can go: a verge beyond the road's edge
import { createCourse } from './course.js';
import { scaled } from './lay.js';
const { hypot, max, min, abs, floor, sqrt } = Math;
const GRAZE = 0.5; // m: a wing through a hoop will do, though the middle of the kart isn't
export const VERGE = 3.2, EDGE = 0.8, CEIL = 24, SKY = 11, BRINK = 9, HOOP = 2.5, CURL = 80, EAVE = 0.7, STEEP = 0.7; // m (SKY: how high over its way they can fly; HOOP: a hoop's middle to its rim): grass between the road and the wall (EDGE: where it holds you); nobody gets higher than this
const cross = ( a, b ) => [ a[ 1 ] * b[ 2 ] - a[ 2 ] * b[ 1 ], a[ 2 ] * b[ 0 ] - a[ 0 ] * b[ 2 ], a[ 0 ] * b[ 1 ] - a[ 1 ] * b[ 0 ] ], dot = ( a, b ) => a[ 0 ] * b[ 0 ] + a[ 1 ] * b[ 1 ] + a[ 2 ] * b[ 2 ];
const unit = ( a ) => { const l = hypot( ...a ) || 1; return [ a[ 0 ] / l, a[ 1 ] / l, a[ 2 ] / l ]; };

export function createTrack( def ) {

	const said = def;
	// ---- the middle: a curve through the points (centripetal: no loops where they're close), then even steps of about 1 m
	const Q = def.points, n = Q.length, fine = [];
	for ( let i = 0; i < n; i ++ ) {

		const p = [ - 1, 0, 1, 2 ].map( ( k ) => Q[ ( i + k + n ) % n ] ), t = [ 0 ];
		for ( let k = 1; k < 4; k ++ ) t.push( t[ k - 1 ] + sqrt( hypot( p[ k ][ 0 ] - p[ k - 1 ][ 0 ], p[ k ][ 1 ] - p[ k - 1 ][ 1 ], p[ k ][ 2 ] - p[ k - 1 ][ 2 ] ) ) );
		for ( let j = 0; j < 64; j ++ ) {

			const q = t[ 1 ] + ( t[ 2 ] - t[ 1 ] ) * j / 64, mix = ( a, b, ta, tb ) => a.map( ( v, c ) => ( v * ( tb - q ) + b[ c ] * ( q - ta ) ) / ( tb - ta ) );
			const P = p.map( ( v ) => [ v[ 0 ], v[ 1 ], v[ 2 ], v[ 3 ] ?? 7, ...( v[ 4 ] ?? [ 0, 1, 0 ] ) ] );
			const a = mix( P[ 0 ], P[ 1 ], t[ 0 ], t[ 1 ] ), b = mix( P[ 1 ], P[ 2 ], t[ 1 ], t[ 2 ] ), c = mix( P[ 2 ], P[ 3 ], t[ 2 ], t[ 3 ] );
			fine.push( mix( mix( a, b, t[ 0 ], t[ 2 ] ), mix( b, c, t[ 1 ], t[ 3 ] ), t[ 1 ], t[ 2 ] ) );

		}

	}
	// (evenly about 1 m apart; then each a little toward its neighbours', so a bend isn't sharpest just where a point was)
	const even = ( list ) => {

		let L = 0; const far = [ 0 ], out = [];
		for ( let i = 0; i < list.length; i ++ ) { const a = list[ i ], b = list[ ( i + 1 ) % list.length ]; L += hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ], b[ 2 ] - a[ 2 ] ); far.push( L ); }
		const N = Math.round( L ), STEP = L / N;
		for ( let i = 0, j = 0; i < N; i ++ ) { while ( far[ j + 1 ] <= i * STEP ) j ++; const k = ( i * STEP - far[ j ] ) / ( far[ j + 1 ] - far[ j ] ), a = list[ j ], b = list[ ( j + 1 ) % list.length ]; out.push( a.map( ( v, c ) => v + ( b[ c ] - v ) * k ) ); }
		return { out, L, N, STEP };

	};
	const calm = ( list, R ) => list.map( ( _, i ) => { const o = [ 0, 0, 0, 0, 0, 0, 0 ]; for ( let j = - R; j <= R; j ++ ) { const p = list[ ( ( i + j ) % list.length + list.length ) % list.length ]; for ( let c = 0; c < 7; c ++ ) o[ c ] += p[ c ] / ( 2 * R + 1 ); } return o; } );
	const { out, L, N, STEP } = even( calm( calm( calm( even( fine ).out, 7 ), 7 ), 5 ) ), S = out.map( ( p ) => ( { p, up: unit( p.slice( 4 ) ) } ) );
	if ( said.raw ) def = scaled( said, L / said.raw );
	const near = ( i ) => S[ ( i % N + N ) % N ];
	// (where it's water it lies flat, just on it)
	const wraps = ( s ) => ( s % L + L ) % L, seas = def.sea ?? [], rivers = seas.filter( ( q ) => q.river ), still = seas.filter( ( q ) => ! q.river ), airs = def.air ?? [], joins = ( s ) => airs.some( ( a ) => abs( a.s + a.len - s ) < 1 ) && airs.some( ( a ) => abs( a.s - s ) < 1 ), /* (one stretch of air right after another) */ fields = def.field ?? [], opens = def.open ?? [], hoops = def.hoops ?? [], tubes = def.tube ?? [], coasters = def.coaster ?? [], chains = ( def.look ?? [] ).filter( ( q ) => q.look === 'chain' ), bouncy = def.bouncy ?? [], curled = ( s ) => { for ( const q of tubes ) if ( s > q.s && s < q.s + q.len ) { const k = min( 1, ( s - q.s ) / CURL, ( q.s + q.len - s ) / CURL ); return { k: k * k * ( 3 - 2 * k ), r: q.r, still: q.still }; } return null; }, within = ( list, s, soft ) => { let k = 0; for ( const q of list ) k = max( k, min( 1, ( s - q.s ) / soft, ( q.s + q.len - s ) / soft ) ); return k; };
	// (a roof: its slopes, either side of the way over it, can be driven on. Runs of it, and how steep: flat where it begins and ends)
	const roofs = []; for ( const q of def.room ?? [] ) if ( q.look === 'roof' ) { const o = roofs.at( - 1 ); if ( o && abs( o.s + o.len - q.s ) < 0.01 ) o.len += q.len; else roofs.push( { s: q.s, len: q.len } ); } const eased = ( s ) => { const k = within( roofs, s, 18 ); return k * k * ( 3 - 2 * k ); };
	// (a river out of a sea: one water, without an edge between)
	const waters = []; for ( const q of seas ) { const o = waters.at( - 1 ); if ( o && abs( o.s + o.len - q.s ) < 0.01 ) o.len += q.len; else waters.push( { s: q.s, len: q.len } ); }
	S.forEach( ( q, i ) => { q.wet = within( waters, i * STEP, 14 ); q.flat = max( within( waters.map( ( w ) => ( { s: w.s - 45, len: w.len + 90 } ) ), i * STEP, 35 ), within( fields, i * STEP, 20 ) ); /* (and leans no more, some way before) */ q.aloft = within( airs.filter( ( a ) => ! a.w ), i * STEP, 1 ) > 0; q.brink = within( opens, i * STEP, 1 ) > 0; q.coast = within( coasters, i * STEP, 16 ); q.meadow = within( fields, i * STEP, 1 ) > 0; q.flow = within( rivers, i * STEP, 14 ); /* (a river lies as its road does, and carries them down) */ const w = within( still, i * STEP, 14 ); q.p[ 1 ] += ( ( def.water ?? 0 ) - q.p[ 1 ] ) * w * w * ( 3 - 2 * w ); } );
	// ---- the way it goes, and leaning into its bends
	for ( let i = 0; i < N; i ++ ) S[ i ].f = unit( [ 0, 1, 2 ].map( ( c ) => near( i + 1 ).p[ c ] - near( i - 1 ).p[ c ] ) );
	S.forEach( ( q, i ) => { let k = 0; for ( let j = - 8; j <= 8; j ++ ) k += near( i + j ).up[ 1 ] < 0.96 ? 1 / 17 : 0; q.tip = k; q.ride = max( k, q.coast, within( chains, i * STEP, 16 ) ); /* (a road on a chain holds them from its first link) */ q.under = q.p[ 1 ] < ( def.under ?? - Infinity ); q.off = q.under || q.ride > 0 || within( def.span ?? [], i * STEP, 1 ) > 0 || ( q.wet >= 1 && ! q.flow ) || q.aloft || q.brink || q.p[ 1 ] > ( def.high ?? Infinity ); } );
	const bend = S.map( ( q, i ) => { const a = near( i - 3 ).f, b = near( i + 3 ).f, r = unit( cross( q.f, q.up ) ); return dot( [ 0, 1, 2 ].map( ( c ) => b[ c ] - a[ c ] ), r ) / ( 6 * STEP ); } );
	S.forEach( ( q, i ) => {

		let k = 0, m = 0; for ( let j = - 14; j <= 14; j ++ ) { const g = 15 - abs( j ); k += bend[ ( ( i + j ) % N + N ) % N ] * g; m += g; }
		const most = q.coast ? 0.3 + 0.5 * q.coast : min( 0.3, 2.4 / q.p[ 3 ] ), lean = max( - most, min( most, k / m * ( 6 + 30 * q.coast ) ) ) * ( 1 - q.tip ) * ( 1 - q.flat ), r = unit( cross( q.f, q.up ) ), up = cross( r, q.f ), c = Math.cos( lean ), s = Math.sin( lean );
		// (into the bend: turning right, the right side goes down)
		q.r = [ 0, 1, 2 ].map( ( j ) => r[ j ] * c - up[ j ] * s ); q.n = [ 0, 1, 2 ].map( ( j ) => up[ j ] * c + r[ j ] * s ); q.w = q.p[ 3 ]; q.wall = q.w + VERGE + ( EDGE - VERGE ) * q.ride; if ( q.brink ) { q.wall = q.w + BRINK; if ( within( roofs, i * STEP, 0.01 ) > 0 ) q.wall = q.w + VERGE + ( BRINK - VERGE ) * eased( i * STEP ); }
		// (how hard it's pulled to the road, of the usual: by its weight, or held)
		q.pull = q.ride > 0 ? 1 : q.n[ 1 ];
		const c1 = curled( i * STEP ); q.bend = 0; if ( c1 ) { q.bend = c1.k / c1.r; q.wall = Math.PI * c1.r; q.still = c1.still; q.ride = max( q.ride, min( 1, c1.k * 4 ) ); q.pull = q.pull + ( 1 - q.pull ) * q.ride; if ( c1.k > 0.02 ) q.off = true; } if ( within( bouncy, i * STEP, 1 ) > 0 ) q.off = true; if ( q.f[ 1 ] > 0.2 && within( ( def.shaft ?? [] ).map( ( w ) => ( { s: w.s - 50, len: w.len + 60 } ) ), i * STEP, 1 ) > 0 ) q.still = true; /* (up a shaft: what's under them blows them out of it) */

	} );
	S.forEach( ( q, i ) => { const a = near( i - 3 ).f, b = near( i + 3 ).f, d = [ 0, 1, 2 ].map( ( c ) => ( b[ c ] - a[ c ] ) / ( 6 * STEP ) ); q.kr = dot( d, q.r ); q.kv = dot( d, q.n ); } );

	const wrap = wraps, pads = def.pads ?? [], ices = def.ice ?? [];
	let rings = null;
	const T = {
		name: def.name, theme: def.theme, def, tubes, bouncy, coasters, waters, L, N, STEP, S, pads, hoops, wrap,
		at( s, o = {} ) {

			const q = wrap( s ) / STEP, i = floor( q ) % N, k = q - floor( q ), a = S[ i ], b = S[ ( i + 1 ) % N ], mix = ( u, v ) => u + ( v - u ) * k, v3 = ( u, v ) => [ mix( u[ 0 ], v[ 0 ] ), mix( u[ 1 ], v[ 1 ] ), mix( u[ 2 ], v[ 2 ] ) ];
			o.x = mix( a.p[ 0 ], b.p[ 0 ] ); o.y = mix( a.p[ 1 ], b.p[ 1 ] ); o.z = mix( a.p[ 2 ], b.p[ 2 ] );
			o.f = unit( v3( a.f, b.f ) ); o.n = unit( v3( a.n, b.n ) ); o.r = unit( v3( a.r, b.r ) ); o.kr = mix( a.kr, b.kr ); o.kv = mix( a.kv, b.kv ); o.w = mix( a.w, b.w ); o.wall = mix( a.wall, b.wall ); o.ride = mix( a.ride, b.ride ); o.pull = mix( a.pull, b.pull ); o.bend = mix( a.bend, b.bend ); o.coast = a.coast; o.flow = a.flow; o.still = a.still; o.rush = def.rush ?? 0;
			return o;

		},
		frame( s, u, o = {} ) {

			T.at( s, o ); o.far = 1 - o.kr * u; if ( ! o.bend ) return o;
			const t = u * o.bend, c = Math.cos( t ), z = Math.sin( t ), r = o.r, n = o.n, { kr, kv } = o; o.far = 1 - kr * z / o.bend - kv * ( 1 - c ) / o.bend;
			o.r = [ 0, 1, 2 ].map( ( i ) => r[ i ] * c + n[ i ] * z ); o.n = [ 0, 1, 2 ].map( ( i ) => n[ i ] * c - r[ i ] * z ); o.kr = kr * c + kv * z; o.kv = kv * c - kr * z; return o;

		},
		round( s ) { if ( ! tubes.length ) return 0; const c = curled( wrap( s ) ); return c && c.k > 0.9999 ? c.r : 0; },
		across( s, du ) { const r = abs( du ) > 9 ? T.round( s ) : 0; if ( ! r ) return du; const L = 2 * Math.PI * r; return du - L * Math.round( du / L ); },
		lid( s ) { const c = tubes.length ? curled( wrap( s ) ) : null; return c && c.k > 0 ? min( CEIL, 0.8 * c.r / c.k ) : CEIL; },
		place( s, u, h ) { const o = T.at( s ); if ( o.bend ) { const t = u * o.bend, R = 1 / o.bend; [ u, h ] = [ ( R - h ) * Math.sin( t ), R - ( R - h ) * Math.cos( t ) ]; } return [ o.x + o.r[ 0 ] * u + o.n[ 0 ] * h, o.y + o.r[ 1 ] * u + o.n[ 1 ] * h, o.z + o.r[ 2 ] * u + o.n[ 2 ] * h ]; },
		leg: () => one, lap: ( d ) => floor( d / L ) + 1,
		/** how far a is ahead of b, m, whichever lap they're on; no number if they're not on the same road */
		gap: ( a, b ) => ( ( a - b ) % L + L * 1.5 ) % L - L / 2,
		/** (u: for whoever is there: past the wall, or where it's open, out over a shortcut, to its rail) */
		wall( s, u ) { const b = T.at( s ).wall, q = u === undefined ? null : T.short( s ); if ( ! q || u * q.side <= 0 ) return b; s = wrap( s ); return q.open( s ) || abs( u ) > q.edge( s ) + 1.2 ? max( b, abs( q.u( s ) ) + ( q.over( s ) ? q.land : q.wide( s ) ) ) : b; },
		/** a roof's slopes: how steep, m down for each across, from EAVE past the road's edge; 0: none there */
		eave: ( s ) => ( roofs.length ? STEEP * eased( wrap( s ) ) : 0 ),
		/** is there a pad there, or within r? */
		pad( s, u, r = 0 ) { s = wrap( s ); return pads.some( ( p ) => s >= p.s - r && s < p.s + p.len + r && ( p.u === undefined || abs( T.across( s, u - p.u ) ) < ( p.w ?? 1.6 ) + r ) ); },
		/** how slippery, 0 … 1 */
		ice( s, u ) { s = wrap( s ); let k = 0; for ( const i of ices ) if ( i.from === undefined || u > i.from && u < i.to ) k = max( k, min( 1, ( s - i.s ) / 6, ( i.s + i.len - s ) / 6 ) ); return k; },
		/** what it is there: 0 a road, 1 the sea, 2 the air */
		mode( s, u, h ) { const a = T.air( s ); if ( a && ! a.w ) return 2; return T.surf( s, u, h, sf ).kind === 1 ? 1 : 0; },
		/** the stretch of air it's in (whether they fly there or not), or null; and how far into it */
		air( s ) { s = wrap( s ); for ( const q of airs ) if ( s >= q.s && s < q.s + q.len ) return q; return null; }, into( s, q ) { return wrap( s ) - q.s; },
		/** how far out they may fly there: past the walls, where there's a road under them to land on; narrower again as that ends */
		span( s ) { s = wrap( s ); const a = T.air( s ), b = T.at( s ).wall; return a?.land ? b + max( 0, a.w - b ) * min( 1, ( a.s + a.len - s ) / 90 ) : b; },
		/** how high anyone gets there: flying, brought down again to where the road goes on */
		top( s ) { s = wrap( s ); for ( const q of airs ) if ( s >= q.s && s < q.s + q.len ) return min( q.sky ?? SKY, joins( q.s ) ? 99 : 2.5 + ( s - q.s ) * 0.4, joins( q.s + q.len ) ? 99 : 0.5 + ( q.s + q.len - s ) * 0.26 ); return CEIL; },
		/** the hoop they went through, going from s − ds to s, or none */
		hooped( s, ds, u, h ) { s = wrap( s ); const by = ( q ) => s >= q.s && s - ds < q.s && hypot( u - q.u, h - q.h ) < ( q.r ?? HOOP ) + GRAZE; return hoops.find( by ) ?? T.rings.find( by ); },
		/** the great rings along the streams in the air: as good as a hoop */
		get rings() { return rings ??= ( T.winds ?? [] ).flatMap( ( q ) => { const n = max( 2, Math.round( q.len / 60 ) ); return Array.from( { length: n }, ( _, i ) => { const s = q.s + q.len * i / n, w = T.wind( s + 0.01 ); return { s, u: w.u, h: w.h, r: q.r * ( i ? 1.05 : 1.35 ), first: ! i }; } ); } ); },
		/** the next hoop: { ahead (m), u, h }, or null */
		hoop( s, far = 70 ) { s = wrap( s ); let b = null; for ( const q of hoops ) if ( q.s > s && q.s - s < ( b?.ahead ?? far ) ) b = { ahead: q.s - s, u: q.u, h: q.h, fire: q.fire }; return b; },
		/** where a kart waits for the start: i 0 is the one in front */
		grid: ( i ) => ( { d: - 7 - i * 3.4, u: i % 2 ? 2.7 : - 2.7 } )
	}, one = { T, from: 0, i: 0 }, sf = {};
	return Object.assign( T, createCourse( T, def ) );

}
