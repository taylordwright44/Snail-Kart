// What's under the meadows, on the last lap: the shafts down into it and up out of it, their sides running with lava; a cavern with a sea of that for a
// floor; pillars, falls; the ranger, somewhat bigger than on the sign; embers. And runes, wherever a track has them (course.js: 'rune').
//   yield* growUnder( scene, T )   → { update( eye ) → how far in the eye is, 0 … 1; light( k ) → the light and the sky there, for engine.mood }
//   growRunes( scene, T )          → { update( eye ) }
import * as THREE from 'three/webgpu';
import { attribute, color, float, mix, mrt, mx_noise_float, normalView, positionWorld, sin, smoothstep, step, texture, uv, vec2, vec3, vec4 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BURN, WARN, clock } from '../game/course.js';
import { alive, devilHead, limb, merge, onDevil, rope } from './beasts.js';
import { mulberry32 } from './noise.js';
import { U, molten, pictureOf, toon } from './shade.js';
import { THEMES } from './themes.js';
import { mawsOf } from './world.js';

const { PI, sin: sn, cos: cs, min, max, hypot, atan2, floor } = Math, FLOOR = - 374, ROOF = - 172;
const ease = ( a, b, v ) => { const t = max( 0, min( 1, ( v - a ) / ( b - a ) ) ); return t * t * ( 3 - 2 * t ); };
const paint = ( g, c ) => { const p = g.index ? g.toNonIndexed() : g, n = p.attributes.position.count, a = new Float32Array( n * 3 ), q = new THREE.Color( c ); for ( let i = 0; i < n; i ++ ) q.toArray( a, i * 3 ); p.setAttribute( 'color', new THREE.BufferAttribute( a, 3 ) ); p.deleteAttribute( 'uv' ); return p; };
const ball = ( r, x, y, z, c, sx = 1, sy = 1, sz = 1 ) => paint( new THREE.SphereGeometry( r, 28, 20 ).scale( sx, sy, sz ).translate( x, y, z ), c );

/** a magic circle: rings, a star of seven points, marks round the rim; white, to be coloured */
function sigil() {

	const c = document.createElement( 'canvas' ), x = c.getContext( '2d' ), R = 256; c.width = c.height = R * 2; x.fillStyle = '#000'; x.fillRect( 0, 0, R * 2, R * 2 ); x.translate( R, R ); x.strokeStyle = '#fff'; x.lineCap = x.lineJoin = 'round';
	const ring = ( r, w ) => { x.lineWidth = w; x.beginPath(); x.arc( 0, 0, r, 0, PI * 2 ); x.stroke(); }, at = ( a, r ) => [ cs( a ) * r, sn( a ) * r ]; ring( 238, 15 ); ring( 184, 8 ); ring( 66, 8 );
	x.lineWidth = 10; x.beginPath(); for ( let i = 0; i <= 7; i ++ ) x[ i ? 'lineTo' : 'moveTo' ]( ...at( i * 3 * PI * 2 / 7, 182 ) ); x.stroke();
	const r = mulberry32( 9 ); x.lineWidth = 8; for ( let i = 0; i < 14; i ++ ) { x.save(); x.rotate( i * PI / 7 ); x.translate( 211, 0 ); x.beginPath(); for ( let k = 0; k < 3; k ++ ) { x.moveTo( ( r() - 0.5 ) * 30, ( r() - 0.5 ) * 30 ); x.lineTo( ( r() - 0.5 ) * 30, ( r() - 0.5 ) * 30 ); } x.stroke(); x.restore(); }
	return c;

}

export function growRunes( scene, T ) {

	const list = T.hazards.filter( ( q ) => q.kind === 'rune' ); if ( ! list.length ) return null;
	const n = list.length, age = new Float32Array( n ).fill( 9 ), ages = [], tex = pictureOf( sigil() ), at = {}, X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4(), S = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Quaternion();
	const make = ( g, tall, k ) => { const a = new THREE.InstancedBufferAttribute( age, 1 ); a.setUsage( THREE.DynamicDrawUsage ); ages.push( a ); g.setAttribute( 'age', a ); const m = new THREE.MeshBasicNodeMaterial( { transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false } ), o = new THREE.InstancedMesh( g, m, n ); m.mrtNode = mrt( { normal: vec4( normalView, 0 ) } );
		list.forEach( ( q, i ) => { T.frame( q.s, q.u, at ); M.makeBasis( X.fromArray( at.r ).negate(), Y.fromArray( at.n ), Z.fromArray( at.f ) ); Q.setFromRotationMatrix( M ); o.setMatrixAt( i, M.compose( P.set( ...T.place( q.s, q.u, 0.16 + ( T.floor( q.s, q.u ) ?? 0 ) ) ), Q, S.set( q.r * k, tall, q.r * k ) ) ); } ); o.frustumCulled = false; o.renderOrder = 3; scene.add( o ); return m; };
	// ---- on the floor: it comes up, turning, and fills from its middle; full, it goes off
	const t = attribute( 'age', 'float' ), full = t.div( WARN ).clamp( 0, 1 ), burning = step( WARN, t ), left = smoothstep( WARN + BURN + 0.35, WARN + BURN, t );
	const disc = make( new THREE.CircleGeometry( 1, 40 ).rotateX( - PI / 2 ), 1, 1.08 ), p = uv().sub( 0.5 ), d = p.length().mul( 2 ), turn = U.time.mul( 0.9 ), c = turn.cos(), s = turn.sin(), mark = texture( tex, vec2( p.x.mul( c ).sub( p.y.mul( s ) ), p.x.mul( s ).add( p.y.mul( c ) ) ).add( 0.5 ) ).r, fill = smoothstep( full.add( 0.02 ), full.sub( 0.04 ), d );
	disc.colorNode = mix( mix( vec3( 1, 0.16, 0.05 ), vec3( 1, 0.62, 0.1 ), full ), vec3( 1, 0.95, 0.7 ), mark.mul( full.mul( 0.7 ).add( 0.3 ) ).max( burning ) ).mul( 1.5 );
	disc.opacityNode = mark.max( fill.mul( 0.5 ) ).max( burning.mul( 0.95 ) ).max( 0.16 ).mul( step( d, 1 ) ).mul( smoothstep( 0, 0.14, t ) ).mul( left );
	// ---- and up from it: fire, as wide as it is
	const pipe = make( new THREE.CylinderGeometry( 1, 1, 1, 26, 1, true ).translate( 0, 0.5, 0 ), 24, 0.94 ), v = uv().y, up = smoothstep( WARN, WARN + 0.12, t ), lick = mx_noise_float( vec3( uv().x.mul( 9 ), v.mul( 5 ).sub( U.time.mul( 5 ) ), 2 ) );
	pipe.colorNode = mix( mix( vec3( 1, 0.97, 0.75 ), vec3( 1, 0.62, 0.08 ), smoothstep( 0, 0.35, v.add( lick.mul( 0.16 ) ) ) ), vec3( 1, 0.18, 0.02 ), smoothstep( 0.35, 0.85, v.add( lick.mul( 0.2 ) ) ) ).mul( 1.5 );
	pipe.opacityNode = step( v, up ).mul( smoothstep( 1, 0.25, v.add( lick.mul( 0.34 ) ) ) ).mul( left ).mul( 0.86 ).mul( burning );
	return { update() { list.forEach( ( q, i ) => { const a = clock.t / q.every + q.phase; age[ i ] = ( a - floor( a ) ) * q.every; } ); for ( const a of ages ) a.needsUpdate = true; } };

}

const ring = ( ...l ) => new THREE.LatheGeometry( l.map( ( [ r, y ] ) => new THREE.Vector2( r, y ) ), 40 );
const mid = ( l ) => ( min( ...l ) + max( ...l ) ) / 2;

export function* growUnder( scene, T ) {

	const root = new THREE.Group(), shafts = new THREE.Group(), r = mulberry32( 61 ), S = T.S.filter( ( q ) => q.under ), own = attribute( 'color', 'vec3' ); scene.add( root, shafts );
	const cx = mid( S.map( ( q ) => q.p[ 0 ] ) ), cz = mid( S.map( ( q ) => q.p[ 2 ] ) ), add = ( g, m, to = root ) => { const o = new THREE.Mesh( g, m ); to.add( o ); return o; };
	// (how far its wall is, each way round: past whatever's there, and not by much)
	const K = 96, raw = Array.from( { length: K }, ( _, i ) => { const a = i / K * PI * 2, x = cs( a ), z = sn( a ); let far = 130; for ( const q of S ) { const X = q.p[ 0 ] - cx, Z = q.p[ 2 ] - cz, d = X * x + Z * z; if ( Math.abs( X * z - Z * x ) < 60 + d * 0.1 ) far = max( far, d + q.wall ); } return far + 84; } );
	const wide = ( a ) => { const k = ( ( a / PI / 2 ) % 1 + 1 ) % 1 * K; let w = 0, n = 0; for ( let j = - 5; j <= 5; j ++ ) { const i = ( floor( k ) + j + K ) % K, e = 6 - Math.abs( j ); w += ( raw[ i ] + ( raw[ ( i + 1 ) % K ] - raw[ i ] ) * ( k - floor( k ) ) ) * e; n += e; } return w / n; }, bump = ( x, y, z ) => sn( x * 0.031 + y * 0.02 ) * cs( z * 0.027 - y * 0.03 ) * 9 + sn( x * 0.083 + z * 0.071 ) * sn( y * 0.09 ) * 4;
	yield;

	// ---- rock: dark, light in its cracks; brighter down by the sea
	const P = positionWorld, rough = mx_noise_float( P.mul( 0.03 ) ), seam = mx_noise_float( P.mul( 0.034 ).add( 7 ) ).add( mx_noise_float( P.mul( 0.11 ) ).mul( 0.3 ) ).abs(), low = smoothstep( ROOF - 50, FLOOR, P.y );
	const stone = toon( { rim: 0.12, side: THREE.DoubleSide, colorNode: mix( color( 0x4e3450 ), color( 0x281a34 ), smoothstep( - 0.25, 0.3, rough ) ) } );
	stone.emissiveNode = stone.emissiveNode.add( mix( vec3( 1, 0.15, 0.01 ), vec3( 1, 0.66, 0.16 ), smoothstep( 0.014, 0.004, seam ) ).mul( smoothstep( 0.024, 0.012, seam ) ).mul( smoothstep( 0, 0.25, rough ) ) ).add( vec3( 0.34, 0.07, 0.02 ).mul( low.mul( low ) ) );
	{

		const pos = [], idx = [], N = 120, H = 18, hole = mawsOf( T ), put = ( x, y, z ) => pos.push( x, y, z ) / 3 - 1;
		for ( let j = 0; j <= H; j ++ ) for ( let i = 0; i <= N; i ++ ) { const a = ( i % N ) / N * PI * 2, k = j / H, y = FLOOR - 8 + ( ROOF - FLOOR + 20 ) * k, W = wide( a ) * ( 1 - 0.16 * k ** 3 ) + 12 * ( 1 - ease( 0, 0.16, k ) ) * - 1, x = cs( a ) * W, z = sn( a ) * W, b = bump( x, y, z ); put( cx + x + cs( a ) * b, y, cz + z + sn( a ) * b ); if ( i && j ) { const q = pos.length / 3 - 1, u = q - N - 1; idx.push( u - 1, q - 1, u, u, q - 1, q ); } }
		yield; const from = pos.length / 3, RINGS = 26, rim = H * ( N + 1 );
		for ( let j = 0; j <= RINGS; j ++ ) for ( let i = 0; i <= N; i ++ ) { const a = ( i % N ) / N * PI * 2, k = j / RINGS; if ( j === RINGS ) { const q = ( rim + i ) * 3; put( pos[ q ], pos[ q + 1 ], pos[ q + 2 ] ); } else { const W = wide( a ) * 0.84 * k, x = cx + cs( a ) * W, z = cz + sn( a ) * W; put( x, ROOF + 12 + ( bump( x, 0, z ) * 1.2 - 4 ) * ( 1 - k ** 6 ), z ); }
			if ( i && j ) { const q = pos.length / 3 - 1, u = q - N - 1, c = [ u - 1, q - 1, u, q ]; if ( ! hole.some( ( h ) => c.some( ( v ) => hypot( pos[ v * 3 ] - h.x, pos[ v * 3 + 2 ] - h.z ) < 25 ) ) ) idx.push( u - 1, q - 1, u, u, q - 1, q ); } } void from;
		const g = new THREE.BufferGeometry(); g.setAttribute( 'position', new THREE.Float32BufferAttribute( pos, 3 ) ); g.setIndex( idx ); g.computeVertexNormals(); add( g, stone ); yield;

		// ---- the shafts: the river goes down the first. What's below comes up the other
		for ( const h of hole ) {

			const fall = molten( vec2( uv().x.mul( 130 ), P.y.mul( 0.34 ).add( U.time.mul( h.down ? 13 : - 16 ) ) ), float( 0.2 ), { side: THREE.DoubleSide } ); add( ring( [ 29, - 0.75 ], [ 25, - 1.4 ], [ 21.5, - 5 ], [ 20, - 14 ], [ 20, - 90 ], [ 20, ROOF + 22 ] ).translate( h.x, 0, h.z ), fall, shafts );
			add( ring( [ 19.6, ROOF + 24 ], [ 19.8, ROOF + 2 ], [ 23, ROOF - 9 ], [ 31, ROOF - 13 ], [ 46, ROOF - 4 ], [ 74, ROOF + 24 ] ).translate( h.x, 0, h.z ), stone, shafts );

		}

	}
	yield;
	// ---- the sea of it, far down
	add( new THREE.CircleGeometry( max( ...raw ) + 40, 48 ).rotateX( - PI / 2 ).translate( cx, FLOOR, cz ), molten( P.xz.mul( 0.5 ), float( 0.12 ) ) );

	// ---- pillars, floor to roof; spikes down from the one, up out of the other: none near a road
	const clear = ( x, z, y0 = - 999, y1 = 999 ) => { let d = 999; for ( let i = 0; i < S.length; i += 3 ) { const q = S[ i ]; if ( q.p[ 1 ] > y0 - 14 && q.p[ 1 ] < y1 + 14 ) d = min( d, hypot( q.p[ 0 ] - x, q.p[ 2 ] - z ) - q.wall ); } return d; }, rocks = [], stood = [];
	const spin = ( l, x, z, k ) => { const g = new THREE.LatheGeometry( l.map( ( [ a, y ] ) => new THREE.Vector2( a * k, y ) ), 14 ), p = g.attributes.position; for ( let i = 0; i < p.count; i ++ ) { const a = atan2( p.getZ( i ), p.getX( i ) ), y = p.getY( i ), e = 1 + 0.16 * sn( a * 3 + y * 0.05 + x ) + 0.07 * sn( a * 7 + y * 0.16 ); p.setXYZ( i, p.getX( i ) * e + x, y, p.getZ( i ) * e + z ); } g.computeVertexNormals(); return g; };
	const spot = () => { const a = r() * PI * 2, d = Math.sqrt( r() ) * ( wide( a ) - 40 ); return [ cx + cs( a ) * d, cz + sn( a ) * d ]; }, apart = ( x, z, m ) => stood.every( ( q ) => hypot( q[ 0 ] - x, q[ 1 ] - z ) > m + q[ 2 ] );
	// (the ranger has first pick: as near as it can be to a long look at the forecourt)
	const yard = T.def.marks, front = S.filter( ( q ) => q.p[ 1 ] > - 250 && q.up[ 1 ] > 0.97 && q.wall > 20 ), fx = front.length ? mid( front.map( ( q ) => q.p[ 0 ] ) ) : cx, fz = front.length ? mid( front.map( ( q ) => q.p[ 2 ] ) ) : cz, end = front.at( - 1 ) ?? S[ 0 ]; void yard; let best = null;
	for ( let i = 0; i < 500; i ++ ) { const [ x, z ] = spot(), room = clear( x, z ); if ( room < 64 ) continue; const X = x - end.p[ 0 ], Z = z - end.p[ 2 ], d = hypot( X, Z ), ahead = ( X * end.f[ 0 ] + Z * end.f[ 2 ] ) / d, score = ahead * 2 - Math.abs( d - 150 ) / 150; if ( ! best || score > best.score ) best = { x, z, score, room }; }
	if ( best ) stood.push( [ best.x, best.z, 60 ] );
	for ( let i = 0; i < 260 && rocks.length < 15; i ++ ) { const [ x, z ] = spot(), k = 8 + r() * 8; if ( clear( x, z ) < k * 2 + 12 || ! apart( x, z, k * 2 + 12 ) ) continue; stood.push( [ x, z, k ] ); rocks.push( spin( [ [ 2.6, FLOOR - 4 ], [ 1.7, FLOOR + 12 ], [ 1.1, FLOOR + 40 ], [ 0.85, ( FLOOR + ROOF ) / 2 ], [ 1.05, ROOF - 34 ], [ 1.8, ROOF - 8 ], [ 3, ROOF + 18 ] ], x, z, k ) ); } yield;
	for ( let i = 0, n = 0; i < 400 && n < 46; i ++ ) { const [ x, z ] = spot(), k = 4 + r() * 8, H = k * ( 4 + r() * 3 ); if ( clear( x, z, ROOF - H, ROOF ) < k + 16 || ! apart( x, z, k + 4 ) ) continue; n ++; rocks.push( spin( [ [ 1.7, ROOF + 18 ], [ 1, ROOF ], [ 0.5, ROOF - H * 0.55 ], [ 0.02, ROOF - H ] ], x, z, k ) ); }
	for ( let i = 0, n = 0; i < 400 && n < 40; i ++ ) { const [ x, z ] = spot(), k = 5 + r() * 9, H = k * ( 2 + r() * 2.6 ); if ( clear( x, z, FLOOR, FLOOR + H ) < k + 10 || ! apart( x, z, k + 4 ) ) continue; n ++; rocks.push( spin( [ [ 1.5, FLOOR - 4 ], [ 0.9, FLOOR + H * 0.25 ], [ 0.4, FLOOR + H * 0.7 ], [ 0.02, FLOOR + H ] ], x, z, k ) ); }
	add( mergeGeometries( rocks ), stone ); yield;
	// ---- falls of lava, out of the wall
	add( mergeGeometries( [ 0.2, 1.1, 2.3, 3.2, 4.1, 5.3 ].map( ( a ) => { const W = wide( a ) * 0.93, w = 8 + r() * 9; return new THREE.CylinderGeometry( w * 0.7, w, ROOF - FLOOR - 34, 18, 1, true ).translate( cx + cs( a ) * W, ( ROOF + FLOOR - 34 ) / 2, cz + sn( a ) * W ); } ) ), molten( vec2( uv().x.mul( 46 ), P.y.mul( 0.22 ).add( U.time.mul( 9 ) ) ), float( 0.3 ) ) );

	// ---- the ranger. It did warn them
	let boss = null; if ( best ) {

		const RED = 0xd23422, HAT = 0x4a2018, COAT = 0x4a1212, EDGE = 0xffb02e, g = new THREE.Group(), head = new THREE.Group(), m = alive( { lume: 0.3, rim: 0.5 } ), glow = new THREE.MeshBasicNodeMaterial( { color: 0xffe14a, fog: false } ); g.add( head );
		// (its head's from beasts.js; its horns have gone through the hat)
		const hat = [ paint( new THREE.CylinderGeometry( 1.5, 1.58, 0.09, 40 ).translate( 0, 0.72, 0 ), HAT ), rope( Array.from( { length: 33 }, ( _, i ) => { const a = i / 32 * PI * 2; return [ sn( a ) * 1.54, 0.73 + 0.1 * cs( a * 2 ) * - 1, cs( a ) * 1.54 ]; } ), [ 0.08, 0.08 ], 0x35150f, { n: 64, m: 7 } ), rope( [ [ 0, 0.6, 0 ], [ 0, 1, 0 ], [ 0, 1.5, - 0.02 ], [ 0, 1.72, - 0.04 ] ], [ 0.9, 0.84, 0.68, 0.42 ], HAT, { n: 14, m: 26 } ), paint( new THREE.CylinderGeometry( 0.86, 0.9, 0.2, 30 ).translate( 0, 0.88, 0 ), 0xff5a1c ), ball( 0.17, 0, 0.9, 0.86, EDGE, 1, 1.15, 0.5 ) ];
		add( merge( [ devilHead( { skin: RED, eyes: false } ), hat ] ), m, head );
		const eyes = [ - 1, 1 ].map( ( d ) => { const o = new THREE.Group(), q = onDevil( d * 0.43, 0.15 ); o.position.set( q[ 0 ], q[ 1 ] - 0.01, q[ 2 ] - 0.05 ); add( new THREE.SphereGeometry( 0.2, 20, 14 ).scale( 1, 0.8, 0.75 ), glow, o ); add( new THREE.SphereGeometry( 0.1, 12, 10 ).scale( 0.45, 1.4, 0.5 ).translate( 0, 0, 0.13 ), new THREE.MeshBasicNodeMaterial( { color: 0x1c0608, fog: false } ), o ); head.add( o ); return o; } );
		// (a neck, a coat with its collar up, a star on it; arms, one with the fork and one with its claws out)
		const arm = ( d ) => [ ball( 0.62, d * 1.45, - 1.95, - 0.15, COAT, 1.05, 0.95, 1 ), rope( [ [ d * 1.5, - 2, - 0.1 ], [ d * 2.05, - 2.9, 0.25 ], [ d * 1.75, - 2.75, 1.25 ] ], [ 0.55, 0.45, 0.38 ], COAT, { m: 14 } ), rope( [ [ d * 1.78, - 2.78, 1.12 ], [ d * 1.73, - 2.73, 1.34 ] ], [ 0.46, 0.46 ], EDGE, { m: 14 } ), ball( 0.34, d * 1.68, - 2.6, 1.55, RED, 1, 1, 1 ) ];
		const claws = [ - 1.1, - 0.5, 0.05, 0.6 ].map( ( a ) => rope( [ [ - 1.68 + 0.2 * sn( a ), - 2.45, 1.6 ], [ - 1.68 + 0.42 * sn( a ), - 2.02, 1.85 ], [ - 1.68 + 0.4 * sn( a ), - 1.72, 1.62 ] ], [ 0.15, 0.11, 0.1 ], RED, { m: 8 } ) ).concat( [ - 1.1, - 0.5, 0.05, 0.6 ].map( ( a ) => rope( [ [ - 1.68 + 0.4 * sn( a ), - 1.76, 1.65 ], [ - 1.68 + 0.34 * sn( a ), - 1.42, 1.36 ] ], [ 0.11, 0.005 ], 0x1e080c, { m: 7 } ) ) ), grip = [ 0, 1, 2, 3 ].map( ( i ) => rope( [ [ 1.42, - 2.9 + i * 0.17, 1.62 ], [ 1.62, - 2.9 + i * 0.17, 1.94 ], [ 1.92, - 2.9 + i * 0.17, 1.78 ] ], [ 0.11, 0.13, 0.08 ], RED, { m: 8 } ) );
		const fork = [ rope( [ [ 1.7, - 6, 1.66 ], [ 1.7, 0.1, 1.66 ] ], [ 0.11, 0.11 ], 0x2e1a20, { m: 9 } ), rope( [ [ 1.05, 1.5, 1.66 ], [ 1.06, 0.6, 1.66 ], [ 1.3, 0.2, 1.66 ], [ 1.7, 0.1, 1.66 ], [ 2.1, 0.2, 1.66 ], [ 2.34, 0.6, 1.66 ], [ 2.35, 1.5, 1.66 ] ], [ 0.01, 0.15, 0.15, 0.17, 0.15, 0.15, 0.01 ], EDGE, { n: 40, m: 9, k: 1.2 } ), rope( [ [ 1.7, 0.1, 1.66 ], [ 1.7, 0.9, 1.66 ], [ 1.7, 1.85, 1.66 ] ], [ 0.16, 0.16, 0.01 ], EDGE, { m: 9, k: 1.2 } ) ];
		const star = new THREE.Shape(); for ( let i = 0; i < 10; i ++ ) { const a = i / 10 * PI * 2, k = i % 2 ? 0.15 : 0.34; star[ i ? 'lineTo' : 'moveTo' ]( sn( a ) * k, cs( a ) * k ); }
		add( merge( [ rope( [ [ 0, - 0.7, - 0.12 ], [ 0, - 1.5, - 0.15 ] ], [ 0.5, 0.62 ], RED, { m: 18 } ), rope( [ [ 0, - 1.35, - 0.18 ], [ 0, - 1.75, - 0.18 ], [ 0, - 2.6, - 0.15 ], [ 0, - 4, - 0.15 ], [ 0, - 6.2, - 0.15 ] ], [ 0.72, 1.38, 1.6, 1.35, 1.9 ], COAT, { n: 24, m: 30 } ), ball( 0.85, - 0.5, - 2.35, 0.62, COAT, 1, 0.8, 0.7 ), ball( 0.85, 0.5, - 2.35, 0.62, COAT, 1, 0.8, 0.7 ), ...[ - 1, 1 ].map( ( d ) => rope( [ [ d * 0.95, - 1.15, - 0.75 ], [ d * 1.02, - 1.25, 0.05 ], [ d * 0.5, - 1.75, 0.85 ], [ d * 0.1, - 2.3, 1.22 ] ], [ 0.2, 0.28, 0.22, 0.03 ], EDGE, { n: 20, m: 10, flat: 0.6 } ) ), paint( new THREE.ExtrudeGeometry( star, { depth: 0.08, bevelEnabled: false } ).rotateY( - 0.35 ).translate( - 0.78, - 2.15, 1.12 ), EDGE, 1.3 ), arm( 1 ), limb( [ ...arm( - 1 ), ...claws ], [ - 1.5, - 2, - 0.1 ], { amp: 0.13, rate: 1.1, lag: 0.4 } ), grip, fork ] ), m, g );
		g.scale.setScalar( 25 ); g.position.set( best.x, - 228, best.z ); g.rotation.y = atan2( fx - best.x, fz - best.z ); root.add( g ); boss = { g, head, eyes };

	}
	yield;
	// ---- embers, up from it, all about whoever looks
	const N = 150, spark = new THREE.MeshBasicNodeMaterial( { fog: false } ); spark.colorNode = mix( vec3( 1.5, 0.35, 0.05 ), vec3( 1.6, 1, 0.3 ), sin( P.y.mul( 0.7 ) ).mul( 0.5 ).add( 0.5 ) ); const bits = new THREE.InstancedMesh( new THREE.OctahedronGeometry( 0.13 ), spark, N ), M = new THREE.Matrix4(), B = 70, seeds = Array.from( { length: N }, () => [ r() * B * 2, r() * B * 2, r() * B * 2, 2 + r() * 5 ] ), wrap = ( v, c ) => c - B + ( ( v - c + B ) % ( B * 2 ) + B * 2 ) % ( B * 2 ); bits.frustumCulled = false; root.add( bits );

	const A = THEMES.hell, C = ( c ) => new THREE.Color( c ), top = { sun: A.sun, sunCol: C( A.sunCol ), zenith: C( A.zenith ), horizon: C( A.horizon ), golden: A.golden, cover: A.cover, haze: A.haze, near: 50, most: 0.92, stars: 0, aurora: 0, moon: 0, late: 0, strength: A.strength, over: C( A.fill[ 0 ] ), under: C( A.fill[ 1 ] ), fill: A.fill[ 2 ] };
	const deep = { ...top, sun: [ 0.25, 0.9, 0.2 ], sunCol: C( 0xffe6d6 ), zenith: C( 0x150a18 ), horizon: C( 0x4a1420 ), golden: 0, haze: 520, near: 40, most: 0.8, strength: 2.3, over: C( 0x9a90c0 ), under: C( 0xc0503a ), fill: 1.5 }, out = {};
	return { update( eye ) {

		const k = ease( 0, - 60, eye.y ), t = U.time.value; root.visible = eye.y < - 20; shafts.visible = eye.y < 60; if ( ! root.visible ) return k;
		if ( boss ) { boss.g.position.y = - 228 + sn( t * 0.7 ) * 2.5; boss.head.rotation.set( 0.06 * sn( t * 0.9 ) + 0.03 * max( 0, sn( t * 0.45 ) ) * sn( t * 13 ), 0.1 * sn( t * 0.37 ), 0.07 * sn( t * 0.6 ) ); for ( const o of boss.eyes ) o.lookAt( eye ); }
		seeds.forEach( ( [ x, y, z, v ], i ) => bits.setMatrixAt( i, M.makeTranslation( wrap( x + sn( t * 0.6 + i ) * 2, eye.x ), wrap( y + t * v, eye.y ), wrap( z + cs( t * 0.5 + i ) * 2, eye.z ) ) ) ); bits.instanceMatrix.needsUpdate = true; return k;

	}, light( k ) { for ( const n in top ) { const a = top[ n ], b = deep[ n ]; if ( a.isColor ) ( out[ n ] ??= new THREE.Color() ).lerpColors( a, b, k ); else out[ n ] = n === 'sun' ? a.map( ( v, i ) => v + ( b[ i ] - v ) * k ) : a + ( b - a ) * k; } return out; } };

}
