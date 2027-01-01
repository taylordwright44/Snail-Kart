// The land about a track: hills that shut it in, a lake under the jump, trees, flowers and grass by the road. Only to look at.
//   landOf( T )        → { heightAt( x, z ), away( x, z ) (m from the middle of the road), lake }     no graphics: the tests ask it too
//   yield* growWorld( scene, T, theme )  → { update( camera position ) }
import * as THREE from 'three/webgpu';
import { attribute, color, float, max, mix, mrt, vec2, vec3, vec4, dot, pow, sin, step, smoothstep, mx_noise_float, positionGeometry, positionLocal, positionWorld, normalGeometry, normalView, cameraViewMatrix, cameraPosition } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createNoise3, fbm, ridged, mulberry32 } from './noise.js';
import { funnelOf } from '../game/whirl.js';
import { mountainOf } from './mountain.js';
import { KINDS } from './props.js';
import { U, toon, mottled, molten, strata, sway } from './shade.js';
import { createSights, spotsOf, LOG } from './sights.js';
import { shared } from './share.js';
import { CLOUDS, createClouds } from './skies.js';
import { growSpace } from './space-view.js';
import { growCity } from './city-view.js';

const geos = {}; // (the shapes of what stands about: the same ones on every track)
const CELL = 4, SHORE = 1.5, PIECES = 7, OUT = 90, FAR = 1100, WATER = - 0.9, STREET = - 1.6;
export const MAW = 21; // m: how wide a shaft into the ground is, from its middle
const ease = ( a, b, v ) => { const t = Math.min( 1, Math.max( 0, ( v - a ) / ( b - a ) ) ); return t * t * ( 3 - 2 * t ); };

const boxOf = ( T ) => { const box = { x0: Infinity, x1: - Infinity, z0: Infinity, z1: - Infinity }; for ( const q of T.S ) { if ( q.under ) continue; box.x0 = Math.min( box.x0, q.p[ 0 ] ); box.x1 = Math.max( box.x1, q.p[ 0 ] ); box.z0 = Math.min( box.z0, q.p[ 2 ] ); box.z1 = Math.max( box.z1, q.p[ 2 ] ); } return box; };
export function landOf( T ) {

	if ( T.theme === 'sky' ) return { heightAt: () => CLOUDS, away: () => 72, clear: () => 60, lake: () => 9, box: boxOf( T ), spots: [] }; // (none: clouds, far down)

	if ( T.theme === 'space' ) return { heightAt: () => - 400, away: () => 72, clear: () => 60, lake: () => 9, box: boxOf( T ), spots: [] }; // (nor there anything at all)

	if ( T.theme === 'casino' ) return { heightAt: () => STREET, away: () => 72, clear: () => 60, lake: () => 9, box: boxOf( T ), spots: [] }; // (a city's streets, flat, under it all)

	const n = createNoise3( T.def.seed ?? 21 ), G = 36, cells = new Map(), key = ( i, j ) => i * 4096 + j;
	const hill = mountainOf( T ), within = ( i ) => T.S[ i ].under || hill !== null && hill.under( i * T.STEP ); // (a road through a mountain: the land goes over it)
	T.S.forEach( ( q, i ) => { if ( within( i ) ) return; const k = key( Math.floor( q.p[ 0 ] / G ) + 500, Math.floor( q.p[ 2 ] / G ) + 500 ); if ( ! cells.has( k ) ) cells.set( k, [] ); cells.get( k ).push( i ); } );
	const box = boxOf( T );
	// (all that's in the 5 × 5 cells about one, put together once)
	const roads = new Map(), dips = new Map(), about = ( had, from, a, b ) => { const at = key( a, b ); let l = had.get( at ); if ( ! l ) { l = []; for ( let i = a - 2; i <= a + 2; i ++ ) for ( let j = b - 2; j <= b + 2; j ++ ) l.push( ...( from.get( key( i, j ) ) ?? [] ) ); had.set( at, l ); } return l; };
	const near = ( x, z, low = false ) => { // (the nearest of the road's samples within 72 m, by its wall)

		const a = Math.floor( x / G ) + 500, b = Math.floor( z / G ) + 500; let best = null, far = 72, d2 = 0; // (low: only where the road lies on the ground)
		for ( const k of about( roads, cells, a, b ) ) { if ( low && T.S[ k ].off ) continue; const p = T.S[ k ].p, X = p[ 0 ] - x, Z = p[ 2 ] - z, d = Math.sqrt( X * X + Z * Z ); if ( d < 72 && d - T.S[ k ].wall < far ) { far = d - T.S[ k ].wall; d2 = d; best = k; } }
		return best === null ? null : { q: T.S[ best ], d: d2, clear: far, i: best };

	};
	const lows = new Map(), low = ( x, y, z, w, slope ) => { if ( y > 30 || y < ( T.def.under ?? - Infinity ) ) return; const k = key( Math.floor( x / G ) + 500, Math.floor( z / G ) + 500 ); ( lows.get( k ) ?? lows.set( k, [] ).get( k ) ).push( [ x, y, z, w, slope ] ); };
	// (where there's nothing to stop anyone falling, or no road for so far: a drop, deeper toward its middle. Under a pit, out of its way)
	const drop = ( s, len, most, w ) => { for ( let a = 0; a <= len; a ++ ) { const [ x, y, z ] = T.place( s + a, 0, 0 ); low( x, y - Math.min( most, 3 + 0.8 * Math.min( a, len - a ) ), z, w + 2, 1.5 ); } };
	for ( const q of T.opens ) drop( q.s, q.len, 14, T.wall( q.s + q.len / 2 ) ); for ( const q of T.holes ) if ( q.w > 50 ) drop( q.s, q.len, 9, T.wall( q.s ) ); else for ( let a = 0; a <= q.len; a ++ ) { const [ x, y, z ] = T.place( q.s + a, q.u, 0 ); low( x, y - 3.4, z, q.w + 6, 1.5 ); }
	for ( const [ i, q ] of T.S.entries() ) if ( ! within( i ) && q.off && ! q.brink && ! ( q.wet && q.wet < 1 ) ) low( ...[ q.p[ 0 ], q.p[ 1 ] - Math.abs( q.r[ 1 ] ) * ( q.wall + 0.5 ) - 0.8 - ( q.ride ? 1.6 * q.ride : q.aloft ? 1.8 : 3.4 ), q.p[ 2 ], q.wet || q.aloft && q.p[ 1 ] < 8 ? q.wall + 3 : 9 ], 0.45 ); // (a flight that comes down on water: as wide)
	for ( const q of T.def.room ?? [] ) if ( q.left ) for ( let a = - 2; a <= q.len + 2; a += 3 ) { const s = T.wrap( q.s + a ), [ x, y, z ] = T.place( s, - T.wall( s ) - q.left / 2 - 1, 0 ); low( x, y - 3.4, z, q.left / 2 + 3.5, 1.5 ); } // (a room that's wider than its road)
	// (under a shortcut: deeper the further it is from the road; and nothing grows in its way)
	const ways = []; for ( const q of T.shorts ) if ( ! hill?.under( q.s ) ) for ( let s = q.from - 6; s <= q.to + 6; s += 2 ) { const u = q.u( s ), w = q.land ?? q.w, wall = T.wall( s ), beyond = Math.abs( u ) - w - wall, [ x, y, z ] = T.place( s, u, 0 ); ways.push( [ x, z, w + 1.5 ] ); if ( beyond > - 2 ) low( x, y - Math.min( 9, 3.4 + 0.7 * Math.max( 0, beyond ) ), z, w + Math.min( 5, Math.max( 0, beyond * 0.5 ) ), 1.1 ); }
	// (a hollow log lies in a trench; a temple on level ground)
	const spots = spotsOf( T ), flats = spots.filter( ( q ) => q.level !== undefined );
	for ( const q of T.def.sights ?? [] ) if ( q.kind === 'log' ) for ( let a = - 8; a <= q.len + 8; a += 3 ) { const [ x, y, z ] = T.place( q.s + a, 0, 0 ); low( x, y - LOG - 1.2, z, LOG + 1, 1.2 ); }
	// (a cave: the ground is dug away under all of it that hangs over it, and it lies in what's left)
	for ( const q of T.tubes ) for ( let a = 0; a <= q.len; a += 3 ) { const W = T.wall( q.s + a ), b = T.at( q.s + a ).bend; for ( let u = - W; u <= W; u += 4 ) if ( Math.abs( u * b ) < 1.7 ) { const [ x, y, z ] = T.place( q.s + a, u, - 3.2 - 34 * b ); low( x, y, z, 3, 1.1 ); } }
	const below = ( x, z ) => about( dips, lows, Math.floor( x / G ) + 500, Math.floor( z / G ) + 500 );
	const L = T.def.lake, c = L && T.at( L.s ), lake = L ? ( x, z ) => { const X = x - c.x, Z = z - c.z, along = X * c.f[ 0 ] + Z * c.f[ 2 ], over = X * c.r[ 0 ] + Z * c.r[ 2 ]; return Math.hypot( along / ( L.rz + Math.max( 0, Math.abs( over ) - 14 ) * 0.7 ), over / L.rx ); } : () => 9;
	const water = T.def.water, mesas = T.theme === 'canyon', bank = ( x, z ) => { const r = near( x, z, true ); return r?.q.flow ? r.clear : 99; }; // (a sea's level, or none; how far from a river)
	// (a sea with a road along its bottom: dug out deep about that)
	const pits = new Map(), DIG = 160, abyss = water === undefined ? [] : T.S.filter( ( q, i ) => i % 6 === 0 && ! q.under && q.p[ 1 ] < water - 6 ), floorAt = ( x, z ) => { let d2 = DIG * DIG; const a = Math.floor( x / DIG ), b = Math.floor( z / DIG ); for ( let i = a - 1; i <= a + 1; i ++ ) for ( let j = b - 1; j <= b + 1; j ++ ) for ( const p of pits.get( key( i + 500, j + 500 ) ) ?? [] ) d2 = Math.min( d2, ( p[ 0 ] - x ) ** 2 + ( p[ 2 ] - z ) ** 2 ); return ease( DIG, 50, Math.sqrt( d2 ) ); };
	for ( const { p } of abyss ) { const k = key( Math.floor( p[ 0 ] / DIG ) + 500, Math.floor( p[ 2 ] / DIG ) + 500 ); ( pits.get( k ) ?? pits.set( k, [] ).get( k ) ).push( p ); }
	// (a river under a bridge, out to both sides of it)
	const gorge = T.def.gorge ? { ...T.at( T.def.gorge.s ), ...T.def.gorge } : null; if ( gorge ) { const p = T.at( gorge.s ); gorge.x = p.x + p.f[ 0 ] * ( gorge.on ?? 0 ); gorge.z = p.z + p.f[ 2 ] * ( gorge.on ?? 0 ); }
	const heightAt = ( x, z ) => {

		const out = Math.hypot( Math.max( box.x0 - x, 0, x - box.x1 ), Math.max( box.z0 - z, 0, z - box.z1 ) );
		let y = 2.5 + 2.4 * n( x * 0.022, 1, z * 0.022 ) + 6 * ( fbm( n, x * 0.008, 5, z * 0.008, { octaves: 3 } ) + 0.2 ) + ease( 35, 260, out ) * ( 38 + 34 * fbm( n, x * 0.006, 2, z * 0.006, { octaves: 3 } ) ) + ease( 260, 900, out ) * 230 * ridged( n, x * 0.0032, 7, z * 0.0032, { octaves: 4 } ) ** 2;
		// (a sea: only islands stand out of it, and hills far off about it)
		if ( water !== undefined && T.def.land !== 'hills' ) y = water - 6 + 2 * n( x * 0.03, 1, z * 0.03 ) + 60 * Math.max( 0, fbm( n, x * 0.009, 5, z * 0.009, { octaves: 3 } ) - 0.16 ) + ease( 150, 520, out ) * 190 * Math.max( 0, ridged( n, x * 0.0036, 7, z * 0.0036, { octaves: 4 } ) - 0.32 );
		if ( abyss.length ) y += ( water - 53 + 4 * n( x * 0.02, 8, z * 0.02 ) + 2 * n( x * 0.06, 3, z * 0.06 ) - y ) * floorAt( x, z );
		// (a canyon: flat ground by the road, tables of rock standing up out of it a little way off)
		if ( mesas ) { const m = fbm( n, x * 0.0075, 4, z * 0.0075, { octaves: 3 } ) + ease( 40, 320, out ) * 0.35, k = ease( 12, 44, near( x, z )?.clear ?? 72 ); y = 2.2 + 1.2 * n( x * 0.022, 1, z * 0.022 ) + k * ( 26 * ease( 0.02, 0.09, m ) + 30 * ease( 0.2, 0.27, m ) + 38 * ease( 0.38, 0.45, m ) + 6 * Math.max( 0, m ) ); }
		if ( hill ) y = hill.over( x, z, y );
		for ( const q of flats ) y = q.level + ( y - q.level ) * ease( q.r, q.r + 16, Math.hypot( x - q.x, z - q.z ) );
		const r = near( x, z, true );
		if ( r ) { // (up, or down, to the road; just under it. Leaning with it as far as the wall)

			const { q, d } = r, u = Math.max( - q.w - 5, Math.min( q.w + 5, ( x - q.p[ 0 ] ) * q.r[ 0 ] + ( z - q.p[ 2 ] ) * q.r[ 2 ] ) ), road = q.p[ 1 ] + q.r[ 1 ] * u - 0.7;
			const own = q.wet && abyss.length ? floorAt( x, z ) : 0; // (but what goes down through the deep hangs in the water, and the bottom stays where it is)
			y += ( road + ( y - road ) * ease( q.w + 6, q.w + 30, d ) - y ) * ( 1 - own );
			// (a river: its bed, and banks of rock up from the water)
			if ( q.flow && ! abyss.length ) { const side = q.p[ 1 ] - 3.4 + 11 * ease( q.wall + 3, q.wall + 12, d ); y += ( side + ( Math.max( y, side ) - side ) * ease( q.wall + 12, q.wall + 34, d ) - y ) * q.flow; }

		}
		for ( const [ X, Y, Z, W, k ] of below( x, z ) ) y = Math.min( y, Y + Math.max( 0, Math.sqrt( ( X - x ) * ( X - x ) + ( Z - z ) * ( Z - z ) ) - W ) * k ); // (and never up through where it's off it)
		if ( gorge ) { const X = x - gorge.x, Z = z - gorge.z, u = X * gorge.r[ 0 ] + Z * gorge.r[ 2 ], e = Math.abs( X * gorge.f[ 0 ] + Z * gorge.f[ 2 ] - 16 * Math.sin( u * 0.011 ) * ease( 20, 120, Math.abs( u ) ) ), k = ease( gorge.long, gorge.long - 110, Math.abs( u ) ) * ( r ? ease( 4, 34, r.clear ) + ease( 40, 14, Math.abs( u ) ) * ( 1 - ease( 4, 34, r.clear ) ) : 1 ), half = gorge.half * ( 1 - 0.45 * ease( 40, 150, Math.abs( u ) ) ); y += ( Math.min( y, water - 7 + Math.max( 0, e - half + 9 ) * 1.5 ) - y ) * k; }
		if ( hill ) y = hill.keep( x, z, y );
		const w = lake( x, z ); if ( w < 1.6 ) y += ( - 4 - y ) * ease( 1.25, 0.95, w );
		return y;

	};
	return { heightAt, hill, water, bank, deep: abyss.length > 0, away: ( x, z ) => near( x, z )?.d ?? 72, clear: ( x, z ) => { let c = near( x, z )?.clear ?? 60; for ( const [ X, Z, w ] of ways ) c = Math.min( c, Math.hypot( X - x, Z - z ) - w ); return c; }, lake, box, n, spots };

}

/** where shafts go down into the ground, and come up out of it: { x, z, R } */
export const mawsOf = ( T ) => T.def.shaft.map( ( q ) => { const o = T.at( q.s + q.len / 2 ); return { x: o.x, z: o.z, R: MAW, q, down: o.f[ 1 ] < 0 }; } );

/** the same, a bit at a time: a generator, that yields wherever it can wait a while (ready.js) */
export function* growWorld( scene, T, theme ) {

	if ( theme.land === 'sky' ) return createClouds( scene, T, theme, landOf( T ) ); if ( theme.land === 'casino' ) return yield* growCity( scene, T, theme, landOf( T ) ); if ( theme.land === 'space' ) return yield* growSpace( scene, T, theme, landOf( T ) );

	const root = new THREE.Group(), land = landOf( T ), { heightAt, clear, lake, box, n, water } = land; scene.add( root ); yield;
	// ---- the ground: even cells about the track, wider and wider beyond
	const axis = ( a, b ) => { const v = []; for ( let x = a - OUT; x <= b + OUT; x += CELL ) v.push( x ); let s = CELL; while ( v.at( - 1 ) < b + FAR ) { s *= 1.22; v.push( v.at( - 1 ) + s ); v.unshift( v[ 0 ] - s ); } return v; };
	const X = axis( box.x0, box.x1 ), Z = axis( box.z0, box.z1 ), pos = new Float32Array( X.length * Z.length * 3 ), col = new Float32Array( pos.length ), idx = [];
	for ( const [ i, x ] of X.entries() ) { if ( i % 4 === 3 ) yield; Z.forEach( ( z, j ) => { const k = ( i * Z.length + j ) * 3; pos[ k ] = x; pos[ k + 1 ] = heightAt( x, z ); pos[ k + 2 ] = z; if ( i && j ) { const a = k / 3; idx.push( a - Z.length - 1, a - Z.length, a - 1, a - 1, a - Z.length, a ); } } ); }
	yield;
	// (no ground, nor anything on it, where a shaft goes down)
	if ( T.def.shaft?.length ) { const maws = mawsOf( T ); let n1 = 0; for ( let t = 0; t < idx.length; t += 3 ) { let cx = 0, cz = 0; for ( let c = 0; c < 3; c ++ ) { cx += pos[ idx[ t + c ] * 3 ] / 3; cz += pos[ idx[ t + c ] * 3 + 2 ] / 3; } if ( maws.some( ( q ) => Math.hypot( q.x - cx, q.z - cz ) < q.R ) ) continue; for ( let c = 0; c < 3; c ++ ) idx[ n1 ++ ] = idx[ t + c ]; } idx.length = n1; }
	const geo = new THREE.BufferGeometry(); geo.setAttribute( 'position', new THREE.BufferAttribute( pos, 3 ) ); geo.setIndex( idx ); geo.computeVertexNormals(); yield;
	const nr = geo.attributes.normal, cc = new THREE.Color(), ground = new THREE.Color( theme.ground ), rock = new THREE.Color( theme.rock ), sand = new THREE.Color( theme.shore ?? 0xf2d98a ), sea3 = ( theme.sea ?? [ 0x58dcd2, 0x22b4dc, 0x1787cf ] ).map( ( c ) => color( c ) ), cap = new THREE.Color( theme.cap );
	for ( let i = 0; i < nr.count; i ++ ) { if ( i % 8000 === 7999 ) yield; const y = pos[ i * 3 + 1 ], x = pos[ i * 3 ], z = pos[ i * 3 + 2 ], steep = ease( 0.84, 0.66, nr.getY( i ) ); cc.copy( ground ).lerp( rock, steep ).lerp( cap, ease( theme.capAt - 10, theme.capAt + 14, y + 14 * n( x * 0.03, 9, z * 0.03 ) ) * ( 1 - steep * 0.7 ) ); if ( water !== undefined ) cc.lerp( sand, ease( water + 3.4, water + 2.2, y + 0.5 * n( x * 0.08, 3, z * 0.08 ) ) ); if ( lake( x, z ) < 1.6 ) cc.lerp( sand, ease( WATER + 1.4, WATER + 0.7, y ) ); cc.toArray( col, i * 3 ); }
	geo.setAttribute( 'color', new THREE.BufferAttribute( col, 3 ) );
	// (in pieces, all of the same points: what's out of view isn't drawn)
	const pieces = ( g, I, mat ) => { const P = g.attributes.position.array, W = Math.ceil( X.length / PIECES ), D = Math.ceil( Z.length / PIECES ), parts = new Map(); for ( let t = 0; t < I.length; t += 3 ) { const k = Math.floor( Math.floor( I[ t ] / Z.length ) / W ) * PIECES + Math.floor( I[ t ] % Z.length / D ); if ( ! parts.has( k ) ) parts.set( k, [] ); parts.get( k ).push( I[ t ], I[ t + 1 ], I[ t + 2 ] ); }
		for ( const l of parts.values() ) { const q = new THREE.BufferGeometry(), b = new THREE.Box3(), v = new THREE.Vector3(); for ( const [ n, a ] of Object.entries( g.attributes ) ) q.setAttribute( n, a ); q.setIndex( l ); for ( const i of l ) b.expandByPoint( v.fromArray( P, i * 3 ) ); q.boundingBox = b; q.boundingSphere = b.getBoundingSphere( new THREE.Sphere() ); const m = new THREE.Mesh( q, mat ); m.receiveShadow = true; root.add( m ); } };
	const earthy = toon( { rim: 0.1 } ); earthy.colorNode = mottled( attribute( 'color', 'vec3' ) ); if ( theme.strata ) earthy.colorNode = mix( earthy.colorNode, strata( positionWorld ), smoothstep( 0.9, 0.8, normalGeometry.y ).mul( smoothstep( 4, 7, positionWorld.y ) ) ); if ( theme.lume ) { geo.setAttribute( 'glow', new THREE.BufferAttribute( new Float32Array( nr.count * 3 ), 3 ) ); earthy.emissiveNode = earthy.emissiveNode.add( attribute( 'glow', 'vec3' ).mul( attribute( 'color', 'vec3' ).mul( 1.6 ).add( 0.12 ) ) ); }
	if ( theme.cracks ) { const p = positionWorld.xz, far = smoothstep( 260, 90, positionWorld.sub( cameraPosition ).length() ), w = mx_noise_float( vec3( p.mul( 0.07 ), 3 ) ).add( mx_noise_float( vec3( p.mul( 0.21 ), 8 ) ).mul( 0.3 ) ).abs(); earthy.emissiveNode = earthy.emissiveNode.add( mix( vec3( 1, 0.16, 0.01 ), vec3( 1, 0.62, 0.12 ), smoothstep( 0.022, 0.006, w ) ).mul( smoothstep( 0.034, 0.018, w ) ).mul( smoothstep( - 0.1, 0.25, mx_noise_float( vec3( p.mul( 0.018 ), 5 ) ) ) ).mul( far ).mul( sin( U.time.mul( 1.3 ).add( p.x.mul( 0.05 ) ) ).mul( 0.15 ).add( 0.85 ) ) ); }
	yield; pieces( geo, land.hill ? idx.filter( ( _, i ) => { const t = i - i % 3, a = idx[ t ] * 3, b = idx[ t + 1 ] * 3, c = idx[ t + 2 ] * 3; return ! ( Math.max( pos[ a + 1 ], pos[ b + 1 ], pos[ c + 1 ] ) - Math.min( pos[ a + 1 ], pos[ b + 1 ], pos[ c + 1 ] ) > 7 && land.hill.door( ( pos[ a ] + pos[ b ] + pos[ c ] ) / 3, ( pos[ a + 2 ] + pos[ b + 2 ] + pos[ c + 2 ] ) / 3 ) ); } ) : idx, earthy ); yield; // (no cliff across a way into the mountain)
	// ---- the lake
	if ( T.def.lake ) { const o = T.at( T.def.lake.s ), wave = mx_noise_float( vec3( positionWorld.xz.mul( 0.12 ), U.time.mul( 0.45 ) ) ).add( mx_noise_float( vec3( positionWorld.xz.mul( 0.4 ), U.time.mul( 0.8 ) ) ).mul( 0.4 ) ), wet = new THREE.Mesh( new THREE.PlaneGeometry( 140, 140 ).rotateX( - Math.PI / 2 ), toon( { rim: 0, colorNode: mix( mix( color( 0x1687c9 ), color( 0x35b6e6 ), smoothstep( - 0.1, - 0.04, wave ) ), color( 0xe2f8ff ), smoothstep( 0.4, 0.44, wave ) ) } ) ); wet.position.set( o.x, WATER, o.z ); root.add( wet ); }

	// ---- the sea: over the same squares as the ground, so each knows how deep it is there: pale by the shore, a line of foam at it
	if ( water !== undefined ) {

		const g = new THREE.BufferGeometry(), p = pos.slice(), deep = new Float32Array( nr.count ), I = []; for ( let i = 0; i < nr.count; i ++ ) { deep[ i ] = water - pos[ i * 3 + 1 ]; p[ i * 3 + 1 ] = water; } for ( let t = 0; t < idx.length; t += 3 ) if ( Math.max( deep[ idx[ t ] ], deep[ idx[ t + 1 ] ], deep[ idx[ t + 2 ] ] ) > - 0.3 ) I.push( idx[ t ], idx[ t + 1 ], idx[ t + 2 ] );
		g.setAttribute( 'position', new THREE.BufferAttribute( p, 3 ) ); g.setAttribute( 'normal', new THREE.BufferAttribute( new Float32Array( p.length ).map( ( _, i ) => + ( i % 3 === 1 ) ), 3 ) ); g.setAttribute( 'deep', new THREE.BufferAttribute( deep, 1 ) ); g.setIndex( I );
		const d = attribute( 'deep', 'float' ), P = positionWorld.xz, wave = mx_noise_float( vec3( P.mul( 0.09 ), U.time.mul( 0.4 ) ) ).add( mx_noise_float( vec3( P.mul( vec2( 0.34, 0.26 ) ), U.time.mul( 0.7 ) ) ).mul( 0.45 ) ), lap = wave.mul( 0.35 ).add( sin( U.time.mul( 1.1 ).add( mx_noise_float( vec3( P.mul( 0.05 ), 4 ) ).mul( 5 ) ) ).mul( 0.16 ) );
		const blue = mix( mix( sea3[ 0 ], sea3[ 1 ], smoothstep( 1.1, 1.3, d.add( wave.mul( 0.6 ) ) ) ), sea3[ 2 ], smoothstep( 3.6, 4, d.add( wave ) ) ), lit = mix( blue, blue.mul( 1.18 ).add( 0.03 ), smoothstep( 0.06, 0.1, wave ) );
		const surface = theme.lava ? molten( P, smoothstep( 1, 0.3, d ) ) : toon( { rim: 0, colorNode: mix( mix( lit, color( 0xe9fbff ), smoothstep( 0.46, 0.5, wave ) ), color( 0xffffff ), smoothstep( 0.55, 0.45, d.add( lap ) ) ) } ); const pool = funnelOf( T ); if ( pool ) { surface.opacityNode = step( pool.R, P.sub( vec2( pool.x, pool.z ) ).length() ); surface.alphaTest = 0.5; } // (and none where the whirlpool is)
		pieces( g, I, surface ); yield;

	}

	// ---- what stands about: in squares, one mesh a kind in each, so only what's in view is drawn
	const own = attribute( 'own', 'float' ), treeMat = toon( { rim: 0.25, colorNode: mix( attribute( 'color', 'vec3' ), attribute( 'tint', 'vec3' ), own ) } ), r = mulberry32( T.def.seed ?? 21 ), SQ = 110, squares = new Map();
	if ( theme.lume ) treeMat.emissiveNode = treeMat.emissiveNode.add( attribute( 'tint', 'vec3' ).mul( own ).mul( 0.55 ) ).add( max( attribute( 'color', 'vec3' ).sub( 1 ), 0 ).mul( 0.5 ) );
	const before = root.children.length, sights = createSights( root, T, land ); yield;
	const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s3 = new THREE.Vector3(), standing = land.spots.map( ( q ) => [ q.x, q.z, q.r ] );
	const put = ( kind, x, z, k, tint, wide ) => { if ( kind === 'trunk' && land.spots.some( ( o ) => o.kind === 'great' && Math.hypot( o.x - x, o.z - z ) < 95 ) ) return false; /* (it would come out of the cap) */ if ( clear( x, z ) < 1.2 + wide * k || Math.hypot( x - T.S[ 0 ].p[ 0 ], z - T.S[ 0 ].p[ 2 ] ) < 17 || lake( x, z ) < 1.35 || ( water !== undefined && heightAt( x, z ) < water + SHORE ) || ( theme.strata && ( land.bank( x, z ) < 11 || Math.abs( heightAt( x + 1.5, z ) - heightAt( x - 1.5, z ) ) + Math.abs( heightAt( x, z + 1.5 ) - heightAt( x, z - 1.5 ) ) > 2.6 ) ) ) return false; for ( const o of standing ) { const X = o[ 0 ] - x, Z = o[ 1 ] - z, R = o[ 2 ] + wide * k; if ( X * X + Z * Z < R * R ) return false; } standing.push( [ x, z, wide * k ] ); const at = `${ Math.floor( x / SQ ) },${ Math.floor( z / SQ ) },${ kind }`; if ( ! squares.has( at ) ) squares.set( at, { kind, list: [] } ); squares.get( at ).list.push( { x, y: heightAt( x, z ) - 0.35 * k, z, k, a: r() * 6.283, tint } ); return true; };
	const many = Math.round( theme.many * Math.min( 2.6, T.L / 1300 ) ), pick = ( a ) => a[ Math.floor( r() * a.length ) ], tintOf = ( k ) => pick( theme.tints[ k ] ?? theme.leaves );
	for ( let i = 0, c = 0; i < ( water === undefined ? 24000 : 34000 ) && c < many; i ++ ) { // (near the road, mostly)
		if ( i % 120 === 119 ) yield;
		const near = r() < 0.7; let x, z; if ( near ) { const p = T.S[ Math.floor( r() * T.N ) ]; if ( T.def.clouds && p.p[ 1 ] > 90 ) continue; /* (that's over the clouds: palace-view.js) */ const u = ( r() < 0.5 ? - 1 : 1 ) * ( p.wall + 1.8 + 34 * r() ** 1.6 ); x = p.p[ 0 ] + p.r[ 0 ] * u; z = p.p[ 2 ] + p.r[ 2 ] * u; } else { x = box.x0 - 110 + r() * ( box.x1 - box.x0 + 220 ); z = box.z0 - 110 + r() * ( box.z1 - box.z0 + 220 ); }
		const kind = pick( theme.trees ), [ wide, a, b ] = theme.sizes[ kind ]; if ( put( kind, x, z, a + ( b - a ) * r() ** 2, tintOf( kind ), wide ) ) c ++;

	}
	// (what glows lights the ground about it)
	if ( theme.lume ) {

		const g = geo.attributes.glow.array, near = ( A, v ) => { let i = 0; while ( i < A.length - 1 && A[ i ] < v ) i ++; return i; };
		for ( const { kind, list } of [ ...squares.values(), { kind: 'smoker', list: land.spots.filter( ( o ) => o.kind === 'smoker' ) } ] ) { const l = kind === 'smoker' ? [ 16, 0.9, 0xff6ad0 ] : theme.shines?.[ kind ]; if ( ! l ) continue; for ( const o of list ) { const R = l[ 0 ] * o.k; cc.set( l[ 2 ] ?? o.tint ); for ( let i = near( X, o.x - R ); i < X.length && X[ i ] < o.x + R; i ++ ) for ( let j = near( Z, o.z - R ); j < Z.length && Z[ j ] < o.z + R; j ++ ) { const f = l[ 1 ] * Math.max( 0, 1 - Math.hypot( X[ i ] - o.x, Z[ j ] - o.z ) / R ) ** 1.5, k = ( i * Z.length + j ) * 3; g[ k ] += cc.r * f; g[ k + 1 ] += cc.g * f; g[ k + 2 ] += cc.b * f; } } }

	}
	let k3 = 0; for ( const { kind, list } of squares.values() ) {

		if ( ++ k3 % 12 === 0 ) yield;
		const g = shared( geos[ kind ] ??= mergeGeometries( KINDS[ kind ]() ) ), t = new Float32Array( list.length * 3 ), m = new THREE.InstancedMesh( g, treeMat, list.length );
		list.forEach( ( o, i ) => { m.setMatrixAt( i, m4.compose( v.set( o.x, o.y, o.z ), q.setFromEuler( e.set( 0, o.a, 0 ) ), s3.setScalar( o.k ) ) ); cc.set( o.tint ).toArray( t, i * 3 ); } );
		g.setAttribute( 'tint', new THREE.InstancedBufferAttribute( t, 3 ) ); m.castShadow = true; m.receiveShadow = true; m.computeBoundingSphere(); root.add( m );

	}

	// ---- grass by the road, in pieces along it: shown when near
	const PATCH = 3, blades = ( () => { const k = mulberry32( 5 ), P = [], Nn = [], I = []; for ( let b = 0; b < 48; b ++ ) { const x = ( k() - 0.5 ) * PATCH, z = ( k() - 0.5 ) * PATCH, h = 0.6 + k() * 0.4, a = k() * 6.283, l = k() * 6.283, ux = Math.sin( a ) * 0.08, uz = Math.cos( a ) * 0.08, o = P.length / 3; P.push( x + ux, 0, z + uz, x - ux, 0, z - uz, x + Math.sin( l ) * 0.16, h, z + Math.cos( l ) * 0.16 ); for ( let c = 0; c < 3; c ++ ) Nn.push( x, 1, z ); I.push( o, o + 1, o + 2 ); } const g = new THREE.BufferGeometry(); g.setAttribute( 'position', new THREE.Float32BufferAttribute( P, 3 ) ); g.setAttribute( 'normal', new THREE.Float32BufferAttribute( Nn, 3 ) ); g.setIndex( I ); return g; } )();
	const fy = positionGeometry.y.clamp( 0, 1 ), rootXZ = positionWorld.xz.sub( positionGeometry.xz.sub( normalGeometry.xz ) ), gm = toon( { colorNode: mottled( U.grass, rootXZ ).mul( mix( float( 0.72 ), float( 1.2 ), pow( fy, 1.3 ) ) ), rim: 0.1, side: THREE.DoubleSide } ), lean = vec2( 0.93, 0.37 ).mul( sway( positionLocal.xz ) ).mul( fy.mul( fy ) );
	gm.normalNode = cameraViewMatrix.mul( vec4( 0, 1, 0, 0 ) ).xyz; gm.positionNode = positionLocal.add( vec3( lean.x, dot( lean, lean ).mul( - 0.3 ), lean.y ) ); gm.mrtNode = mrt( { normal: vec4( normalView, 1 ) } );
	const tufts = [], LONG = 40;
	for ( let a = 0; a < T.N; a += LONG ) {

		if ( a % ( LONG * 4 ) === 0 ) yield;
		const spots = []; for ( let i = a; i < Math.min( T.N, a + LONG ); i += 3 ) if ( ! T.S[ i ].off && ! T.S[ i ].flow && ! ( T.def.clouds && T.S[ i ].p[ 1 ] > 90 ) ) for ( const d of [ - 1, 1 ] ) for ( let k = 0; k < 4; k ++ ) { const p = T.S[ i ], u = d * ( p.wall + 2.4 + k * 2.8 + r() ), x = p.p[ 0 ] + p.r[ 0 ] * u, z = p.p[ 2 ] + p.r[ 2 ] * u; if ( clear( x, z ) > 2 && lake( x, z ) > 1.35 && ( water === undefined || heightAt( x, z ) > water + 2.4 ) ) spots.push( [ x, z ] ); }
		if ( ! spots.length ) continue;
		const m = new THREE.InstancedMesh( blades, gm, spots.length ); spots.forEach( ( [ x, z ], i ) => { const y = heightAt( x, z ), h = 0.9; v.set( ( heightAt( x - h, z ) - heightAt( x + h, z ) ) / ( 2 * h ), 1, ( heightAt( x, z - h ) - heightAt( x, z + h ) ) / ( 2 * h ) ).normalize(); m.setMatrixAt( i, m4.compose( new THREE.Vector3( x, y - 0.06, z ), q.setFromUnitVectors( THREE.Object3D.DEFAULT_UP, v ), s3.set( 1, 0.55 + 0.45 * r(), 1 ) ) ); } );
		m.computeBoundingSphere(); m.receiveShadow = true; m.visible = false; root.add( m ); tufts.push( m );

	}
	void max; let shown = true;
	return { root, land, standing, stood: [ ...squares.values() ], /** all that stands on the land, or none of it: from deep under the sea it can't be seen */ show( v ) { if ( v === shown ) return; shown = v; for ( let i = before; i < root.children.length; i ++ ) root.children[ i ].visible = v && ! tufts.includes( root.children[ i ] ); }, update( p ) { if ( ! shown ) return; sights?.update( p ); for ( const m of tufts ) m.visible = m.boundingSphere.center.distanceTo( p ) < 120; } };

}
