// A track: a closed ribbon. Everything on it is placed by how far along ( s, m ), how far across ( u, m: + is right ) and how high
// over it ( h, m ), never by x, y, z: so nothing can ever be anywhere but on the course (kart.js). No three.js.
//
//   const T = createTrack( { name, theme, points: [ [ x, y, z, w? ], … ], pads, ramps } )
//     points: what the middle goes through, round and round; w: half the road's width from there on; a fifth, [ x, y, z ]: which way
//       is up for whoever drives there (none: the sky). Leaning over, the road holds them to it: a wall, a loop, a ceiling (q.ride)
//     pads: [ { s, len, u?, w? } ]                speed pads (no u: right across)
//     ice: [ { s, len } ]                         tyres hardly hold there
//     high: m                                     over that it stands clear of the ground (q.off: so does whatever holds you)
//     sea: [ { s, len } ]                         no road but water, at height def.water: a boat there
//     air: [ { s, len } ]                         no road at all: it flies, up and down as well (T.top: how high)
//     hoops: [ { s, u, h } ]                      in the air, to go through for a boost
//     ramps: [ { s, len, rise, gap } ]            up over len m, then no road for gap m
//   T.at( s, o )      → { x, y, z, f, r, n, kr, kv, w, wall }    f ahead, r right, n up; kr, kv: how it bends to the right, and up, 1/m
//   T.place( s, u, h )  → [ x, y, z ]       T.floor( s ) how high the road is there (a ramp), or null over a gap
//   T.leg( s )        → { T, from, i }: a race's laps can be on different tracks (route.js); a track alone is all one
//   T.wall( s )       how far across anyone can go: a verge beyond the road's edge
const { hypot, max, min, abs, floor, sqrt } = Math;
export const VERGE = 3.2, EDGE = 0.8, CEIL = 14, SKY = 9, HOOP = 2.5; // m (SKY: how high over its way they can fly; HOOP: a hoop's middle to its rim): grass between the road and the wall (EDGE: where it holds you); nobody gets higher than this
const cross = ( a, b ) => [ a[ 1 ] * b[ 2 ] - a[ 2 ] * b[ 1 ], a[ 2 ] * b[ 0 ] - a[ 0 ] * b[ 2 ], a[ 0 ] * b[ 1 ] - a[ 1 ] * b[ 0 ] ], dot = ( a, b ) => a[ 0 ] * b[ 0 ] + a[ 1 ] * b[ 1 ] + a[ 2 ] * b[ 2 ];
const unit = ( a ) => { const l = hypot( ...a ) || 1; return [ a[ 0 ] / l, a[ 1 ] / l, a[ 2 ] / l ]; };

export function createTrack( def ) {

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
	const near = ( i ) => S[ ( i % N + N ) % N ];
	// (where it's water it lies flat, just on it)
	const wraps = ( s ) => ( s % L + L ) % L, seas = def.sea ?? [], airs = def.air ?? [], hoops = def.hoops ?? [], within = ( list, s, soft ) => { let k = 0; for ( const q of list ) k = max( k, min( 1, ( s - q.s ) / soft, ( q.s + q.len - s ) / soft ) ); return k; };
	S.forEach( ( q, i ) => { q.wet = within( seas, i * STEP, 14 ); q.flat = within( seas.map( ( w ) => ( { s: w.s - 45, len: w.len + 90 } ) ), i * STEP, 35 ); /* (and leans no more, some way before) */ q.aloft = within( airs, i * STEP, 1 ) > 0; q.p[ 1 ] += ( ( def.water ?? 0 ) - q.p[ 1 ] ) * q.wet; } );
	// ---- the way it goes, and leaning into its bends
	for ( let i = 0; i < N; i ++ ) S[ i ].f = unit( [ 0, 1, 2 ].map( ( c ) => near( i + 1 ).p[ c ] - near( i - 1 ).p[ c ] ) );
	S.forEach( ( q, i ) => { let k = 0; for ( let j = - 8; j <= 8; j ++ ) k += near( i + j ).up[ 1 ] < 0.96 ? 1 / 17 : 0; q.ride = k; q.off = k > 0 || q.wet >= 1 || q.aloft || q.p[ 1 ] > ( def.high ?? Infinity ); } );
	const bend = S.map( ( q, i ) => { const a = near( i - 3 ).f, b = near( i + 3 ).f, r = unit( cross( q.f, q.up ) ); return dot( [ 0, 1, 2 ].map( ( c ) => b[ c ] - a[ c ] ), r ) / ( 6 * STEP ); } );
	S.forEach( ( q, i ) => {

		let k = 0, m = 0; for ( let j = - 14; j <= 14; j ++ ) { const g = 15 - abs( j ); k += bend[ ( ( i + j ) % N + N ) % N ] * g; m += g; }
		const lean = max( - 0.3, min( 0.3, k / m * 6 ) ) * ( 1 - q.ride ) * ( 1 - q.flat ), r = unit( cross( q.f, q.up ) ), up = cross( r, q.f ), c = Math.cos( lean ), s = Math.sin( lean );
		// (into the bend: turning right, the right side goes down)
		q.r = [ 0, 1, 2 ].map( ( j ) => r[ j ] * c - up[ j ] * s ); q.n = [ 0, 1, 2 ].map( ( j ) => up[ j ] * c + r[ j ] * s ); q.w = q.p[ 3 ]; q.wall = q.w + VERGE + ( EDGE - VERGE ) * q.ride;
		// (how hard it's pulled to the road, of the usual: by its weight, or held)
		q.pull = q.ride > 0 ? 1 : q.n[ 1 ];

	} );
	S.forEach( ( q, i ) => { const a = near( i - 3 ).f, b = near( i + 3 ).f, d = [ 0, 1, 2 ].map( ( c ) => ( b[ c ] - a[ c ] ) / ( 6 * STEP ) ); q.kr = dot( d, q.r ); q.kv = dot( d, q.n ); } );

	const wrap = wraps, ramps = def.ramps ?? [], pads = def.pads ?? [], ices = def.ice ?? [];
	const T = {
		name: def.name, theme: def.theme, def, L, N, STEP, S, ramps, pads, seas, airs, hoops, wrap,
		at( s, o = {} ) {

			const q = wrap( s ) / STEP, i = floor( q ) % N, k = q - floor( q ), a = S[ i ], b = S[ ( i + 1 ) % N ], mix = ( u, v ) => u + ( v - u ) * k, v3 = ( u, v ) => [ mix( u[ 0 ], v[ 0 ] ), mix( u[ 1 ], v[ 1 ] ), mix( u[ 2 ], v[ 2 ] ) ];
			o.x = mix( a.p[ 0 ], b.p[ 0 ] ); o.y = mix( a.p[ 1 ], b.p[ 1 ] ); o.z = mix( a.p[ 2 ], b.p[ 2 ] );
			o.f = unit( v3( a.f, b.f ) ); o.n = unit( v3( a.n, b.n ) ); o.r = unit( v3( a.r, b.r ) ); o.kr = mix( a.kr, b.kr ); o.kv = mix( a.kv, b.kv ); o.w = mix( a.w, b.w ); o.wall = mix( a.wall, b.wall ); o.ride = mix( a.ride, b.ride ); o.pull = mix( a.pull, b.pull );
			return o;

		},
		place( s, u, h ) { const o = T.at( s ); return [ o.x + o.r[ 0 ] * u + o.n[ 0 ] * h, o.y + o.r[ 1 ] * u + o.n[ 1 ] * h, o.z + o.r[ 2 ] * u + o.n[ 2 ] * h ]; },
		leg: () => one, lap: ( d ) => floor( d / L ) + 1,
		/** how far a is ahead of b, m, whichever lap they're on; no number if they're not on the same road */
		gap: ( a, b ) => ( ( a - b ) % L + L * 1.5 ) % L - L / 2,
		ramp( s ) { s = wrap( s ); return ramps.find( ( r ) => s >= r.s - 2 && s < r.s + r.len + r.gap + 2 ); },
		wall: ( s ) => T.at( s ).wall,
		floor( s ) { s = wrap( s ); for ( const g of ramps ) { if ( s >= g.s && s < g.s + g.len ) return g.rise * ( s - g.s ) / g.len; if ( s >= g.s + g.len && s < g.s + g.len + g.gap ) return null; } return 0; },
		pad( s, u ) { s = wrap( s ); return pads.some( ( p ) => s >= p.s && s < p.s + p.len && ( p.u === undefined || abs( u - p.u ) < ( p.w ?? 1.6 ) ) ); },
		/** how slippery, 0 … 1 */
		ice( s ) { s = wrap( s ); let k = 0; for ( const i of ices ) k = max( k, min( 1, ( s - i.s ) / 6, ( i.s + i.len - s ) / 6 ) ); return k; },
		/** what it is there: 0 a road, 1 the sea, 2 the air */
		mode( s ) { s = wrap( s ); return seas.some( ( q ) => s >= q.s && s < q.s + q.len ) ? 1 : airs.some( ( q ) => s >= q.s && s < q.s + q.len ) ? 2 : 0; },
		/** how high anyone gets there: flying, brought down again to where the road goes on */
		top( s ) { s = wrap( s ); for ( const q of airs ) if ( s >= q.s && s < q.s + q.len ) return min( SKY, 2.5 + ( s - q.s ) * 0.4, 0.5 + ( q.s + q.len - s ) * 0.26 ); return CEIL; },
		/** through a hoop, going from s − ds to s? */
		hooped( s, ds, u, h ) { s = wrap( s ); return hoops.some( ( q ) => s >= q.s && s - ds < q.s && hypot( u - q.u, h - q.h ) < HOOP - 0.2 ); },
		/** the next hoop: { ahead (m), u, h }, or null */
		hoop( s, far = 70 ) { s = wrap( s ); let b = null; for ( const q of hoops ) if ( q.s > s && q.s - s < ( b?.ahead ?? far ) ) b = { ahead: q.s - s, u: q.u, h: q.h }; return b; },
		/** where a kart waits for the start: i 0 is the one in front */
		grid: ( i ) => ( { d: - 7 - i * 3.4, u: i % 2 ? 2.7 : - 2.7 } )
	}, one = { T, from: 0, i: 0 };
	return T;

}
