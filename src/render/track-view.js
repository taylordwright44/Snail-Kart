// The track drawn: road, kerbs, verge, walls, pads, the ramp, the gate at the line. In pieces along it, so what's out of view isn't drawn.
import * as THREE from 'three/webgpu';
import { packed } from './share.js';
import { attribute, uv, vec2, vec3, vec4, float, abs, fract, floor, mix, smoothstep, step, fwidth, mx_noise_float, sin, texture, mrt, normalView, normalWorld } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { U, toon, mottled, pictureOf } from './shade.js';

const PIECE = 60, WALL = 0.95, THICK = 0.45, DEEP = 3.2; // samples a piece; m: the wall, and the bank under it
const KIND = { road: 0, verge: 1, wall: 2, bank: 3, field: 4 };

const soft = ( edge, v ) => { const f = fwidth( v ).max( 1e-4 ); return smoothstep( float( edge ).sub( f ), float( edge ).add( f ), v ); };
const roadMaterial = ( L, space ) => {

	const k = attribute( 'kind', 'float' ), is = ( n ) => step( n - 0.5, k ).mul( step( k, n + 0.5 ) ), u = uv().x, s = uv().y, edge = attribute( 'edge', 'float' ), sharp = attribute( 'sharp', 'float' ), slid = attribute( 'slick', 'float' ), slick = slid.max( 0 ), coast = slid.negate().max( 0 ); /* (two in one: ice, or less than 0, a coaster's planks: a mesh has only so many attributes) */
	const patch = mx_noise_float( vec3( uv().mul( 0.35 ), 2 ) ), crack = smoothstep( 0.035, 0.015, abs( mx_noise_float( vec3( uv().mul( vec2( 0.22, 0.13 ) ), 7 ) ) ) ).mul( 0.6 ), ice = mix( mix( U.ice, U.iceB, smoothstep( - 0.05, 0.05, patch ) ), vec3( 1 ), crack ), board = floor( s.div( 1.5 ) ), deck = floor( s.div( 5 ) ), planks = space ? mix( mix( vec3( 0.09, 0.1, 0.3 ), vec3( 0.13, 0.15, 0.4 ), fract( deck.mul( 0.5 ) ).mul( 2 ) ), mix( vec3( 0.1, 0.8, 1 ), vec3( 1, 0.25, 0.75 ), sin( s.div( 90 ) ).mul( 0.5 ).add( 0.5 ) ), step( 0.93, fract( s.div( 5 ) ) ).max( step( abs( u ).sub( 2.4 ).abs(), 0.12 ) ) ) : mix( mix( vec3( 0.86, 0.5, 0.24 ), vec3( 0.95, 0.64, 0.33 ), fract( sin( board.mul( 12.9 ) ).mul( 437.5 ) ) ), mix( U.tileA, vec3( 0.36, 0.17, 0.1 ), step( 0.94, fract( s.div( 1.5 ) ) ) ), step( 0.94, fract( s.div( 1.5 ) ) ).max( step( 0.86, fract( board.div( 7 ) ) ) ) ), base = mix( mix( mix( U.road, U.roadB, smoothstep( - 0.05, 0.05, patch ) ), ice, slick ), planks, step( 0.5, coast ) );
	const dash = float( 1 ).sub( soft( 0.13, abs( u ) ) ).mul( soft( 0.5, fract( s.div( 6 ) ) ) ), line = float( 1 ).sub( soft( 0.1, abs( edge.sub( 0.95 ) ) ) );
	const kerb = float( 1 ).sub( soft( 0.62, edge ) ), kerbs = mix( vec3( 0.93, 0.2, 0.2 ), vec3( 1, 0.97, 0.92 ), step( 0.5, fract( s.div( 3 ) ) ) );
	const at = s.sub( 1.5 ), checks = step( abs( at ), 1.5 ), sq = floor( s.div( 0.75 ) ).add( floor( u.div( 0.75 ) ) ).mul( 0.5 ), check = mix( vec3( 0.06, 0.07, 0.12 ), vec3( 1 ), step( 0.25, fract( sq ) ) );
	const road = mix( mix( mix( base, vec3( 0.93, 0.93, 0.88 ), dash.max( line ).mul( 0.9 ) ), kerbs, kerb ), check, checks );
	// (the wall: stripes; round the sharp bends arrows the way it goes)
	const v = attribute( 'up', 'float' ), way = step( 0, sharp ).mul( 2 ).sub( 1 ), arrow = step( 0.5, fract( s.add( abs( v.sub( 0.5 ) ).mul( 1.6 ) ).div( 2.4 ) ) ), stripes = step( 0.5, fract( s.div( 4 ) ) );
	const wall = mix( mix( U.wall, vec3( 1, 0.97, 0.92 ), stripes ), mix( vec3( 1, 0.76, 0.1 ), vec3( 0.13, 0.13, 0.22 ), arrow ), step( 0.02, abs( sharp ) ) );
	void way; void L;
	// (open ground: mottled, with little flowers, or shells, or sweets, all over it)
	const cell = uv().div( 2.6 ), id = floor( cell ), h1 = fract( sin( id.x.mul( 127.1 ).add( id.y.mul( 311.7 ) ) ).mul( 43758.5 ) ), h2 = fract( h1.mul( 57.3 ) ), spot = fract( cell ).sub( vec2( h1.mul( 0.5 ).add( 0.25 ), h2.mul( 0.5 ).add( 0.25 ) ) ).length(), fleck = step( spot, 0.055 ).mul( step( 0.45, h2 ) ).mul( U.cool.oneMinus() ), field = mix( mottled( U.field, uv() ).mul( 1.1 ), mix( vec3( 1, 0.97, 0.9 ), U.wall, step( 0.72, h1 ) ), fleck );
	const m = toon( { rim: 0.1, colorNode: road.mul( is( 0 ) ).add( mottled( U.grass, uv() ).mul( 1.12 ).mul( is( 1 ) ) ).add( wall.mul( is( 2 ) ) ).add( mix( U.side, U.sideB, step( 0.5, fract( s.div( 6 ) ) ) ).mul( is( 3 ) ) ).add( mix( field, ice, slick ).mul( is( 4 ) ) ), side: THREE.DoubleSide } );
	// (its shaded side faces the ground, on a ceiling: light thrown up from there, or it'd be too dark to see the road)
	m.emissiveNode = m.emissiveNode.add( m.colorNode.mul( smoothstep( 0.25, - 0.6, normalWorld.y ) ).mul( 0.42 ) );
	if ( space ) m.emissiveNode = m.emissiveNode.add( m.colorNode.mul( 0.5 ) ); // (its own light: so little of the sun's gets in)
	return m;

};

/** a bit at a time (ready.js) */
export function* growTrackView( scene, T ) {

	const root = new THREE.Group(), mat = roadMaterial( T.L, T.theme === 'space' ); scene.add( root );
	// (into the sea it goes on a bit, under the water; from a cliff's edge there's none)
	const SINK = 14, holes = T.holes.filter( ( g ) => g.w > 50 ).map( ( g ) => [ g.s, g.s + g.len ] ), pits = T.holes.filter( ( g ) => g.w <= 50 && ! T.inside( T.tubes, g.s ) ), none = [ ...T.seas.map( ( q ) => [ q.s + SINK, q.s + q.len - SINK ] ), ...T.airs.filter( ( q ) => ! q.w ).map( ( q ) => [ q.s, q.s + q.len ] ), ...[ ...T.tubes, ...T.bouncy ].map( ( q ) => [ q.s, q.s + q.len ] ) ], turns = [ ...T.fields, ...T.opens ].flatMap( ( q ) => [ q.s, q.s + q.len ] ), sunk = ( s ) => { let k = 0; for ( const q of T.seas ) k = Math.max( k, Math.min( 1, ( s - q.s ) / SINK, ( q.s + q.len - s ) / SINK ) ); return - 3.4 * k; }, pieces = Math.ceil( T.N / PIECE );
	for ( let q = 0; q < pieces; q ++ ) {

		if ( q % 4 === 3 ) yield;
		const P = [], Nn = [], K = [], Uv = [], E = [], H = [], Up = [], Sl = [], I = [], a = q * PIECE, b = Math.min( T.N, a + PIECE );
		// (stations: each sample, and the very ends of a gap)
		const at = []; for ( let i = a; i <= b; i ++ ) at.push( i * T.STEP ); for ( const h of [ ...holes, ...none ] ) for ( const e of h ) if ( e > at[ 0 ] && e < at.at( - 1 ) ) at.push( e ); for ( const e of turns ) for ( const d of [ - 0.002, 0.002 ] ) if ( e + d > at[ 0 ] && e + d < at.at( - 1 ) ) at.push( e + d ); const mine = pits.filter( ( h ) => h.s < at.at( - 1 ) && h.s + h.len > at[ 0 ] ); for ( const h of mine ) for ( const e of [ h.s, h.s + h.len ] ) if ( e > at[ 0 ] && e < at.at( - 1 ) ) at.push( e ); at.sort( ( x, y ) => x - y );
		const rows = at.map( ( s ) => { const o = T.at( s === T.L ? 0 : s ), q = T.wrap( s ); o.field = !! T.inside( T.fields, q ); o.brink = !! T.inside( T.opens, q ); const way = T.short( q ); o.mouth = way && ! o.brink && q > way.from - 4 && q < way.to + 4 && way.open( q ) ? way.side : 0; o.side = o.brink ? o.w + 0.7 : o.wall; o.top = o.brink ? 0 : o.field ? 1.5 : WALL; return { s, o }; } );
		// a strip: from ( u, h ) to ( u, h ) across, all along; its normal across the road's own frame
		const strip = ( kind, p, r, n, open ) => {

			let last = - 1, u0 = 0, u1 = 0;
			for ( const { s, o } of rows ) {

				const A = p( o ), B = r( o ); u0 = A[ 0 ]; u1 = B[ 0 ]; const low = sunk( s ), first = P.length / 3, nn = n( o );
				for ( const [ [ u, h ], up ] of [ [ A, 0 ], [ B, 1 ] ] ) { for ( let c = 0; c < 3; c ++ ) P.push( [ o.x, o.y, o.z ][ c ] + o.r[ c ] * u + o.n[ c ] * ( h + low ) ); Nn.push( ...[ 0, 1, 2 ].map( ( c ) => o.r[ c ] * nn[ 0 ] + o.n[ c ] * nn[ 1 ] ) ); K.push( o.field && kind !== KIND.bank ? KIND.field : kind ); Uv.push( u, s ); E.push( o.w - Math.abs( u ) ); H.push( Math.abs( o.kr ) > 1 / 48 ? o.kr : 0 ); Up.push( up ); Sl.push( T.ice( s ) || - ( o.coast ?? 0 ) ); }
				if ( last >= 0 && ! none.some( ( [ x, y ] ) => { const m = ( s + was ) / 2; return m > x && m < y; } ) && ! ( open && holes.some( ( [ x, y ] ) => { const m = ( s + was ) / 2; return m > x && m < y; } ) ) && ! ( open === 2 && mine.some( ( h ) => { const m = ( s + was ) / 2, c = ( u0 + u1 ) / 2; return m > h.s && m < h.s + h.len && Math.abs( c - h.u ) < h.w; } ) ) ) I.push( last, last + 1, first, first, last + 1, first + 1 );
				last = first; was = s;

			}

		};
		let was = 0;
		const flat = () => [ 0, 1 ], deep = ( o ) => DEEP + ( 0.9 - DEEP ) * o.ride, off = ( o ) => o.side + ( o.brink ? - 1.2 : THICK + 0.6 * ( 1 - o.ride ) );
		if ( ! mine.length ) { strip( KIND.road, ( o ) => [ - o.w, 0 ], () => [ 0, 0 ], flat, true ); strip( KIND.road, () => [ 0, 0 ], ( o ) => [ o.w, 0 ], flat, true ); } else {

			// (round the pits: cut across wherever one begins or ends)
			const cut = [ ...new Set( [ - 99, 0, 99, ...mine.flatMap( ( h ) => [ h.u - h.w, h.u + h.w ] ) ] ) ].sort( ( x, y ) => x - y ), held = ( c, o ) => Math.max( - o.w, Math.min( o.w, c ) );
			for ( let c = 1; c < cut.length; c ++ ) strip( KIND.road, ( o ) => [ held( cut[ c - 1 ], o ), 0 ], ( o ) => [ held( cut[ c ], o ), 0 ], flat, 2 );

		}
		for ( const d of [ - 1, 1 ] ) {

			strip( KIND.verge, ( o ) => [ d * o.w, 0 ], ( o ) => [ d * o.side, 0 ], flat, true );
			const top = ( o ) => ( o.mouth === d ? 0 : o.top ); /* (none where a shortcut leaves the road, or comes back to it) */
			strip( KIND.wall, ( o ) => [ d * o.side, 0 ], ( o ) => [ d * o.side, top( o ) ], () => [ - d, 0 ], false );
			strip( KIND.wall, ( o ) => [ d * o.side, top( o ) ], ( o ) => [ d * ( o.side + ( o.brink ? 0 : THICK ) ), top( o ) ], flat, false );
			strip( KIND.wall, ( o ) => [ d * ( o.side + ( o.brink ? 0 : THICK ) ), top( o ) ], ( o ) => [ d * ( o.side + ( o.brink ? 0 : THICK ) ), 0 ], () => [ d, 0 ], false );
			strip( KIND.bank, ( o ) => [ d * ( o.side + ( o.brink ? 0 : THICK ) ), 0 ], ( o ) => [ d * off( o ), - deep( o ) ], () => [ d, 0.2 ], true );

		}
		// (where it's off the ground, its underside)
		if ( rows.some( ( { s } ) => T.S[ Math.floor( s / T.STEP ) % T.N ].off ) ) {

			// (a coaster's: open right through where its planks are gone)
			const cut = [ ...new Set( [ - 99, 0, 99, ...mine.filter( ( h ) => T.inside( T.coasters, h.s ) ).flatMap( ( h ) => [ h.u - h.w, h.u + h.w ] ) ] ) ].sort( ( x, y ) => x - y ), held = ( c, o ) => Math.max( - off( o ), Math.min( off( o ), c ) );
			for ( let c = 1; c < cut.length; c ++ ) strip( KIND.bank, ( o ) => [ held( cut[ c - 1 ], o ), - deep( o ) ], ( o ) => [ held( cut[ c ], o ), - deep( o ) ], () => [ 0, - 1 ], cut.length > 3 ? 2 : true );

		}
		const g = new THREE.BufferGeometry(); g.setAttribute( 'position', new THREE.Float32BufferAttribute( P, 3 ) ); g.setAttribute( 'normal', new THREE.Float32BufferAttribute( Nn, 3 ) ); g.setAttribute( 'uv', new THREE.Float32BufferAttribute( Uv, 2 ) );
		for ( const [ n, v ] of Object.entries( { kind: K, edge: E, sharp: H, up: Up, slick: Sl } ) ) g.setAttribute( n, new THREE.Float32BufferAttribute( v, 1 ) );
		if ( ! I.length ) continue;
		g.setIndex( I ); const m = new THREE.Mesh( packed( g ), mat ); m.receiveShadow = m.castShadow = true; root.add( m );

	}

	// ---- a quad laid on the road, from s to s + len, u − w … u + w (as many rows as it's long)
	const laid = ( s, len, u, w, h ) => { const n = Math.ceil( len ), P = [], Nn = [], Uv = [], I = []; for ( let i = 0; i <= n; i ++ ) { const q = s + len * i / n, o = T.at( q ); for ( const x of [ - 1, 1 ] ) { P.push( ...T.place( q, u + x * w, h( i / n ) ) ); Nn.push( ...T.frame( q, u + x * w ).n ); Uv.push( x * w, len * i / n ); } if ( i ) { const k = i * 2; I.push( k - 2, k - 1, k, k, k - 1, k + 1 ); } } const g = new THREE.BufferGeometry(); g.setAttribute( 'position', new THREE.Float32BufferAttribute( P, 3 ) ); g.setAttribute( 'normal', new THREE.Float32BufferAttribute( Nn, 3 ) ); g.setAttribute( 'uv', new THREE.Float32BufferAttribute( Uv, 2 ) ); g.setIndex( I ); return g; };
	const run = abs( fract( uv().y.add( abs( fract( uv().x.div( 3.2 ).add( 0.5 ) ).sub( 0.5 ) ).mul( 3.2 * 0.9 ) ).div( 2 ).sub( U.time.mul( 1.8 ) ) ).sub( 0.5 ) ).mul( 2 ), padMat = toon( { rim: 0, side: THREE.DoubleSide, colorNode: mix( U.boost, U.boostB, smoothstep( 0.46, 0.54, run ) ) } );
	padMat.emissiveNode = padMat.emissiveNode.add( mix( U.boost, U.boostB, smoothstep( 0.46, 0.54, run ) ).mul( 0.35 ) );
	for ( const p of T.pads ) { const m = new THREE.Mesh( laid( p.s, p.len, p.u ?? 0, p.u === undefined ? T.at( p.s ).w - 0.7 : p.w ?? 1.6, () => ( T.mode( p.s, 0, 0 ) ? 0.14 : 0.05 ) ), padMat ); m.receiveShadow = true; root.add( m ); }
	// ---- ramps: planks up to the edge, the wedge's sides
	const plank = fract( uv().y.div( 1.1 ) ), rampMat = toon( { side: THREE.DoubleSide, colorNode: mix( mix( vec3( 0.95, 0.55, 0.16 ), vec3( 1, 0.8, 0.34 ), step( 0.5, fract( uv().y.div( 2.2 ) ) ) ), vec3( 0.42, 0.2, 0.07 ), step( 0.93, plank ) ) } );
	for ( const q of T.airs ) if ( ! q.w ) for ( const e of [ q.s, q.s + q.len ] ) { // (where the road breaks off: its end)

		const o = T.at( e ), w = o.wall + THICK, g = new THREE.BufferGeometry(); g.setAttribute( 'position', new THREE.Float32BufferAttribute( [ T.place( e, - w, - 0.01 ), T.place( e, w, - 0.01 ), T.place( e, - w, - 6 ), T.place( e, w, - 6 ) ].flat(), 3 ) ); g.setAttribute( 'normal', new THREE.Float32BufferAttribute( Array( 4 ).fill( o.f ).flat(), 3 ) ); g.setAttribute( 'uv', new THREE.Float32BufferAttribute( [ - w, 0, w, 0, - w, 6, w, 6 ], 2 ) ); g.setIndex( [ 0, 2, 1, 1, 2, 3 ] ); const m = new THREE.Mesh( g, rampMat ); m.castShadow = true; root.add( m );

	}
	for ( const g of T.tops ) {

		if ( ! g.ramp || g.w ) continue; // (narrow ones: course-view.js)
		const w = T.at( g.s ).wall - 0.02, geos = [ laid( g.s, g.len, 0, w, ( k ) => 0.03 + k * g.rise ) ], e = g.s + g.len, o = T.at( e ), face = new THREE.BufferGeometry();
		face.setAttribute( 'position', new THREE.Float32BufferAttribute( [ T.place( e, - w, g.rise ), T.place( e, w, g.rise ), T.place( e, - w, - DEEP ), T.place( e, w, - DEEP ) ].flat(), 3 ) ); face.setAttribute( 'normal', new THREE.Float32BufferAttribute( Array( 4 ).fill( o.f ).flat(), 3 ) ); face.setAttribute( 'uv', new THREE.Float32BufferAttribute( [ - w, 0, w, 0, - w, 3, w, 3 ], 2 ) ); face.setIndex( [ 0, 2, 1, 1, 2, 3 ] );
		// (and the far side, where the road goes on)
		const f = e + ( g.gap ?? 0 ), back = face.clone(); back.attributes.position.array.set( [ T.place( f, - w, 0 ), T.place( f, w, 0 ), T.place( f, - w, - DEEP ), T.place( f, w, - DEEP ) ].flat() );
		const m = new THREE.Mesh( mergeGeometries( [ ...geos, face, ...( g.gap ? [ back ] : [] ) ] ), rampMat ); m.castShadow = m.receiveShadow = true; root.add( m );

	}

	// ---- the gate over the line
	const gate = new THREE.Group(), o = T.at( 1.5 ), half = o.wall + 0.2, post = toon( { color: 0xffc21f } ), pic = document.createElement( 'canvas' ); pic.width = 1024; pic.height = 128;
	{ const c = pic.getContext( '2d' ); c.fillStyle = '#14213d'; c.fillRect( 0, 0, 1024, 128 ); for ( let x = 0; x < 10; x ++ ) for ( let y = 0; y < 4; y ++ ) for ( const e of [ 0, 704 ] ) { c.fillStyle = ( x + y ) % 2 ? '#fff' : '#14213d'; c.fillRect( e + x * 32, y * 32, 32, 32 ); } c.fillStyle = '#ffc21f'; c.font = '900 84px "Arial Rounded MT Bold", Nunito, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText( 'SnailKart', 512, 70, 370 ); }
	const tex = pictureOf( pic ); tex.anisotropy = 4;
	for ( const d of [ - 1, 1 ] ) { const p = new THREE.Mesh( new THREE.CylinderGeometry( 0.35, 0.45, 7.4, 12 ).translate( 0, 3.4, 0 ), post ); p.position.x = d * half; p.castShadow = true; gate.add( p ); const ball = new THREE.Mesh( new THREE.SphereGeometry( 0.7, 14, 10 ), toon( { color: 0xf25c54 } ) ); ball.position.set( d * half, 7.4, 0 ); gate.add( ball ); }
	const sign = new THREE.Mesh( new THREE.BoxGeometry( half * 2, half * 0.25, 0.3 ), [ 0, 0, 1, 1, 2, 2 ].map( ( i ) => ( i === 2 ? toon( { colorNode: texture( tex, uv() ).rgb, rim: 0 } ) : toon( { color: 0x14213d } ) ) ) ); sign.position.y = 6; sign.castShadow = true; gate.add( sign );
	gate.position.set( o.x, o.y, o.z ); gate.rotation.y = Math.atan2( o.f[ 0 ], o.f[ 2 ] ); root.add( gate );
	void vec2; void vec4; void mrt; void normalView;
	return { root };

}
