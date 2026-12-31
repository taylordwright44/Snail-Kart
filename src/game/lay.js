// Lays a big track out of stretches, one after another, and closes it by itself: two of them (free: true) are made as long as they
// have to be for the end to meet the start. What's on a stretch is said from where it begins. No three.js.
//
//   lay( [ stretch, … ], { w, y } )   → what createTrack takes: points, and everything on it by s
//     stretch: { go: m, turn: ° (+ right), y: how high at its end, w: half as wide as the road is at its end, tip: ° it's leaned over by
//                at its end (+ to the right; 90: a wall, 180: a ceiling), free,
//                loop: r, over: dx     (instead: once up and over, coming down beside itself)
//                sea, field, ice: true (all of it), open: true (no walls: fall out), air: true | { u, w } (T.airs), tube: { r } and bouncy: true (course.js); coaster: true (rails: track.js), carpet, pinball: true (only how it's drawn)
//                coins, boxes, pads, ramps, holes, decks, mounds, springs, rocks, hazards, hoops, waves, sights, shorts, winds, gales, blimps, walls, blasters, spins, songs: [ { s, … } ]  (s: from its start;
//                quick: as wide as it gets within so many m; sights: only to look at, sights.js) }
const { sin, cos, PI, max, round } = Math, TURN = PI / 180, STEP = 18;
export const LISTS = [ 'coins', 'boxes', 'pads', 'ramps', 'holes', 'decks', 'mounds', 'springs', 'rocks', 'hazards', 'hoops', 'waves', 'sights', 'shorts', 'winds', 'gales', 'blimps', 'walls', 'blasters', 'rides', 'spins', 'songs' ];
/** what a whole stretch is */
export const SPANS = [ 'sea', 'field', 'ice', 'open', 'air', 'tube', 'bouncy', 'coaster', 'carpet', 'pinball' ];
const ease = ( k ) => k * k * ( 3 - 2 * k );
export function lay( list, { w = 8, y = 3 } = {} ) {

	const legs = list.map( ( q ) => ( { ...q } ) ), free = legs.filter( ( q ) => q.free );
	const walk = ( each = () => {} ) => {

		let x = 0, z = 0, a = 0, h = y, wide = w, tip = 0, s = 0;
		for ( const q of legs ) {

			q.from = s;
			if ( q.loop ) {

				const r = q.loop, dx = q.over ?? - 24, f = [ - sin( a ), cos( a ) ], R = [ - cos( a ), - sin( a ) ], long = Math.hypot( 2 * PI * r, dx );
				for ( let i = 1; i <= 12; i ++ ) { const t = i * PI / 6, k = i / 12, over = dx * ease( k ), on = r * sin( t ); each( { x: x + f[ 0 ] * on + R[ 0 ] * over, y: h + r * ( 1 - cos( t ) ), z: z + f[ 1 ] * on + R[ 1 ] * over, w: q.w ?? wide, up: [ - f[ 0 ] * sin( t ), cos( t ), - f[ 1 ] * sin( t ) ], s: s + long * k } ); }
				x += R[ 0 ] * dx; z += R[ 1 ] * dx; s += long; q.go = long; wide = q.w ?? wide; continue;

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

		for ( const q of free ) q.go = 0; let a = 0; for ( const q of legs ) { if ( q.free ) q.way = [ - sin( a ), cos( a ) ]; a += ( q.turn ?? 0 ) * TURN; }
		const e = walk(), [ p, q ] = free.map( ( f ) => f.way ), det = p[ 0 ] * q[ 1 ] - p[ 1 ] * q[ 0 ];
		free[ 0 ].go = ( - e.x * q[ 1 ] + e.z * q[ 0 ] ) / det; free[ 1 ].go = ( - p[ 0 ] * e.z + p[ 1 ] * e.x ) / det;
		for ( const f of free ) if ( ! ( f.go > 30 && f.go < 5000 ) ) throw new Error( `free ones come out ${ free.map( ( g ) => g.go.toFixed( 0 ) ) }` );

	}
	const pts = [], end = walk( ( p ) => pts.push( p ) ), out = { points: pts.map( ( p ) => [ p.x, p.y, p.z, p.w, p.up ] ), raw: end.s, turned: end.a / TURN, marks: legs.map( ( q ) => q.from ) };
	out.points.unshift( out.points.pop() ); // (the last is the start again)
	if ( Math.hypot( end.x, end.z ) > 0.5 || Math.abs( end.h - y ) > 0.01 ) throw new Error( `not closed: ${ end.x.toFixed( 1 ) }, ${ end.z.toFixed( 1 ) }, ${ end.h }` );
	for ( const n of LISTS ) out[ n ] = legs.flatMap( ( q ) => ( q[ n ] ?? [] ).map( ( v ) => ( { ...v, s: q.from + ( v.s < 0 ? q.go + v.s : v.s ), ...( v.len === undefined && n === 'waves' ? { len: q.go - v.s } : {} ) } ) ) );
	const pond = legs.find( ( q ) => q.lake ); if ( pond ) out.lake = { ...pond.lake, s: pond.from + pond.lake.s };
	// (stretch after stretch of the same is one)
	for ( const n of SPANS ) { const l = out[ n ] = []; for ( const q of legs ) if ( q[ n ] ) { const p = l.at( - 1 ), v = typeof q[ n ] === 'object' ? q[ n ] : {}; if ( p && Math.abs( p.s + p.len - q.from ) < 1e-6 && ! v.w ) p.len += q.go; else l.push( { s: q.from, len: q.go, ...v } ); } }
	return out;

}
/** everything said by s, moved by k: the road, once it's drawn smooth, is a little shorter than its stretches were */
export function scaled( def, k ) {

	const o = { ...def }; for ( const n of [ ...LISTS, ...SPANS ] ) if ( def[ n ] ) o[ n ] = def[ n ].map( ( v ) => ( { ...v, s: v.s * k, ...( SPANS.includes( n ) || n === 'shorts' ? { len: v.len * k } : {} ) } ) );
	if ( def.lake ) o.lake = { ...def.lake, s: def.lake.s * k };
	return o;

}
