// The neon city: towers shoulder to shoulder along both sides of the road and in blocks behind it, never in its way nor up through what
// goes over it; signs on whatever faces the road; the Monkey Casino, a drum with the way up inside it and a golden monkey on its roof;
// lights that sweep the sky, blimps, a big wheel, streets of traffic. (The looks: Monkey Roll's city.js.) What's in the way: casino-view.js.
//   yield* growCity( scene, T, theme, land )  → as growWorld (world.js)
//   drumOf( T )  → { x, z, R, y0, y1, a, b, top }  that casino: its middle, how wide, its floor and roof, the road's way in and out     no graphics
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { abs, attribute, color, dot, float, floor, fract, max, min, mix, mrt, normalGeometry, normalView, positionGeometry, positionViewDirection, positionWorld, sin, smoothstep, step, texture, uv, vec2, vec3, vec4 } from 'three/tsl';
import { mulberry32 } from './noise.js';
import { U, toon } from './shade.js';
import { FACE, cellAt, faces } from './faces.js';
import { SIGNS, signAt, signs, ticker } from './signs.js';

const { PI, hypot, atan2, sin: sn, cos: cs } = Math, NEON = [ 0xff2f92, 0x35d6ff, 0xffc73a, 0x9d5cff, 0x3dffa2 ], BLOCK = 46, STEP = 4, GILT = 0xffb52e, CREAM = 0xffe9bd, INK = 0x24102e;
const plain = ( o = {} ) => { const m = new THREE.MeshBasicNodeMaterial( o ); m.mrtNode = mrt( { normal: vec4( normalView, 0 ) } ); return m; }; // (no ink round it)
const paint = ( g, c ) => { const p = g.index ? g.toNonIndexed() : g; for ( const n of Object.keys( p.attributes ) ) if ( ! [ 'position', 'normal' ].includes( n ) ) p.deleteAttribute( n ); const n = p.attributes.position.count, k = new THREE.Color( c ), a = new Float32Array( n * 3 ); for ( let i = 0; i < n; i ++ ) k.toArray( a, i * 3 ); p.setAttribute( 'color', new THREE.BufferAttribute( a, 3 ) ); return p; };
const ball = ( r, x, y, z, c, sx = 1, sy = 1, sz = 1, n = 22 ) => paint( new THREE.SphereGeometry( r, n, Math.round( n * 0.7 ) ).scale( sx, sy, sz ).translate( x, y, z ), c ), box = ( w, h, d, x, y, z, c ) => paint( new THREE.BoxGeometry( w, h, d ).translate( x, y, z ), c ), post = ( r, h, x, y, z, c, n = 12 ) => paint( new THREE.CylinderGeometry( r, r, h, n ).translate( x, y, z ), c );

export function drumOf( T ) {

	const q = ( T.def.sights ?? [] ).find( ( o ) => o.kind === 'casino' ); if ( ! q ) return null;
	const climb = T.def.carpet[ 0 ]; let x = 0, z = 0, n = 0; for ( let s = climb.s + 160; s < climb.s + 480; s += 2 ) { const o = T.at( s ); x += o.x; z += o.z; n ++; }
	return { x: x / n, z: z / n, R: 68, y0: - 2, y1: T.at( climb.s + climb.len ).y + 16, a: climb.s, b: climb.s + climb.len - 55, from: q.s };

}

/** a bit at a time (ready.js) */
export function* growCity( scene, T, theme, land ) {

	const root = new THREE.Group(), r = mulberry32( T.def.seed ?? 7 ), pick = ( l ) => l[ Math.floor( r() * l.length ) ], ground = land.heightAt( 0, 0 ), D = drumOf( T ), { box: b } = land; scene.add( root );
	const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s3 = new THREE.Vector3(), up = new THREE.Vector3( 0, 1, 0 ), e = new THREE.Euler(), cc = new THREE.Color(), cx = ( b.x0 + b.x1 ) / 2, cz = ( b.z0 + b.z1 ) / 2, hx = ( b.x1 - b.x0 ) / 2, hz = ( b.z1 - b.z0 ) / 2;
	const add = ( g, m, to = root, cast = false ) => { const o = new THREE.Mesh( g, m ); o.castShadow = cast; to.add( o ); return o; };
	const own = attribute( 'color', 'vec3' ), glow = ( k, more = {} ) => { const m = toon( { rim: 0.3, colorNode: own, ...more } ); m.emissiveNode = m.emissiveNode.add( own.mul( k ) ); return m; }, gilt = glow( 0.38 );

	// ---- what has to be kept clear: the road wherever it goes, its shortcuts, what's flown; in squares
	const G = 40, cells = new Map(), key = ( x, z ) => `${ Math.floor( x / G ) },${ Math.floor( z / G ) }`, keep = ( x, y, z, w ) => { const k = key( x, z ); if ( ! cells.has( k ) ) cells.set( k, [] ); cells.get( k ).push( [ x, y, z, w ] ); };
	for ( let s = 0; s < T.L; s += 4 ) { const o = T.at( s ), low = o.y - o.wall * Math.abs( o.r[ 1 ] ); keep( o.x, low, o.z, o.wall ); }
	for ( const w of T.shorts ) for ( let s = w.from; s < w.to; s += 4 ) { const [ x, y, z ] = T.place( s, w.u( s ), 0 ); keep( x, y, z, w.wide( s ) + 1 ); }
	/** how high anything as wide as R may stand there: under all that passes over it */
	const room = ( x, z, R ) => { let y = 1e9; const n = Math.ceil( ( R + 24 ) / G ), i = Math.floor( x / G ), j = Math.floor( z / G ); if ( D && hypot( x - D.x, z - D.z ) < D.R + 9 + R ) return 0; for ( let a = i - n; a <= i + n; a ++ ) for ( let c = j - n; c <= j + n; c ++ ) for ( const p of cells.get( `${ a },${ c }` ) ?? [] ) if ( p[ 1 ] < y && hypot( p[ 0 ] - x, p[ 2 ] - z ) < p[ 3 ] + R + 1.5 ) y = p[ 1 ]; return y - 9 - ground; };
	yield;

	// ---- towers, 1 m each way: a wall's `face` how far along it ( 0–1 ), how long that is in the tower's widths, and 1 where that's its depth
	const boxes = ( list ) => mergeGeometries( list.map( ( [ w, y0, y1 ] ) => { const g = new THREE.BoxGeometry( w, y1 - y0, w ).translate( 0, ( y0 + y1 ) / 2, 0 ), u = g.attributes.uv, n = g.attributes.normal, a = new Float32Array( u.count * 3 ); for ( let i = 0; i < u.count; i ++ ) a.set( [ u.getX( i ), w, Math.abs( n.getX( i ) ) > 0.5 ? 1 : 0 ], i * 3 ); g.setAttribute( 'face', new THREE.BufferAttribute( a, 3 ) ); return g; } ) );
	const shapes = { box: () => boxes( [ [ 1, 0, 1 ] ] ), steps: () => boxes( [ [ 1, 0, 0.6 ], [ 0.74, 0.6, 0.82 ], [ 0.46, 0.82, 1 ] ] ), round: () => { const g = new THREE.CylinderGeometry( 0.5, 0.5, 1, 28 ).translate( 0, 0.5, 0 ), u = g.attributes.uv, a = new Float32Array( u.count * 3 ); for ( let i = 0; i < u.count; i ++ ) a.set( [ u.getX( i ), PI, 0 ], i * 3 ); g.setAttribute( 'face', new THREE.BufferAttribute( a, 3 ) ); return g; } };
	const wall = plain();
	{

		const f = attribute( 'face', 'vec3' ), size = attribute( 'size', 'vec4' ), tint = attribute( 'tint', 'vec3' ), h = positionGeometry.y, side = float( 1 ).sub( smoothstep( 0.4, 0.6, abs( normalGeometry.y ) ) );
		// (whole windows only; some towers have long ribbons of them, some tall slits)
		const ribbon = step( 0.72, size.w ), slit = step( size.w, 0.22 ), pitch = mix( mix( float( 3.2 ), float( 9 ), ribbon ), float( 2.1 ), slit ), n = floor( mix( size.x, size.z, f.z ).mul( f.y ).div( pitch ) ).max( 1 ), at = vec2( f.x.mul( n ), h.mul( size.y ).div( mix( float( 4 ), float( 9 ), slit ) ) ), p = fract( at ), id = floor( at ).add( floor( size.w.mul( 991 ) ) );
		const edge = mix( float( 0.16 ), float( 0.05 ), ribbon ), pane = smoothstep( edge, edge.add( 0.06 ), p.x ).mul( smoothstep( float( 1 ).sub( edge ), float( 0.94 ).sub( edge ), p.x ) ).mul( smoothstep( 0.22, 0.3, p.y ) ).mul( smoothstep( 0.8, 0.72, p.y ) );
		const hash = fract( sin( dot( id, vec2( 12.9898, 78.233 ) ) ).mul( 43758.5453 ) ), on = smoothstep( 0.45, 0.5, hash.add( sin( U.time.mul( 0.13 ).add( hash.mul( 90 ) ) ).mul( 0.04 ) ) ); // (now and then one goes out, or on)
		const lit = smoothstep( 0.972, 0.978, h ).add( smoothstep( 0.012, 0.007, abs( h.sub( mix( float( 0.6 ), float( 0.82 ), step( 0.5, fract( size.w.mul( 7 ) ) ) ) ) ) ) ).clamp( 0, 1 ), street = smoothstep( 9, 0, h.mul( size.y ) ).mul( 0.32 ); // (the street's light on its foot)
		wall.colorNode = mix( color( 0x1a0c38 ), mix( color( 0xffd58a ), tint, 0.35 ), pane.mul( on ).mul( side ).mul( 0.68 ) ).add( tint.mul( lit.mul( 1.1 ).add( street ) ).mul( side ) );

	}
	const list = { box: [], round: [], steps: [] }, stood = new Map(), hosts = [], beside = ( x, z, R ) => { const i = Math.floor( x / G ), j = Math.floor( z / G ); for ( let a = i - 2; a <= i + 2; a ++ ) for ( let c = j - 2; c <= j + 2; c ++ ) for ( const o of stood.get( `${ a },${ c }` ) ?? [] ) if ( hypot( o[ 0 ] - x, o[ 1 ] - z ) < ( o[ 2 ] + R ) * 0.78 ) return true; return false; };
	const put = ( x, z, w, d, tall, yaw, kind ) => { const R = hypot( w, d ) / 2, most = room( x, z, kind === 'round' ? w / 2 : R * 0.94 ); if ( most < 14 || beside( x, z, R ) ) return null; const o = { x, z, w, d: kind === 'round' ? w : d, tall: Math.min( tall, most ), yaw, tint: pick( NEON ), style: r() }, k = key( x, z ); list[ kind ].push( o ); if ( ! stood.has( k ) ) stood.set( k, [] ); stood.get( k ).push( [ x, z, R ] ); return o; };
	// (along the road, both sides, square on to it: a street)
	for ( let s = 0, i = 0; s < T.L; s += 7, i ++ ) {

		if ( i % 30 === 29 ) yield; const o = T.at( s ); if ( o.y > 34 || D && s > D.a - 60 && s < D.b + 60 ) continue;
		for ( const side of [ - 1, 1 ] ) { const w = 13 + 13 * r(), d = 12 + 10 * r(), u = side * ( o.wall + 5 + d / 2 ), x = o.x + o.r[ 0 ] * u, z = o.z + o.r[ 2 ] * u, yaw = atan2( - side * o.r[ 0 ], - side * o.r[ 2 ] ), t = put( x, z, w, d, 24 + 62 * r() ** 1.7, yaw, r() < 0.86 ? 'box' : 'steps' ); if ( t ) hosts.push( { ...t, s, side, y: o.y } ); }

	}
	yield;
	// (and the rest of it, in blocks, to where the haze has it)
	const near = []; for ( let x = b.x0 - 340; x < b.x1 + 340; x += BLOCK ) for ( let z = b.z0 - 340; z < b.z1 + 340; z += BLOCK ) near.push( [ x, z ] );
	for ( const [ i, [ x0, z0 ] ] of near.entries() ) { if ( i % 80 === 79 ) yield; if ( r() < 0.12 ) continue; const w = 17 + 17 * r(), d = 17 + 17 * r(), n = r(), out = Math.max( 0, Math.abs( x0 - cx ) - hx, Math.abs( z0 - cz ) - hz ); put( x0 + ( r() - 0.5 ) * 10, z0 + ( r() - 0.5 ) * 10, w, d, 38 + 88 * r() ** 1.5 * Math.min( 1, 0.55 + out / 300 ), 0, n < 0.6 ? 'box' : n < 0.8 ? 'round' : 'steps' ); }
	for ( const [ k, l ] of Object.entries( list ) ) { // (in quarters, so what's behind isn't drawn)

		const parts = new Map(); for ( const o of l ) { const at = `${ Math.floor( ( o.x - b.x0 ) / 300 ) },${ Math.floor( ( o.z - b.z0 ) / 300 ) }`; if ( ! parts.has( at ) ) parts.set( at, [] ); parts.get( at ).push( o ); }
		const base = shapes[ k ](); for ( const some of parts.values() ) { const g = new THREE.BufferGeometry(); for ( const [ n, a ] of Object.entries( base.attributes ) ) g.setAttribute( n, a ); g.setIndex( base.index ); const t = new Float32Array( some.length * 3 ), z = new Float32Array( some.length * 4 ), m = new THREE.InstancedMesh( g, wall, some.length ); some.forEach( ( o, i ) => { m.setMatrixAt( i, m4.compose( v.set( o.x, ground, o.z ), q.setFromAxisAngle( up, o.yaw ), s3.set( o.w, o.tall, o.d ) ) ); cc.set( o.tint ).toArray( t, i * 3 ); z.set( [ o.w, o.tall, o.d, o.style ], i * 4 ); } ); g.setAttribute( 'tint', new THREE.InstancedBufferAttribute( t, 3 ) ); g.setAttribute( 'size', new THREE.InstancedBufferAttribute( z, 4 ) ); m.computeBoundingSphere(); root.add( m ); }

	}
	yield;

	// ---- the streets, and what drives there: white coming, red going
	const L = 2 * hx + 1400, W = 2 * hz + 1400, streets = add( new THREE.PlaneGeometry( L, W ).rotateX( - PI / 2 ), plain() ); streets.position.set( cx, ground, cz );
	{ const k = abs( fract( vec2( positionWorld.x.sub( b.x0 - 340 ), positionWorld.z.sub( b.z0 - 340 ) ).div( BLOCK ) ).sub( 0.5 ) ), road = smoothstep( 0.485, 0.5, k.x ).max( smoothstep( 0.485, 0.5, k.y ) ), near = smoothstep( 0.36, 0.5, max( k.x, k.y ) ); void road; streets.material.colorNode = mix( color( 0x120726 ), color( 0xff5fb8 ), float( 1 ).sub( near ).mul( 0.05 ).add( near.mul( 0.4 ) ) ); }
	const CARS = 420, lane = new THREE.InstancedBufferGeometry(), run = new Float32Array( CARS * 4 ); { const p = new THREE.PlaneGeometry( 1, 1 ).rotateX( - PI / 2 ); lane.setIndex( p.index ); for ( const k of [ 'position', 'normal', 'uv' ] ) lane.setAttribute( k, p.attributes[ k ] ); lane.instanceCount = CARS; }
	for ( let i = 0; i < CARS; i ++ ) { const along = r() < 0.5 ? 1 : 0, dir = r() < 0.5 ? 1 : - 1, wide = along ? hx + 200 : hz + 200, line = Math.round( ( r() * 2 - 1 ) * wide / BLOCK + ( along ? cx - b.x0 + 340 : cz - b.z0 + 340 ) / BLOCK ) + 0.5; run.set( [ ( along ? b.x0 : b.z0 ) - 340 + line * BLOCK + dir * 1.6, along, - dir * ( 16 + 14 * r() ), r() ], i * 4 ); } lane.setAttribute( 'run', new THREE.InstancedBufferAttribute( run, 4 ) );
	const streaks = add( lane, plain( { side: THREE.DoubleSide } ) ); streaks.frustumCulled = false; // (run: which street, across or along ( 0 / 1 ), how fast, how far on)
	{ const o = attribute( 'run', 'vec4' ), far = Math.max( hx, hz ) * 2 + 500, z = fract( o.w.add( U.time.mul( o.z ).div( far ) ) ).sub( 0.5 ).mul( far ).add( positionGeometry.z.mul( 13 ) ), x = o.x.add( positionGeometry.x.mul( 1.5 ) ); streaks.material.positionNode = mix( vec3( z.add( cx ), ground + 0.5, x ), vec3( x, ground + 0.5, z.add( cz ) ), o.y ); const tail = mix( float( 1 ).sub( uv().y ), uv().y, step( 0, o.z ) ); streaks.material.colorNode = mix( color( 0xff3040 ), color( 0xfff3cf ), step( 0, o.z ) ).mul( mix( float( 1.25 ), float( 0.5 ), tail ) ); }
	yield;

	// ---- signs: a picture each, another by turns, bulbs running round
	const sheet = signs(), board = [], arms = [], rows = [];
	const sign = ( name, x, y, z, w, h, yaw, two = false ) => { rows.push( { name, x, y, z, w, h, yaw } ); if ( two ) rows.push( { name, x: x - 0.5 * sn( yaw ), y, z: z - 0.5 * cs( yaw ), w, h, yaw: yaw + PI } ); };
	const WIDE = [ 'drift', 'monkey', 'noodles', 'jackpot', 'cards', 'salt', 'buffet', 'tyres', 'flights', 'shell', 'odds', 'hollow', 'ball', 'temple' ], TALL = [ 'hotel', 'drink', 'slots', 'live' ]; let iw = 0, it = 0, last = { '-1': - 99, 1: - 99 };
	for ( const h of hosts ) {

		if ( h.s - last[ h.side ] < 26 || h.tall < 15 || D && h.s > D.from - 170 && h.s < D.from ) continue; /* (none in the way of the big one over its door) */ last[ h.side ] = h.s;
		const n = [ sn( h.yaw ), cs( h.yaw ) ], a = [ cs( h.yaw ), - sn( h.yaw ) ], base = Math.max( ground, h.y ) + 1, roof = ground + h.tall;
		if ( it * 1.3 < iw ) { // (a tall one, standing out from the wall over the kerb, read from down the road)

			const w = 4.6, t = 9.2, y = Math.min( roof - t / 2, base + 9.5 + 5 * r() ), out = h.d / 2 + w / 2 + 0.3, x = h.x + n[ 0 ] * out, z = h.z + n[ 1 ] * out, o = T.at( h.s ), yaw = atan2( - o.f[ 0 ], - o.f[ 2 ] ); if ( y - t / 2 < base + 5 ) continue;
			sign( TALL[ it ++ % 4 ], x, y, z, w, t, yaw, true ); arms.push( [ x - n[ 0 ] * w / 2, y, z - n[ 1 ] * w / 2, 0.5, t + 0.8, 0.5, yaw ] );

		} else { const name = WIDE[ iw ++ % WIDE.length ], sq = SIGNS[ name ][ 3 ] === 2, w = Math.min( sq ? 11 : 20, h.w * 0.94 ), t = sq ? w : w / 2, y = Math.min( roof - 1 - t / 2, base + 7 + t / 2 + 6 * r() ), out = h.d / 2 + 0.6; if ( y - t / 2 < base ) continue; sign( name, h.x + n[ 0 ] * out + a[ 0 ] * 0, y, h.z + n[ 1 ] * out, w, t, h.yaw ); }

	}
	// (over the road, on a gantry of their own)
	const gantry = ( s, name, w = 22, high = 11 ) => { const o = T.at( s ), t = w / 4 * SIGNS[ name ][ 3 ] / ( SIGNS[ name ][ 2 ] / 4 ), yaw = atan2( - o.f[ 0 ], - o.f[ 2 ] ), at = T.place( s, 0, high + t / 2 ); sign( name, ...at, w, t, yaw ); for ( const d of [ - 1, 1 ] ) { const p = T.place( s, d * Math.max( o.wall + 1, w / 2 + 0.6 ), 0 ), tall = high + t + 6; arms.push( [ p[ 0 ], p[ 1 ] + high + t - tall / 2, p[ 2 ], 0.9, tall, 0.9, yaw ] ); } for ( const y of [ high - 0.4, high + t + 0.4 ] ) arms.push( [ ...T.place( s + 0.4, 0, y ), 2 * Math.max( o.wall + 1, w / 2 + 0.6 ) + 0.9, 0.7, 0.7, yaw ] ); };
	for ( const g of ( T.def.sights ?? [] ).filter( ( o ) => o.kind === 'sign' ) ) gantry( g.s, g.name, g.w, g.high );
	if ( D ) { gantry( D.from - 62, 'casino', 40, 12 ); const y = D.y1 + 3, turn = atan2( T.at( D.from - 260 ).x - D.x, T.at( D.from - 260 ).z - D.z ); for ( let k = 0; k < 4; k ++ ) { const a = turn + k * PI / 2; sign( 'casino', D.x + ( D.R + 1.5 ) * sn( a ), y - 13, D.z + ( D.R + 1.5 ) * cs( a ), 62, 15.5, a ); } }
	{

		const g = new THREE.PlaneGeometry( 1, 1 ), n = rows.length, cell = new Float32Array( n * 4 ), also = new Float32Array( n * 2 ), grid = new Float32Array( n * 2 ), m = plain(), posters = new THREE.InstancedMesh( g, m, n ), pad = 0.002;
		rows.forEach( ( o, i ) => { const c = signAt( o.name ), big = Math.max( 0.8, o.w / 24 ); posters.setMatrixAt( i, m4.compose( v.set( o.x, o.y, o.z ), q.setFromAxisAngle( up, o.yaw ), s3.set( o.w, o.h, 1 ) ) ); cell.set( [ c[ 0 ] + pad, c[ 1 ] + pad, c[ 2 ] - 2 * pad, c[ 3 ] - 2 * pad ], i * 4 ); grid.set( [ Math.max( 6, Math.round( o.w / big / 3 ) * 3 ), Math.max( 6, Math.round( o.h / big ) ) ], i * 2 ); also.set( [ SIGNS[ o.name + 2 ] ? signAt( o.name + 2 )[ 0 ] - c[ 0 ] : 0, r() ], i * 2 ); } );
		g.setAttribute( 'cell', new THREE.InstancedBufferAttribute( cell, 4 ) ); g.setAttribute( 'also', new THREE.InstancedBufferAttribute( also, 2 ) ); g.setAttribute( 'grid', new THREE.InstancedBufferAttribute( grid, 2 ) );
		const along = attribute( 'grid', 'vec2' ), px = uv().mul( along ), rim = min( min( px.x, along.x.sub( px.x ) ), min( px.y, along.y.sub( px.y ) ) ), t = mix( px.y, px.x, step( min( px.y, along.y.sub( px.y ) ), min( px.x, along.x.sub( px.x ) ) ) ), lit = step( 0.5, fract( floor( t ).div( 3 ).sub( U.time.mul( 0.5 ) ).add( 0.01 ) ) ), bulb = smoothstep( 0.34, 0.24, vec2( fract( t ).sub( 0.5 ), rim.sub( 0.5 ) ).length() ).mul( mix( float( 0.45 ), float( 1.1 ), lit ) );
		const c = attribute( 'cell', 'vec4' ), a = attribute( 'also', 'vec2' ), turn = step( 0.5, fract( U.time.mul( 0.38 ).add( a.y ) ) ), pic = texture( sheet, c.xy.add( uv().mul( c.zw ) ).add( vec2( a.x.mul( turn ), 0 ) ) ).rgb.mul( sin( U.time.mul( 1.1 ).add( a.y.mul( 40 ) ) ).mul( 0.07 ).add( 0.93 ) );
		m.colorNode = mix( pic, mix( color( 0x2a0b22 ), color( 0xffe7a0 ), bulb ), step( rim, 1 ) ); posters.computeBoundingSphere(); root.add( posters );
		const back = new THREE.InstancedMesh( new THREE.BoxGeometry( 1, 1, 1 ), plain( { color: 0x3a2258 } ), rows.length + arms.length ); rows.forEach( ( o, i ) => back.setMatrixAt( i, m4.compose( v.set( o.x - 0.24 * sn( o.yaw ), o.y, o.z - 0.24 * cs( o.yaw ) ), q.setFromAxisAngle( up, o.yaw ), s3.set( o.w + 0.4, o.h + 0.4, 0.4 ) ) ) ); arms.forEach( ( [ x, y, z, w, h, d, yaw ], i ) => back.setMatrixAt( rows.length + i, m4.compose( v.set( x, y, z ), q.setFromAxisAngle( up, yaw ), s3.set( w, h, d ) ) ) ); back.computeBoundingSphere(); root.add( back ); void board;

	}
	yield;

	// ---- legs under what's up in the air, a ring of light round each now and then; none where anything's in their way
	{

		const legs = []; for ( let s = 20; s < T.L; s += 44 ) { const o = T.at( s ); if ( o.y - ground < 9 || o.n[ 1 ] < 0.9 || T.inside( T.coasters, s ) || D && s > D.a - 30 && s < D.b + 50 ) continue; const y = o.y - 3, R = 1.5; let ok = true; for ( const p of cells.get( key( o.x, o.z ) ) ?? [] ) if ( p[ 1 ] < y - 4 && hypot( p[ 0 ] - o.x, p[ 2 ] - o.z ) < p[ 3 ] + R + 2 ) ok = false; for ( const l of cells.values() ) for ( const p of l ) if ( ok && p[ 1 ] < y - 4 && hypot( p[ 0 ] - o.x, p[ 2 ] - o.z ) < p[ 3 ] + R + 2 ) ok = false; if ( ok ) legs.push( [ o.x, y, o.z, R ] ); }
		const h = positionWorld.y, m = plain(), ring = smoothstep( 0.93, 0.95, fract( h.div( 13 ).sub( U.time.mul( 0.12 ) ) ) ); m.colorNode = mix( color( 0x2c1650 ), mix( color( 0xff2f92 ), color( 0x35d6ff ), step( 0.5, fract( h.div( 26 ) ) ) ), ring );
		if ( legs.length ) { const i = new THREE.InstancedMesh( new THREE.CylinderGeometry( 1, 1, 1, 10, 1, true ).translate( 0, - 0.5, 0 ), m, legs.length ); legs.forEach( ( [ x, y, z, R ], k ) => i.setMatrixAt( k, m4.compose( v.set( x, y, z ), q.identity(), s3.set( R, y - ground, R ) ) ) ); i.computeBoundingSphere(); root.add( i ); }

	}
	yield;

	// ---- the Monkey Casino
	const head = new THREE.Group(), jets = []; let eyes = [], reels = null;
	if ( D ) {

		const { x, z, R, y0, y1 } = D, N = 96, H = 26, high = y1 - y0, C = 2 * PI * R / N, holes = []; for ( let s = D.a - 90; s < D.b + 90; s += 2 ) { const o = T.at( s ), d = hypot( o.x - x, o.z - z ); if ( ( s < D.a + 10 || s > D.b - 10 ) && d > R - 26 && d < R + 26 ) holes.push( [ o.x, o.y, o.z, o.wall ] ); }
		// (its wall, in panes, none where the road goes in or out; red and gold within, windows and gold without)
		const P = [], V = [], Nn = [], I = [], open = ( X, Y, Z ) => holes.some( ( h ) => Y > h[ 1 ] - 5 && Y < h[ 1 ] + 12 && hypot( h[ 0 ] - X, h[ 2 ] - Z ) < h[ 3 ] + 1.5 );
		for ( let i = 0; i < N; i ++ ) for ( let j = 0; j < H; j ++ ) { const a = i / N * 2 * PI, c = ( i + 1 ) / N * 2 * PI, m = ( a + c ) / 2, h0 = y0 + high * j / H, h1 = y0 + high * ( j + 1 ) / H; if ( open( x + R * sn( m ), ( h0 + h1 ) / 2, z + R * cs( m ) ) ) continue; const k = P.length / 3; for ( const [ t, h, p ] of [ [ a, h0, i ], [ c, h0, i + 1 ], [ a, h1, i ], [ c, h1, i + 1 ] ] ) { P.push( x + R * sn( t ), h, z + R * cs( t ) ); Nn.push( sn( t ), 0, cs( t ) ); V.push( p * C, h - y0 ); } I.push( k, k + 1, k + 2, k + 2, k + 1, k + 3 ); }
		const g = new THREE.BufferGeometry(); g.setAttribute( 'position', new THREE.Float32BufferAttribute( P, 3 ) ); g.setAttribute( 'normal', new THREE.Float32BufferAttribute( Nn, 3 ) ); g.setAttribute( 'uv', new THREE.Float32BufferAttribute( V, 2 ) ); g.setIndex( I );
		const p = uv(), bay = fract( p.x.div( C * 4 ) ), rib = step( abs( bay.sub( 0.5 ) ), 0.07 ), band = step( 0.9, fract( p.y.div( 13 ) ) ), pane = step( abs( fract( p.x.div( C ) ).sub( 0.5 ) ), 0.34 ).mul( step( abs( fract( p.y.div( 4.33 ) ).sub( 0.5 ) ), 0.3 ) ), run = step( 0.5, fract( p.x.div( C ).add( p.y.div( 4.33 ) ).sub( U.time.mul( 0.6 ) ).mul( 0.25 ) ) ), dia = abs( fract( p.x.div( C ) ).sub( 0.5 ) ).add( abs( fract( p.y.div( 6 ) ).sub( 0.5 ) ) );
		const outer = plain( { side: THREE.FrontSide } ), inner = plain( { side: THREE.BackSide } );
		outer.colorNode = mix( mix( mix( color( 0x5a0f3e ), mix( color( 0xffb84a ), color( 0xff6aa8 ), run ), pane.mul( 0.85 ) ), color( 0xe89a24 ), rib ), color( 0xffd36a ), band );
		inner.colorNode = mix( mix( mix( color( 0x6e1030 ), color( 0x8a1a3c ), step( dia, 0.42 ) ), color( 0xd99b32 ), step( abs( dia.sub( 0.42 ) ), 0.045 ) ), mix( color( 0xc9871f ), color( 0xffe7a0 ), step( 0.45, fract( p.x.div( 1.4 ).sub( U.time.mul( 0.5 ) ) ) ).mul( band ) ), rib.max( band ) );
		add( g, outer ); add( g, inner );
		// (its floor; its roof; the great column up the middle, light running up it, reels and posters round it)
		const floorMat = plain(); { const d = positionWorld.xz.sub( vec2( x, z ) ), l = d.length(), w = fract( l.div( 9 ) ); floorMat.colorNode = mix( mix( color( 0x7a1236 ), color( 0x4a0f3a ), step( 0.5, fract( l.div( 18 ) ) ) ), color( 0xe0a030 ), step( 0.93, w ) ); } add( new THREE.CircleGeometry( R - 0.2, 64 ).rotateX( - PI / 2 ).translate( x, y0 + 0.25, z ), floorMat );
		const ceiling = plain( { side: THREE.DoubleSide } ); { const d = positionWorld.xz.sub( vec2( x, z ) ), l = d.length(); ceiling.colorNode = mix( color( 0x3a0b2e ), color( 0xffdf8a ), step( 0.9, fract( l.div( 7 ).sub( U.time.mul( 0.25 ) ) ) ) ); } add( new THREE.CylinderGeometry( R + 1, R + 1, 0.4, 64 ).translate( x, y1, z ), ceiling );
		const col = plain( { side: THREE.DoubleSide } ), h = positionWorld.y, ang = uv().x.mul( 24 ); col.colorNode = mix( mix( color( 0x4a1240 ), color( 0xffb52e ), step( abs( fract( ang ).sub( 0.5 ) ), 0.12 ) ), mix( color( 0xff2f92 ), color( 0x35d6ff ), step( 0.5, fract( ang.mul( 0.5 ) ) ) ), step( 0.8, fract( h.div( 16 ).sub( U.time.mul( 0.35 ) ).add( floor( ang ).mul( 0.125 ) ) ) ).mul( step( 0.3, abs( fract( ang ).sub( 0.5 ) ) ) ) ); add( new THREE.CylinderGeometry( 21, 23, high, 48, 1, true ).translate( x, ( y0 + y1 ) / 2, z ), col );
		const n = 15, face = new THREE.PlaneGeometry( 1, 1 ), phase = new Float32Array( n ).map( () => r() * 40 ), rm = plain(), pics = faces(); reels = new THREE.InstancedMesh( face, rm, n ); face.setAttribute( 'phase', new THREE.InstancedBufferAttribute( phase, 1 ) ); for ( let i = 0; i < n; i ++ ) { const a = i * 2 * PI / 5 + Math.floor( i / 5 ) * 0.6; reels.setMatrixAt( i, m4.compose( v.set( x + 23.6 * sn( a ), y0 + 18 + 29 * Math.floor( i / 5 ), z + 23.6 * cs( a ) ), q.setFromAxisAngle( up, a ), s3.set( 21, 10.5, 1 ) ) ); }
		{ const CYCLE = 9, t0 = U.time.add( attribute( 'phase', 'float' ) ), round = floor( t0.div( CYCLE ) ), t = fract( t0.div( CYCLE ) ).mul( CYCLE ), c = floor( uv().x.mul( 3 ) ), rnd = ( k ) => floor( fract( sin( k.mul( 17.3 ).add( c.mul( 5.1 ) ).add( attribute( 'phase', 'float' ) ) ).mul( 917.7 ) ).mul( 4 ) ), y = uv().y.mul( 1.3 ).sub( 0.15 ).add( rnd( round ) ).add( smoothstep( 0, 1, t.div( c.mul( 0.9 ).add( 2.6 ) ).clamp( 0, 1 ) ).mul( rnd( round.add( 1 ) ).sub( rnd( round ) ).add( 16 ) ) ), k = floor( y ).mod( 4 ), f = vec2( fract( uv().x.mul( 3 ) ), fract( y ) ), id = mix( mix( float( FACE.seven ), float( FACE.cherry ), step( 0.5, k ) ), mix( float( FACE.bell ), float( FACE.chip ), step( 2.5, k ) ), step( 1.5, k ) );
			const pic = texture( pics, vec2( id.mod( 4 ).add( f.x.mul( 0.96 ) ).add( 0.02 ).div( 4 ), float( 1 ).sub( floor( id.div( 4 ) ).add( 0.98 ).sub( f.y.mul( 0.96 ) ).div( 5 ) ) ) ).level( 1 ).rgb; rm.colorNode = mix( mix( pic, color( 0x2a0b22 ), step( 0.46, abs( f.x.sub( 0.5 ) ) ) ).mul( smoothstep( 0.75, 0.25, abs( uv().y.sub( 0.5 ) ) ).mul( 0.6 ).add( 0.35 ) ), color( 0xffc73a ), step( 0.47, abs( uv().y.sub( 0.5 ) ) ).max( step( 0.485, abs( uv().x.sub( 0.5 ) ) ) ) ); } reels.computeBoundingSphere(); root.add( reels );
		yield;
		// (gold round its edges, columns by its doors; on its roof the monkey, crowned)
		const trim = [ y0 + 1, y0 + high * 0.33, y0 + high * 0.66, y1 ].map( ( y ) => paint( new THREE.TorusGeometry( R + 0.6, 1.3, 8, 80 ).rotateX( PI / 2 ).translate( x, y, z ), GILT ) ).filter( ( _, i ) => i === 3 ); for ( const s of [ D.from - 52, D.from - 40 ] ) for ( const d of [ - 1, 1 ] ) { const o = T.place( s, d * ( T.wall( s ) + 2 ), 0 ); trim.push( post( 1.3, 18, o[ 0 ], o[ 1 ] + 6, o[ 2 ], CREAM ), box( 4, 1.4, 4, o[ 0 ], o[ 1 ] + 15.4, o[ 2 ], GILT ), ball( 1.6, o[ 0 ], o[ 1 ] + 17.6, o[ 2 ], 0xff2f92, 1, 1, 1, 12 ) ); } add( mergeGeometries( trim ), gilt );
		const top = new THREE.Group(); top.position.set( x, y1, z ); top.scale.setScalar( 2.1 ); top.rotation.y = atan2( T.at( D.from - 260 ).x - x, T.at( D.from - 260 ).z - z ); root.add( top ); head.position.y = 19; top.add( head );
		add( mergeGeometries( [
			ball( 14, 0, 0, 0, GILT, 1.05, 1, 0.85, 30 ), ball( 7.4, 0, - 5.2, 8.6, CREAM, 1.25, 0.82, 0.7 ), ball( 1.1, - 1.9, - 3, 13.4, INK, 1, 0.7, 0.6, 8 ), ball( 1.1, 1.9, - 3, 13.4, INK, 1, 0.7, 0.6, 8 ), paint( new THREE.TorusGeometry( 5.2, 0.6, 6, 22, PI * 0.76 ).rotateZ( PI * 1.12 ).translate( 0, - 4.2, 13.2 ), INK ),
			...[ - 1, 1 ].flatMap( ( s ) => [ ball( 5.6, s * 14.6, 1, - 0.5, GILT, 1, 1, 0.5 ), ball( 3.6, s * 14.8, 1, 1.6, CREAM, 1, 1, 0.4 ), ball( 6, s * 5, 3.4, 6.6, CREAM, 0.95, 1, 0.75 ), paint( new THREE.BoxGeometry( 7, 1.5, 2 ).rotateZ( s * 0.16 ).translate( s * 5.2, 9.6, 10.4 ), 0xc27a12 ) ] ),
			paint( new THREE.CylinderGeometry( 10, 9.4, 4.4, 24 ).translate( 0, 15, 0 ), 0xff2f92 ), paint( new THREE.TorusGeometry( 9.7, 0.8, 6, 28 ).rotateX( PI / 2 ).translate( 0, 13, 0 ), CREAM ), ...Array.from( { length: 8 }, ( _, k ) => { const a = k * PI / 4; return [ paint( new THREE.ConeGeometry( 3.2, 9, 4 ).translate( 9 * sn( a ), 21, 9 * cs( a ) ), 0xff2f92 ), ball( 1.5, 9 * sn( a ), 26, 9 * cs( a ), CREAM, 1, 1, 1, 8 ) ]; } ).flat()
		] ), gilt, head );
		eyes = [ - 1, 1 ].map( ( s ) => { const m = add( mergeGeometries( [ ball( 2.4, 0, 0, 0, INK, 1, 1.25, 0.5 ), ball( 0.8, 0.8, 1.2, 1.1, 0xffffff, 1, 1, 0.5, 8 ) ] ), gilt, head ); m.position.set( s * 4.8, 3.4, 11.2 ); return m; } );
		add( mergeGeometries( [ post( 12, 7, 0, 3, 0, 0x7d1f5e, 32 ), post( 20, 2, 0, 1, 0, GILT, 40 ), ...Array.from( { length: 20 }, ( _, k ) => ball( 0.9, 27 * sn( k * PI / 10 ), 1, 27 * cs( k * PI / 10 ), NEON[ k % 5 ], 1, 1, 1, 8 ) ) ] ), gilt, top );
		const water = plain( { transparent: true, depthWrite: false } ), J = 14, jet = new THREE.InstancedMesh( new THREE.CylinderGeometry( 1.5, 0.45, 1, 8, 1, true ).translate( 0, 0.5, 0 ), water, J ); water.colorNode = vec4( mix( color( 0x35d6ff ), color( 0xffffff ), positionGeometry.y ), mix( float( 0.75 ), float( 0.1 ), positionGeometry.y ) ); jet.frustumCulled = false; top.add( jet ); jets.push( jet );

	}
	yield;

	// ---- lights over the sky: each a cone, brightest at its foot, soft at its sides
	const roofs = list.box.filter( ( o ) => o.tall > 40 ), spots = []; if ( D ) for ( const k of [ - 1, 1 ] ) spots.push( [ D.x + k * 50, D.y1, D.z, 0xffd98a ] ); for ( let i = 0; i < 14; i ++ ) { const o = roofs[ Math.floor( ( i + 0.5 ) / 14 * roofs.length ) ]; if ( o ) spots.push( [ o.x, ground + o.tall, o.z, [ 0xff8ad0, 0x9fe6ff, 0xc9a8ff ][ i % 3 ] ] ); }
	const beamGeo = new THREE.CylinderGeometry( 13, 1.2, 1, 20, 1, true ).translate( 0, 0.5, 0 ), bt = new Float32Array( spots.length * 3 ); spots.forEach( ( o, i ) => cc.set( o[ 3 ] ).toArray( bt, i * 3 ) ); beamGeo.setAttribute( 'tint', new THREE.InstancedBufferAttribute( bt, 3 ) );
	const bm = plain( { transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending } ), beams = new THREE.InstancedMesh( beamGeo, bm, spots.length ); bm.colorNode = vec4( attribute( 'tint', 'vec3' ), smoothstep( 0.05, 0.9, abs( dot( normalView, positionViewDirection ) ) ).mul( float( 1 ).sub( positionGeometry.y ).pow( 1.4 ) ).mul( 0.3 ) ); beams.frustumCulled = false; root.add( beams );

	// ---- blimps, a message running along each side; round over it all
	const news = ticker(), skin = toon( { rim: 0.35, colorNode: vec3( 1 ) } ), LONG = 21, FAT = 7; news.say( '♦  SNAILS WELCOME  ♦  THE HOUSE ALWAYS WINS  ♦' );
	{ const p = positionGeometry, s = step( 0, p.x ).mul( 2 ).sub( 1 ), z = p.z.mul( s ).negate(), on = smoothstep( 13.2, 13, abs( z ) ).mul( smoothstep( 2.75, 2.6, abs( p.y ) ) ).mul( step( 2, abs( p.x ) ) ), pic = texture( news.texture, vec2( z.div( 84 ).add( U.time.mul( 0.035 ) ), p.y.div( 5.4 ).add( 0.5 ) ) ).rgb, hull = mix( mix( color( 0x9d3dff ), color( 0xff4fa8 ), step( 0.5, fract( p.y.div( FAT ).add( 0.25 ) ) ) ), color( 0xffc73a ), smoothstep( 15.8, 16, abs( p.z ) ) ); skin.colorNode = mix( hull, vec3( 0 ), on ); skin.emissiveNode = skin.emissiveNode.add( mix( hull.mul( 0.4 ), pic, on ) ); }
	const hull = new THREE.SphereGeometry( 1, 30, 20 ).scale( FAT, FAT, LONG ), under = mergeGeometries( [ box( 3, 2.4, 8, 0, - FAT - 0.7, 1, 0x3a2258 ), box( 3.1, 0.9, 5.6, 0, - FAT - 0.4, 1.6, 0xffe7a0 ), ...[ 0, 1, 2, 3 ].map( ( k ) => paint( new THREE.BoxGeometry( 0.6, 7, 6 ).translate( 0, 5.6, - LONG + 4.5 ).rotateZ( k * PI / 2 + PI / 4 ), 0xffc73a ) ) ] );
	const ways = ( T.def.sights ?? [] ).filter( ( o ) => o.kind === 'blimp' ).map( ( o ) => { const c = T.at( o.s ), g = new THREE.Group(); add( hull, skin, g ); add( under, gilt, g ); g.scale.setScalar( 1.5 ); root.add( g ); return { g, x: c.x, y: c.y + o.up, z: c.z, r: o.r }; } );

	// ---- a big wheel, out past it all
	const wheel = new THREE.Group(), turning = new THREE.Group(); wheel.add( turning ); wheel.scale.setScalar( 1.6 ); { const o = T.at( T.L * 0.93 ); wheel.position.set( o.x + o.f[ 0 ] * 330, ground + 58 * 1.6, o.z + o.f[ 2 ] * 330 ); wheel.rotation.y = atan2( o.x - wheel.position.x, o.z - wheel.position.z ); } root.add( wheel );
	add( mergeGeometries( [ paint( new THREE.TorusGeometry( 40, 1, 6, 60 ), 0xff4fa8 ), paint( new THREE.TorusGeometry( 30, 0.6, 5, 50 ), 0x35d6ff ), ball( 4, 0, 0, 0, 0xffc73a ), ...Array.from( { length: 8 }, ( _, k ) => paint( new THREE.BoxGeometry( 0.7, 80, 0.7 ).rotateZ( k * PI / 8 ), 0x9d5cff ) ), ...Array.from( { length: 16 }, ( _, k ) => ball( 3, 43 * sn( k * PI / 8 ), 43 * cs( k * PI / 8 ), 0, NEON[ k % 5 ], 1, 1, 1, 10 ) ) ] ), gilt, turning );
	add( mergeGeometries( [ - 1, 1 ].map( ( s ) => paint( new THREE.BoxGeometry( 2.4, 62, 2.4 ).translate( 0, - 31, 0 ).rotateZ( s * 0.34 ).translate( 0, 0, - 4 ), 0x5a2f8a ) ) ), gilt, wheel );
	void cellAt;

	return { root, land, standing: [], update() {

		const t = U.time.value; head.rotation.set( 0.05 * sn( t * 0.8 ), 0.22 * sn( t * 0.37 ), 0.05 * sn( t * 0.55 ) );
		if ( eyes.length ) { const w = t % 7, wink = 1 - 0.9 * Math.max( 0, 1 - Math.abs( w - 5 ) / 0.35 ), blink = 1 - 0.9 * Math.max( 0, 1 - Math.abs( w - 1.6 ) / 0.12 ); eyes[ 0 ].scale.y = blink; eyes[ 1 ].scale.y = Math.min( wink, blink ); }
		for ( const j of jets ) { for ( let i = 0; i < j.count; i ++ ) { const a = i * 2 * PI / j.count; j.setMatrixAt( i, m4.compose( v.set( 23.5 * sn( a ), 1, 23.5 * cs( a ) ), q.identity(), s3.set( 1, 4 + 9 * ( 0.5 + 0.5 * sn( t * 1.3 + a * 2 ) ), 1 ) ) ); } j.instanceMatrix.needsUpdate = true; }
		spots.forEach( ( [ x, y, z ], i ) => beams.setMatrixAt( i, m4.compose( v.set( x, y, z ), q.setFromEuler( e.set( 0.42 * sn( t * 0.23 + i * 1.9 ), 0, 0.5 * sn( t * 0.31 + i * 2.7 ) ) ), s3.set( 1, 290, 1 ) ) ) ); beams.instanceMatrix.needsUpdate = true;
		ways.forEach( ( { g, x, y, z, r: R }, i ) => { const a = t * 6 / R + i * 2.1; g.position.set( x + R * sn( a ), y + 1.5 * sn( t * 0.5 + i ), z + R * cs( a ) ); g.rotation.set( 0, a + PI / 2, 0.04 * sn( t * 0.7 + i ) ); } );
		turning.rotation.z = t * 0.1;

	} };

}
