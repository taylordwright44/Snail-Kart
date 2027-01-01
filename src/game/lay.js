// Lays a big track out of stretches, one after another, and closes it by itself: two of them (free: true) are made as long as they
// have to be for the end to meet the start. What's on a stretch is said from where it begins. No three.js.
//
//   lay( [ stretch, … ], { w, y } )   → what createTrack takes: points, and everything on it by s
//     stretch: { go: m, turn: ° (+ right), y: how high at its end, w: half as wide as the road is at its end, tip: ° it's leaned over by
//                at its end (+ to the right; 90: a wall, 180: a ceiling), free,
//                loop: r, over: dx     (instead: once up and over, coming down beside itself)
//                roll: r, on: m        (instead: on straight ahead for so many m, round the inside of a hall r m from its middle to its floor: up a wall, over its ceiling, as far as tip says. r less than 0: round the outside of a shaft; climb: m it goes up meanwhile)
//                spiral: [ r, r ], turns: n, y  (instead: round and round (+ right) and down the inside of a funnel, from so far out to so far in, leaning as its side does)
//                dive: °, r  (instead: nose down by so much, over a hump r m round; less than 0: up, out of a hollow), and then plunge: m, twist: ° (straight on, whichever way that is, rolled over as it goes: down a shaft, up one), till it's been brought level again
//                sea, field, ice: true (all of it), open: true (no walls: fall out), air: true | { u, w } | { w, land } (T.airs), tube: { r } and bouncy: true (course.js); room: { look, high, … } (indoors: rooms.js); coaster: true (rails: track.js), carpet, pinball: true, look: { look } (only how it's drawn)
//                coins, boxes, pads, ramps, holes, decks, mounds, springs, rocks, hazards, hoops, waves, sights, shorts, winds, gales, blimps, walls, blasters, spins, songs: [ { s, … } ]  (s: from its start;
//                quick: as wide as it gets within so many m; sights: only to look at, sights.js) }
const { sin, cos, PI, max, round } = Math, TURN = PI / 180, STEP = 18;
export const LISTS = [ 'coins', 'boxes', 'pads', 'ramps', 'holes', 'decks', 'mounds', 'springs', 'rocks', 'hazards', 'hoops', 'waves', 'sights', 'shorts', 'winds', 'gales', 'blimps', 'walls', 'blasters', 'rides', 'spins', 'songs' ];
/** what a whole stretch is */
export const SPANS = [ 'sea', 'field', 'ice', 'open', 'air', 'tube', 'bouncy', 'coaster', 'carpet', 'pinball', 'room', 'look', 'shaft', 'span', 'boss' ];
const ease = ( k ) => k * k * ( 3 - 2 * k );
/** as steadily as can be, but gently begun and ended */
const even = ( k, e = 0.16 ) => ( k < e ? k * k / 2 / e : k > 1 - e ? 1 - e - ( 1 - k ) ** 2 / 2 / e : k - e / 2 ) / ( 1 - e );
export function lay( list, { w = 8, y = 3 } = {} ) {

	const legs = list.map( ( q ) => ( { ...q } ) ), free = legs.filter( ( q ) => q.free );
	const walk = ( each = () => {} ) => {

		let x = 0, z = 0, a = 0, h = y, wide = w, tip = 0, s = 0, way = null; // (way: while it isn't level, which way it goes, and which is up)
		for ( const q of legs ) {

			q.from = s; if ( q.free ) q.way = [ - sin( a ), cos( a ) ];
			if ( q.dive || q.plunge ) {

				const t0 = tip * TURN, { f, up } = way ?? { f: [ - sin( a ), 0, cos( a ) ], up: [ - cos( a ) * sin( t0 ), cos( t0 ), - sin( a ) * sin( t0 ) ] }, by = ( u, v, p, k ) => [ 0, 1, 2 ].map( ( c ) => u[ c ] * p + v[ c ] * k ), from = [ x, h, z ], w0 = wide, w1 = q.w ?? wide, all = q.dive ? q.dive * TURN : ( q.twist ?? 0 ) * TURN, r = q.dive ? q.r * Math.sign( all ) : 0, long = q.plunge ?? Math.abs( all ) * q.r, n = max( 2, round( long / 9 ) ), right = [ f[ 1 ] * up[ 2 ] - f[ 2 ] * up[ 1 ], f[ 2 ] * up[ 0 ] - f[ 0 ] * up[ 2 ], f[ 0 ] * up[ 1 ] - f[ 1 ] * up[ 0 ] ]; let f1 = f, u1 = up, p = from;
				for ( let i = 1; i <= n; i ++ ) { const k = i / n, t = all * ( q.dive ? k : even( k ) ); if ( q.dive ) { f1 = by( f, up, cos( t ), - sin( t ) ); u1 = by( up, f, cos( t ), sin( t ) ); p = from.map( ( v, c ) => v - up[ c ] * r + u1[ c ] * r ); } else { u1 = by( up, right, cos( t ), sin( t ) ); p = from.map( ( v, c ) => v + f[ c ] * long * k ); } wide = w0 + ( w1 - w0 ) * ease( k ); each( { x: p[ 0 ], y: p[ 1 ], z: p[ 2 ], w: wide, up: u1, s: s + long * k } ); }
				[ x, h, z ] = p; s += long; q.go = long; way = { f: f1, up: u1 }; if ( Math.abs( f1[ 1 ] ) < 1e-6 ) { const b = Math.atan2( - f1[ 0 ], f1[ 2 ] ); a = b + round( ( a - b ) / 2 / PI ) * 2 * PI; if ( u1[ 1 ] < 0 ) tip += 180; way = null; } continue;

			}
			if ( q.loop ) {

				const r = q.loop, dx = q.over ?? - 24, f = [ - sin( a ), cos( a ) ], R = [ - cos( a ), - sin( a ) ], long = Math.hypot( 2 * PI * r, dx );
				for ( let i = 1; i <= 12; i ++ ) { const t = i * PI / 6, k = i / 12, over = dx * ease( k ), on = r * sin( t ); each( { x: x + f[ 0 ] * on + R[ 0 ] * over, y: h + r * ( 1 - cos( t ) ), z: z + f[ 1 ] * on + R[ 1 ] * over, w: q.w ?? wide, up: [ - f[ 0 ] * sin( t ), cos( t ), - f[ 1 ] * sin( t ) ], s: s + long * k } ); }
				x += R[ 0 ] * dx; z += R[ 1 ] * dx; s += long; q.go = long; wide = q.w ?? wide; continue;

			}
			if ( q.roll ) {

				// (about the hall's own middle: how far along it is, is measured as it goes)
				const r = q.roll, R = [ - cos( a ), - sin( a ) ], f = [ - sin( a ), cos( a ) ], end = q.tip ?? tip, up = ( p ) => [ R[ 0 ] * sin( p ), cos( p ), R[ 1 ] * sin( p ) ], p0 = up( tip * TURN ), mid = [ x + r * p0[ 0 ], h + r * p0[ 1 ], z + r * p0[ 2 ] ], w1 = q.w ?? wide, turn = q.climb ? even : ease, at = ( k ) => { const p = up( ( tip + ( end - tip ) * turn( k ) ) * TURN ); return [ mid[ 0 ] + f[ 0 ] * q.on * k - r * p[ 0 ], mid[ 1 ] + ( q.climb ?? 0 ) * even( k ) - r * p[ 1 ], mid[ 2 ] + f[ 1 ] * q.on * k - r * p[ 2 ], p ]; };
				let long = 0, was = at( 0 ); const N = 240, far = [ 0 ]; for ( let i = 1; i <= N; i ++ ) { const p = at( i / N ); long += Math.hypot( p[ 0 ] - was[ 0 ], p[ 1 ] - was[ 1 ], p[ 2 ] - was[ 2 ] ); far.push( long ); was = p; }
				const n = max( 1, round( long / 12 ) ); for ( let i = 1; i <= n; i ++ ) { const j = round( i / n * N ), k = j / N, p = at( k ); each( { x: p[ 0 ], y: p[ 1 ], z: p[ 2 ], w: wide + ( w1 - wide ) * ease( k ), up: p[ 3 ], s: s + far[ j ] } ); }
				x = was[ 0 ]; h = was[ 1 ]; z = was[ 2 ]; tip = end; wide = w1; s += long; q.go = long; continue;

			}
			if ( q.spiral ) {

				const [ r0, r1 ] = q.spiral, d = Math.sign( q.turns ), all = Math.abs( q.turns ) * 2 * PI, h1 = q.y ?? h, w1 = q.w ?? wide, R = [ - cos( a ) * d, - sin( a ) * d ], f = [ - sin( a ), cos( a ) ], mid = [ x + R[ 0 ] * r0, z + R[ 1 ] * r0 ], lean = Math.atan2( h - h1, r0 - r1 ), long = all * ( r0 + r1 ) / 2, n = round( long / 12 );
				for ( let i = 1; i <= n; i ++ ) { const k = i / n, t = all * k, r = r0 + ( r1 - r0 ) * ease( k ), c = cos( t ), e = sin( t ), out = [ - R[ 0 ] * c + f[ 0 ] * e, - R[ 1 ] * c + f[ 1 ] * e ], l = lean * ease( Math.min( 1, k * 5, ( 1 - k ) * 7 ) ); x = mid[ 0 ] + out[ 0 ] * r; z = mid[ 1 ] + out[ 1 ] * r; each( { x, y: h + ( h1 - h ) * ease( k ), z, w: wide + ( w1 - wide ) * ease( Math.min( 1, k * 4 ) ), up: [ - out[ 0 ] * sin( l ), cos( l ), - out[ 1 ] * sin( l ) ], s: s + long * k } ); }
				a += all * d; h = h1; wide = w1; s += long; q.go = long; continue;

			}
			const n = max( 1, round( q.go / STEP ) ), turn = ( q.turn ?? 0 ) * TURN, h1 = q.y ?? h, w1 = q.w ?? wide, tip1 = q.tip ?? tip;
			for ( let i = 1; i <= n; i ++ ) {

				const k = i / n, d = q.go / n, b = a + turn * ( i - 0.5 ) / n, half = turn / n / 2, chord = half ? d * sin( half ) / half : d; x -= sin( b ) * chord; z += cos( b ) * chord;
				const e = ease( k ), p = ( tip + ( tip1 - tip ) * e ) * TURN, c = a + turn * k;
				// (down a steep drop, up leans as far ahead as it falls)
				const up = [ - cos( c ) * sin( p ), cos( p ), - sin( c ) * sin( p ) ], steep = ( h1 - h ) * 6 * k * ( 1 - k ) / q.go; if ( Math.abs( steep ) > 0.5 && q.coaster ) { const l = Math.hypot( 1, steep ), f = [ - sin( c ) / l, steep / l, cos( c ) / l ], o = f[ 0 ] * up[ 0 ] + f[ 1 ] * up[ 1 ] + f[ 2 ] * up[ 2 ]; for ( let j = 0; j < 3; j ++ ) up[ j ] -= f[ j ] * o; }
				each( { x, y: h + ( h1 - h ) * e, z, w: wide + ( w1 - wide ) * ( q.quick ? ease( Math.min( 1, q.go * k / q.quick ) ) : e ), up, s: s + q.go * k } );

			}
			a += turn; h = h1; wide = w1; tip = tip1; s += q.go;

		}
		return { x, z, a, h, s };

	};
	// (each free one moves the end the way it points: so much of one and so much of the other, and it's home)
	if ( free.length === 2 ) {

		for ( const q of free ) q.go = 0;
		const e = walk(), [ p, q ] = free.map( ( f ) => f.way ), det = p[ 0 ] * q[ 1 ] - p[ 1 ] * q[ 0 ];
		free[ 0 ].go = ( - e.x * q[ 1 ] + e.z * q[ 0 ] ) / det; free[ 1 ].go = ( - p[ 0 ] * e.z + p[ 1 ] * e.x ) / det;
		for ( const f of free ) if ( ! ( f.go > 30 && f.go < 5000 ) ) throw new Error( `free ones come out ${ free.map( ( g ) => g.go.toFixed( 0 ) ) }` );

	}
	const pts = [], end = walk( ( p ) => pts.push( p ) ), out = { points: pts.map( ( p ) => [ p.x, p.y, p.z, p.w, p.up ] ), raw: end.s, turned: end.a / TURN, marks: legs.map( ( q ) => q.from ) };
	out.points.unshift( out.points.pop() ); // (the last is the start again)
	if ( Math.hypot( end.x, end.z ) > 0.5 || Math.abs( end.h - y ) > 0.01 ) throw new Error( `not closed: ${ end.x.toFixed( 1 ) }, ${ end.z.toFixed( 1 ) }, ${ end.h }` );
	for ( const n of LISTS ) out[ n ] = legs.flatMap( ( q ) => ( q[ n ] ?? [] ).map( ( v ) => ( { ...v, s: q.from + ( v.s < 0 ? q.go + v.s : v.s ), ...( v.len === undefined && n === 'waves' ? { len: q.go - v.s } : {} ) } ) ) );
	const pond = legs.find( ( q ) => q.lake ); if ( pond ) out.lake = { ...pond.lake, s: pond.from + pond.lake.s };
	const rift = legs.find( ( q ) => q.gorge ); if ( rift ) out.gorge = { ...rift.gorge, s: rift.from + rift.gorge.s };
	// (stretch after stretch of the same is one)
	for ( const n of SPANS ) { const l = out[ n ] = []; for ( const q of legs ) if ( q[ n ] ) { const p = l.at( - 1 ), v = typeof q[ n ] === 'object' ? q[ n ] : {}; if ( p && p.look === v.look && ! p.river === ! v.river && Math.abs( p.s + p.len - q.from ) < 1e-6 && ! v.w && ! p.land ) p.len += q.go; else l.push( { s: q.from, len: q.go, ...v } ); } }
	return out;

}
/** everything said by s, moved by k: the road, once it's drawn smooth, is a little shorter than its stretches were */
export function scaled( def, k ) {

	const o = { ...def }; for ( const n of [ ...LISTS, ...SPANS ] ) if ( def[ n ] ) o[ n ] = def[ n ].map( ( v ) => ( { ...v, s: v.s * k, ...( SPANS.includes( n ) || n === 'shorts' ? { len: v.len * k } : {} ) } ) );
	if ( def.lake ) o.lake = { ...def.lake, s: def.lake.s * k };
	if ( def.gorge ) o.gorge = { ...def.gorge, s: def.gorge.s * k };
	return o;

}
