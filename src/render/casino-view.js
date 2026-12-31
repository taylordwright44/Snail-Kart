// What the casino plays with, on its road: traffic, dice, cards that turn over, slot machines, roulette tables and their balls, chips on
// their edges, a pinball machine's bumpers, flippers and steel balls. How it all moves: course.js. The city about it: city-view.js.
//   yield* growCasino( scene, T )  → { update( eye ) }
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { atan, attribute, color, float, floor, fract, mix, mrt, normalView, positionLocal, sin, smoothstep, step, texture, uv, vec2, vec3, vec4 } from 'three/tsl';
import { arm, clock, crumble, reel } from '../game/course.js';
import { U, toon } from './shade.js';
import { FACE, cellAt, faces } from './faces.js';

const { PI, sin: sn, cos: cs, abs, min, max, hypot } = Math, SEEN = 420, NEON = [ 0xff2f92, 0x35d6ff, 0xffc73a, 0x9d5cff, 0x3dffa2, 0xff5a36 ], GOLD = 0xffb52e, IVORY = 0xfff8ea;
const paint = ( g, c, k = 1 ) => { const p = g.index ? g.toNonIndexed() : g; for ( const n of Object.keys( p.attributes ) ) if ( ! [ 'position', 'normal' ].includes( n ) ) p.deleteAttribute( n ); const n = p.attributes.position.count, q = new THREE.Color( c ).multiplyScalar( k ), a = new Float32Array( n * 3 ); for ( let i = 0; i < n; i ++ ) q.toArray( a, i * 3 ); p.setAttribute( 'color', new THREE.BufferAttribute( a, 3 ) ); return p; };
const box = ( w, h, d, x, y, z, c, k ) => paint( new THREE.BoxGeometry( w, h, d ).translate( x, y, z ), c, k ), ball = ( r, x, y, z, c, k ) => paint( new THREE.SphereGeometry( r, 18, 12 ).translate( x, y, z ), c, k ), drum = ( a, b, h, x, y, z, c, n = 24 ) => paint( new THREE.CylinderGeometry( a, b, h, n ).translate( x, y, z ), c );
const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), at = {}, spot = {}, next = {}, a3 = {};
/** how something stands at ( s, u, h ): x across (+: left), y up, z ahead */
const stand = ( T, o, s, u, h ) => { T.frame( s, u, at ); M.makeBasis( X.fromArray( at.r ).negate(), Y.fromArray( at.n ), Z.fromArray( at.f ) ); o.quaternion.setFromRotationMatrix( M ); o.position.set( ...T.place( s, u, h ) ); return o; };

// (a car, its nose to +z, about its middle, on the road at y 0: 5 m long)
const wheels = [ - 0.95, 0.95 ].flatMap( ( x ) => [ - 1.5, 1.55 ].flatMap( ( z ) => [ paint( new THREE.CylinderGeometry( 0.42, 0.42, 0.34, 16 ).rotateZ( PI / 2 ).translate( x, 0.42, z ), 0x14121c ), paint( new THREE.CylinderGeometry( 0.24, 0.24, 0.36, 10 ).rotateZ( PI / 2 ).translate( x, 0.42, z ), 0xd9dde8 ) ] ) );
const lights = ( z, back, y = 0.85 ) => [ - 0.7, 0.7 ].flatMap( ( x ) => [ box( 0.5, 0.22, 0.1, x, y, z, 0xfff3cf, 2 ), box( 0.55, 0.2, 0.1, x, y, back, 0xff2038, 1.6 ) ] );
const CARS = [
	( c, n ) => [ ...wheels.map( ( g ) => g.clone() ), box( 2.1, 0.55, 5, 0, 0.75, 0, c ), box( 1.9, 0.25, 4.7, 0, 1.08, 0, c ), paint( new THREE.CylinderGeometry( 1.02, 1.5, 0.72, 4 ).rotateY( PI / 4 ).scale( 0.92, 1, 1.25 ).translate( 0, 1.52, - 0.35 ), 0x1a2038 ), box( 1.35, 0.1, 1.8, 0, 1.9, - 0.35, c ), box( 2.2, 0.1, 0.5, 0, 1.72, - 2.3, c ), ...[ - 0.8, 0.8 ].map( ( x ) => box( 0.1, 0.5, 0.3, x, 1.45, - 2.3, 0x14121c ) ), ...lights( 2.5, - 2.5 ), box( 2.3, 0.07, 4.2, 0, 0.3, 0, n, 1.5 ) ], // (low, a wing on it, light under it)
	( c, n ) => [ ...wheels.map( ( g ) => g.clone() ), box( 2.1, 0.75, 5, 0, 0.85, 0, 0xffc21f ), box( 1.9, 0.75, 2.7, 0, 1.6, - 0.3, 0x1a2038 ), box( 1.8, 0.12, 2.5, 0, 2.02, - 0.3, 0xffc21f ), box( 1, 0.36, 0.4, 0, 2.25, - 0.3, 0xfff3cf, 1.7 ), ...[ - 1.06, 1.06 ].flatMap( ( x ) => [ - 1.5, - 0.5, 0.5, 1.5 ].map( ( z ) => box( 0.03, 0.2, 0.5, x, 0.95, z, 0x14121c ) ) ), ...lights( 2.5, - 2.5 ), box( 2.2, 0.07, 4, 0, 0.3, 0, n, 1.2 ) ], // (a taxi)
	( c, n ) => [ ...wheels.map( ( g ) => g.clone() ), box( 2.2, 1.9, 3.4, 0, 1.65, - 0.8, c ), box( 2.1, 1.3, 1.7, 0, 1.3, 1.65, 0xf2f4ff ), box( 1.95, 0.6, 0.1, 0, 1.6, 2.5, 0x1a2038 ), box( 2.26, 0.35, 3.42, 0, 1.75, - 0.8, n, 1.4 ), ...lights( 2.52, - 2.52, 0.8 ), box( 2.2, 0.07, 4, 0, 0.3, 0, n, 1.2 ) ] // (a van)
];
const printed = ( g, ids ) => { const u = g.attributes.uv; for ( let i = 0; i < u.count; i ++ ) u.setXY( i, ...cellAt( ids[ Math.floor( i / 4 ) ], u.getX( i ), u.getY( i ) ) ); return g; };
const POCKETS = 37;

/** a bit at a time (ready.js) */
export function* growCasino( scene, T ) {

	const root = new THREE.Group(), own = attribute( 'color', 'vec3' ), mat = toon( { rim: 0.35, colorNode: own } ), seen = [], moving = []; scene.add( root );
	mat.emissiveNode = mat.emissiveNode.add( own.mul( 0.22 ) ).add( own.sub( 1 ).max( 0 ).mul( 0.9 ) ); // (what's painted brighter than white is a light)
	const pic = toon( { rim: 0.25, colorNode: texture( faces(), uv() ).rgb } ); pic.emissiveNode = pic.emissiveNode.add( pic.colorNode.mul( 0.28 ) );
	const flat = ( m ) => { m.mrtNode = mrt( { normal: vec4( normalView, 0 ) } ); return m; }, add = ( g, m = mat, cast = true, to = root ) => { const o = new THREE.Mesh( g, m ); o.castShadow = cast; o.receiveShadow = true; to.add( o ); return o; }, all = ( kind ) => T.hazards.filter( ( q ) => q.kind === kind );
	const move = ( o, s, fn ) => { moving.push( { o, s, fn } ); return o; };

	// ---- traffic: a body over each two
	const bodies = NEON.flatMap( ( n, i ) => [ 0, 0, 1, 2 ].map( ( k, j ) => ( { k, c: [ 0xe8e9f6, 0x2a2c48, 0xd42a4e, 0x2f6fe8, 0x7a3df0, 0x18a88a ][ ( i + j * 2 ) % 6 ], n } ) ) ), made = new Map(), body = ( i ) => { const b = bodies[ i % bodies.length ], key = `${ b.k },${ b.c },${ b.n }`; if ( ! made.has( key ) ) made.set( key, mergeGeometries( CARS[ b.k ]( b.c, b.n ) ) ); return made.get( key ); };
	const cars = all( 'car' ); cars.forEach( ( q, i ) => { if ( q.car ) return; const b = cars[ i + 1 ], o = add( body( i * 7 + 3 ) ); move( o, null, ( t ) => { T.where( q, t, spot ); T.where( b, t, next ); const s = ( spot.s + next.s ) / 2, d = min( spot.s - q.s, q.s + q.len - spot.s, next.s - q.s, q.s + q.len - next.s ); if ( d < 2.6 || ! spot.on ) return false; stand( T, o, s, q.u, 0 ); if ( q.way < 0 ) o.rotateY( PI ); o.scale.setScalar( min( 1, 0.3 + d / 9 ) ); return true; } ); } );
	yield;

	// ---- trucks with a ramp for a back, their tail at z 0, the road's way ahead
	for ( const q of T.tops ) if ( q.train && q.rise ) {

		const L = q.long, top = ( z ) => q.h + q.rise * z / L, W = q.w * 2, slope = Math.atan2( q.rise, L ), long = hypot( L, q.rise ), plate = ( w, h, z0, z1, x, up, c, k ) => paint( new THREE.BoxGeometry( w, h, ( z1 - z0 ) / cs( slope ) ).rotateX( - slope ).translate( x, top( ( z0 + z1 ) / 2 ) + up, ( z0 + z1 ) / 2 ), c, k ), bits = []; void long;
		for ( let i = 0; i < 12; i ++ ) bits.push( plate( W, 0.16, i * L / 12, ( i + 1 ) * L / 12, 0, - 0.09, i % 2 ? 0x24202e : 0xffc21f ) );
		bits.push( ...[ - 1, 1 ].flatMap( ( d ) => [ plate( 0.2, 0.34, 0, L, d * q.w, - 0.02, 0xff2f92, 1.5 ), box( 0.25, 0.3, L - 2, d * ( q.w - 0.3 ), 0.75, L / 2 + 0.6, 0x3a3560 ), ...[ 5, 6.3, 10.3 ].flatMap( ( z ) => [ paint( new THREE.CylinderGeometry( 0.55, 0.55, 0.45, 16 ).rotateZ( PI / 2 ).translate( d * ( q.w - 0.25 ), 0.55, z ), 0x14121c ), paint( new THREE.CylinderGeometry( 0.28, 0.28, 0.48, 10 ).rotateZ( PI / 2 ).translate( d * ( q.w - 0.25 ), 0.55, z ), 0xd9dde8 ) ] ), box( 0.6, 0.24, 0.1, d * 1.2, 0.95, L + 0.02, 0xfff3cf, 2 ), box( 0.5, 0.26, 0.14, d * ( q.w - 0.3 ), 0.8, 3.1, 0xff2038, 1.8 ) ] ), box( W - 0.4, 1.9, 2.9, 0, 1.45, L - 1.5, 0x2f6fe8 ), box( W - 0.6, 0.7, 0.1, 0, 1.9, L - 0.02, 0x1a2038 ), box( W - 0.36, 0.5, 1.2, 0, 1.95, L - 1.2, 0x1a2038 ), ...[ 4, 6.5, 8.5 ].map( ( z ) => box( 0.25, top( z ) - 0.8, 0.25, 0, ( top( z ) + 0.6 ) / 2, z, 0x3a3560 ) ) );
		const g = mergeGeometries( bits ), each = q.long + q.gap, n = Math.ceil( q.len / each ) + 1; for ( let i = 0; i < n; i ++ ) { const o = add( g ); move( o, null, ( t ) => { const x = ( t * q.speed ) % each + ( i - 1 ) * each; if ( x < 0 || x + L > q.len ) return false; stand( T, o, q.s + x + L / 2, q.u, 0 ); o.translateZ( - L / 2 ); o.scale.setScalar( min( 1, 0.3 + min( x, q.len - x - L ) / 9 ) ); return true; } ); }

	}
	yield;

	// ---- dice: over from face to face; thrown down; chips and steel balls rolling
	const die = printed( new THREE.BoxGeometry( 1, 1, 1 ), [ FACE.one, FACE.six, FACE.two, FACE.five, FACE.three, FACE.four ] );
	for ( const q of all( 'die' ) ) { const side = q.r * 1.75, o = add( die, pic ); o.scale.setScalar( side ); move( o, q.s, ( t ) => { T.where( q, t, spot ); const k = spot.u / side, turn = k * PI / 2, e = turn - Math.floor( turn / ( PI / 2 ) ) * PI / 2; stand( T, o, q.s, spot.u, side * Math.SQRT1_2 * cs( e - PI / 4 ) ); o.rotateZ( turn ); return true; } ); }
	const under = flat( new THREE.MeshBasicNodeMaterial( { transparent: true, depthWrite: false } ) ); under.colorNode = vec3( 0.03, 0.02, 0.08 ); under.opacityNode = float( 0.5 );
	for ( const q of all( 'stomp' ) ) { const o = add( die, pic ), w = add( new THREE.CircleGeometry( q.r, 26 ).rotateX( - PI / 2 ), under, false ), r = add( new THREE.TorusGeometry( q.r, 0.12, 6, 34 ).rotateX( PI / 2 ), mat, false ); r.geometry = paint( r.geometry, 0xff2f92, 1.4 ); o.scale.setScalar( q.r * 1.6 ); stand( T, w, q.s, q.u, 0.07 ); stand( T, r, q.s, q.u, 0.08 ); seen.push( { o: w, s: q.s }, { o: r, s: q.s } ); move( o, q.s, ( t ) => { T.where( q, t, spot ); stand( T, o, q.s, q.u, spot.h + q.r * 0.8 ); o.rotateY( q.id * 1.3 + spot.h * 0.35 ); o.rotateX( Math.round( spot.h ) > 0 ? spot.h * 0.35 : 0 ); return true; } ); }
	const chip = ( () => { const g = new THREE.CylinderGeometry( 1.62, 1.62, 0.5, 30 ).rotateZ( PI / 2 ), u = g.attributes.uv, n = g.attributes.normal; for ( let i = 0; i < u.count; i ++ ) if ( abs( n.getX( i ) ) > 0.5 ) u.setXY( i, ...cellAt( FACE.chip, u.getX( i ), u.getY( i ) ) ); else u.setXY( i, ...cellAt( Math.floor( u.getX( i ) * 16 ) % 2 ? FACE.ivory : FACE.red, 0.5, 0.5 ) ); return g; } )();
	const steel = toon( { rim: 0.9, colorNode: mix( color( 0x8a93ad ), color( 0xf4f8ff ), smoothstep( - 0.2, 0.9, normalView.y.add( normalView.x.mul( 0.5 ) ) ) ) } );
	for ( const q of all( 'roll' ) ) { const o = add( q.look === 'chip' ? chip : new THREE.SphereGeometry( 1.65, 26, 18 ), q.look === 'chip' ? pic : steel ); let was = 0; move( o, null, ( t ) => { T.where( q, t, spot ); if ( spot.on === false ) return false; const u = spot.u, s = spot.s; T.where( q, t + 0.05, next ); stand( T, o, s, u, 1.62 ); const l = ( next.s - s ) || - 1; was = Math.atan2( u - next.u, l ); o.rotateY( was ); o.rotateX( ( s - q.s ) / 1.62 * ( l < 0 ? 1 : 1 ) ); o.scale.setScalar( min( 1, 0.2 + min( s - q.s, q.s + q.len - s ) / 8 ) ); return true; } ); }
	yield;

	// ---- cards that shake, and turn over
	const flips = T.holes.filter( ( q ) => q.every ), ids = [ FACE.ace, FACE.king, FACE.queen, FACE.jack ];
	if ( flips.length ) { const cards = ids.map( ( id ) => printed( new THREE.BoxGeometry( 1, 0.34, 1 ), [ FACE.gold, FACE.gold, id, FACE.back, FACE.gold, FACE.gold ] ) ); for ( const g of cards ) { const u = g.attributes.uv; for ( let i = 8; i < 12; i ++ ) { const [ x, z ] = [ g.attributes.position.getX( i ), g.attributes.position.getZ( i ) ]; u.setXY( i, ...cellAt( ids[ cards.indexOf( g ) ], 0.5 - x, 0.5 + z ) ); } }
		flips.forEach( ( q, i ) => { const o = add( cards[ i % 4 ], pic ), W = q.w * 2 - 0.25, D = q.len - 0.15; o.scale.set( W, 1, D ); move( o, q.s, ( t ) => { const f = crumble( q, t, spot ), s = q.s + q.len / 2; if ( f.fallen || f.back ) { const k = f.fallen ? f.drop : f.back; stand( T, o, s, q.u, - 0.15 - ( f.fallen ? 26 * k * k : 2.6 * k ) ); o.rotateZ( ( q.u >= 0 ? 1 : - 1 ) * PI * ( f.fallen ? k * 2 : 2 * k ) ); return f.back > 0 || f.drop < 1; } stand( T, o, s, q.u, - 0.15 + ( f.shake ? 0.07 * sn( t * 60 ) : 0 ) ); if ( f.shake ) o.rotateZ( 0.05 * sn( t * 47 ) ); return true; } ); } ); }
	yield;

	// ---- slot machines: three reels between gold posts, one of them down
	for ( const q of all( 'slot' ) ) {

		const W = q.half, w = 2 * W / 3, H = 6.2, G = stand( T, new THREE.Group(), q.s, 0, 0 ); root.add( G ); seen.push( { o: G, s: q.s } );
		add( mergeGeometries( [ ...[ - W - 0.9, W + 0.9 ].map( ( x ) => box( 1.8, H + 6, 3.4, x, H / 2 - 1.5, 0, GOLD ) ), ...[ - w / 2, w / 2 ].map( ( x ) => box( 0.5, H + 0.6, 2.2, x, H / 2, 0, GOLD ) ), box( 2 * W + 3.6, 3.6, 3, 0, H + 2, 0, 0xb3123f ), box( 2 * W + 4.4, 0.7, 3.5, 0, H + 3.9, 0, GOLD ), box( 2 * W + 4.4, 0.5, 3.5, 0, H + 0.3, 0, GOLD ), ...Array.from( { length: 15 }, ( _, i ) => ball( 0.32, ( i / 14 * 2 - 1 ) * ( W + 1.2 ), H + 1, - 1.6, NEON[ i % 5 ], 1.5 ) ), ...Array.from( { length: 15 }, ( _, i ) => ball( 0.32, ( i / 14 * 2 - 1 ) * ( W + 1.2 ), H + 3.1, - 1.6, NEON[ ( i + 2 ) % 5 ], 1.5 ) ), box( 0.5, 4.6, 0.5, - W - 2.4, 5.4, 0, 0xd9dde8 ), ball( 0.95, - W - 2.4, 8, 0, 0xff2038 ) ] ), mat, true, G );
		const word = document.createElement( 'canvas' ); word.width = 512; word.height = 64; { const c = word.getContext( '2d' ); c.fillStyle = '#4a0a26'; c.fillRect( 0, 0, 512, 64 ); c.fillStyle = '#ffd36a'; c.font = '900 46px "Arial Black", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText( 'THE GAP PAYS', 256, 35, 490 ); } const tex = new THREE.CanvasTexture( word ); tex.colorSpace = THREE.SRGBColorSpace; const sign = add( new THREE.PlaneGeometry( 11, 1.4 ).rotateY( PI ).translate( 0, H + 2.05, - 1.55 ), flat( new THREE.MeshBasicNodeMaterial( { map: tex } ) ), false, G ); void sign;
		[ 0, 1, 2 ].forEach( ( i ) => { const id = [ FACE.seven, FACE.cherry, FACE.bell ][ ( i + q.id ) % 3 ], o = add( printed( new THREE.BoxGeometry( w - 0.6, H, 1.3 ), [ FACE.gold, FACE.gold, FACE.gold, FACE.gold, id, id ] ), pic, true, G ), ring = add( mergeGeometries( [ - 1, 1 ].map( ( d ) => box( 0.35, 0.12, 9, - ( i - 1 ) * w + d * ( w / 2 - 0.7 ), 0.08, - 5.5, 0x3dffa2, 1.6 ) ) ), mat, false, G ); move( o, q.s, ( t ) => { const k = reel( q, i, t ); o.position.set( - ( i - 1 ) * w, H / 2 - k * ( H + 0.4 ), 0 ); ring.visible = k > 0.5; return k < 0.99; } ); } );

	}
	yield;

	// ---- roulette: a wheel as wide as the ground there, turning as the rules turn it; its hub, its balls
	const tables = T.def.spins ?? []; for ( const q of tables ) {

		const R = q.r, p = positionLocal.xz, l = p.length().div( R ), a = atan( p.x, p.y ).div( 2 * PI ).add( 0.5 ), n = floor( a.mul( POCKETS ) ), f = fract( a.mul( POCKETS ) ), red = step( 0.5, fract( n.mul( 0.5 ).add( 0.01 ) ) ), green = step( n, 0.5 ), pocket = mix( mix( vec3( 0.035, 0.03, 0.06 ), vec3( 0.62, 0.02, 0.05 ), red ), vec3( 0.02, 0.42, 0.16 ), green ), wood = mix( color( 0x7a3a16 ), color( 0x9a5220 ), step( 0.5, fract( l.mul( 40 ).add( sin( a.mul( 90 ) ).mul( 0.2 ) ) ) ) ), gold = color( 0xffb52e );
		const num = vec2( f, l.sub( 0.8 ).div( 0.13 ) ), diamond = step( num.x.sub( 0.5 ).abs().mul( 1.6 ).add( num.y.sub( 0.5 ).abs() ), 0.42 ), felt = mix( color( 0x0f8a50 ), color( 0x16a060 ), step( 0.5, fract( a.mul( POCKETS / 2 ) ) ) );
		const face = mix( mix( mix( mix( wood, pocket, step( 0.3, l ) ), mix( pocket, vec3( 1, 0.85, 0.5 ), diamond ), step( 0.8, l ).mul( step( l, 0.93 ) ) ), gold, step( 0.3, l ).mul( step( f.sub( 0.5 ).abs(), 0.475 ).oneMinus() ) ), gold, step( l.sub( 0.3 ).abs(), 0.008 ).max( step( l.sub( 0.79 ).abs(), 0.006 ) ).max( step( 0.935, l ) ) ); void felt;
		const m = toon( { rim: 0, colorNode: face } ); m.emissiveNode = m.emissiveNode.add( face.mul( 0.2 ) ); const G = new THREE.Group(); root.add( G ); const disc = add( new THREE.CircleGeometry( R, 90 ).rotateX( - PI / 2 ), m, false, G ); disc.position.y = 0.045;
		add( mergeGeometries( [ drum( 5.6, 7.2, 1.2, 0, 0.5, 0, GOLD, 40 ), drum( 1.7, 4.6, 3.4, 0, 2.7, 0, 0xb3123f, 32 ), drum( 0.9, 1.3, 4.4, 0, 6.2, 0, GOLD ), ball( 1.6, 0, 9, 0, GOLD ), ...[ 0, 1, 2, 3 ].flatMap( ( i ) => { const x = i * PI / 2; return [ paint( new THREE.CylinderGeometry( 0.32, 0.32, 4.6, 10 ).rotateZ( PI / 2 ).translate( 2.6, 6.4, 0 ).rotateY( x ), GOLD ), ball( 0.8, 4.9 * cs( x ), 6.4, 4.9 * sn( x ), 0xffe9bd ) ]; } ) ] ), mat, true, G );
		move( G, null, ( t ) => { stand( T, G, q.s, 0, 0 ); G.rotateY( - q.rate * t ); return true; } );
		// (the bowl it stands in, seen from below and from afar)
		const bowl = stand( T, add( mergeGeometries( [ paint( new THREE.CylinderGeometry( R + 5, R * 0.55, 13, 64, 1, true ).translate( 0, - 8.2, 0 ), 0x7a3a16 ), paint( new THREE.TorusGeometry( R + 5, 1.1, 8, 90 ).rotateX( PI / 2 ).translate( 0, - 1.7, 0 ), GOLD ), paint( new THREE.CircleGeometry( R * 0.55, 48 ).rotateX( PI / 2 ).translate( 0, - 14.7, 0 ), 0x4a2210 ), ...Array.from( { length: 40 }, ( _, i ) => ball( 0.7, ( R + 5.8 ) * cs( i * PI / 20 ), - 1.7, ( R + 5.8 ) * sn( i * PI / 20 ), NEON[ i % 5 ], 1.5 ) ) ] ), toon( { side: THREE.DoubleSide, rim: 0.2, colorNode: own } ), false ), q.s, 0, 0 ); bowl.material.emissiveNode = bowl.material.emissiveNode.add( own.mul( 0.3 ) );

	}
	const ivory = toon( { rim: 0.7, color: IVORY } ), orbGeo = new THREE.SphereGeometry( 1.9, 28, 18 ); ivory.emissiveNode = ivory.emissiveNode.add( vec3( 0.25 ) ); for ( const q of all( 'orb' ) ) { const o = add( orbGeo, ivory ); move( o, q.s + q.len / 2, ( t ) => { T.where( q, t, spot ); stand( T, o, spot.s, spot.u, 1.9 ); return true; } ); }
	yield;

	// ---- pinball: bumpers that light in turn, flippers
	const cap = attribute( 'color', 'vec3' ), blink = toon( { rim: 0.4, colorNode: cap } ); blink.emissiveNode = blink.emissiveNode.add( cap.mul( step( 0.5, fract( U.time.mul( 1.7 ).add( attribute( 'turn', 'float' ) ) ) ).mul( 0.75 ).add( 0.2 ) ) );
	const looks = NEON.slice( 0, 5 ).map( ( c, i ) => { const g = mergeGeometries( [ drum( 1, 1.05, 0.5, 0, 0.25, 0, 0x2a1050, 28 ), drum( 0.72, 0.72, 0.7, 0, 0.85, 0, 0xf4f8ff, 24 ), drum( 0.8, 1.02, 0.34, 0, 1.3, 0, c, 28 ), drum( 0.45, 0.72, 0.2, 0, 1.55, 0, IVORY, 24 ), paint( new THREE.TorusGeometry( 1.02, 0.1, 8, 30 ).rotateX( PI / 2 ).translate( 0, 0.55, 0 ), GOLD ) ] ); g.setAttribute( 'turn', new THREE.BufferAttribute( new Float32Array( g.attributes.position.count ).fill( i * 0.2 ), 1 ) ); return g; } );
	T.rocks.filter( ( q ) => q.bump ).forEach( ( q, i ) => { const o = stand( T, add( looks[ i % 5 ], blink ), q.s, q.u, 0 ); o.scale.setScalar( q.r ); seen.push( { o, s: q.s } ); } );
	const flipper = new Map(); for ( const q of all( 'flipper' ) ) {

		if ( ! flipper.has( q.long ) ) { const L = q.long, s = new THREE.Shape(), a = 1.15, b = 0.62; s.absarc( 0, 0, a, PI, 2 * PI ); s.lineTo( b, L ); s.absarc( 0, L, b, 0, PI ); s.closePath(); const g = new THREE.ExtrudeGeometry( s, { depth: 1, bevelEnabled: false, curveSegments: 12 } ).rotateX( PI / 2 ).translate( 0, 1.35, 0 ); flipper.set( q.long, mergeGeometries( [ paint( g, 0xff2f5a ), box( 0.7, 0.12, L * 0.8, 0, 1.4, L * 0.5, IVORY ), drum( 0.6, 0.6, 0.4, 0, 1.5, 0, GOLD ), box( 1.5, 0.2, L * 0.9, 0, 0.7, L * 0.5, 0x35d6ff, 1.3 ) ] ) ); }
		const o = add( flipper.get( q.long ) ); move( o, q.s, ( t ) => { arm( q, t, a3 ); stand( T, o, q.s, q.u, 0.1 ); o.rotateY( Math.atan2( - a3.u, a3.s ) ); return true; } );

	}
	void vec2; void hypot;

	return { root, update( eye ) {

		const t = clock.t, near = ( s ) => { const p = T.at( T.wrap( s ) ); return hypot( p.x - eye.x, p.y - eye.y, p.z - eye.z ) < SEEN; };
		for ( const q of seen ) q.o.visible = near( q.s );
		for ( const q of moving ) q.o.visible = ( q.s === null || near( q.s ) ) && q.fn( t );

	} };

}
