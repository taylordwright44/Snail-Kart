// Space, for a track with no land: a ringed planet under it all, moons, rocks adrift, a station or two (after Monkey Roll's); its tubes, of
// steel and glass and light; what's in the way of who flies there; rings to boost through; and the mech in the great tube, with all it does.
//   yield* growSpace( scene, T, theme, land )  → as growWorld (world.js)
//   yield* growTunnels( root, T )              → { update( eye ) }
//   createSpaceView( scene, T )           → { update( eye, view (mech.js), aimed: is a blaster on it? ), dent(), down(), muzzle: [ x, y, z ] where its shots come from }
import * as THREE from 'three/webgpu';
import { abs as aabs, attribute, color, float, fract, mix, mrt, mx_noise_float, normalView, normalWorld, positionLocal, positionView, sin, smoothstep, step, uniform, uv, vec2, vec3, vec4 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clock } from '../game/course.js';
import { BEAM, BLASTS, SWEEP, WAVE } from '../game/mech.js';
import { mulberry32 } from './noise.js';
import { BITS } from './props.js';
import { U, toon } from './shade.js';

const { PI, abs, min, max, sin: sn, cos: cs, hypot, floor } = Math, SEEN = 420, SHELL = 1.3, BAY = 48, SECTORS = 8;
const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), at = {}, spot = {};
const paint = ( g, c ) => { const p = g.index ? g.toNonIndexed() : g; for ( const n of Object.keys( p.attributes ) ) if ( ! [ 'position', 'normal' ].includes( n ) ) p.deleteAttribute( n ); const n = p.attributes.position.count, k = new THREE.Color( c ), a = new Float32Array( n * 3 ); for ( let i = 0; i < n; i ++ ) k.toArray( a, i * 3 ); p.setAttribute( 'color', new THREE.BufferAttribute( a, 3 ) ); return p; };
const ball = ( r, x, y, z, c, sx = 1, sy = 1, sz = 1 ) => paint( new THREE.SphereGeometry( r, 18, 12 ).scale( sx, sy, sz ).translate( x, y, z ), c ), box = ( w, h, d, x, y, z, c ) => paint( new THREE.BoxGeometry( w, h, d ).translate( x, y, z ), c ), tubeZ = ( a, b, l, x, y, z, c, n = 14 ) => paint( new THREE.CylinderGeometry( a, b, l, n ).rotateX( PI / 2 ).translate( x, y, z ), c ), rodY = ( a, b, l, x, y, z, c, n = 14 ) => paint( new THREE.CylinderGeometry( a, b, l, n ).translate( x, y, z ), c );
/** how something stands at ( s, u, h ): x across (+: left), y up, z ahead */
const stand = ( T, o, s, u, h ) => { T.frame( s, u, at ); M.makeBasis( X.fromArray( at.r ).negate(), Y.fromArray( at.n ), Z.fromArray( at.f ) ); o.quaternion.setFromRotationMatrix( M ); o.position.set( ...T.place( s, u, h ) ); };
const glows = ( o ) => { const m = new THREE.MeshBasicNodeMaterial( { side: THREE.DoubleSide, ...o } ); m.mrtNode = mrt( { normal: vec4( normalView, 0 ) } ); return m; };
const rocky = ( a, b ) => toon( { rim: 0.45, colorNode: mix( color( a ), color( b ), smoothstep( 0.05, 0.15, mx_noise_float( positionLocal.mul( 2.4 ) ) ) ) } );

/** a bit at a time (ready.js) */
export function* growSpace( scene, T, theme, land ) {

	const root = new THREE.Group(), r = mulberry32( T.def.seed ?? 17 ), { box: b } = land, cx = ( b.x0 + b.x1 ) / 2, cz = ( b.z0 + b.z1 ) / 2, W = ( b.x1 - b.x0 ) / 2, D = ( b.z1 - b.z0 ) / 2; let top = 0; for ( const q of T.S ) top = max( top, q.p[ 1 ] ); scene.add( root );
	const far = ( o ) => { const m = toon( { rim: 0.7, fog: false, ...o } ); m.emissiveNode = m.emissiveNode.add( m.colorNode.mul( 0.16 ) ); return m; }, add = ( g, m, x, y, z ) => { const o = new THREE.Mesh( g, m ); o.position.set( x, y, z ); root.add( o ); return o; };
	yield;
	// ---- the planet, banded, right under it all: the way down
	const R = 640, bands = positionLocal.y.div( R ).add( mx_noise_float( positionLocal.mul( vec3( 0.002, 0.012, 0.002 ) ) ).mul( 0.12 ) );
	const planet = add( new THREE.SphereGeometry( R, 72, 48 ), far( { colorNode: mix( mix( color( 0xff8f5a ), color( 0xffe0b0 ), smoothstep( - 0.15, 0.15, sin( bands.mul( 17 ) ) ) ), color( 0xc4508a ), smoothstep( 0.55, 0.7, sin( bands.mul( 7 ).add( 2 ) ) ) ) } ), cx + 260, - 1010, cz + 320 );
	const gap = uv().sub( 0.5 ).length().mul( 2 ), ring = new THREE.Mesh( new THREE.RingGeometry( R * 1.28, R * 1.75, 96 ), far( { side: THREE.DoubleSide, colorNode: mix( color( 0xffc9a0 ), color( 0xb58cff ), smoothstep( - 0.1, 0.1, sin( gap.mul( 70 ) ) ) ) } ) ); ring.rotation.x = PI / 2; planet.add( ring ); planet.rotation.set( 0.32, 0, - 0.3 );
	yield;
	// ---- two moons, and a small blue world
	for ( const [ x, y, z, k, a, c, seed ] of [ [ - 900, 500, 700, 95, 0xbfc4e0, 0x8a8fb8, 21 ], [ 980, 820, - 420, 60, 0xffc4ec, 0xc06fd0, 5 ] ] ) add( BITS.lump( 1, seed, 4 ).scale( k, k, k ), far( { colorNode: mix( color( a ), color( c ), smoothstep( 0.1, 0.2, mx_noise_float( positionLocal.div( k ).mul( 3 ) ) ) ) } ), cx + x, y, cz + z );
	add( new THREE.SphereGeometry( 130, 40, 28 ), far( { colorNode: mix( color( 0x2f7fe8 ), color( 0x6fe08a ), smoothstep( 0.02, 0.08, mx_noise_float( positionLocal.mul( 0.018 ) ) ) ) } ), cx + 500, 260, cz - 1150 );
	yield;
	// ---- rocks adrift, none in the way
	const pts = []; for ( let i = 0; i < T.N; i += 8 ) { const q = T.S[ i ]; pts.push( [ ...( q.bend ? T.place( i * T.STEP, 0, 1 / q.bend ) : [ q.p[ 0 ], q.p[ 1 ] + ( q.aloft ? 11 : 3 ), q.p[ 2 ] ] ), q.bend ? 1 / q.bend + 5 : q.wall + ( q.aloft ? 14 : 8 ) ] ); }
	const free = ( x, y, z ) => { let d = Infinity; for ( const p of pts ) d = min( d, hypot( p[ 0 ] - x, p[ 1 ] - y, p[ 2 ] - z ) - p[ 3 ] ); return d; };
	const m4 = new THREE.Matrix4(), e = new THREE.Euler(), v = new THREE.Vector3(), s3 = new THREE.Vector3(), quarters = [ [], [], [], [] ]; let n = 0;
	for ( let i = 0; i < 4000 && n < 420; i ++ ) { if ( i % 100 === 99 ) yield; const x = cx + ( r() * 2 - 1 ) * ( W + 260 ), z = cz + ( r() * 2 - 1 ) * ( D + 260 ), y = - 80 + ( top + 200 ) * r(), k = 1 + 13 * r() ** 4; if ( free( x, y, z ) > k * 1.3 + 3 ) { quarters[ ( x > cx ) * 2 + ( z > cz ) ].push( [ x, y, z, k ] ); n ++; } }
	const mat = rocky( 0x9a90ae, 0x5f5678 ); for ( const l of quarters ) if ( l.length ) { const m = new THREE.InstancedMesh( BITS.lump( 1, 33, 3 ), mat, l.length ); l.forEach( ( [ x, y, z, k ], i ) => m.setMatrixAt( i, m4.compose( v.set( x, y, z ), Q.setFromEuler( e.set( r() * 6, r() * 6, 0 ) ), s3.set( k, k * ( 0.7 + 0.5 * r() ), k ) ) ) ); m.computeBoundingSphere(); root.add( m ); }
	yield;
	// ---- stations: a wheel round a hub, lit windows
	const own = attribute( 'color', 'vec3' ), lit = toon( { rim: 0.4, side: THREE.DoubleSide, colorNode: own } ), stations = []; lit.emissiveNode = lit.emissiveNode.add( own.mul( smoothstep( 1.4, 2, own.r.add( own.g ).add( own.b ) ) ).mul( 0.35 ) );
	const wheel = mergeGeometries( [ paint( new THREE.TorusGeometry( 26, 3.2, 10, 48 ).rotateX( PI / 2 ), 0xc9cfe6 ), paint( new THREE.TorusGeometry( 26, 3.32, 4, 48 ).rotateX( PI / 2 ).scale( 1, 0.2, 1 ), 0x35d6e8 ), rodY( 5, 5, 22, 0, 0, 0, 0x8f97bd, 18 ), ball( 6, 0, 12, 0, 0xff5fc8, 1, 0.6, 1 ), ball( 6, 0, - 12, 0, 0x3b4590, 1, 0.6, 1 ), rodY( 0.4, 0.4, 16, 0, 21, 0, 0xffffff, 6 ), ...[ 0, 1, 2, 3 ].map( ( i ) => paint( new THREE.BoxGeometry( 22, 1.6, 2.4 ).translate( 14, 0, 0 ).rotateY( i * PI / 2 ), 0x9fa6c8 ) ), ...[ - 1, 1 ].flatMap( ( d ) => [ box( 26, 0.4, 9, d * 24, - 16, 0, 0x2448b8 ), box( 24, 0.6, 1, d * 24, - 16, 0, 0xffffff ) ] ) ] );
	for ( let i = 0; i < 900 && stations.length < 4; i ++ ) { const x = cx + ( r() * 2 - 1 ) * ( W + 120 ), z = cz + ( r() * 2 - 1 ) * ( D + 120 ), y = 60 + ( top - 60 ) * r(); if ( free( x, y, z ) > 46 && stations.every( ( o ) => o.position.distanceTo( v.set( x, y, z ) ) > 260 ) ) { const o = add( wheel, lit, x, y, z ); o.rotation.set( r() - 0.5, 0, r() - 0.5 ); stations.push( o ); } }
	return { root, land, standing: [], update() { const t = U.time.value; for ( const o of stations ) o.rotation.y = t * 0.08; planet.rotation.y = t * 0.004; } };

}

/** where a tube is glass: in each bay between two hoops of light some of its panes, all ways round */
const glassy = ( bay, j ) => ( ( bay * 3 + j * 5 ) % 8 + 8 ) % 8 < 3;
/** a bit at a time (ready.js) */
export function* growTunnels( root, T ) {

	if ( ! T.tubes.length ) return null;
	const seen = [], F = {}, geometry = ( P, N, I, more = {} ) => { const g = new THREE.BufferGeometry(); g.setAttribute( 'position', new THREE.Float32BufferAttribute( P, 3 ) ); if ( N ) g.setAttribute( 'normal', new THREE.Float32BufferAttribute( N, 3 ) ); for ( const [ n, [ v, k ] ] of Object.entries( more ) ) g.setAttribute( n, new THREE.Float32BufferAttribute( v, k ) ); g.setIndex( I ); return g; };
	const add = ( g, m, near = true, cast = false ) => { g.computeBoundingSphere(); const o = new THREE.Mesh( g, m ); o.castShadow = cast; o.receiveShadow = false; root.add( o ); if ( near ) seen.push( o ); return o; };
	yield;
	// ---- within: plates of steel, dark and darker; hoops of light, lines of it all along, arrows of it running the way to go. Lit by itself: the sun's outside
	const u = uv().x, s = uv().y, wall = attribute( 'round', 'float' ), pane = wall.div( SECTORS / 2 ), part = u.div( pane ), seam = step( 0.46, aabs( fract( part ).sub( 0.5 ) ) ).max( step( 0.965, fract( s.div( 6 ) ) ) ), odd = fract( floorOf( part ).add( floorOf( s.div( 6 ) ) ).mul( 0.5 ) ).mul( 2 );
	const steel = mix( mix( color( 0x343c86 ), color( 0x434da2 ), odd ), color( 0x1b1f52 ), seam ), hue = fract( s.div( 420 ) ).mul( 6.283 ), neon = mix( color( 0x2fe6ff ), color( 0x6a7dff ), sin( hue ).mul( 0.5 ).add( 0.5 ) );
	const bay = fract( s.div( BAY ) ), hoop = step( bay, 0.035 ), line = step( aabs( fract( part.div( 2 ) ).sub( 0.5 ) ).sub( 0.5 ).abs(), 0.022 ), lane = aabs( fract( part.div( 2 ) ).sub( 0.5 ) ), arrow = step( lane, 0.1 ).mul( step( 0.72, fract( s.add( lane.mul( 40 ) ).div( 12 ).sub( U.time.mul( 1.6 ) ) ) ) ).mul( step( 0.12, bay ) );
	const inside = toon( { rim: 0, side: THREE.DoubleSide, colorNode: mix( mix( steel, neon, arrow.mul( 0.35 ) ), neon, hoop.max( line ) ) } ); inside.emissiveNode = steel.mul( 0.85 ).mul( hoop.max( line ).oneMinus() ).add( neon.mul( hoop.max( line ).mul( 1.05 ).add( arrow.mul( 0.2 ) ) ) );
	yield;
	// ---- glass: faint, with bright streaks across it, and a frame. (Nothing's under it, but it holds)
	const g1 = attribute( 'pane', 'vec2' ), rim = step( 0.93, max2( aabs( g1.x.sub( 0.5 ) ), aabs( g1.y.sub( 0.5 ) ).add( 0.018 ) ).mul( 2 ) ), glint = step( 0.8, fract( g1.x.mul( 1.4 ).add( g1.y.mul( 2.2 ) ) ) ), glass = glows( { transparent: true, depthWrite: false } );
	glass.colorNode = vec4( mix( mix( vec3( 0.35, 0.75, 1 ), vec3( 0.95, 1, 1 ), glint ), vec3( 0.55, 1, 1 ), rim ), float( 0.16 ).add( glint.mul( 0.13 ) ).max( rim.mul( 0.9 ) ) );
	yield;
	// ---- without: pale plates, a line of light round each hoop
	const shell = toon( { rim: 0.35, side: THREE.DoubleSide, colorNode: mix( mix( color( 0xaab2d8 ), color( 0xc7cdea ), odd ), color( 0x59619a ), seam ) } ); shell.emissiveNode = shell.emissiveNode.add( neon.mul( hoop ) ).add( shell.colorNode.mul( 0.12 ) );
	const edge = glows(); edge.colorNode = mix( vec3( 1, 0.5, 0.05 ), vec3( 1, 0.92, 0.3 ), step( 0.5, fract( uv().x.div( 1.6 ) ) ) );
	const cuts = ( a, b, step0, more ) => { const l = []; for ( let i = 0, n = Math.ceil( ( b - a ) / step0 ); i <= n; i ++ ) l.push( a + ( b - a ) * i / n ); return [ ...l.filter( ( x ) => ! more.some( ( y ) => abs( x - y ) < 0.4 ) || x === a || x === b ), ...new Set( more.filter( ( y ) => y > a && y < b ) ) ].sort( ( x, y ) => x - y ); };

	for ( const q of T.tubes ) {

		const W = PI * q.r, wide = 2 * W / SECTORS, pits = T.holes.filter( ( h ) => h.s > q.s && h.s < q.s + q.len && h.w < 50 ), panes = ( c ) => Array.from( { length: SECTORS } ).flatMap( ( _, j ) => [ - W + j * wide + 0.7, - W + ( j + 1 ) * wide - 0.7 ] ), whole = ( s ) => s > q.s + 82 && s < q.s + q.len - 82;
		/** the pane of glass there: how far over it, each way; or none */
		const paneAt = ( s, u ) => { const b = floor( s / BAY ), z = s - b * BAY; if ( z < 5 || z > BAY - 3 || ! whole( b * BAY + 4 ) || ! whole( b * BAY + BAY - 3 ) ) return null; const j = min( SECTORS - 1, floor( ( u + W ) / wide ) ), x = u + W - j * wide; return x > 0.7 && x < wide - 0.7 && glassy( b, j ) ? [ ( x - 0.7 ) / ( wide - 1.4 ), ( z - 5 ) / ( BAY - 8 ), j ] : null; };
		const lay = ( s0, s1, out, dense, take ) => { // (a piece of its wall, out m further out: the steel of it, and the glass)

			const mine = pits.filter( ( h ) => h.s < s1 && h.s + h.len > s0 ), bays = []; for ( let b = floor( s0 / BAY ); b * BAY < s1; b ++ ) bays.push( b * BAY + 5, b * BAY + BAY - 3 );
			const rows = cuts( s0, s1, dense, [ ...mine.flatMap( ( h ) => [ h.s, h.s + h.len ] ), ...bays ] ), cols = cuts( - W, W, dense, [ ...mine.flatMap( ( h ) => [ T.across( h.s, h.u - h.w ), T.across( h.s, h.u + h.w ) ] ), ...panes() ] ), p = [], N = [], Uv = [], Rd = [], I = [], gp = [], gn = [], ga = [], gi = [], w = cols.length;
			rows.forEach( ( s, i ) => cols.forEach( ( u, j ) => {

				T.frame( s, u, F ); p.push( ...T.place( s, u, - out ) ); N.push( ...( out ? F.n.map( ( v ) => - v ) : F.n ) ); Uv.push( u, s ); Rd.push( W );
				if ( ! i || ! j ) return; const ms = ( s + rows[ i - 1 ] ) / 2, mu = ( u + cols[ j - 1 ] ) / 2; if ( mine.some( ( h ) => ms > h.s && ms < h.s + h.len && abs( T.across( ms, mu - h.u ) ) < h.w ) ) return;
				const k = i * w + j, glass = paneAt( ms, mu ); if ( ! glass ) { I.push( k - w - 1, k - w, k - 1, k - 1, k - w, k ); return; } if ( ! take ) return;
				const c = gp.length / 3, x0 = - W + glass[ 2 ] * wide + 0.7, z0 = floor( ms / BAY ) * BAY + 5; for ( const [ a, b ] of [ [ rows[ i - 1 ], cols[ j - 1 ] ], [ rows[ i - 1 ], u ], [ s, cols[ j - 1 ] ], [ s, u ] ] ) { gp.push( ...T.place( a, b, 0 ) ); gn.push( ...F.n ); ga.push( ( b - x0 ) / ( wide - 1.4 ), ( a - z0 ) / ( BAY - 8 ) ); } gi.push( c, c + 1, c + 2, c + 2, c + 1, c + 3 );

			} ) );
			return { g: geometry( p, N, I, { uv: [ Uv, 2 ], round: [ Rd, 1 ] } ), glass: gi.length ? geometry( gp, gn, gi, { pane: [ ga, 2 ] } ) : null };

		};
		for ( let a = 0; a < q.len; a += 60 ) { yield; const l = lay( q.s + a, q.s + min( q.len, a + 60 ), 0, 2, true ); add( l.g, inside ); if ( l.glass ) { const m = add( l.glass, glass ); m.renderOrder = 2; } }
		for ( let a = 0; a < q.len; a += 180 ) { yield; add( lay( q.s + a, q.s + min( q.len, a + 180 ), SHELL, 4, false ).g, shell, false, true ); }
		// ---- the lips of it, till they meet; and each hole's: striped, so nobody takes one for a pane
		const lip = [], li = [], Lu = []; { const n = Math.ceil( q.len / 3 ); for ( let i = 0; i <= n; i ++ ) { const s = q.s + q.len * i / n, k = T.at( s, F ).bend * q.r; for ( const d of [ - 1, 1 ] ) { const h = 1.5 * max( 0, 1 - k ); lip.push( ...T.place( s, d * W, h ), ...T.place( s, d * W, - SHELL ) ); Lu.push( s, 0, s, 1 ); } if ( i && ( k < 0.999 || T.at( q.s + q.len * ( i - 1 ) / n, F ).bend * q.r < 0.999 ) ) for ( const e of [ 0, 2 ] ) { const m = i * 4 + e; li.push( m - 4, m - 3, m, m, m - 3, m + 1 ); } } }
		add( geometry( lip, null, li, { uv: [ Lu, 2 ] } ), edge );
		const hp = [], hu = [], hi = []; for ( const h of pits ) { const strip = ( a, b, x, y, across ) => { const n = Math.ceil( across ? ( y - x ) / 1.2 : ( b - a ) / 2 ); for ( let i = 0; i <= n; i ++ ) { const k = i / n, c = hp.length / 3; if ( across ) { const u = x + ( y - x ) * k; hp.push( ...T.place( a, u, 0.06 ), ...T.place( b, u, 0.06 ) ); hu.push( u, 0, u, 1 ); } else { const s = a + ( b - a ) * k; hp.push( ...T.place( s, x, 0.06 ), ...T.place( s, y, 0.06 ) ); hu.push( s, 0, s, 1 ); } if ( i ) hi.push( c - 2, c - 1, c, c, c - 1, c + 1 ); } }, e = 0.5; strip( h.s - e, h.s, h.u - h.w - e, h.u + h.w + e, true ); strip( h.s + h.len, h.s + h.len + e, h.u - h.w - e, h.u + h.w + e, true ); strip( h.s, h.s + h.len, h.u - h.w - e, h.u - h.w ); strip( h.s, h.s + h.len, h.u + h.w, h.u + h.w + e ); }
		if ( hi.length ) add( geometry( hp, null, hi, { uv: [ hu, 2 ] } ), edge, false );

	}
	const c = new THREE.Vector3(); return { update( eye ) { for ( const m of seen ) { const b = m.geometry.boundingSphere; m.visible = c.copy( b.center ).distanceTo( eye ) - b.radius < SEEN; } } };

}
function floorOf( x ) { return x.sub( fract( x ) ); }
function max2( a, b ) { return a.max( b ); }

/** the mech, about its own middle, 9 m across, looking back at who chases it ( − z ) */
const mechParts = () => {

	const WHITE = 0xf2f4ff, DARK = 0x2a2f5c, HOT = 0xff5a36, VIOLET = 0x7a4dff, l = [];
	l.push( ball( 2.1, 0, 0.1, 0, WHITE, 1.15, 1, 0.95 ), box( 3.4, 1, 2.7, 0, - 1.5, 0, VIOLET ), ball( 1.2, 0, - 2.5, 0, DARK, 1.2, 0.7, 1 ), box( 2.7, 0.7, 0.8, 0, 0.1, - 1.75, DARK ), box( 0.9, 1.5, 0.5, 0, - 0.7, - 2, HOT ) );
	// (its head: a visor, brows cross with everybody, horns)
	l.push( ball( 1.25, 0, 2.5, - 0.3, WHITE, 1.15, 0.85, 1 ), box( 2.5, 0.42, 0.6, 0, 1.75, - 1, DARK ), ...[ - 1, 1 ].flatMap( ( d ) => [ paint( new THREE.BoxGeometry( 1.35, 0.36, 0.5 ).rotateZ( d * 0.36 ).translate( d * 0.68, 3.0, - 1.22 ), VIOLET ), paint( new THREE.ConeGeometry( 0.34, 1.9, 8 ).rotateZ( - d * 0.55 ).translate( d * 1.35, 3.9, 0 ), HOT ) ] ) );
	// (arms: great cannons, held at us; wings; jets behind)
	for ( const d of [ - 1, 1 ] ) l.push( ball( 1.15, d * 3.1, 0.7, 0, VIOLET ), tubeZ( 0.75, 0.95, 3.2, d * 3.5, - 0.5, - 1.3, WHITE ), tubeZ( 1.05, 1.05, 0.6, d * 3.5, - 0.5, - 2.9, HOT ), tubeZ( 0.95, 0.75, 0.5, d * 3.5, - 0.5, 0.5, DARK ), paint( new THREE.BoxGeometry( 3.2, 0.25, 1.7 ).rotateZ( d * 0.5 ).translate( d * 3.3, 2.5, 1.1 ), VIOLET ), paint( new THREE.BoxGeometry( 0.8, 0.35, 1.9 ).rotateZ( d * 0.5 ).translate( d * 4.7, 3.27, 1.1 ), HOT ), tubeZ( 0.7, 0.5, 1.8, d * 1.2, 0.6, 2.2, DARK ), rodY( 0.55, 0.75, 1.9, d * 1.1, - 3.4, 0.2, WHITE ), ball( 0.85, d * 1.1, - 4.3, 0, DARK, 0.9, 0.5, 1.25 ) );
	return mergeGeometries( l );

};
const SAT = () => mergeGeometries( [ box( 1.5, 1.7, 1.5, 0, 0, 0, 0xffc93d ), box( 1.6, 0.3, 1.6, 0, 0.3, 0, 0xffffff ), ...[ - 1, 1 ].flatMap( ( d ) => [ box( 0.8, 0.14, 0.14, d * 1.1, 0, 0, 0xdfe6ff ), box( 2.2, 1.5, 0.1, d * 2.5, 0, 0, 0x2f6ff0 ), ...[ - 0.72, 0, 0.72 ].map( ( x ) => box( 0.07, 1.52, 0.14, d * 2.5 + x, 0, 0, 0xffffff ) ), box( 2.2, 0.07, 0.14, d * 2.5, 0, 0, 0xffffff ) ] ), paint( new THREE.SphereGeometry( 0.9, 18, 6, 0, PI * 2, 0, 1 ).rotateX( PI ).translate( 0, 1.9, 0 ), 0xffffff ), rodY( 0.05, 0.05, 1.2, 0, 1.5, 0, 0xe8362f, 5 ), ball( 0.14, 0, 2.2, 0, 0xe8362f ) ] );

export function createSpaceView( scene, T ) {

	const root = new THREE.Group(), own = attribute( 'color', 'vec3' ), plain = toon( { rim: 0.45, side: THREE.DoubleSide, colorNode: own } ), seen = []; plain.emissiveNode = plain.emissiveNode.add( own.mul( 0.28 ) ); scene.add( root );
	const add = ( g, m, cast = true, to = root ) => { const o = new THREE.Mesh( g, m ); o.castShadow = cast; to.add( o ); return o; };
	// ---- rocks and satellites in the way of who flies
	const stones = [ 33, 7, 19 ].map( ( n ) => BITS.lump( 1, n, 3 ) ), stone = rocky( 0xb7a6c4, 0x6f6288 ), sat = SAT(), adrift = T.rocks.filter( ( q ) => q.h !== undefined ).map( ( q, i ) => { const o = add( q.look === 'satellite' ? sat : stones[ i % 3 ], q.look === 'satellite' ? plain : stone ); stand( T, o, q.s, q.u, q.h ); o.scale.setScalar( q.look === 'satellite' ? q.r * 0.8 : q.r ); seen.push( o ); return { o, q, i, base: o.quaternion.clone() }; } ); stone.emissiveNode = stone.emissiveNode.add( stone.colorNode.mul( 0.2 ) );
	// ---- comets: a hot stone, and its tail
	const hot = toon( { rim: 0.4, colorNode: mix( color( 0xff7a2e ), color( 0x7a3550 ), smoothstep( 0, 0.12, mx_noise_float( positionLocal.mul( 2.6 ) ) ) ) } ); hot.emissiveNode = hot.emissiveNode.add( hot.colorNode.mul( 0.7 ) );
	const tail = glows( { transparent: true, depthWrite: false } ); tail.colorNode = vec4( mix( vec3( 0.35, 0.75, 1 ), vec3( 1, 0.85, 0.4 ), smoothstep( 0.6, 0, uv().y ) ), smoothstep( 1, 0.1, uv().y ).mul( 0.75 ).mul( step( 0.25, fract( uv().x.mul( 7 ).add( uv().y.mul( 2 ) ).sub( U.time.mul( 1.4 ) ) ) ).mul( 0.4 ).add( 0.6 ) ) );
	const streak = new THREE.ConeGeometry( 0.95, 7.5, 14, 6, true ).rotateX( PI ).translate( 0, - 3.7, 0 ).scale( 1, - 1, 1 ), comets = T.hazards.filter( ( q ) => q.kind === 'comet' ).map( ( q ) => { const o = new THREE.Group(); add( stones[ 1 ], hot, true, o ); const t = add( streak, tail, false, o ); o.scale.setScalar( q.r ); root.add( o ); return { q, o, t }; } );
	// ---- rings to boost through: a hole in space, turning
	const swirl = glows( { transparent: true, depthWrite: false } ); { const p = uv().sub( 0.5 ).mul( 2 ), d = p.length(), a = p.y.atan( p.x ), w = sin( a.mul( 3 ).add( d.mul( 9 ) ).add( U.time.mul( 6 ) ) ).mul( 0.5 ).add( 0.5 ); swirl.colorNode = vec4( mix( vec3( 0.2, 0.85, 1 ), vec3( 1, 0.3, 0.85 ), w ), smoothstep( 1, 0.96, d ).mul( mix( float( 0.12 ), float( 0.62 ), smoothstep( 0.35, 0.65, w ) ) ).mul( smoothstep( 0.05, 0.6, d ) ) ); }
	const rim = glows(); rim.colorNode = mix( vec3( 0.15, 0.85, 1 ), vec3( 1, 1, 1 ), step( 0.6, fract( uv().x.mul( 12 ).sub( U.time.mul( 1.4 ) ) ) ) );
	for ( const q of T.hoops ) if ( ! q.fire ) { const r = q.r ?? 2.5, o = new THREE.Group(); add( new THREE.TorusGeometry( r, 0.26, 8, 40 ), rim, false, o ); const d = add( new THREE.CircleGeometry( r, 36 ), swirl, false, o ); d.renderOrder = 3; stand( T, o, q.s, q.u, q.h + 0.8 ); root.add( o ); seen.push( o ); }

	// ---- the mech
	const mech = new THREE.Group(), flash = uniform( 0 ), hurt = uniform( 0 ), skin = toon( { rim: 0.5, colorNode: own } ); skin.emissiveNode = skin.emissiveNode.add( own.mul( 0.42 ) ).add( vec3( 1, 0.95, 0.9 ).mul( flash ) ).add( vec3( 1, 0.15, 0.05 ).mul( hurt.mul( sin( U.time.mul( 14 ) ).mul( 0.5 ).add( 0.5 ) ).mul( 0.35 ) ) );
	const body = add( mechParts(), skin, false, mech ), eye = glows(); eye.colorNode = mix( vec3( 1, 0.1, 0.08 ), vec3( 1, 0.9, 0.5 ), step( 0.86, fract( uv().x.sub( U.time.mul( 0.9 ) ) ) ) ); const visor = add( new THREE.BoxGeometry( 2.1, 0.42, 0.3 ).translate( 0, 2.55, - 1.42 ), eye, false, body ); void visor; mech.visible = false; root.add( mech );
	const power = uniform( 0 ), glow = glows( { transparent: true, depthWrite: false } ); glow.colorNode = vec4( mix( vec3( 1, 0.25, 0.75 ), vec3( 1, 1, 0.9 ), power ), 0.85 ); const orbs = [ - 1, 1 ].map( ( d ) => { const o = add( new THREE.IcosahedronGeometry( 1, 2 ), glow, false, body ); o.position.set( d * 3.5, - 0.5, - 3.4 ); return o; } );
	const flame = glows( { transparent: true, depthWrite: false } ); flame.colorNode = vec4( mix( vec3( 0.2, 0.7, 1 ), vec3( 1 ), smoothstep( 0.5, 1, uv().y ) ), smoothstep( 0, 0.8, uv().y ).mul( 0.85 ) ); const jets = [ [ - 1.2, 0.6, 3.2, 1 ], [ 1.2, 0.6, 3.2, 1 ] ].map( ( [ x, y, z, k ] ) => { const o = add( new THREE.ConeGeometry( 0.62, 4, 10, 1, true ).rotateX( PI / 2 ).translate( 0, 0, 2 ), flame, false, body ); o.position.set( x, y, z ); o.scale.setScalar( k ); return o; } );
	// (four corners of light about it: a blaster is on it)
	const sight = glows( { depthTest: false, transparent: true } ); sight.colorNode = vec4( 0.35, 1, 0.45, 0.95 ); const lock = add( mergeGeometries( [ 0, 1, 2, 3 ].flatMap( ( i ) => [ new THREE.BoxGeometry( 2.2, 0.32, 0.1 ).translate( - 4.3, 5.4, 0 ), new THREE.BoxGeometry( 0.32, 2.2, 0.1 ).translate( - 5.3, 4.4, 0 ) ].map( ( g ) => g.rotateZ( i * PI / 2 ) ) ) ), sight, false, mech ); lock.position.z = - 3; lock.renderOrder = 9;

	// ---- its beams. First a line along the wall as wide as what's to come, and a thread of light over it; then all of it: a white core that boils,
	// a red sheath wound round with fire, swelling as it's let go and in pulses that run down it, and the glow of it on the wall
	const N = 44, RIM = 10, sheet = ( cols, m ) => { const g = new THREE.BufferGeometry(), P = new THREE.BufferAttribute( new Float32Array( ( N + 1 ) * cols * 3 ), 3 ), K = new THREE.BufferAttribute( new Float32Array( ( N + 1 ) * cols * 3 ), 3 ), E = new THREE.BufferAttribute( new Float32Array( ( N + 1 ) * cols ), 1 ), Uv = [], I = []; for ( const a of [ P, K, E ] ) a.setUsage( THREE.DynamicDrawUsage ); for ( let i = 0; i <= N; i ++ ) for ( let j = 0; j < cols; j ++ ) { Uv.push( j / ( cols - 1 ), i / N ); if ( i && j ) { const k = i * cols + j; I.push( k - cols - 1, k - cols, k - 1, k - 1, k - cols, k ); } } g.setAttribute( 'position', P ); g.setAttribute( 'normal', K ); g.setAttribute( 'face', E ); g.setAttribute( 'uv', new THREE.Float32BufferAttribute( Uv, 2 ) ); g.setIndex( I ); const o = add( g, m, false ); o.frustumCulled = false; o.visible = false; return { o, P, K, E }; };
	const added = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }, run = uv().y.mul( BEAM.back ), face = attribute( 'face', 'float' ), /* ( 1: the middle of it as it's seen, 0: its edge, less: its far side. It comes straight at the eye, so its normals wouldn't tell ) */ boil = mx_noise_float( vec3( uv().x.mul( 6.283 ).sin().mul( 1.5 ), run.mul( 0.22 ).sub( U.time.mul( 16 ) ), U.time.mul( 5 ) ) );
	const close = mix( float( 0.16 ), float( 1 ), smoothstep( 6, 19, positionView.z.negate() ) ); // (thin where it's over my own kart: that's still to be seen, and driven)
	const core = glows( { transparent: true, depthWrite: false } ); core.colorNode = vec4( mix( vec3( 1.7, 0.55, 0.08 ), vec3( 2.6, 2.5, 2.1 ), step( 0.5, face.add( boil.mul( 0.55 ) ) ) ), smoothstep( 0.02, 0.2, face ).mul( close ) );
	const wound = fract( uv().x.mul( 2 ).add( run.mul( 0.09 ) ).sub( U.time.mul( 4.5 ) ) ), sheath = glows( { transparent: true, depthWrite: false } ); sheath.colorNode = vec4( mix( vec3( 1.1, 0.07, 0.04 ), vec3( 1.6, 0.75, 0.15 ), step( 0.62, wound ) ), smoothstep( 0, 0.55, face ).mul( close ).mul( step( 0.62, wound ).mul( 0.35 ).add( 0.5 ) ) );
	const lanes = Array.from( { length: 6 }, () => { const on = uniform( 0 ), m = glows( { transparent: true, depthWrite: false } ), x = aabs( uv().x.sub( 0.5 ) ).mul( 2 ), dash = step( 0.5, fract( run.div( 5 ).add( U.time.mul( 4 ) ) ) ), side = step( 0.86, x ); m.colorNode = vec4( mix( mix( vec3( 1, 0.1, 0.08 ), vec3( 1, 0.6, 0.2 ), dash ), mix( vec3( 1.4, 0.8, 0.25 ), vec3( 1.1, 0.12, 0.04 ), x ), on ), mix( side.mul( 0.9 ).max( dash.mul( 0.4 ).add( 0.12 ) ), float( 1 ).sub( x ).mul( 0.75 ).max( side.mul( 0.7 ) ), on ) ); const l = { on, floor: sheet( 3, m ), core: sheet( RIM + 1, core ), sheath: sheet( RIM + 1, sheath ) }; l.floor.o.renderOrder = 4; l.core.o.renderOrder = 6; l.sheath.o.renderOrder = 5; return l; } );
	const eyeNow = new THREE.Vector3(), c0 = new THREE.Vector3(), hand = new THREE.Vector3(), rnd = Array.from( { length: RIM + 1 }, ( _, j ) => [ cs( j / RIM * 2 * PI ), sn( j / RIM * 2 * PI ) ] );
	/** wide: to each side, all of what tells; e: s since it was let go ( < 0: still to come, warn s of it), on: s it lasts */
	const draw = ( l, n, V, u, wide, e, warn, on ) => {

		const firing = e >= 0, ready = 1 + e / warn, end = min( 1, ( on - e ) / 0.12 ), fat = firing ? min( 1, 0.3 + e / 0.05 ) * ( 1 + 0.7 * Math.exp( - e * 9 ) ) * max( 0, end ) : 0.05 + 0.1 * ready * ready; l.on.value = firing ? 1 : 0; for ( const q of [ l.floor, l.core, l.sheath ] ) q.o.visible = true; l.sheath.o.visible = firing; orbs[ n % 2 ].getWorldPosition( hand );
		const a = l.core.P.array, an = l.core.K.array, b = l.sheath.P.array, bn = l.sheath.K.array, f = l.floor.P.array, ce = l.core.E.array, se = l.sheath.E.array; let k = 0, m1 = 0, w = 0; const now = U.time.value;
		for ( let i = 0; i <= N; i ++ ) {

			const back = BEAM.back * ( i / N ) ** 1.25, s = V.s - 3 - back, j = min( 1, back / 26 ), ease = j * j * ( 3 - 2 * j ), q = T.frame( s, u, at ), p = T.place( s, u, 1.05 ); c0.set( p[ 0 ], p[ 1 ], p[ 2 ] ); if ( ease < 1 ) c0.lerp( hand, 1 - ease );
			const pulse = 1 + 0.16 * sn( back * 0.55 - now * 42 ) + 0.07 * sn( back * 1.7 + now * 61 ), r1 = wide * 0.42 * fat * pulse * ( 0.6 + 0.4 * ease ), r2 = wide * 0.95 * fat * pulse * ( 0.45 + 0.55 * ease );
			d.copy( eyeNow ).sub( c0 ); d.addScaledVector( X.fromArray( q.f ), - d.dot( X ) ).normalize();
			for ( const [ c, y ] of rnd ) { ce[ m1 ] = se[ m1 ] = d.x * ( q.r[ 0 ] * c + q.n[ 0 ] * y ) + d.y * ( q.r[ 1 ] * c + q.n[ 1 ] * y ) + d.z * ( q.r[ 2 ] * c + q.n[ 2 ] * y ); m1 ++; for ( let x = 0; x < 3; x ++ ) { const o = q.r[ x ] * c + q.n[ x ] * y, m = x === 0 ? c0.x : x === 1 ? c0.y : c0.z; a[ k ] = m + o * r1; b[ k ] = m + o * r2; an[ k ] = bn[ k ] = o; k ++; } }
			for ( const x of [ - wide, 0, wide ] ) { const g = T.place( s, u + x * min( 1, ease * 1.5 ), 0.1 ); f[ w ++ ] = g[ 0 ]; f[ w ++ ] = g[ 1 ]; f[ w ++ ] = g[ 2 ]; }

		}
		for ( const q of [ l.core.P, l.core.K, l.core.E, l.sheath.E, l.sheath.P, l.sheath.K, l.floor.P ] ) q.needsUpdate = true;

	};
	// (what it gathers: hoops of light closing on each cannon; and the flash as it's let go)
	const hoopMat = glows( { ...added } ); hoopMat.colorNode = vec4( 1.5, 0.6, 0.2, 0.8 ); const hoopGeo = new THREE.TorusGeometry( 1, 0.07, 6, 28 ), gather = orbs.flatMap( ( q ) => [ 0, 1, 2 ].map( ( i ) => { const o = add( hoopGeo, hoopMat, false, body ); o.position.copy( q.position ); o.visible = false; return { o, i }; } ) );
	const burst = glows( { ...added } ); { const p = uv().sub( 0.5 ).mul( 2 ), d = p.length(), rays = sin( p.y.atan( p.x ).mul( 7 ).add( U.time.mul( 3 ) ) ).abs(); burst.colorNode = vec4( mix( vec3( 1.6, 0.4, 0.1 ), vec3( 2, 1.8, 1.2 ), smoothstep( 0.6, 0.1, d ) ), smoothstep( rays.mul( 0.5 ).add( 0.45 ), 0.1, d ) ); } const flares = orbs.map( ( q ) => { const o = add( new THREE.PlaneGeometry( 2, 2 ), burst, false, body ); o.position.copy( q.position ); o.position.z -= 0.6; o.renderOrder = 7; o.visible = false; return o; } );
	// ---- its missiles: where each comes down, closing in; the missile; the flash
	const shell = mergeGeometries( [ rodY( 0.42, 0.42, 1.7, 0, 0.3, 0, 0xffffff ), paint( new THREE.ConeGeometry( 0.42, 0.9, 12 ).rotateX( PI ).translate( 0, - 1, 0 ), 0xff5a36 ), ...[ 0, 1, 2, 3 ].map( ( i ) => paint( new THREE.BoxGeometry( 0.1, 0.8, 0.6 ).translate( 0, 1, 0.5 ).rotateY( i * PI / 2 ), 0x7a4dff ) ) ] );
	const bang = glows( { transparent: true, depthWrite: false } ); bang.colorNode = vec4( mix( vec3( 1, 0.45, 0.1 ), vec3( 1, 0.98, 0.75 ), smoothstep( 0.2, 0.9, normalView.z ) ), 0.85 );
	const spots = Array.from( { length: BLASTS.n + 4 }, () => { const k = uniform( 0 ), m = glows( { transparent: true, depthWrite: false } ), d = uv().sub( 0.5 ).length().mul( 2 ), ed = smoothstep( 0.82, 0.86, d ).mul( smoothstep( 1, 0.97, d ) ), closing = smoothstep( 0.07, 0.03, d.sub( k.oneMinus() ).abs() ); m.colorNode = vec4( mix( vec3( 1, 0.15, 0.25 ), vec3( 1, 0.85, 0.2 ), closing ), ed.max( closing ).max( step( d, 0.98 ).mul( 0.3 ) ).mul( step( d, 1 ) ) ); const r = add( new THREE.CircleGeometry( BLASTS.r, 30 ).rotateX( - PI / 2 ), m, false ), b = add( shell, plain, false ), f = add( new THREE.IcosahedronGeometry( 1, 2 ), bang, false ); r.renderOrder = 4; return { r, b, f, k }; } );
	// ---- its wave: a wall of light right round the tube, but for two ways through
	const RN = 72, wave = ( () => { const g = new THREE.BufferGeometry(), P = new THREE.BufferAttribute( new Float32Array( RN * 12 ), 3 ), Uv = [], I = []; for ( let i = 0; i < RN; i ++ ) { Uv.push( i, 0, i + 1, 0, i, 1, i + 1, 1 ); const k = i * 4; I.push( k, k + 1, k + 2, k + 2, k + 1, k + 3 ); } g.setAttribute( 'position', P ); g.setAttribute( 'uv', new THREE.Float32BufferAttribute( Uv, 2 ) ); g.setIndex( I ); const m = glows( { transparent: true, depthWrite: false } ); m.colorNode = vec4( mix( vec3( 1, 0.16, 0.08 ), vec3( 1, 0.9, 0.4 ), smoothstep( 0.35, 0, uv().y ).max( step( 0.92, uv().y ) ) ), mix( float( 0.9 ), float( 0.45 ), uv().y ).mul( step( 0.3, fract( uv().x.div( 2 ).add( uv().y ).sub( U.time.mul( 3 ) ) ) ).mul( 0.35 ).add( 0.65 ) ) ); const o = add( g, m, false ); o.frustumCulled = false; o.visible = false; o.renderOrder = 4; return { o, P }; } )();
	void vec2; void normalWorld;

	let hitAt = - 9, downAt = - 9, wasDown = false; const p = new THREE.Vector3(), d = new THREE.Vector3(), up = new THREE.Vector3( 0, 1, 0 ), spin = new THREE.Quaternion(), muzzle = new THREE.Vector3();
	return {
		root, mech, muzzle, dent() { hitAt = U.time.value; }, down() { downAt = U.time.value; },
		update( eyeAt, V = null, aimed = false ) {

			eyeNow.copy( eyeAt ); const now = U.time.value, t = clock.t, near = ( o, far = SEEN ) => o.position.distanceToSquared( eyeAt ) < far * far;
			for ( const o of seen ) o.visible = near( o, 620 ); for ( const { o, q, i, base } of adrift ) if ( o.visible ) o.quaternion.copy( base ).multiply( spin.setFromAxisAngle( Y.set( 0.3, 1, q.look ? 0 : 0.4 ).normalize(), now * ( q.look ? 0.25 : 0.12 + 0.07 * ( i % 4 ) ) ) );
			for ( const { q, o, t: tl } of comets ) { const w = T.where( q, t, spot ); o.visible = true; stand( T, o, w.s, w.u, w.h ); o.visible = near( o ); if ( ! o.visible ) continue; const way = w.v < 0 ? - 1 : 1; /* (behind it: x here is to the left, v to the right) */ tl.quaternion.setFromAxisAngle( Z.set( 0, 0, 1 ), - way * PI / 2 ); tl.scale.set( 1, 0.25 + abs( w.v ), 1 ); }
			// ---- the mech, and what it's at
			for ( const l of lanes ) for ( const q of [ l.floor, l.core, l.sheath ] ) q.o.visible = false; for ( const q of spots ) q.r.visible = q.b.visible = q.f.visible = false; wave.o.visible = false; const falling = V?.down && now - downAt < 3.4;
			mech.visible = !! V && ( ! V.down || falling ); if ( ! mech.visible ) return; stand( T, mech, V.s, V.u, V.h ); if ( ! near( mech, 520 ) ) { mech.visible = false; return; }
			const k = falling ? now - downAt : 0; body.rotation.set( 0.08 * sn( now * 2.3 ) + k * 2.2, 0.12 * sn( now * 1.3 ), 0.14 * sn( now * 1.7 ) + k * 3.1 ); body.position.set( 0, falling ? - k * k * 0.6 : 0, falling ? k * k * 9 : 0 ); body.scale.setScalar( 1.4 * ( falling ? max( 0.01, 1 - ( k / 3.4 ) ** 3 ) : 1 ) );
			flash.value = max( 0, 1 - ( now - hitAt ) * 7 ) * 0.9; hurt.value = V.down ? 1 : V.hp < 0.34 ? 1 : 0; lock.visible = aimed && ! V.down; if ( lock.visible ) lock.scale.setScalar( 1.4 + 0.07 * sn( now * 12 ) ); for ( const j of jets ) j.scale.set( 1, 1, 0.75 + 0.35 * sn( now * 31 + j.position.x ) );
			mech.updateWorldMatrix( true, true ); orbs[ 0 ].getWorldPosition( muzzle ); let charge = 0, lane = 0, lit = 0; const loud = ( e, on ) => { if ( e >= 0 ) lit = max( lit, min( 1, ( on - e ) / 0.15 ) * ( 0.75 + 1.1 * Math.exp( - e * 8 ) ) ); };
			for ( const a of V.shots ) {

				const e = V.t - a.t;
				if ( a.kind === 'beam' && e < BEAM.warn + BEAM.on ) { charge = max( charge, min( 1, e / BEAM.warn ) ); loud( e - BEAM.warn, BEAM.on ); for ( const u of a.us ) if ( lane < lanes.length ) draw( lanes[ lane ], lane ++, V, u, BEAM.wide + 0.5, e - BEAM.warn, BEAM.warn, BEAM.on ); }
				else if ( a.kind === 'sweep' && e < SWEEP.warn + SWEEP.on ) { charge = max( charge, min( 1, e / SWEEP.warn ) ); for ( const u of a.us ) if ( lane < lanes.length ) draw( lanes[ lane ], lane ++, V, u + a.way * SWEEP.turn * max( 0, e - SWEEP.warn ), SWEEP.wide + 0.5, e - SWEEP.warn, SWEEP.warn, SWEEP.on ); loud( e - SWEEP.warn, SWEEP.on ); }
				else if ( a.kind === 'blast' ) a.at.forEach( ( q, i ) => { const o = spots[ i ]; if ( ! o || e > q.t + BLASTS.on ) return; if ( e < q.t ) { o.r.visible = o.b.visible = true; const k = max( 0, e / q.t ); o.k.value = k; stand( T, o.r, q.s, q.u, 0.14 ); d.fromArray( T.place( q.s, q.u, 0.5 ) ); const lift = ( T.round( q.s ) || 8 ) * 0.9; Y.fromArray( T.place( q.s, q.u, lift ) ); o.b.position.copy( muzzle ).lerp( Y, min( 1, k * 1.7 ) ).lerp( d, k ** 3 ); X.copy( d ).sub( o.b.position ).normalize(); o.b.quaternion.setFromUnitVectors( up, X.negate() ); } else { o.f.visible = true; stand( T, o.f, q.s, q.u, 0.8 ); o.f.scale.setScalar( BLASTS.r * ( 0.35 + 0.75 * Math.sqrt( ( e - q.t ) / BLASTS.on ) ) ); } } );
				else if ( a.kind === 'wave' ) { if ( e < WAVE.warn ) charge = max( charge, 1.5 * e / WAVE.warn ); else if ( e < WAVE.warn + WAVE.live ) { const z = a.s - WAVE.back * ( e - WAVE.warn ), W = PI * ( T.round( z ) || 16 ), A = wave.P.array; wave.o.visible = true; let c = 0; for ( let i = 0; i < RN; i ++ ) { const u0 = - W + 2 * W * i / RN, u1 = u0 + 2 * W / RN, open = a.us.some( ( x ) => abs( T.across( z, ( u0 + u1 ) / 2 - x ) ) < WAVE.gate ), h = open ? 0 : WAVE.high; for ( const [ u, y ] of [ [ u0, 0 ], [ u1, 0 ], [ u0, h ], [ u1, h ] ] ) { const q = T.place( z, u, y ); A[ c ++ ] = q[ 0 ]; A[ c ++ ] = q[ 1 ]; A[ c ++ ] = q[ 2 ]; } } wave.P.needsUpdate = true; } }

			}
			for ( const { o, i } of gather ) { const x = ( now * 1.9 + i / 3 ) % 1; o.visible = charge > 0.05 && ! lit; o.scale.setScalar( 0.3 + 3.4 * ( 1 - x ) * ( 0.4 + 0.6 * charge ) ); } for ( const o of flares ) { o.visible = lit > 0.02; o.scale.setScalar( 3.6 * lit * ( 1 + 0.12 * sn( now * 47 ) ) ); }
			power.value = min( 1, charge ); for ( const o of orbs ) { o.visible = charge > 0.05; o.scale.setScalar( 0.2 + 1.3 * charge + 0.1 * sn( now * 40 ) ); }

		}
	};

}
