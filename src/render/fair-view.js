// A fair, by whatever its track says of itself (tracks.js): big tops to drive through ( sights: 'bigtop' ), a roller coaster's posts, burning
// hoops, mines, walls of foam with a hole in each, swan boats going round; and big wheels standing about. Where it all is: course.js, track.js.
//   yield* growFairView( scene, T, land )  → { update( eye ), boom( s, u ) (a mine there went off: gone for a moment) } or null
import * as THREE from 'three/webgpu';
import { attribute, color, fract, mix, positionLocal, sin, step, uv, vec3 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FOAM, WAYS, clock } from '../game/course.js';
import { U, toon } from './shade.js';

const SEEN = 380, { PI, sin: sn, cos: cs } = Math, X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4(), at = {}, spot = {}, next = {}, CREAM = 0xfff3dd, COL = [ 0xe8362f, 0xffb52e, 0x2f7fe8, 0x21b8a6, 0x8f4dff, 0xff5fa2 ];
const paint = ( g, c ) => { const p = g.index ? g.toNonIndexed() : g; for ( const n of Object.keys( p.attributes ) ) if ( ! [ 'position', 'normal' ].includes( n ) ) p.deleteAttribute( n ); const n = p.attributes.position.count, k = new THREE.Color( c ), a = new Float32Array( n * 3 ); for ( let i = 0; i < n; i ++ ) k.toArray( a, i * 3 ); p.setAttribute( 'color', new THREE.BufferAttribute( a, 3 ) ); return p; };
const ball = ( r, x, y, z, c, sx = 1, sy = 1, sz = 1 ) => paint( new THREE.SphereGeometry( r, 16, 11 ).scale( sx, sy, sz ).translate( x, y, z ), c ), box = ( w, h, d, x, y, z, c ) => paint( new THREE.BoxGeometry( w, h, d ).translate( x, y, z ), c );
/** how something stands at ( s, u, h ): x across (+: left), y up, z ahead */
const stand = ( T, o, s, u, h ) => { T.frame( s, u, at ); M.makeBasis( X.fromArray( at.r ).negate(), Y.fromArray( at.n ), Z.fromArray( at.f ) ); o.quaternion.setFromRotationMatrix( M ); o.position.set( ...T.place( s, u, h ) ); };
/** a rod from a to b */
const rod = ( a, b, r, c, n = 6 ) => { const d = new THREE.Vector3().subVectors( b, a ), l = d.length(); return paint( new THREE.CylinderGeometry( r, r, l, n, 1, true ).translate( 0, l / 2, 0 ).applyQuaternion( new THREE.Quaternion().setFromUnitVectors( new THREE.Vector3( 0, 1, 0 ), d.normalize() ) ).translate( a.x, a.y, a.z ), c ); };

/** a bit at a time (ready.js) */
export function* growFairView( scene, T, land ) {

	const mines = T.hazards.filter( ( q ) => q.kind === 'mine' ), walls = T.hazards.filter( ( q ) => q.kind === 'wall' ), swans = T.hazards.filter( ( q ) => q.kind === 'swan' ), fires = T.hoops.filter( ( q ) => q.fire ), tops = ( T.def.sights ?? [] ).filter( ( q ) => q.kind === 'bigtop' );
	if ( ! mines.length && ! walls.length && ! swans.length && ! fires.length && ! tops.length && ! T.coasters.length ) return null;
	if ( T.theme === 'space' || T.theme === 'casino' ) return null; // (space-view.js, casino-view.js)
	const root = new THREE.Group(), own = attribute( 'color', 'vec3' ), plain = toon( { rim: 0.35, colorNode: own } ), lit = toon( { rim: 0.3, colorNode: own } ), seen = []; lit.emissiveNode = lit.emissiveNode.add( own.mul( 0.7 ) ); scene.add( root );
	const add = ( g, m, cast = true, to = root ) => { const o = new THREE.Mesh( g, m ); o.castShadow = cast; o.receiveShadow = true; to.add( o ); if ( to === root ) { g.computeBoundingSphere(); } return o; };

	yield;
	// ---- the big tops: striped cloth from wall to wall, its roof up to a peak and down again; bulbs all along; an open front
	const cloth = toon( { rim: 0.1, side: THREE.DoubleSide, colorNode: mix( color( 0xe5383b ), color( CREAM ), step( 0.5, fract( uv().y.div( 7 ) ) ) ) } ); cloth.emissiveNode = cloth.emissiveNode.add( cloth.colorNode.mul( 0.3 ) );
	const front = toon( { rim: 0.1, side: THREE.DoubleSide, colorNode: mix( color( 0xffc21f ), color( 0xe5383b ), step( 0.5, fract( uv().x.div( 4 ) ) ) ) } ); front.emissiveNode = front.emissiveNode.add( front.colorNode.mul( 0.25 ) );
	for ( const q of tops ) {

		const W = T.wall( q.s + q.len / 2 ) + 1.6, SIDE = 8.5, peaks = Math.max( 1, Math.round( q.len / 58 ) ), high = ( k ) => 15 + 5.5 * Math.abs( sn( PI * k * peaks ) ) ** 1.6, profile = ( k ) => { const H = high( k ), l = [ [ - W, - 2 ], [ - W, SIDE ] ]; for ( let j = 1; j < 8; j ++ ) { const x = j / 8 * 2 - 1, t = 1 - Math.abs( x ); l.push( [ x * W, SIDE + ( H - SIDE ) * t ** 1.35 ] ); } l.push( [ W, SIDE ], [ W, - 2 ] ); return l; };
		const P = [], V = [], I = [], n = Math.ceil( q.len / 2 ), bulbs = [];
		for ( let i = 0; i <= n; i ++ ) { const k = i / n, s = q.s + q.len * k, l = profile( k ); l.forEach( ( [ u, h ], j ) => { P.push( ...T.place( s, u, h ) ); V.push( j, s - q.s ); if ( i && j ) { const a = i * l.length + j; I.push( a - l.length - 1, a - l.length, a - 1, a - 1, a - l.length, a ); } } ); if ( i % 3 === 1 ) for ( const j of [ 1, 5, 9 ] ) bulbs.push( ball( 0.3, ...T.place( s, l[ j ][ 0 ] * 0.985, l[ j ][ 1 ] - 0.45 ), 0xffe9a0 ) ); }
		const g = new THREE.BufferGeometry(); g.setAttribute( 'position', new THREE.Float32BufferAttribute( P, 3 ) ); g.setAttribute( 'uv', new THREE.Float32BufferAttribute( V, 2 ) ); g.setIndex( I ); g.computeVertexNormals(); add( g, cloth, false ); add( mergeGeometries( bulbs ), lit, false );
		for ( const e of [ 0, 1 ] ) { // (each end: its cloth hangs down to a scalloped edge over the way in)

			const s = q.s + q.len * e, l = profile( e ).slice( 1, - 1 ), P = [], V = [], I = [], N = 48, up = ( u ) => { let i = 0; while ( i < l.length - 2 && l[ i + 1 ][ 0 ] < u ) i ++; const [ a, b ] = [ l[ i ], l[ i + 1 ] ]; return a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * ( u - a[ 0 ] ) / ( b[ 0 ] - a[ 0 ] ); };
			for ( let i = 0; i <= N; i ++ ) { const u = ( i / N * 2 - 1 ) * W; P.push( ...T.place( s, u, up( u ) ), ...T.place( s, u, 9.6 - 1.1 * Math.abs( sn( i / N * PI * 8 ) ) ) ); V.push( u + W, 1, u + W, 0 ); if ( i ) { const a = i * 2; I.push( a - 2, a - 1, a, a, a - 1, a + 1 ); } }
			const f = new THREE.BufferGeometry(); f.setAttribute( 'position', new THREE.Float32BufferAttribute( P, 3 ) ); f.setAttribute( 'uv', new THREE.Float32BufferAttribute( V, 2 ) ); f.setIndex( I ); f.computeVertexNormals(); add( f, front, false );
			const G = new THREE.Group(); stand( T, G, s, 0, 0 ); root.add( G ); add( mergeGeometries( [ ...[ - 1, 1 ].flatMap( ( d ) => [ paint( new THREE.CylinderGeometry( 0.5, 0.6, SIDE + 5, 10 ).translate( d * ( W + 0.2 ), ( SIDE + 1 ) / 2, 0 ), 0xffc21f ), ball( 0.95, d * ( W + 0.2 ), SIDE + 3.6, 0, 0xe5383b ) ] ), rod( new THREE.Vector3( 0, high( 0 ), 0 ), new THREE.Vector3( 0, high( 0 ) + 5, 0 ), 0.16, CREAM ), paint( new THREE.ConeGeometry( 0.9, 3.2, 4 ).scale( 1, 1, 0.15 ).rotateZ( PI / 2 ).translate( - 1.6, high( 0 ) + 4.1, 0 ), 0x2f7fe8 ) ] ), plain, true, G );

		}

	}

	yield;
	// ---- the coaster's posts, in pairs, braced, down to the ground; none where another bit of road is in their way
	for ( const q of T.coasters ) for ( let a = 0; a < q.len; a += 120 ) {

		yield;
		const bits = []; let was = null;
		for ( let s = q.s + a + 4; s < Math.min( q.s + q.len, q.s + a + 120 ); s += 12 ) {

			const o = T.at( s ), i = Math.floor( T.wrap( s ) / T.STEP ); if ( o.n[ 1 ] < 0.6 || T.floor( s, 0, 0 ) === null ) { was = null; continue; }
			const pair = [ - 1, 1 ].map( ( d ) => { const [ x, y, z ] = T.place( s, d * ( o.wall - 0.4 ), - 1 ), g = land.heightAt( x, z ) - 1.5; for ( let j = 0; j < T.N; j += 3 ) { const b = T.S[ j ], far = Math.min( Math.abs( i - j ), T.N - Math.abs( i - j ) ); if ( far > 22 && b.p[ 1 ] - 3 < y && Math.hypot( b.p[ 0 ] - x, b.p[ 2 ] - z ) < b.wall + 2 ) return null; } return y - g < 3.4 ? null : [ new THREE.Vector3( x, y, z ), new THREE.Vector3( x + o.r[ 0 ] * d * ( y - g ) * 0.07, g, z + o.r[ 2 ] * d * ( y - g ) * 0.07 ) ]; } );
			for ( const p of pair ) if ( p ) bits.push( rod( p[ 1 ], p[ 0 ], 0.34, CREAM, 7 ) );
			if ( pair[ 0 ] && pair[ 1 ] ) { const [ l, r ] = pair, tall = l[ 0 ].y - l[ 1 ].y, n = Math.max( 1, Math.round( tall / 11 ) ), on = ( p, k ) => p[ 1 ].clone().lerp( p[ 0 ], k ); for ( let k = 0; k < n; k ++ ) { bits.push( rod( on( l, k / n ), on( r, ( k + 1 ) / n ), 0.16, 0xe5383b, 5 ), rod( on( r, k / n ), on( l, ( k + 1 ) / n ), 0.16, 0xe5383b, 5 ), rod( on( l, ( k + 1 ) / n ), on( r, ( k + 1 ) / n ), 0.2, CREAM, 5 ) ); } if ( was ) for ( const j of [ 0, 1 ] ) bits.push( rod( on( was[ j ], 0.55 ), on( pair[ j ], 0.55 ), 0.16, CREAM, 5 ) ); was = pair; } else was = null;

		}
		if ( bits.length ) add( mergeGeometries( bits ), plain );

	}

	yield;
	// ---- burning hoops: a black and gold ring, flames all round it that lick outward and up
	const flame = ( r ) => { // ( tip: 0 at the ring … 1; ph: each one's own time; out: the way it points )

		const geos = []; for ( const [ n, size, c, long, deep ] of [ [ 30, 0.6, 0xff4a12, 1.9, 0.45 ], [ 30, 0.44, 0xffa21f, 1.25, 1.05 ], [ 30, 0.3, 0xfff0a0, 0.8, 2.1 ] ] ) /* (deep: the paler, the further out of the ring to both sides, so that each shows in front of the last) */ for ( let i = 0; i < n; i ++ ) {

			const a = ( i + ( c & 1 ? 0.5 : 0 ) ) * PI * 2 / n, g = paint( new THREE.ConeGeometry( size, long, 6, 2 ).scale( 1, 1, deep ).translate( 0, long * 0.36, 0 ), c ), P = g.attributes.position, k = P.count, tip = new Float32Array( k ), way = new Float32Array( k * 3 ), lean = Math.atan2( sn( a ), cs( a ) + 0.55 ); for ( let j = 0; j < k; j ++ ) { tip[ j ] = Math.max( 0, P.getY( j ) / long + 0.1 ); way.set( [ sn( lean ), cs( lean ), i * 2.4 ], j * 3 ); }
			g.rotateZ( - lean ).translate( sn( a ) * r, cs( a ) * r, ( i % 3 - 1 ) * 0.1 ); g.setAttribute( 'tip', new THREE.BufferAttribute( tip, 1 ) ); g.setAttribute( 'way', new THREE.BufferAttribute( way, 3 ) ); geos.push( g );

		}
		return mergeGeometries( geos );

	};
	const burn = new THREE.MeshBasicNodeMaterial(), way = attribute( 'way', 'vec3' ), tip = attribute( 'tip', 'float' ), lick = sin( U.time.mul( 11 ).add( way.z ) ).mul( 0.35 ).add( sin( U.time.mul( 17 ).add( way.z.mul( 2.3 ) ) ).mul( 0.22 ) );
	burn.colorNode = own.mul( 1.25 ); burn.positionNode = positionLocal.add( vec3( way.x, way.y, 0 ).mul( lick.mul( tip ) ) ).add( vec3( way.y, way.x.negate(), 0.3 ).mul( sin( U.time.mul( 8 ).add( way.z.mul( 1.7 ) ) ).mul( tip ).mul( 0.22 ) ) );
	const flames = new Map(), rings = new Map(); for ( const q of fires ) {

		const G = new THREE.Group(), r = q.r; stand( T, G, q.s, q.u, q.h + 0.8 ); root.add( G ); seen.push( G ); yield;
		if ( ! flames.has( r ) ) { flames.set( r, flame( r + 0.1 ) ); rings.set( r, mergeGeometries( Array.from( { length: 16 }, ( _, i ) => paint( new THREE.TorusGeometry( r, 0.26, 8, 4, PI / 8 ).rotateZ( i * PI / 8 ), i % 2 ? 0xffc21f : 0x2a2433 ) ) ) ); }
		add( flames.get( r ), burn, false, G ).receiveShadow = false; add( rings.get( r ), plain, true, G );
		if ( q.h > 3 && T.mode( q.s, q.u, 0 ) === 0 ) add( mergeGeometries( [ - 1, 1 ].map( ( d ) => rod( new THREE.Vector3( d * ( r + 0.3 ), - q.h - 3, 0 ), new THREE.Vector3( d * ( r + 0.3 ), 0, 0 ), 0.2, 0xffc21f ) ) ), plain, true, G );
		else if ( q.h > 3 ) add( mergeGeometries( [ - 1, 1 ].flatMap( ( d ) => [ rod( new THREE.Vector3( d * ( r + 0.3 ), - q.h - 0.6, 0 ), new THREE.Vector3( d * ( r + 0.3 ), 0, 0 ), 0.2, 0xffc21f ), ball( 1, d * ( r + 0.3 ), - q.h - 0.7, 0, 0xe5383b, 1, 0.55, 1 ) ] ) ), plain, true, G );

	}

	yield;
	// ---- mines: studs all over, a light that blinks
	const shell = mergeGeometries( [ ball( 0.86, 0, 0.72, 0, 0x2b3040 ), paint( new THREE.TorusGeometry( 0.86, 0.1, 6, 22 ).rotateX( PI / 2 ).translate( 0, 0.72, 0 ), 0xffc21f ), ...[ ...Array.from( { length: 6 }, ( _, i ) => [ i * PI / 3, 0.35 ] ), ...Array.from( { length: 6 }, ( _, i ) => [ i * PI / 3 + 0.5, - 0.3 ] ) ].map( ( [ a, t ] ) => ball( 0.16, sn( a ) * cs( t ) * 0.9, 0.72 + sn( t ) * 0.9, cs( a ) * cs( t ) * 0.9, 0x9aa4b8 ) ) ] );
	const blink = new THREE.MeshBasicNodeMaterial(); blink.colorNode = mix( color( 0x5a0f0a ), color( 0xff3a20 ).mul( 1.6 ), step( 0.5, fract( U.time.mul( 2.2 ) ) ) ); const eyeG = new THREE.SphereGeometry( 0.27, 12, 9 ).translate( 0, 1.62, 0 );
	const ring = toon( { rim: 0, colorNode: mix( color( 0xffc21f ), color( 0x20202c ), step( 0.5, fract( uv().x.mul( 12 ) ) ) ) } ), ringG = new THREE.TorusGeometry( 1.35, 0.07, 5, 34 ).rotateX( PI / 2 );
	const laid = mines.map( ( q ) => { const G = new THREE.Group(); root.add( G ); const b = new THREE.Group(); G.add( b ); add( shell, plain, true, b ); add( eyeG, blink, false, b ); add( ringG, ring, false, G ); stand( T, G, q.s, q.u, 0.04 + ( T.floor( q.s, q.u ) ?? 0 ) ); return { q, G, b, gone: 0 }; } );

	yield;
	// ---- the walls: foam, a shape cut out of each, with a bright edge
	const SHAPES = [ ( a ) => { const k = Math.abs( ( ( a / ( PI * 2 ) * 5 + 0.5 ) % 1 + 1 ) % 1 - 0.5 ) * 2, r = 5.4 + ( 3.3 - 5.4 ) * ( 1 - k ); return [ sn( a ) * r, 2.6 + cs( a ) * r * 0.66 ]; }, ( a ) => { const x = sn( a ) ** 3, y = ( 13 * cs( a ) - 5 * cs( 2 * a ) - 2 * cs( 3 * a ) - cs( 4 * a ) ) / 16; return [ x * 4.9, 2.9 + y * 3.3 ]; }, ( a ) => { const e = Math.max( 0, 1 - Math.abs( Math.abs( a - PI > 0 ? a - PI * 2 : a ) - 0.75 ) / 0.3 ); return [ sn( a ) * ( 4 + 1.3 * e ), 2.4 + cs( a ) * ( 3 + 1.8 * e ) ]; } ]; // (a star, a heart, a cat)
	const slabs = walls.map( ( q ) => {

		const s = q.s + q.len / 2, W = T.wall( s ) - 0.1, G = new THREE.Group(), c = [ 0xff5fa2, 0x2fa8e8, 0xffb52e ][ q.i % 3 ], edge = [ 0xfff3dd, 0xffd23f, 0x8f4dff ][ q.i % 3 ]; root.add( G );
		const each = WAYS.map( ( k ) => { const out = ( grow, x ) => Array.from( { length: 72 }, ( _, i ) => { const [ a, b ] = SHAPES[ q.i % 3 ]( i * PI / 36 ); return new THREE.Vector2( x + a * grow, Math.min( FOAM - 0.2, Math.max( - 0.3, 2.6 + ( b - 2.6 ) * grow ) ) ); } ), x = - ( q.u + q.by * k ), slab = new THREE.Shape( [ [ - W, - 0.6 ], [ W, - 0.6 ], [ W, FOAM ], [ - W, FOAM ] ].map( ( p ) => new THREE.Vector2( ...p ) ) ), rim = new THREE.Shape( out( 1.1, x ) ); slab.holes.push( new THREE.Path( out( 1.04, x ) ) ); rim.holes.push( new THREE.Path( out( 1, x ) ) );
			const studs = []; for ( let i = 0; i < 9; i ++ ) studs.push( ball( 0.34, - W + 0.6 + ( 2 * W - 1.2 ) * i / 8, FOAM, 0, COL[ i % 6 ] ) ); const o = add( mergeGeometries( [ paint( new THREE.ExtrudeGeometry( slab, { depth: 1.2, bevelEnabled: false } ).translate( 0, 0, - 0.6 ), c ), paint( new THREE.ExtrudeGeometry( rim, { depth: 1.5, bevelEnabled: false } ).translate( 0, 0, - 0.75 ), edge ), ...studs ] ), lit, true, G ); o.visible = false; return o; } );
		return { q, G, each };

	} );

	yield;
	// ---- planks gone: what's left of them sticks out, splintered, and hangs
	{ const bits = [], G = new THREE.Object3D(); let n = 0; const r = () => { const v = sn( ++ n * 91.7 ) * 4373.1; return v - Math.floor( v ); };
		for ( const h of T.holes ) if ( h.w <= 50 && T.inside( T.coasters, h.s ) && ! h.every ) { const wall = T.wall( h.s ) - 0.8; for ( let s = h.s + 0.35; s < h.s + h.len; s += 0.75 ) for ( const d of [ - 1, 1 ] ) { const e = h.u + d * h.w; if ( Math.abs( e ) > wall ) continue; const l = 0.25 + 1.0 * r() ** 1.5, m = box( l, 0.13, 0.62, d * l / 2, 0, 0, [ 0xdb8040, 0xf2a357, 0xc06a30 ][ n % 3 ] ).rotateY( ( r() - 0.5 ) * 0.3 ).rotateZ( - d * 0.5 * r() ); stand( T, G, s, e, - 0.08 ); G.updateMatrix(); bits.push( m.applyMatrix4( G.matrix ) ); } }
		if ( bits.length ) add( mergeGeometries( bits ), plain ); }

	yield;
	// ---- runaway trains: the first car's got a face
	const car = ( c, first ) => mergeGeometries( [ box( 2.3, 0.95, 2.7, 0, 0.85, 0, c ), box( 2.5, 0.2, 2.9, 0, 1.38, 0, 0xffc21f ), box( 1.7, 0.7, 0.3, 0, 1.7, - 0.9, 0x2a2433 ), ...[ - 1, 1 ].flatMap( ( x ) => [ - 0.85, 0.85 ].map( ( z ) => paint( new THREE.CylinderGeometry( 0.42, 0.42, 0.25, 12 ).rotateZ( PI / 2 ).translate( x * 1.2, 0.42, z ), 0x2a2433 ) ) ), box( 0.3, 0.2, 0.9, 0, 0.55, - 1.7, 0x2a2433 ), ...( first ? [ ball( 1.12, 0, 0.95, 1.35, c, 1, 0.72, 0.6 ), ...[ - 1, 1 ].flatMap( ( x ) => [ ball( 0.34, x * 0.45, 1.25, 1.88, 0xffffff ), ball( 0.17, x * 0.42, 1.22, 2.16, 0x14213d ) ] ), box( 1.3, 0.26, 0.2, 0, 0.7, 1.98, 0xffffff ), ball( 0.3, 0, 1.75, 1.45, 0xfff0a0 ) ] : [ ball( 0.45, 0, 1.95, 0.1, 0xffd9a8 ), ball( 0.5, 0, 1.35, 0.1, COL[ 2 ] ) ] ) ] );
	const trains = T.hazards.filter( ( q ) => q.kind === 'train' && T.theme === 'carnival' ), cars = trains.length ? [ car( 0xe8362f, true ), car( 0x8f4dff, false ) ] : [], rolling = trains.map( ( q ) => ( { q, o: add( cars[ q.car ? 1 : 0 ], plain ) } ) );

	yield;
	// ---- a wheel to jump through: its hub over the road, legs out to either side, cabins hanging from its rim
	const great = T.hazards.filter( ( q ) => q.kind === 'wheel' && q.look !== 'clock' ).map( ( q ) => {

		const R = q.r, G = new THREE.Group(), bits = []; stand( T, G, q.s, q.u ?? 0, q.hub ); root.add( G );
		for ( const z of [ - 0.9, 0.9 ] ) { bits.push( paint( new THREE.TorusGeometry( R, 0.36, 7, 56 ).translate( 0, 0, z ), CREAM ), paint( new THREE.TorusGeometry( R * 0.3, 0.24, 6, 36 ).translate( 0, 0, z ), 0xffc21f ) ); for ( let k = 0; k < q.spokes; k ++ ) bits.push( box( 0.6, R, 0.25, 0, R / 2, z, COL[ k % 6 ] ).rotateZ( - k * PI * 2 / q.spokes ) ); }
		for ( let k = 0; k < q.spokes; k ++ ) for ( let j = 1; j < 9; j ++ ) bits.push( ball( 0.24, 0, R * j / 9, 1.15, 0xffe98a ).rotateZ( - k * PI * 2 / q.spokes ), ball( 0.24, 0, R * j / 9, - 1.15, 0xffe98a ).rotateZ( - k * PI * 2 / q.spokes ) );
		bits.push( paint( new THREE.CylinderGeometry( 1.5, 1.5, 3.4, 18 ).rotateX( PI / 2 ), 0xe5383b ) );
		const turn = add( mergeGeometries( bits ), lit, true, G ), cabin = mergeGeometries( [ paint( new THREE.CylinderGeometry( 1.5, 1.2, 1.5, 10 ).translate( 0, - 2.4, 0 ), 0xffffff ), paint( new THREE.ConeGeometry( 1.9, 1.1, 10 ).translate( 0, - 0.4, 0 ), 0xffd23f ), box( 0.12, 1.6, 0.12, 1.2, - 1.2, 0, CREAM ), box( 0.12, 1.6, 0.12, - 1.2, - 1.2, 0, CREAM ) ] ), n = q.spokes * 2, cabs = new THREE.InstancedMesh( cabin, plain, n ); cabs.frustumCulled = false; G.add( cabs );
		const legs = [], side = 14; for ( const d of [ - 1, 1 ] ) for ( const z of [ - 2.6, 2.6 ] ) { const top = new THREE.Vector3( 0, 0, z ), knee = new THREE.Vector3( d * side, - q.hub, z * 1.6 ), foot = new THREE.Vector3( d * ( side + 3 ), - q.hub - 60, z * 2.4 ); legs.push( rod( top, knee, 0.5, CREAM, 8 ), rod( knee, foot, 0.6, CREAM, 8 ), ball( 0.9, knee.x, knee.y, knee.z, 0xe5383b ) ); } add( mergeGeometries( legs ), plain, true, G );
		return { q, G, turn, cabs, n };

	} );

	yield;
	// ---- swan boats
	const swan = mergeGeometries( [ ball( 1, 0, 0.35, 0, 0xffffff, 1.15, 0.72, 1.9 ), ball( 0.8, 0, 0.75, 0.1, 0xe8362f, 0.95, 0.35, 1.3 ), box( 1.4, 0.7, 0.25, 0, 1.15, - 0.55, 0xe8362f ), ...[ - 1, 1 ].flatMap( ( d ) => [ ball( 0.8, d * 0.98, 0.95, - 0.35, 0xf6f8ff, 0.28, 0.75, 1.35 ), ball( 0.5, d * 1.02, 1.25, - 1.15, 0xffffff, 0.25, 0.7, 1.1 ), ball( 0.1, d * 0.27, 3.32, 1.86, 0x14213d ) ] ), ball( 0.6, 0, 0.95, - 1.7, 0xffffff, 0.7, 0.9, 0.8 ),
		...( () => { const c = new THREE.CatmullRomCurve3( [ [ 0, 0.4, 1.35 ], [ 0, 1.3, 1.95 ], [ 0, 2.2, 1.65 ], [ 0, 3, 1.35 ], [ 0, 3.3, 1.65 ] ].map( ( p ) => new THREE.Vector3( ...p ) ) ); return [ paint( new THREE.TubeGeometry( c, 16, 0.3, 9 ), 0xffffff ) ]; } )(), ball( 0.42, 0, 3.25, 1.75, 0xffffff, 0.85, 0.85, 1.1 ), paint( new THREE.ConeGeometry( 0.2, 0.8, 8 ).rotateX( PI / 2 + 0.15 ).translate( 0, 3.12, 2.4 ), 0xff8a1f ), ball( 0.16, 0, 3.32, 2.14, 0x14213d ), paint( new THREE.CylinderGeometry( 0.3, 0.42, 0.32, 5 ).translate( 0, 3.72, 1.7 ), 0xffc21f ) ] );
	const boats = swans.map( ( q ) => { const o = add( swan, plain ); o.frustumCulled = false; o.scale.setScalar( q.r / 1.55 ); return { q, o }; } );

	yield;
	// ---- big wheels, out of the road's way
	const wheels = [], WR = 21; if ( T.theme === 'carnival' ) {

		const bits = []; for ( const z of [ - 1.6, 1.6 ] ) { bits.push( paint( new THREE.TorusGeometry( WR, 0.32, 6, 48 ).translate( 0, 0, z ), CREAM ), paint( new THREE.TorusGeometry( WR * 0.62, 0.2, 5, 40 ).translate( 0, 0, z ), 0xe5383b ) ); for ( let k = 0; k < 12; k ++ ) bits.push( box( 0.26, WR, 0.2, 0, WR / 2, z, COL[ k % 6 ] ).rotateZ( k * PI / 6 ) ); for ( let k = 0; k < 48; k ++ ) bits.push( paint( new THREE.SphereGeometry( 0.42, 6, 4 ).translate( 0, WR, z * 1.3 ).rotateZ( k * PI / 24 ), 0xffe98a ) ); }
		const spokes = mergeGeometries( bits ), cabin = mergeGeometries( [ paint( new THREE.CylinderGeometry( 1.5, 1.2, 1.5, 10 ).translate( 0, - 2.2, 0 ), 0xffffff ), paint( new THREE.ConeGeometry( 1.9, 1.1, 10 ).translate( 0, - 0.2, 0 ), 0xffd23f ), ...[ 0, 1, 2 ].map( ( i ) => box( 0.09, 1.4, 0.09, 1.3 * sn( i * 2.1 ), - 1, 1.3 * cs( i * 2.1 ), CREAM ) ) ] ), legs = mergeGeometries( [ - 1, 1 ].flatMap( ( s ) => [ - 3, 3 ].map( ( z ) => paint( new THREE.CylinderGeometry( 0.45, 0.7, WR * 1.5, 7 ).translate( 0, - WR * 0.75, 0 ).rotateZ( s * 0.36 ).translate( 0, 0, z ), 0xf7efe4 ) ) ) );
		const clear = ( x, z ) => { let d = Infinity; for ( let i = 0; i < T.N; i += 5 ) d = Math.min( d, Math.hypot( T.S[ i ].p[ 0 ] - x, T.S[ i ].p[ 2 ] - z ) - T.S[ i ].wall ); return d; };
		for ( let i = 0; i < 700 && wheels.length < 5; i ++ ) { const p = T.S[ ( i * 397 ) % T.N ], k = ( i % 2 ? 1 : - 1 ) * ( p.wall + 30 + ( i * 7 ) % 40 ), x = p.p[ 0 ] + p.r[ 0 ] * k, z = p.p[ 2 ] + p.r[ 2 ] * k, g = land.heightAt( x, z ); if ( g < 0.8 || clear( x, z ) < 26 || wheels.some( ( w ) => Math.hypot( w.position.x - x, w.position.z - z ) < 170 ) ) continue; const w = new THREE.Group(), cabs = new THREE.InstancedMesh( cabin, plain, 12 ); w.position.set( x, g + WR * 1.36, z ); w.rotation.y = Math.atan2( p.p[ 0 ] - x, p.p[ 2 ] - z ) + 0.5; cabs.frustumCulled = false; w.userData = { turn: add( spokes, plain, true, w ), cabs, by: i }; w.add( cabs ); add( legs, plain, true, w ); root.add( w ); wheels.push( w ); }

	}
	return {
		root, slabs, boats, laid,
		boom( s, u ) { let any = false; for ( const m of laid ) if ( Math.abs( T.gap( m.q.s, s ) ) < 4 && Math.abs( T.where( m.q, clock.t, spot ).u - u ) < 4 ) { m.gone = U.time.value + 2.2; any = true; } return any; },
		update( eye ) {

			const t = clock.t, now = U.time.value, near = ( o, far = SEEN ) => o.position.distanceToSquared( eye ) < far * far;
			for ( const o of seen ) o.visible = near( o );
			for ( const m of laid ) { m.G.visible = near( m.G, 240 ); if ( ! m.G.visible ) continue; if ( m.q.by ) stand( T, m.G, m.q.s, T.where( m.q, t, spot ).u, 0.04 ); m.b.scale.setScalar( Math.max( 1e-3, Math.min( 1, ( now - m.gone ) * 3 ) ) ); }
			for ( const { q, G, each } of slabs ) { const w = T.where( q, t, spot ); stand( T, G, w.s, 0, Math.max( - FOAM - 2, w.h * 1.15 ) ); G.visible = near( G ) && w.h > - FOAM * 0.98; each.forEach( ( o, i ) => { o.visible = i === w.way; } ); }
			for ( const { q, o } of boats ) { const a = T.where( q, t, spot ), b = T.where( q, t + 0.12, next ), y = T.swell( a.s ); o.position.set( ...T.place( a.s, a.u, y + 0.1 + 0.08 * sn( now * 2 + q.id ) ) ); o.visible = near( o ); if ( ! o.visible ) continue; X.set( ...T.place( b.s, b.u, y + 0.1 ) ); X.y = o.position.y; o.up.set( 0, 1, 0 ); o.lookAt( X ); o.rotateZ( 0.05 * sn( now * 1.7 + q.id ) ); }
			for ( const { q, o } of rolling ) { const w = T.where( q, t, spot ); o.visible = w.on; if ( ! w.on ) continue; stand( T, o, w.s, w.u, 0.02 ); if ( ! ( o.visible = near( o ) ) ) continue; o.rotateY( PI ); o.scale.setScalar( Math.min( 1, ( w.k - 0.02 ) * 30, ( 0.98 - w.k ) * 30 ) + 1e-3 ); }
			for ( const { q, G, turn, cabs, n } of great ) { if ( ! ( G.visible = near( G, 700 ) ) ) continue; const a = T.where( q, t, spot ).k * PI * 2; turn.rotation.z = a; for ( let k = 0; k < n; k ++ ) { const b = a + ( k + 0.5 ) * PI * 2 / n; cabs.setMatrixAt( k, M.makeTranslation( - sn( b ) * q.r, cs( b ) * q.r, 0 ) ); } cabs.instanceMatrix.needsUpdate = true; }
			for ( const w of wheels ) { const { turn, cabs, by } = w.userData, a = now * 0.13 + by; turn.rotation.z = a; for ( let k = 0; k < 12; k ++ ) cabs.setMatrixAt( k, M.makeTranslation( sn( - a + k * PI / 6 ) * WR, cs( - a + k * PI / 6 ) * WR, 0 ) ); cabs.instanceMatrix.needsUpdate = true; }

		}
	};

}
