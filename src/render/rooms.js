// Indoors: walls, ceilings and roofs run along the road wherever a track says it's in a room ( room: { look, high, level? } in tracks.js ), so a
// house is as long and as bent as the road through it. What stands in the rooms, and what haunts them: haunted-view.js
//   createRooms( T )  → { list, at( s ) (the room there, or null), wall( s, side ) (m from the road's middle to that wall; side: + 1 right), top( s ) (m over the road), tower: { x, z, R, y } or null }     no graphics
//   yield* growRooms( root, T, rooms, land )     the walls themselves
import * as THREE from 'three/webgpu';
import { abs, attribute, color, exp, float, floor, fract, fwidth, max, mix, mx_noise_float, normalWorld, positionWorld, sin, smoothstep, step, uv, vec2, vec3 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { U, toon } from './shade.js';

const OUT = 2.4, SKIN = 1.2, { max: most, min: least, abs: size, hypot, ceil } = Math;
export const ROLL = 13, HALF = 16.2; // m: from the middle of the hall that turns over to the road; to its walls
/** out of doors, but built: the roofs, the tower's side */
const OPEN = new Set( [ 'roof', 'tower' ] );
/** rooms that are all one: no wall between them */
const GREAT = new Set( [ 'nave', 'court', 'throne' ] );
export function createRooms( T ) {

	const list = ( T.def.room ?? [] ).map( ( q ) => ( { ...q, end: q.s + q.len, y0: T.at( q.s + 0.5 ).y } ) ); let was = null; const at = ( s ) => { s = T.wrap( s ); if ( was && s >= was.s && s < was.end ) return was; return was = list.find( ( q ) => s >= q.s && s < q.end ) ?? null; };
	// (a way through the wall: the room goes out as far as that does, to where its tunnel begins)
	const ways = T.shorts.filter( ( q ) => q.look === 'book' ).map( ( q ) => { let a = q.from, b = q.to; while ( q.open( a ) ) a += 0.5; while ( q.open( b ) ) b -= 0.5; return { q, a, b }; } );
	const wall = ( s, side ) => {

		s = T.wrap( s ); const o = at( s ), base = T.wall( s ) + ( side < 0 && o?.left || OUT );
		for ( const { q, a, b } of ways ) if ( side === q.side && s > q.s && s < q.s + q.len ) { const u = size( q.u( s ) ); return s <= a || s >= b ? most( base, u + q.w + 1.5 ) : least( base, most( T.wall( s ) + 0.5, u - q.w - 1.6 ) ); }
		return base;

	}, top = ( s ) => { const o = at( s ); return o ? ( o.high ?? 0 ) - ( o.level ? T.at( s ).y - o.y0 : 0 ) : 0; };
	const spin = list.find( ( q ) => q.look === 'tower' ); let tower = null; if ( spin ) { let x = 0, z = 0, n = 0, R = 1e9; for ( let s = spin.s; s < spin.end; s += 2 ) { const p = T.at( s ); x += p.x; z += p.z; n ++; } x /= n; z /= n; for ( let s = spin.s + 20; s < spin.end - 20; s += 4 ) { const p = T.at( s ); R = least( R, hypot( p.x - x, p.z - z ) - p.wall ); } tower = { x, z, R: R - 1.6, y: spin.y0 }; }
	return { list, at, wall, top, ways, tower };

}

// ---- what they're papered with: x along, y up from the floor, m
const line = ( x, w ) => step( abs( x ), w ), cell = ( x, n ) => fract( x.div( n ) ).sub( 0.5 ).mul( n ), hash = ( p ) => fract( sin( p.x.mul( 12.9898 ).add( p.y.mul( 78.233 ) ) ).mul( 43758.5453 ) );
/** a window with a pointed top: is it in there? */
const gothic = ( x, y, w, h ) => { const spring = float( h - 1.73 * w ), round = vec2( abs( x ).add( w ), y.sub( spring ) ).length(); return step( abs( x ), w ).mul( step( 0, y ) ).mul( mix( float( 1 ), step( round, 2 * w ), step( spring, y ) ) ); };
const x = uv().x, y = uv().y, fine = smoothstep( 0.5, 0.12, fwidth( y ).max( fwidth( x ) ) );
/** by a candle: every 14 m, half way between the windows */
const candle = ( up = 5 ) => { const d = cell( x.add( 7 ), 14 ); return exp( d.mul( d ).add( y.sub( up ).mul( y.sub( up ) ) ).div( - 16 ) ); };
const wood = ( a, b ) => mix( color( a ), color( b ), step( 0.5, fract( x.div( 2.4 ).floor().mul( 0.37 ) ) ) );
const panels = () => { const p = abs( cell( x, 2.4 ) ), q = abs( y.sub( 1.55 ) ), rim = step( 0.95, p ).max( step( 1.2, q ) ); return mix( wood( 0x4a281c, 0x54301f ), color( 0x2a1510 ), rim.sub( step( 1.1, p ).max( step( 1.4, q ) ) ).max( 0 ).mul( fine ) ); };
const paper = ( a, b, gold = 0xc99a45 ) => { const d = abs( cell( x, 2 ) ).div( 1 ).add( abs( cell( y, 3 ) ).div( 1.5 ) ), leaf = step( d, 0.55 ).sub( step( d, 0.28 ) ); return mix( mix( color( a ), color( b ), leaf.mul( fine ) ), color( gold ), step( d, 0.1 ).mul( fine ).mul( 0.6 ) ); };
/** { colour, light: what it gives of its own } */
const papered = ( a, b, windows = true, torn = false ) => {

	const w = cell( x, 14 ), pane = windows ? gothic( w, y.sub( 5.2 ), 1.6, 8 ) : float( 0 ), lead = line( w, 0.09 ).max( line( cell( y, 1.7 ), 0.07 ) ), frame = windows ? gothic( w, y.sub( 4.8 ), 2, 8.9 ).sub( pane ) : float( 0 ), drape = windows ? rectangle( abs( w ), 2, 3.2 ).mul( rectangle( y, 3.4, 14.2 ) ) : float( 0 ), fold = step( 0.5, fract( w.mul( 2.6 ) ) );
	const old = torn ? mix( paper( a, b ), color( 0x3a3430 ), smoothstep( 0.12, 0.16, mx_noise_float( vec3( x.mul( 0.22 ), y.mul( 0.3 ), 3 ) ) ) ) : paper( a, b ), up = mix( old, mix( color( 0x5a0d1c ), color( 0x7a1428 ), fold ), drape ), dado = line( y.sub( 3.15 ), 0.16 ), body = mix( mix( up, panels(), step( y, 3.1 ) ), color( 0xb98a3a ), dado );
	const night = mix( color( 0x4b63c8 ), color( 0x9fb4ff ), smoothstep( 4, 13, y ) ), c = mix( mix( body, color( 0x2c1a16 ), frame ), mix( night, color( 0x15101c ), lead ), pane );
	return { c, light: c.mul( candle().mul( vec3( 1.5, 0.95, 0.45 ) ).add( 0.2 ) ).add( night.mul( pane ).mul( lead.oneMinus() ).mul( 0.7 ) ) };

};
const rectangle = ( v, a, b ) => step( a, v ).mul( step( v, b ) );
const books = () => {

	const row = floor( y.div( 2.1 ) ), h = fract( y.div( 2.1 ) ).mul( 2.1 ), n = floor( x.div( 0.42 ).add( row.mul( 3.7 ) ) ), f = fract( x.div( 0.42 ).add( row.mul( 3.7 ) ) ), r = hash( vec2( n, row ) ), tall = r.mul( 0.7 ).add( 1.05 ), kind = fract( r.mul( 7.13 ) );
	const spine = mix( mix( color( 0x6e1a22 ), color( 0x1f4a3c ), step( 0.3, kind ) ), mix( color( 0x28406e ), color( 0x8a5a22 ), step( 0.8, kind ) ), step( 0.55, kind ) ), on = step( 0.18, h ).mul( step( h, tall.add( 0.18 ) ) ).mul( step( 0.06, f ) ).mul( step( 0.05, fract( r.mul( 31 ) ) ) ), band = rectangle( h, 0.5, 0.62 ).add( rectangle( h, 1, 1.08 ) ), book = mix( spine, color( 0xd9b45a ), band.mul( 0.8 ) );
	const shelf = step( h, 0.18 ), upright = line( cell( x, 4.2 ), 0.2 ), far = color( 0x4a2c24 ), close = mix( mix( color( 0x120a0c ), book, on ), color( 0x5a341f ), shelf.max( upright ) ), c = mix( mix( far, close, fine.mul( 0.85 ).add( 0.15 ) ), color( 0x4a281c ), step( y, 0.5 ) );
	return { c, light: c.mul( candle( 6 ).mul( vec3( 1.7, 1.05, 0.5 ) ).add( 0.26 ) ) };

};
const blocks = ( a, b, seam ) => { const row = floor( y.div( 1.5 ) ), p = vec2( x.div( 3 ).add( row.mul( 0.5 ) ), y.div( 1.5 ) ), f = fract( p ), n = hash( floor( p ) ); return mix( mix( color( a ), color( b ), n ), color( seam ), step( f.x, 0.035 ).max( step( f.y, 0.07 ) ).mul( fine ) ); };
/** the chapel ( y from its floor up ), and the crypt under that */
const chapel = () => {

	const w = cell( x, 12 ), pane = gothic( w, y.sub( 2.5 ), 2, 13 ), id = floor( x.div( 12 ) ), bits = vec2( w.div( 0.8 ).add( 20 ), y.div( 1.1 ) ), r = hash( floor( bits ).add( id.mul( 7 ) ) ), glass = mix( mix( vec3( 0.75, 0.06, 0.12 ), vec3( 0.1, 0.25, 0.85 ), step( 0.4, r ) ), mix( vec3( 0.95, 0.6, 0.12 ), vec3( 0.42, 0.12, 0.7 ), step( 0.85, r ) ), step( 0.68, r ) ), lead = step( fract( bits.x ), 0.1 ).max( step( fract( bits.y ), 0.08 ) ).max( gothic( w, y.sub( 2.5 ), 2, 13 ).sub( gothic( w, y.sub( 2.8 ), 1.75, 12.3 ) ) );
	const under = y.add( 16 ), nook = gothic( cell( x.add( 6 ), 12 ), under.sub( 1.2 ), 1.5, 5.4 ), stone = mix( blocks( 0x5a5470, 0x6a6480, 0x322c46 ), blocks( 0x3f4450, 0x4d5360, 0x1f222c ), step( y, - 1 ) ), c = mix( mix( stone, mix( glass, color( 0x120d1a ), lead ), pane ), mix( color( 0x0b080f ), color( 0x2a1c22 ), smoothstep( 2.5, 0, under.sub( 1.2 ) ) ), nook ), d = cell( x.add( 6 ), 12 ), torch = exp( d.mul( d ).add( under.sub( 5.5 ).mul( under.sub( 5.5 ) ) ).div( - 22 ) );
	return { c, light: c.mul( torch.mul( vec3( 0.7, 1.35, 0.95 ) ).add( 0.2 ) ).add( glass.mul( pane ).mul( lead.oneMinus() ).mul( 0.75 ) ) };

};
/** walls of bones: rows of skulls, long bones between */
const bones = () => {

	const row = floor( y.div( 1.5 ) ), h = fract( y.div( 1.5 ) ).mul( 1.5 ), px = cell( x.add( row.mul( 0.55 ) ), 1.1 ), head = step( vec2( px, h.sub( 0.52 ).mul( 0.92 ) ).length(), 0.44 ), eyes = step( vec2( abs( px ).sub( 0.17 ), h.sub( 0.5 ) ).length(), 0.115 ).max( step( vec2( px.mul( 1.6 ), h.sub( 0.27 ) ).length(), 0.07 ) ), long = step( 1.05, h ).mul( step( 0.25, fract( x.mul( 3.1 ).add( row.mul( 0.4 ) ) ) ) ), bone = mix( color( 0xcfc3a0 ), color( 0xa89a78 ), hash( vec2( floor( x.add( row.mul( 0.55 ) ).div( 1.1 ) ), row ) ) );
	const close = mix( color( 0x17121a ), bone, head.max( long.mul( 0.75 ) ).mul( eyes.oneMinus() ) ), c = mix( mix( color( 0x6a6250 ), close, fine ), blocks( 0x3f4450, 0x4d5360, 0x1f222c ), step( 9, y ) );
	return { c, light: c.mul( candle( 5 ).mul( vec3( 0.75, 1.4, 1 ) ).add( 0.16 ) ) };

};
/** where they sleep: black stone, red hangings, gold, tall windows with a red night behind them */
const court = ( bright = 1 ) => {

	const w = cell( x, 16 ), pane = gothic( w, y.sub( 7 ), 2.6, 17 ), lead = line( cell( w, 1.3 ), 0.09 ).max( line( cell( y, 2.6 ), 0.09 ) ), frame = gothic( w, y.sub( 6.4 ), 3.2, 18.4 ).sub( pane ), d = cell( x.add( 8 ), 16 ), cloth = step( abs( d ), 1.9 ).mul( rectangle( y, 4.6, 20 ) ).mul( step( abs( d ).mul( 0.75 ), y.sub( 4.4 ) ) ), badge = step( abs( d ).add( abs( y.sub( 14 ) ).mul( 0.6 ) ), 1 ), hem = cloth.mul( step( 1.65, abs( d ) ) );
	const vein = smoothstep( 0.05, 0.02, abs( mx_noise_float( vec3( x.mul( 0.16 ), y.mul( 0.2 ), 5 ) ) ) ), rock = mix( blocks( 0x2a2030, 0x33283a, 0x120c16 ), color( 0x8a1626 ), vein.mul( 0.5 ) ), night = mix( color( 0xd0142c ), color( 0xff6a3a ), smoothstep( 22, 7, y ) );
	const c = mix( mix( mix( mix( rock, mix( color( 0x7c0c1e ), color( 0x96142a ), step( 0.5, fract( d.mul( 1.4 ) ) ) ), cloth ), color( 0xd9a441 ), badge.mul( cloth ).max( hem ).max( line( y.sub( 4 ), 0.2 ) ) ), color( 0x100a12 ), frame ), mix( night, color( 0x100a12 ), lead ), pane ), glow = exp( w.mul( w ).add( y.sub( 1 ).mul( y.sub( 1 ) ) ).div( - 40 ) );
	return { c, light: c.mul( glow.mul( vec3( 1.2, 0.35, 0.3 ) ).add( 0.24 * bright ) ).add( night.mul( pane ).mul( lead.oneMinus() ).mul( 0.7 ) ).add( vec3( 0.12, 0.006, 0.012 ).mul( smoothstep( 6, 0, y ) ) ) };

};
const LOOKS = {
	hall: () => papered( 0x5c1426, 0x73192f ), stair: () => papered( 0x5c1426, 0x73192f ), gallery: () => papered( 0x16392f, 0x1e4a3c, false ), library: books, boards: () => papered( 0x2c3550, 0x394466, true, true ), ball: () => papered( 0x3c1f5e, 0x4d2a75 ), roll: () => papered( 0x2a2358, 0x382f70 ),
	nave: chapel, tomb: bones, court, throne: () => court( 1.3 )
};
const VAULT = new Set( [ 'nave', 'court', 'throne', 'tomb' ] );

/** strips along the road: each from ( u, h ) to ( u, h ) at every step of it, v: what's up to them ( uv: how far along, v ) */
export function sweep( T, a, b, strips, step = 3 ) {

	const n = most( 1, ceil( ( b - a ) / step ) ), P = [], V = [], I = [];
	for ( const f of strips ) for ( let i = 0; i <= n; i ++ ) { const s = a + ( b - a ) * i / n, l = f( least( b - 1e-3, most( a + 1e-3, s ) ) ), k = P.length / 3; for ( const [ u, h, v ] of l ) { P.push( ...T.place( s, u, h ) ); V.push( s, v ?? h ); } if ( i ) I.push( k - 2, k - 1, k, k, k - 1, k + 1 ); }
	return shaped( P, V, I );

}
const shaped = ( P, V, I ) => { const g = new THREE.BufferGeometry(); g.setAttribute( 'position', new THREE.Float32BufferAttribute( P, 3 ) ); g.setAttribute( 'uv', new THREE.Float32BufferAttribute( V, 2 ) ); g.setIndex( I ); g.computeVertexNormals(); return g; };

export function* growRooms( root, T, rooms, land ) {

	const mats = new Map(), glow = ( { c, light }, more = {} ) => { const m = toon( { rim: 0, side: THREE.DoubleSide, colorNode: c, ...more } ); m.emissiveNode = m.emissiveNode.add( light ); return m; }, walls = ( look ) => { if ( ! mats.has( look ) ) mats.set( look, glow( LOOKS[ look ]() ) ); return mats.get( look ); };
	const add = ( g, m, cast = false ) => { const o = new THREE.Mesh( g, m ); o.castShadow = cast; o.receiveShadow = true; root.add( o ); return o; };
	// ---- ceilings: coffers of dark wood; vaults of stone, their ribs; the floor by the walls
	const beam = line( cell( x, 7 ), 0.5 ).max( line( cell( y, 5 ), 0.35 ) ), coffer = mix( color( 0x3a2420 ), color( 0x20120f ), beam ), rib = line( cell( x, 12 ), 0.6 ), stone = mix( color( 0x3c3650 ), color( 0x575070 ), rib ), dark = mix( color( 0x1e1622 ), color( 0x4a1a26 ), rib );
	const lids = { wood: glow( { c: coffer, light: coffer.mul( 0.2 ) } ), stone: glow( { c: stone, light: stone.mul( 0.2 ) } ), dark: glow( { c: dark, light: dark.mul( 0.34 ) } ) }, lid = ( look ) => ( look === 'court' || look === 'throne' ? lids.dark : VAULT.has( look ) ? lids.stone : lids.wood );
	const planks = mix( color( 0x3a211a ), color( 0x452a20 ), step( 0.5, fract( floor( y.mul( 1.6 ) ).mul( 0.37 ) ) ) ), slabs = mix( color( 0x3f3c4c ), color( 0x4a4658 ), step( 0.5, fract( floor( x.div( 2 ) ).add( floor( y.div( 2 ) ) ).mul( 0.5 ) ) ) ), floors = { wood: glow( { c: planks, light: planks.mul( 0.28 ) } ), stone: glow( { c: slabs, light: slabs.mul( 0.2 ) } ) };
	// ---- outside: old stone, windows with a light in some of them; slates
	const facade = ( () => { const w = cell( x, 7 ), h = cell( y, 9 ), id = vec2( floor( x.div( 7 ) ), floor( y.div( 9 ) ) ), pane = gothic( w, h.add( 2.4 ), 0.95, 4.4 ), rim = gothic( w, h.add( 2.8 ), 1.35, 5.4 ).sub( pane ), on = step( 0.62, hash( id ) ), lead = line( w, 0.07 ).max( line( cell( h, 1.1 ), 0.06 ) ), stone = blocks( 0x4c4468, 0x585076, 0x2f284a ), warm = color( 0xffb03a ), c = mix( mix( stone, color( 0x2a2340 ), rim ), mix( mix( color( 0x1a1a38 ), warm, on ), color( 0x1a1222 ), lead ), pane ); return glow( { c, light: c.mul( 0.12 ).add( warm.mul( on ).mul( pane ).mul( lead.oneMinus() ).mul( 0.9 ) ) } ); } )();
	const tiled = ( a, b, seam ) => { const row = floor( y.div( 0.9 ) ), p = vec2( x.div( 1.3 ).add( row.mul( 0.5 ) ), y.div( 0.9 ) ), c = mix( mix( color( a ), color( b ), hash( floor( p ) ) ), color( seam ), step( fract( p.y ), 0.14 ).max( step( fract( p.x ), 0.06 ) ).mul( fine ) ); return glow( { c, light: c.mul( 0.12 ) } ); }, slates = tiled( 0x2b2748, 0x383258, 0x17142c ), driven = tiled( 0x57506f, 0x686080, 0x2e2944 ); // (driven: the roof's own slopes, light enough to see where they go)
	const gutter = glow( ( () => { const c = blocks( 0x8a80b0, 0x9a90c0, 0x4a4470 ); return { c, light: c.mul( 0.16 ) }; } )() );
	const plain = glow( ( () => { const c = blocks( 0x3f3a52, 0x4a445e, 0x272238 ); return { c, light: c.mul( 0.12 ) }; } )() ), door = glow( ( () => { const c = attribute( 'color', 'vec3' ); return { c, light: c.mul( 0.22 ) }; } )() );
	yield;
	const ground = ( s, u ) => { const [ px, py, pz ] = T.place( s, u, 0 ); return least( py - 1, land.heightAt( px, pz ) ) - py - 2; };
	/** how high it is there from what its walls are measured from */
	const from = ( q, s ) => ( q.look === 'nave' ? T.at( s ).y - ( T.at( q.s + 0.5 ).y - 0.05 ) : 0 );
	for ( const q of rooms.list ) {

		if ( OPEN.has( q.look ) || q.look === 'roll' ) continue;
		const vault = VAULT.has( q.look ), high = ( s ) => rooms.top( s ), marks = [ q.s, ...rooms.ways.flatMap( ( w ) => [ w.a, w.a + 0.01, w.b - 0.01, w.b ] ).filter( ( s ) => s > q.s && s < q.end ), q.end ];
		for ( let i = 1; i < marks.length; i ++ ) for ( let a = marks[ i - 1 ]; a < marks[ i ] - 1e-6; a += 60 ) {

			const b = least( marks[ i ], a + 60 ), W = ( s, d ) => d * rooms.wall( s, d ), join = b - a < 0.02, up = ( s ) => ( vault ? 0.7 : 1 ) * high( s ); // (join: where the wall steps back: open below, for the way through)
			add( sweep( T, a, b, [ - 1, 1 ].map( ( d ) => ( s ) => [ [ W( s, d ), join ? 7.6 : - 0.8, ( join ? 7.6 : - 0.8 ) + from( q, s ) ], [ W( s, d ), up( s ), up( s ) + from( q, s ) ] ] ) ), walls( q.look ) );
			if ( ! join || vault ) add( sweep( T, a, b, vault ? [ - 1, 1 ].flatMap( ( d ) => [ ( s ) => [ [ W( s, d ), 0.7 * high( s ), 0 ], [ W( s, d ) * 0.62, 0.92 * high( s ), 9 ] ], ( s ) => [ [ W( s, d ) * 0.62, 0.92 * high( s ), 9 ], [ 0, high( s ), 18 ] ] ] ) : [ ( s ) => [ [ W( s, - 1 ), high( s ), - 20 ], [ W( s, 1 ), high( s ), 20 ] ] ] ), lid( q.look ) );
			if ( join ) continue;
			if ( ! T.inside( T.seas, a + 1 ) ) add( sweep( T, a, b, [ - 1, 1 ].map( ( d ) => ( s ) => [ [ d * ( T.wall( s ) + 0.3 ), - 0.04, T.wall( s ) ], [ W( s, d ), - 0.04, rooms.wall( s, d ) ] ] ) ), vault ? floors.stone : floors.wood );
			else if ( q.left ) add( sweep( T, a, b, [ ( s ) => [ [ - T.wall( s ) - 0.9, 0.7, 0 ], [ W( s, - 1 ), 0.7, 14 ] ], ( s ) => [ [ - T.wall( s ) - 0.9, - 3, 0 ], [ - T.wall( s ) - 0.9, 0.7, 4 ] ] ] ), floors.stone );
			// (its outside: walls down to the ground, a roof)
			const o = ( s, d ) => d * ( rooms.wall( s, d ) + SKIN ), eaves = ( s ) => high( s ) + 1, under = q.look === 'court' || q.look === 'throne' || q.look === 'tomb';
			add( sweep( T, a, b, [ - 1, 1 ].map( ( d ) => ( s ) => [ [ o( s, d ), ground( s, o( s, d ) ), ground( s, o( s, d ) ) ], [ o( s, d ), eaves( s ), eaves( s ) ] ] ), 6 ), under ? plain : facade, true );
			add( sweep( T, a, b, [ - 1, 1 ].map( ( d ) => ( s ) => [ [ o( s, d ) + d * 1.1, eaves( s ) - 0.7, 0 ], [ 0, eaves( s ) + ( under ? 2 : 9 ), 20 ] ] ), 6 ), under ? plain : slates, true );

		}
		yield;

	}
	// ---- a wall across, with a way through it, where one room becomes another, or it's out of doors
	const put = new THREE.Object3D(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4(), f = {}; const across = ( s, h = 0 ) => { T.frame( s, 0, f ); M.makeBasis( X.fromArray( f.r ).negate(), Y.fromArray( f.n ), Z.fromArray( f.f ) ); put.quaternion.setFromRotationMatrix( M ); put.position.set( ...T.place( s, 0, h ) ); put.updateMatrix(); return put.matrix; };
	const arch = ( w, h, low = 0, z = 0.5 ) => { const l = [], r = least( w, h * 0.55 ); for ( let i = 0; i <= 14; i ++ ) { const a = Math.PI * i / 14; l.push( new THREE.Vector2( Math.cos( a ) * w, h - r + Math.sin( a ) * r ) ); } void z; return [ new THREE.Vector2( - w, low ), new THREE.Vector2( w, low ), ...l ].filter( ( p, i, all ) => ! i || p.distanceTo( all[ i - 1 ] ) > 1e-3 ); };
	const slab = ( outer, hole, m, s, thick = 1, h = 0 ) => { const S = new THREE.Shape( outer ); if ( hole ) S.holes.push( new THREE.Path( [ ...hole ].reverse() ) ); add( new THREE.ExtrudeGeometry( S, { depth: thick, bevelEnabled: false } ).translate( 0, 0, - thick / 2 ).applyMatrix4( across( s, h ) ), m, true ); };
	const trim = ( hole, s, c, r = 0.42 ) => { const pts = hole.slice( 1 ).concat( hole[ 0 ] ).map( ( p ) => new THREE.Vector3( p.x, p.y, 0 ) ), g = new THREE.TubeGeometry( new THREE.CatmullRomCurve3( pts, false, 'catmullrom', 0.02 ), 60, r, 6 ).toNonIndexed(), k = new THREE.Color( c ), a = new Float32Array( g.attributes.position.count * 3 ); for ( let i = 0; i < a.length; i += 3 ) k.toArray( a, i ); g.setAttribute( 'color', new THREE.BufferAttribute( a, 3 ) ); add( g.applyMatrix4( across( s ) ), door ); };
	const v2 = ( a, b ) => new THREE.Vector2( a, b );
	for ( const [ i, q ] of rooms.list.entries() ) for ( const [ s, other, inner ] of [ [ q.s, rooms.list[ i - 1 ], 1 ], [ q.end, rooms.list[ i + 1 ], - 1 ] ] ) {

		if ( OPEN.has( q.look ) ) continue; const o = other && size( ( inner > 0 ? other.end : other.s ) - s ) < 0.5 && ! OPEN.has( other.look ) ? other : null, e = s + inner * 0.2, out = o ? s - inner * 0.2 : null; if ( o && inner < 0 ) continue; // (once each)
		if ( q.look === 'roll' || o?.look === 'roll' ) { const hall = q.look === 'roll' ? q : o, z = T.wall( s ) + 0.5, box = [ v2( - HALF - 1, - 4.2 ), v2( HALF + 1, - 4.2 ), v2( HALF + 1, 2 * HALF - 2 ), v2( - HALF - 1, 2 * HALF - 2 ) ], hole = arch( z, 10, - 0.4 ); void hall; slab( box, hole, walls( 'roll' ), s ); trim( hole, s, 0xb98a3a ); continue; }
		const W = ( d ) => most( rooms.wall( e, d ), o ? rooms.wall( out, d ) : 0 ) + SKIN, H = most( rooms.top( e ), o ? rooms.top( out ) : 0 ), great = o && GREAT.has( q.look ) && GREAT.has( o.look ), z = great ? least( rooms.wall( e, 1 ), rooms.wall( out, 1 ) ) - 0.6 : T.wall( s ) + 0.5, tall = great ? least( rooms.top( e ), rooms.top( out ) ) - 2 : q.look === 'nave' && ! o ? 14 : 10.5, low = o ? - 2 : ground( s, 0 ) - 3;
		const peak = q.look === 'court' || q.look === 'throne' || q.look === 'tomb' ? 2 : 9, outer = [ v2( - W( 1 ), low ), v2( W( - 1 ), low ), v2( W( - 1 ), H + 1 ), v2( 0, H + 1 + peak ), v2( - W( 1 ), H + 1 ) ], hole = arch( z, tall, T.inside( T.seas, T.wrap( e ) ) || great ? - 1.8 : - 0.5 );
		slab( outer, hole, o ? walls( rooms.top( e ) > rooms.top( out ) ? q.look : o.look ) : VAULT.has( q.look ) ? plain : facade, s ); trim( hole, s, VAULT.has( q.look ) ? 0x6a6480 : 0xb98a3a, great ? 0.7 : 0.42 );

	}
	yield;
	// ---- its front: a wing either side of the door, a round tower at each end
	const front = rooms.list[ 0 ]; if ( front ) for ( const d of [ - 1, 1 ] ) {

		const s = front.s, W0 = rooms.wall( s + 1, d ) + SKIN - 0.2, wide = 30, W1 = W0 + wide, H = 26, [ gx, gy, gz ] = T.place( s, d * W1, 0 ), low = least( - 3, land.heightAt( gx, gz ) - gy - 3 ), deep = 20, wing = ( w ) => - d * w; // (across: + left)
		if ( land.clear( gx, gz ) < 6 ) continue; const box = [ v2( wing( W0 ), low ), v2( wing( W1 ), low ), v2( wing( W1 ), H ), v2( wing( W0 ), H ) ], turned = d > 0 ? [ ...box ].reverse() : box; slab( turned, null, facade, s + deep / 2 + 1, deep );
		const P = [], V = [], z0 = - 1, z1 = deep + 1; for ( const [ z, h, v ] of [ [ z0, H - 0.6, 0 ], [ deep / 2, H + 11, 15 ], [ z1, H - 0.6, 0 ] ] ) for ( const w of [ W0 - 1, W1 + 1 ] ) { P.push( ...T.place( s + z + 1, d * w, h ) ); V.push( w, v ); } add( shaped( P, V, [ 0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5 ] ), slates, true );
		const tx = T.place( s + 5, d * ( W1 + 2 ), 0 ), round = ( r0, r1, h, y0, m, open = true ) => { const g = new THREE.CylinderGeometry( r1, r0, h, 28, 1, open ).translate( tx[ 0 ], tx[ 1 ] + y0 + h / 2, tx[ 2 ] ), u = g.attributes.uv; for ( let i = 0; i < u.count; i ++ ) u.setXY( i, u.getX( i ) * 49, u.getY( i ) * h + y0 ); add( g, m, true ); };
		round( 7.6, 7.6, H + 14 - low, low, facade ); round( 9.4, 0.2, 24, H + 13.4, slates );

	}
	yield;
	// ---- the hall that turns over: four walls that don't, about the way through it
	for ( const q of rooms.list ) if ( q.look === 'roll' ) {

		const mid = ( s ) => T.place( s, 0, ROLL ), a = mid( q.s + 0.5 ), b = mid( q.end - 0.5 ), len = hypot( b[ 0 ] - a[ 0 ], b[ 2 ] - a[ 2 ] ), F = [ ( b[ 0 ] - a[ 0 ] ) / len, ( b[ 2 ] - a[ 2 ] ) / len ], n = ceil( len / 60 ), H = HALF, at3 = ( k, u, h ) => [ a[ 0 ] + F[ 0 ] * k * len - F[ 1 ] * u, a[ 1 ] + h, a[ 2 ] + F[ 1 ] * k * len + F[ 0 ] * u ];
		q.hall = { len, at: at3, yaw: Math.atan2( F[ 0 ], F[ 1 ] ) }; // (u: + right)
		for ( let i = 0; i < n; i ++ ) { const flat = ( pts, m, cast ) => { const P = [], V = []; for ( const k of [ i / n, ( i + 1 ) / n ] ) for ( const [ u, h, v ] of pts ) { P.push( ...at3( k, u, h ) ); V.push( k * len, v ); } add( shaped( P, V, [ 0, 1, 2, 2, 1, 3 ] ), m, cast ); }; for ( const d of [ - 1, 1 ] ) { flat( [ [ d * H, - H, 0 ], [ d * H, H, 2 * H ] ], walls( 'roll' ) ); flat( [ [ d * ( H + 1.2 ), - H - 60, - 60 ], [ d * ( H + 1.2 ), H + 1, 2 * H ] ], facade, true ); flat( [ [ d * ( H + 2.4 ), H + 0.4, 0 ], [ 0, H + 11, 20 ] ], slates, true ); } flat( [ [ - H, - H, 0 ], [ H, - H, 2 * H ] ], floors.wood ); flat( [ [ - H, H, 0 ], [ H, H, 2 * H ] ], lids.wood ); }

	}
	yield;
	// ---- the roofs that are driven on: slates down either side, walls to the ground; none across a gap
	// (where the road comes by again far below, the house is a bridge over it: how far down from the roof its walls go)
	const far = T.S.map( ( o, i ) => ( { i: i * T.STEP, x: o.p[ 0 ], y: o.p[ 1 ], z: o.p[ 2 ], w: o.wall } ) ).filter( ( o, i ) => i % 3 === 0 ), feet = new Map(), foot = ( s ) => { const k = Math.round( s ); if ( feet.has( k ) ) return feet.get( k ); const p = T.at( s ), R = p.w + 9; let h = - 60; for ( const o of far ) if ( size( T.gap( o.i, s ) ) > 60 && p.y - o.y > 14 && hypot( o.x - p.x, o.z - p.z ) < R + o.w + 5 ) h = most( h, o.y + 13 - p.y ); feet.set( k, h ); return h; };
	const eaveAt = ( s, x ) => - T.eave( least( T.L - 1, s ) ) * x; // (how the slope lies, x past the road's edge: as it's driven, course.js)
	const gaps = T.holes.filter( ( h ) => h.w > 50 );
	for ( const q of rooms.list ) if ( q.look === 'roof' ) {

		let a = q.s + 0.6; const cuts = [ ...gaps.filter( ( g ) => g.s > q.s && g.s < q.end ).map( ( g ) => [ g.s - 0.2, g.s + g.len + 0.2 ] ), [ q.end, 0 ] ];
		for ( const [ b, next ] of cuts ) { for ( let s0 = a; s0 < b - 1e-6; s0 += 60 ) { const s1 = least( b, s0 + 60 ), w = ( s ) => T.at( s ).w + 0.6; add( sweep( T, s0, s1, [ - 1, 1 ].map( ( d ) => ( s ) => [ [ d * ( w( s ) + 0.1 ), - 0.02, 0 ], [ d * ( w( s ) + 9 ), eaveAt( s, 8.9 ), 11 ] ] ), 5 ), driven, true ); add( sweep( T, s0, s1, [ - 1, 1 ].flatMap( ( d ) => { const u = ( s, x ) => d * ( T.wall( s ) + x ), y = ( s, x ) => eaveAt( s, T.wall( s ) - w( s ) - 0.1 + x ); return [ ( s ) => [ [ u( s, 0 ), y( s, 0 ), 0 ], [ u( s, 0 ), y( s, 0 ) + 0.75, 0.75 ] ], ( s ) => [ [ u( s, 0 ), y( s, 0 ) + 0.75, 0 ], [ u( s, 0.6 ), y( s, 0 ) + 0.75, 0.6 ] ], ( s ) => [ [ u( s, 0.6 ), y( s, 0 ) + 0.75, 0 ], [ u( s, 0.6 ), y( s, 0 ) - 1, 1.75 ] ] ]; } ), 5 ), gutter, true ); add( sweep( T, s0, s1, [ - 1, 1 ].map( ( d ) => ( s ) => [ [ d * ( w( s ) + 8 ), foot( s ), foot( s ) ], [ d * ( w( s ) + 8 ), eaveAt( s, 7.9 ) - 0.3, eaveAt( s, 7.9 ) - 0.3 ] ] ), 5 ), facade, true ); if ( [ 0, 0.25, 0.5, 0.75, 1 ].some( ( k ) => foot( s0 + ( s1 - s0 ) * k ) > - 60 ) ) add( sweep( T, s0, s1, [ ( s ) => [ [ - w( s ) - 8, foot( s ), - 20 ], [ w( s ) + 8, foot( s ), 20 ] ] ], 5 ), plain ); }
			for ( const s of [ a, b ] ) { const w = T.at( least( T.L - 1, s ) ).w + 0.6; const low = foot( least( T.L - 1, s ) ); slab( [ v2( - w - 8, low ), v2( w + 8, low ), v2( w + 8, eaveAt( s, 7.9 ) - 0.3 ), v2( w, - 0.6 ), v2( - w, - 0.6 ), v2( - w - 8, eaveAt( s, 7.9 ) - 0.3 ) ], null, facade, s, 0.6 ); } a = next; }

	}
	// ---- the tower the road goes down round
	const D = rooms.tower; if ( D ) {

		const base = land.heightAt( D.x, D.z ) - 14, H = D.y + 26 - base, part = ( r0, r1, h, y0, m, lift = 0 ) => { const g = new THREE.CylinderGeometry( r1, r0, h, 72, 1, true ).translate( D.x, y0 + h / 2, D.z ), u = g.attributes.uv; for ( let i = 0; i < u.count; i ++ ) u.setXY( i, u.getX( i ) * 7 * Math.round( 2 * Math.PI * r0 / 7 ), lift + u.getY( i ) * h ); add( g, m, true ); };
		part( D.R, D.R, H, base, facade ); part( D.R + 3, D.R + 3, 5, base + H, plain ); part( D.R, D.R + 3, 3, base + H - 3, plain ); part( D.R + 5, 1, 46, base + H + 5, slates );
		for ( let i = 0; i < 6; i ++ ) { const a = i * Math.PI / 3, X0 = D.x + Math.cos( a ) * ( D.R - 2 ), Z0 = D.z + Math.sin( a ) * ( D.R - 2 ), t = ( g ) => g.translate( X0, base + H + 5, Z0 ); add( t( new THREE.CylinderGeometry( 5, 5, 16, 18 ).translate( 0, 6, 0 ) ), plain, true ); add( t( new THREE.ConeGeometry( 7, 17, 18 ).translate( 0, 22, 0 ) ), slates, true ); }

	}
	void mergeGeometries; void max; void normalWorld; void positionWorld; void U;

}
