// The track drawn: road, kerbs, verge, walls, pads, the ramp, the gate at the line. In pieces along it, so what's out of view isn't drawn.
import * as THREE from 'three/webgpu';
import { packed } from './share.js';
import { attribute, cameraPosition, uv, vec2, vec3, vec4, float, abs, fract, floor, mix, smoothstep, step, fwidth, mx_noise_float, sin, texture, mrt, normalView, normalWorld, positionWorld } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { U, toon, mottled, pictureOf } from './shade.js';
import { faces } from './faces.js';

const PIECE = 60, WALL = 0.95, THICK = 0.45, DEEP = 3.2; // samples a piece; m: the wall, and the bank under it
const KIND = { road: 0, verge: 1, wall: 2, bank: 3, field: 4 };

const soft = ( edge, v ) => { const f = fwidth( v ).max( 1e-4 ); return smoothstep( float( edge ).sub( f ), float( edge ).add( f ), v ); };
// (the casino's: wet asphalt that has the neon in it; a carpet; cards laid end to end; felt; a pinball table. Which: SURFACE, below)
const SURFACE = { carpet: 1, cards: 2, felt: 3, pinball: 4 };
const casinoRoad = ( u, s, what, edge ) => {

	const on = ( n ) => step( n - 0.5, what ).mul( step( what, n + 0.5 ) ), hash = ( p ) => fract( sin( p.x.mul( 12.9898 ).add( p.y.mul( 78.233 ) ) ).mul( 43758.5453 ) );
	const wet = smoothstep( 0.02, 0.2, mx_noise_float( vec3( u.mul( 0.16 ), s.mul( 0.05 ), 4 ) ) ), glow = mix( vec3( 0.5, 0.06, 0.34 ), vec3( 0.06, 0.3, 0.55 ), smoothstep( - 0.3, 0.3, mx_noise_float( vec3( u.mul( 0.07 ), s.mul( 0.021 ), 9 ) ) ) ), street = mix( vec3( 0.055, 0.05, 0.1 ), mix( vec3( 0.07, 0.06, 0.14 ), glow, 0.42 ), wet );
	const dx = fract( u.div( 4 ) ).sub( 0.5 ).abs().add( fract( s.div( 6 ) ).sub( 0.5 ).abs() ), carpet = mix( mix( vec3( 0.36, 0.015, 0.06 ), vec3( 0.5, 0.03, 0.09 ), step( dx, 0.45 ) ), vec3( 0.85, 0.45, 0.08 ), step( dx.sub( 0.45 ).abs(), 0.03 ).add( step( dx, 0.08 ) ).min( 1 ) );
	const p = vec2( u.div( 6.6 ).add( 0.5 ), s.div( 10 ) ), id = floor( p ), f = fract( p ), a = vec2( f.x.sub( 0.5 ).mul( 6.6 / 6.3 ).add( 0.5 ), f.y.div( 0.92 ) ), inside = step( a.x.sub( 0.5 ).abs(), 0.5 ).mul( step( a.y, 1 ) ), card = floor( hash( id ).mul( 4 ) ).min( 3 ), lod = fwidth( s ).max( fwidth( u ) ).mul( 26 ).max( 1 ).log2().min( 5 );
	const cards = mix( vec3( 0.16, 0.02, 0.2 ), texture( faces(), vec2( card.add( 0.02 ).add( a.x.clamp( 0, 1 ).mul( 0.96 ) ).div( 4 ), float( 1 ).sub( float( 0.98 ).sub( a.y.clamp( 0, 1 ).mul( 0.96 ) ).div( 5 ) ) ) ).level( lod ).rgb.mul( 0.9 ), inside );
	const felt = mix( vec3( 0.012, 0.2, 0.09 ), vec3( 0.02, 0.27, 0.12 ), step( 0.5, fract( floor( u.div( 3 ) ).add( floor( s.div( 3 ) ) ).mul( 0.5 ) ) ) ), line = step( edge.sub( 1.9 ).abs(), 0.14 );
	const star = fract( vec2( u, s ).div( 13 ) ).sub( 0.5 ), ring = star.length(), hue = fract( s.div( 160 ) ), pin = mix( mix( mix( vec3( 0.05, 0.035, 0.24 ), vec3( 0.11, 0.05, 0.36 ), step( 0.5, fract( u.abs().add( s ).div( 12 ) ) ) ), mix( vec3( 1, 0.3, 0.7 ), vec3( 0.2, 0.85, 1 ), step( 0.5, hue ) ), step( ring.sub( 0.2 ).abs(), 0.02 ) ), vec3( 1, 0.75, 0.15 ), step( ring, 0.07 ) );
	return street.mul( float( 1 ).sub( step( 0.5, what ) ) ).add( carpet.mul( on( 1 ) ) ).add( cards.mul( on( 2 ) ) ).add( mix( felt, vec3( 0.95, 0.85, 0.6 ), line ).mul( on( 3 ) ) ).add( pin.mul( on( 4 ) ) );

};
// (the manor's: cobbles; a red carpet; stairs with one down them; floorboards; the ballroom's; slates; flagstones)
const FLOOR = { hall: 1, gallery: 1, library: 1, stair: 2, roll: 3, boards: 3, ball: 4, roof: 5, tower: 6, nave: 6, court: 6, throne: 6, tomb: 6 }, floorOf = ( T, s ) => FLOOR[ T.inside( T.def.room ?? [], s )?.look ] ?? 0;
const hauntedRoad = ( u, s, what, edge ) => {

	const on = ( n ) => step( n - 0.5, what ).mul( step( what, n + 0.5 ) ), hash = ( p ) => fract( sin( p.x.mul( 12.9898 ).add( p.y.mul( 78.233 ) ) ).mul( 43758.5453 ) ), near = smoothstep( 0.4, 0.08, fwidth( s ) );
	const row = floor( s.div( 0.9 ) ), pc = vec2( u.div( 1.2 ).add( row.mul( 0.5 ) ), s.div( 0.9 ) ), fc = fract( pc ).sub( 0.5 ).abs(), n = hash( floor( pc ) ), cobble = mix( vec3( 0.12, 0.115, 0.19 ), mix( vec3( 0.17, 0.165, 0.26 ), vec3( 0.225, 0.215, 0.32 ), n ), mix( float( 0.6 ), step( fc.x.max( fc.y ), 0.43 ), near ) );
	const board = floor( u.div( 0.8 ) ), bs = fract( s.div( 5 ).add( hash( vec2( board, 3 ) ) ) ), wood = mix( mix( vec3( 0.2, 0.1, 0.07 ), vec3( 0.29, 0.155, 0.1 ), hash( vec2( board, floor( s.div( 5 ).add( hash( vec2( board, 3 ) ) ) ) ) ) ), vec3( 0.09, 0.045, 0.035 ), step( fract( u.div( 0.8 ) ), 0.07 ).max( step( bs, 0.015 ) ).mul( near ) );
	const d = fract( u.div( 3 ) ).sub( 0.5 ).abs().add( fract( s.div( 4.5 ) ).sub( 0.5 ).abs() ), cloth = mix( mix( vec3( 0.2, 0.012, 0.035 ), vec3( 0.29, 0.02, 0.05 ), step( d, 0.42 ) ), vec3( 0.56, 0.34, 0.1 ), step( d, 0.07 ).max( step( d.sub( 0.42 ).abs(), 0.022 ) ) ), hem = step( edge.sub( 1.75 ).abs(), 0.16 ), carpet = mix( wood, mix( cloth, vec3( 0.78, 0.52, 0.16 ), hem ), step( 1.5, edge ) );
	const riser = step( 0.7, fract( s.div( 1.6 ) ) ), stair = mix( carpet, carpet.mul( 0.55 ), riser );
	const sq = vec2( floor( u.add( s ).div( 4.2 ) ), floor( u.sub( s ).div( 4.2 ) ) ), check = step( 0.25, fract( sq.x.add( sq.y ).mul( 0.5 ) ) ), marble = smoothstep( 0.03, 0.0, mx_noise_float( vec3( u.mul( 0.3 ), s.mul( 0.3 ), 3 ) ).abs() ), ballroom = mix( mix( vec3( 0.13, 0.06, 0.22 ), vec3( 0.68, 0.62, 0.78 ), check ), vec3( 0.42, 0.3, 0.55 ), marble.mul( 0.5 ) );
	const pr = floor( s.div( 1.4 ) ), ps = vec2( u.div( 1.1 ).add( pr.mul( 0.5 ) ), s.div( 1.4 ) ), slate = mix( mix( vec3( 0.1, 0.09, 0.19 ), vec3( 0.145, 0.13, 0.25 ), hash( floor( ps ) ) ), vec3( 0.07, 0.06, 0.15 ), step( fract( ps.y ), 0.12 ).max( step( fract( ps.x ), 0.05 ) ).mul( near ) );
	const pf = vec2( u.div( 3.2 ), s.div( 3.2 ) ), ff = fract( pf ), flag = mix( mix( vec3( 0.21, 0.2, 0.28 ), vec3( 0.29, 0.27, 0.37 ), hash( floor( pf ) ) ), vec3( 0.09, 0.08, 0.13 ), step( ff.x, 0.03 ).max( step( ff.y, 0.03 ) ).mul( near ) );
	return cobble.mul( float( 1 ).sub( step( 0.5, what ) ) ).add( carpet.mul( on( 1 ) ) ).add( stair.mul( on( 2 ) ) ).add( wood.mul( on( 3 ) ) ).add( ballroom.mul( on( 4 ) ) ).add( slate.mul( on( 5 ) ) ).add( flag.mul( on( 6 ) ) );

};
/** the web of light the waves throw on the bottom */
export const caustics = ( p ) => { const q = p.xz.mul( 0.17 ), a = mx_noise_float( vec3( q, U.time.mul( 0.22 ) ) ).abs(), b = mx_noise_float( vec3( q.mul( 1.7 ).add( 9 ), U.time.mul( 0.3 ) ) ).abs(); return smoothstep( 0.13, 0.0, a ).mul( 0.6 ).add( smoothstep( 0.11, 0.0, b ).mul( 0.4 ) ); };
// (the sunken palace's: great slabs, pale and sea green, gold between)
const paving = ( u, s ) => { const sq = vec2( floor( u.add( s ).div( 4.6 ) ), floor( u.sub( s ).div( 4.6 ) ) ), fx = fract( u.add( s ).div( 4.6 ) ), fy = fract( u.sub( s ).div( 4.6 ) ); return mix( mix( vec3( 0.86, 0.84, 0.74 ), vec3( 0.25, 0.55, 0.56 ), step( 0.25, fract( sq.x.add( sq.y ).mul( 0.5 ) ) ) ), vec3( 0.85, 0.62, 0.2 ), step( fx, 0.035 ).max( step( fy, 0.035 ) ) ); };
/** a window of coloured glass: x across from its middle, y up, which: 0, 1, 2, … (palace-view.js has them in its walls; here, the light they throw) */
const JEWEL = [ [ 1, 0.28, 0.46 ], [ 0.2, 0.55, 1 ], [ 1, 0.74, 0.2 ], [ 0.5, 0.32, 1 ], [ 0.16, 0.86, 0.72 ] ];
export const stained = ( x, y, which ) => { const a = x.add( y ).div( 1.5 ), b = x.sub( y ).div( 1.5 ), h = fract( sin( floor( a ).mul( 12.9898 ).add( floor( b ).mul( 78.233 ) ).add( which.mul( 3.7 ) ) ).mul( 437.58 ) ), lead = step( fract( a ), 0.08 ).max( step( fract( b ), 0.08 ) ).max( step( abs( x ), 0.1 ) ), c = JEWEL.reduce( ( q, k, i ) => ( q ? mix( q, vec3( ...k ), step( i / 5, h ) ) : vec3( ...k ) ), null ), eye = vec2( x, y.sub( 8 ) ).length(), rose = mix( c, mix( vec3( 1, 0.9, 0.55 ), vec3( 0.75, 0.95, 1 ), step( 0.9, eye ) ), step( eye, 1.7 ) ); return mix( rose, vec3( 0.07, 0.08, 0.17 ), lead.max( step( abs( eye.sub( 1.7 ) ), 0.12 ) ) ); };
// (Shell Summit's, over the clouds: pale flags; the chain's plates of iron; the hall's floor, with a canal along it; bridges of ice, that are only there as one comes; the slide)
const HIGH = { chain: 1, hall: 3, bridge: 4, slide: 5, tower: 6 }, heightOf = ( T, s ) => HIGH[ T.inside( T.def.look, s )?.look ?? T.inside( T.def.room, s )?.look ] ?? 0;
const summitRoad = ( u, s, what, edge, T ) => {

	const on = ( n ) => step( n - 0.5, what ).mul( step( what, n + 0.5 ) ), hash = ( p ) => fract( sin( p.x.mul( 12.9898 ).add( p.y.mul( 78.233 ) ) ).mul( 43758.5453 ) ), near = smoothstep( 0.4, 0.08, fwidth( s ) ), hall = T.def.room.find( ( q ) => q.look === 'hall' ), ice = T.def.ice.find( ( q ) => q.from !== undefined );
	const row = floor( s.div( 2.6 ) ), pc = vec2( u.div( 2.6 ).add( row.mul( 0.5 ) ), s.div( 2.6 ) ), f = fract( pc ), flag = mix( mix( vec3( 0.5, 0.56, 0.76 ), vec3( 0.62, 0.67, 0.85 ), hash( floor( pc ) ) ), vec3( 0.34, 0.4, 0.62 ), step( f.x, 0.035 ).max( step( f.y, 0.035 ) ).mul( near ) );
	const pf = fract( s.div( 4 ) ), iron = mix( mix( vec3( 0.3, 0.35, 0.52 ), vec3( 0.37, 0.43, 0.62 ), step( 0.5, fract( s.div( 8 ) ) ) ), mix( vec3( 0.16, 0.19, 0.33 ), vec3( 0.92, 0.95, 1 ), smoothstep( 0.05, 0.2, mx_noise_float( vec3( u.mul( 0.22 ), s.mul( 0.16 ), 5 ) ) ) ), step( pf, 0.05 ).max( smoothstep( 0.1, 0.2, mx_noise_float( vec3( u.mul( 0.22 ), s.mul( 0.16 ), 5 ) ) ).mul( 0.8 ) ) );
	const frost = mx_noise_float( vec3( u.mul( 0.3 ), s.mul( 0.12 ), 2 ) ), vein = smoothstep( 0.04, 0.015, abs( mx_noise_float( vec3( u.mul( 0.22 ), s.mul( 0.13 ), 7 ) ) ) ), clearIce = mix( mix( vec3( 0.42, 0.74, 0.96 ), vec3( 0.62, 0.88, 1 ), step( 0, frost ) ), vec3( 0.95, 0.99, 1 ), vein.mul( 0.75 ) ), groove = mix( clearIce, vec3( 0.97, 1, 1 ), step( fract( u.mul( 0.5 ).add( sin( s.mul( 0.05 ) ).mul( 0.6 ) ) ), 0.09 ).mul( 0.6 ) );
	const sq = vec2( floor( u.add( s ).div( 4 ) ), floor( u.sub( s ).div( 4 ) ) ), marble = mix( mix( vec3( 0.7, 0.74, 0.9 ), vec3( 0.4, 0.5, 0.8 ), step( 0.25, fract( sq.x.add( sq.y ).mul( 0.5 ) ) ) ), vec3( 0.95, 0.78, 0.38 ), step( fract( u.add( s ).div( 4 ) ), 0.03 ).max( step( fract( u.sub( s ).div( 4 ) ), 0.03 ) ).mul( near ) );
	const x = s.sub( hall.s ), bay = fract( x.div( 14 ) ).sub( 0.5 ).mul( 14 ).add( u.add( 14 ).mul( 0.25 ) ), y = u.add( 15.5 ), lightIn = step( abs( bay ), 2.6 ).mul( step( 0.6, y ) ).mul( step( y, 13 ) ), thrown = stained( bay, y, floor( x.div( 14 ) ) ).add( 0.25 ), canal = step( ice.from, u ).mul( step( u, ice.to ) ), lip = step( abs( u.sub( ice.from - 0.35 ) ), 0.35 ).max( step( abs( u.sub( ice.to + 0.35 ) ), 0.35 ) ), hallFloor = mix( mix( mix( marble, marble.mul( thrown ).mul( 1.25 ), lightIn.mul( U.late.oneMinus().mul( 0.75 ).add( 0.1 ) ) ), clearIce, canal ), vec3( 0.95, 0.75, 0.32 ), lip );
	return flag.mul( float( 1 ).sub( step( 0.5, what ) ) ).add( iron.mul( on( 1 ) ) ).add( hallFloor.mul( on( 3 ) ) ).add( clearIce.mul( on( 4 ) ) ).add( groove.mul( on( 5 ) ) ).add( marble.mul( on( 6 ) ) );

};
const surfaceOf = ( T, s ) => ( T.inside( T.def.carpet ?? [], s ) ? SURFACE.carpet : T.inside( T.def.pinball ?? [], s ) ? SURFACE.pinball : T.inside( T.opens, s ) || T.inside( T.coasters, s ) ? SURFACE.cards : T.at( s ).y > 60 ? SURFACE.felt : 0 );
const roadMaterial = ( L, theme, T ) => {

	const summit = theme === 'peaks', aloft = smoothstep( 136, 142, positionWorld.y );

	const bay = theme === 'bay', deep = smoothstep( - 4, - 9, positionWorld.y ), space = theme === 'space', railway = theme === 'canyon', casino = theme === 'casino', haunted = theme === 'haunted';

	const k = attribute( 'kind', 'float' ), is = ( n ) => step( n - 0.5, k ).mul( step( k, n + 0.5 ) ), u = uv().x, s = uv().y, edge = attribute( 'edge', 'float' ), sharp = attribute( 'sharp', 'float' ), slid = attribute( 'slick', 'float' ), slick = slid.max( 0 ), coast = slid.negate().max( 0 ); /* (two in one: ice, or less than 0, a coaster's planks: a mesh has only so many attributes) */
	const patch = mx_noise_float( vec3( uv().mul( 0.35 ), 2 ) ), crack = smoothstep( 0.035, 0.015, abs( mx_noise_float( vec3( uv().mul( vec2( 0.22, 0.13 ) ), 7 ) ) ) ).mul( 0.6 ), ice = mix( mix( U.ice, U.iceB, smoothstep( - 0.05, 0.05, patch ) ), vec3( 1 ), crack ), board = floor( s.div( 1.5 ) ), deck = floor( s.div( 5 ) ), planks = theme === 'hell' ? mix( vec3( 0.15, 0.13, 0.2 ), vec3( 0.22, 0.19, 0.28 ), fract( sin( deck.mul( 12.9 ) ).mul( 437.5 ) ) ) : space ? mix( mix( vec3( 0.09, 0.1, 0.3 ), vec3( 0.13, 0.15, 0.4 ), fract( deck.mul( 0.5 ) ).mul( 2 ) ), mix( vec3( 0.1, 0.8, 1 ), vec3( 1, 0.25, 0.75 ), sin( s.div( 90 ) ).mul( 0.5 ).add( 0.5 ) ), step( 0.93, fract( s.div( 5 ) ) ).max( step( abs( u ).sub( 2.4 ).abs(), 0.12 ) ) ) : mix( mix( vec3( 0.86, 0.5, 0.24 ), vec3( 0.95, 0.64, 0.33 ), fract( sin( board.mul( 12.9 ) ).mul( 437.5 ) ) ), mix( U.tileA, vec3( 0.36, 0.17, 0.1 ), step( 0.94, fract( s.div( 1.5 ) ) ) ), step( 0.94, fract( s.div( 1.5 ) ) ).max( step( 0.86, fract( board.div( 7 ) ) ) ) ), plain = mix( mix( mix( U.road, U.roadB, smoothstep( - 0.05, 0.05, patch ) ), ice, slick ), planks, step( 0.5, coast ) );
	// (a railway: gravel, or a bridge's boards; every 6 m across it a line of rails on its sleepers)
	const lane = fract( u.div( 6 ).add( 0.5 ) ).sub( 0.5 ).mul( 6 ).abs(), far = smoothstep( 0.35, 0.9, fwidth( s ) ), tie = float( 1 ).sub( soft( 1.5, lane ) ).mul( mix( step( fract( s.div( 1.8 ) ), 0.42 ), float( 0.42 ), far ) ), stones = mx_noise_float( vec3( uv().mul( 3.1 ), 1 ) ), ballast = mix( plain, plain.mul( 0.78 ), smoothstep( 0.12, 0.2, stones ).mul( far.oneMinus() ) ), steel = float( 1 ).sub( soft( 0.1, abs( lane.sub( 0.85 ) ) ) ), under = float( 1 ).sub( soft( 0.2, abs( lane.sub( 0.85 ) ) ) );
	const boards = mix( vec3( 0.66, 0.41, 0.22 ), vec3( 0.75, 0.5, 0.28 ), fract( sin( floor( s.div( 1.1 ) ).mul( 12.9 ) ).mul( 437.5 ) ) ).mul( mix( float( 1 ), float( 0.5 ), step( 0.9, fract( s.div( 1.1 ) ) ).mul( far.oneMinus() ) ) );
	const base = haunted ? hauntedRoad( u, s, coast, edge ) : casino ? casinoRoad( u, s, coast, edge ) : summit ? mix( mix( plain, summitRoad( u, s, coast, edge, T ), step( 0.5, coast ) ), summitRoad( u, s, coast, edge, T ), aloft ) : bay ? mix( plain, paving( u, s ), deep ) : railway ? mix( mix( mix( mix( ballast, vec3( 0.075, 0.035, 0.02 ), tie ), boards, step( 0.5, coast ) ), vec3( 0.06, 0.04, 0.035 ), under ), vec3( 0.84, 0.87, 0.93 ), steel ) : plain;
	const dash = railway || haunted ? float( 0 ) : casino ? float( 1 ).sub( soft( 0.13, abs( u ) ) ).mul( soft( 0.5, fract( s.div( 6 ) ) ) ).mul( step( coast, 0.5 ) ) : float( 1 ).sub( soft( 0.13, abs( u ) ) ).mul( soft( 0.5, fract( s.div( 6 ) ) ) ).mul( summit ? aloft.oneMinus().mul( step( coast, 0.5 ) ) : float( 1 ) ), line = float( 1 ).sub( soft( 0.1, abs( edge.sub( 0.95 ) ) ) );
	const kerb = float( 1 ).sub( soft( 0.62, edge ) ), kerbs = haunted ? mix( mix( vec3( 1, 0.45, 0.08 ), vec3( 0.36, 0.17, 0.6 ), step( 0.5, fract( s.div( 3 ) ) ) ), vec3( 0.75, 0.5, 0.17 ), step( 0.5, coast ).mul( step( coast, 4.5 ) ) ) : casino ? mix( mix( vec3( 1, 0.12, 0.45 ), vec3( 0.1, 0.75, 1 ), step( 0.5, fract( s.div( 60 ) ) ) ), vec3( 1, 0.72, 0.18 ), step( 0.5, coast ) ) : summit ? mix( mix( vec3( 0.93, 0.2, 0.2 ), vec3( 1, 0.97, 0.92 ), step( 0.5, fract( s.div( 3 ) ) ) ), mix( vec3( 0.25, 0.5, 0.95 ), vec3( 1, 0.99, 0.96 ), step( 0.5, fract( s.div( 3 ) ) ) ), aloft ) : mix( vec3( 0.93, 0.2, 0.2 ), vec3( 1, 0.97, 0.92 ), step( 0.5, fract( s.div( 3 ) ) ) );
	const at = s.sub( 1.5 ), checks = step( abs( at ), 1.5 ), sq = floor( s.div( 0.75 ) ).add( floor( u.div( 0.75 ) ) ).mul( 0.5 ), check = mix( vec3( 0.06, 0.07, 0.12 ), vec3( 1 ), step( 0.25, fract( sq ) ) );
	const road = mix( mix( mix( base, vec3( 0.93, 0.93, 0.88 ), dash.max( haunted ? line.mul( step( coast, 0.5 ) ).mul( 0.6 ) : line ).mul( 0.9 ) ), kerbs, kerb ), check, checks );
	// (the wall: stripes; round the sharp bends arrows the way it goes)
	const v = attribute( 'up', 'float' ), way = step( 0, sharp ).mul( 2 ).sub( 1 ), arrow = step( 0.5, fract( s.add( abs( v.sub( 0.5 ) ).mul( 1.6 ) ).div( 2.4 ) ) ), stripes = step( 0.5, fract( s.div( 4 ) ) );
	const wall = summit ? mix( mix( mix( U.wall, vec3( 1, 0.97, 0.92 ), stripes ), mix( vec3( 1, 0.76, 0.1 ), vec3( 0.13, 0.13, 0.22 ), arrow ), step( 0.02, abs( sharp ) ) ), mix( mix( vec3( 0.9, 0.92, 1 ), vec3( 0.62, 0.72, 0.95 ), step( 0.72, fract( s.div( 2 ) ) ) ), mix( vec3( 0.25, 0.55, 1 ), vec3( 0.95, 0.98, 1 ), arrow ), step( 0.02, abs( sharp ) ) ), aloft ) : mix( mix( U.wall, haunted ? vec3( 0.22, 0.13, 0.33 ) : vec3( 1, 0.97, 0.92 ), stripes ), mix( vec3( 1, 0.76, 0.1 ), vec3( 0.13, 0.13, 0.22 ), arrow ), step( 0.02, abs( sharp ) ) );
	void way; void L;
	// (open ground: mottled, with little flowers, or shells, or sweets, all over it)
	const cell = uv().div( 2.6 ), id = floor( cell ), h1 = fract( sin( id.x.mul( 127.1 ).add( id.y.mul( 311.7 ) ) ).mul( 43758.5 ) ), h2 = fract( h1.mul( 57.3 ) ), spot = fract( cell ).sub( vec2( h1.mul( 0.5 ).add( 0.25 ), h2.mul( 0.5 ).add( 0.25 ) ) ).length(), fleck = step( spot, 0.055 ).mul( step( 0.45, h2 ) ).mul( U.cool.oneMinus() ), field = mix( mottled( U.field, uv() ).mul( 1.1 ), mix( vec3( 1, 0.97, 0.9 ), U.wall, step( 0.72, h1 ) ), fleck ), bed = mottled( vec3( 0.84, 0.71, 0.45 ), uv() ), open = bay ? mix( field, bed, deep ) : field;
	const m = toon( { rim: 0.1, colorNode: road.mul( is( 0 ) ).add( ( casino ? vec3( 0.05, 0.03, 0.12 ) : haunted ? mix( mottled( U.grass, uv() ).mul( 1.12 ), base.mul( 0.75 ), step( 0.5, coast ) ) : bay ? mix( mottled( U.grass, uv() ).mul( 1.12 ), bed, deep ) : summit ? mix( mottled( U.grass, uv() ).mul( 1.12 ), base.mul( 0.9 ).add( 0.06 ), step( 0.5, coast ) ) : mottled( U.grass, uv() ).mul( 1.12 ) ).mul( is( 1 ) ) ).add( wall.mul( is( 2 ) ) ).add( ( summit ? mix( mix( U.side, U.sideB, step( 0.5, fract( s.div( 6 ) ) ) ), mix( mix( vec3( 0.6, 0.65, 0.83 ), vec3( 0.7, 0.74, 0.9 ), step( 0.5, fract( s.div( 3 ) ) ) ), vec3( 0.45, 0.76, 0.98 ), step( 3.5, coast ).mul( step( coast, 5.5 ) ) ), aloft.max( step( 0.5, coast ) ) ) : mix( U.side, U.sideB, step( 0.5, fract( s.div( 6 ) ) ) ) ).mul( is( 3 ) ) ).add( ( casino ? base : haunted ? mix( field, base, step( 0.5, coast ) ) : mix( open, ice, slick ) ).mul( is( 4 ) ) ), side: THREE.DoubleSide } );
	// (its shaded side faces the ground, on a ceiling: light thrown up from there, or it'd be too dark to see the road)
	m.emissiveNode = m.emissiveNode.add( m.colorNode.mul( smoothstep( 0.25, - 0.6, normalWorld.y ) ).mul( 0.42 ) );
	if ( summit ) { // (a bridge is a stone at a time, as one comes to it; the ice has light in it, and so has the hall)

		const bridge = step( 3.5, coast ).mul( step( coast, 4.5 ) ), d = positionWorld.sub( cameraPosition ).length(), tile = fract( sin( floor( u.div( 2.4 ) ).mul( 12.9898 ).add( floor( s.div( 2.4 ) ).mul( 78.233 ) ) ).mul( 43758.5453 ) );
		m.opacityNode = mix( float( 1 ), step( d, tile.mul( 26 ).add( 66 ) ), bridge ); m.alphaTest = 0.5; m.emissiveNode = m.emissiveNode.add( m.colorNode.mul( aloft ).mul( mix( float( 0.1 ), float( 0.24 ), step( 2.5, coast ) ) ) ).add( vec3( 0.5, 0.85, 1 ).mul( bridge ).mul( smoothstep( 52, 72, d ) ).mul( 0.5 ) );

	}
	if ( bay ) m.emissiveNode = m.emissiveNode.add( m.colorNode.mul( deep ).mul( caustics( positionWorld ).mul( 0.5 ).add( 0.16 ) ) ); // (light from the waves far above, wandering over the bottom)
	if ( casino ) m.emissiveNode = m.emissiveNode.add( kerbs.mul( kerb ).mul( is( 0 ) ).mul( 0.7 ) ).add( wall.mul( is( 2 ) ).mul( 0.45 ) ).add( base.mul( is( 0 ) ).mul( 0.16 ) ); // (its edges are lights)
	if ( theme === 'hell' ) { const on = step( 0.5, coast ).mul( is( 0 ) ), floor4 = smoothstep( - 50, - 60, positionWorld.y ).mul( is( 1 ).add( is( 4 ) ) ), gap = step( 0.95, fract( s.div( 5 ) ) ).mul( on ).max( smoothstep( 0.014, 0.006, abs( mx_noise_float( vec3( uv().mul( 0.12 ), 4 ) ) ) ).mul( on.max( floor4 ) ) ); m.colorNode = mix( m.colorNode, planks, floor4 ).mul( gap.oneMinus() ); m.emissiveNode = m.emissiveNode.add( vec3( 1, 0.34, 0.04 ).mul( gap ) ).add( kerbs.mul( kerb ).mul( is( 0 ) ).add( wall.mul( is( 2 ) ) ).mul( step( 0.5, coast ) ).mul( 0.25 ) ); } // (slabs of black rock, alight between them)
	if ( haunted ) { const indoors = step( 0.5, coast ).mul( float( 1 ).sub( step( 4.5, coast ).mul( step( coast, 5.5 ) ) ) ), by = fract( s.sub( 7 ).div( 14 ).add( 0.5 ) ).sub( 0.5 ).mul( 14 ), pool = by.mul( by ).add( edge.mul( edge ) ).div( - 30 ).exp(); m.emissiveNode = m.emissiveNode.add( kerbs.mul( kerb ).mul( is( 0 ) ).mul( 0.35 ) ).add( wall.mul( is( 2 ) ).mul( 0.16 ) ).add( base.mul( is( 0 ).add( is( 1 ) ).add( is( 4 ) ) ).mul( indoors ).mul( pool.mul( vec3( 1.1, 0.7, 0.35 ) ).add( 0.38 ) ) ); } // (by candlelight)
	if ( space ) m.emissiveNode = m.emissiveNode.add( m.colorNode.mul( 0.5 ) ); // (its own light: so little of the sun's gets in)
	return m;

};

/** a bit at a time (ready.js) */
export function* growTrackView( scene, T ) {

	const root = new THREE.Group(), mat = roadMaterial( T.L, T.theme, T ), summit = T.theme === 'peaks', railway = T.theme === 'canyon', casino = T.theme === 'casino', haunted = T.theme === 'haunted', crossed = T.hazards.filter( ( q ) => q.kind === 'crossing' && ! q.car ).map( ( q ) => q.s ); scene.add( root );
	// (into the sea it goes on a bit, under the water; from a cliff's edge there's none)
	const SINK = 14, holes = T.holes.filter( ( g ) => g.w > 50 ).map( ( g ) => [ g.s, g.s + g.len ] ), pits = T.holes.filter( ( g ) => g.w <= 50 && ! T.inside( T.tubes, g.s ) ), none = [ ...T.waters.map( ( q ) => [ q.s + SINK, q.s + q.len - ( T.inside( T.tubes, q.s + q.len + 1 ) ? 0 : SINK ) ] ), ...T.airs.filter( ( q ) => ! q.w ).map( ( q ) => [ q.s, q.s + q.len ] ), ...[ ...T.tubes, ...T.bouncy ].map( ( q ) => [ q.s, q.s + q.len ] ) ], turns = [ ...T.fields, ...T.opens, ...( casino ? [ ...T.def.carpet, ...T.def.pinball, ...T.coasters ] : haunted ? T.def.room : summit ? [ ...T.def.room, ...T.def.look ] : [] ) ].flatMap( ( q ) => [ q.s, q.s + q.len ] ), sunk = ( s ) => { let k = 0; for ( const q of T.waters ) k = Math.max( k, Math.min( 1, ( s - q.s ) / SINK, ( q.s + q.len - s ) / SINK ) ); return - 3.4 * k; }, pieces = Math.ceil( T.N / PIECE );
	for ( let q = 0; q < pieces; q ++ ) {

		if ( q % 4 === 3 ) yield;
		const P = [], Nn = [], K = [], Uv = [], E = [], H = [], Up = [], Sl = [], I = [], a = q * PIECE, b = Math.min( T.N, a + PIECE );
		// (stations: each sample, and the very ends of a gap)
		const at = []; for ( let i = a; i <= b; i ++ ) at.push( i * T.STEP ); for ( const h of [ ...holes, ...none ] ) for ( const e of h ) if ( e > at[ 0 ] && e < at.at( - 1 ) ) at.push( e ); for ( const e of turns ) for ( const d of [ - 0.002, 0.002 ] ) if ( e + d > at[ 0 ] && e + d < at.at( - 1 ) ) at.push( e + d ); const mine = pits.filter( ( h ) => h.s < at.at( - 1 ) && h.s + h.len > at[ 0 ] ); for ( const h of mine ) for ( const e of [ h.s, h.s + h.len ] ) if ( e > at[ 0 ] && e < at.at( - 1 ) ) at.push( e ); at.sort( ( x, y ) => x - y );
		const rows = at.map( ( s ) => { const o = T.at( s === T.L ? 0 : s ), q = T.wrap( s ); if ( casino ) o.what = surfaceOf( T, q ); else if ( haunted ) o.what = floorOf( T, q ); else if ( summit ) o.what = heightOf( T, q ); o.field = !! T.inside( T.fields, q ); o.brink = !! T.inside( T.opens, q ); o.cut = crossed.some( ( c ) => Math.abs( c - q ) < 2.6 ); const way = T.short( q ); o.mouth = way && ! o.brink && q > way.from - 4 && q < way.to + 4 && way.open( q ) ? way.side : 0; o.side = o.brink ? o.w + 0.7 : o.wall; o.top = o.brink ? 0 : o.field ? 1.5 : WALL; return { s, o }; } );
		// a strip: from ( u, h ) to ( u, h ) across, all along; its normal across the road's own frame
		const strip = ( kind, p, r, n, open ) => {

			let last = - 1, u0 = 0, u1 = 0;
			for ( const { s, o } of rows ) {

				const A = p( o ), B = r( o ); u0 = A[ 0 ]; u1 = B[ 0 ]; const low = sunk( s ), first = P.length / 3, nn = n( o );
				for ( const [ [ u, h ], up ] of [ [ A, 0 ], [ B, 1 ] ] ) { for ( let c = 0; c < 3; c ++ ) P.push( [ o.x, o.y, o.z ][ c ] + o.r[ c ] * u + o.n[ c ] * ( h + low ) ); Nn.push( ...[ 0, 1, 2 ].map( ( c ) => o.r[ c ] * nn[ 0 ] + o.n[ c ] * nn[ 1 ] ) ); K.push( o.field && kind !== KIND.bank ? KIND.field : kind ); Uv.push( u, s ); E.push( o.w - Math.abs( u ) ); H.push( Math.abs( o.kr ) > 1 / 48 ? o.kr : 0 ); Up.push( up ); Sl.push( T.ice( s ) || - ( casino || haunted || summit ? o.what : railway && o.brink ? 1 : o.coast ?? 0 ) ); }
				if ( last >= 0 && ! none.some( ( [ x, y ] ) => { const m = ( s + was ) / 2; return m > x && m < y; } ) && ! ( open && holes.some( ( [ x, y ] ) => { const m = ( s + was ) / 2; return m > x && m < y; } ) ) && ! ( open === 2 && mine.some( ( h ) => { const m = ( s + was ) / 2, c = ( u0 + u1 ) / 2; return m > h.s && m < h.s + h.len && Math.abs( c - h.u ) < h.w; } ) ) ) I.push( last, last + 1, first, first, last + 1, first + 1 );
				last = first; was = s;

			}

		};
		let was = 0;
		const flat = () => [ 0, 1 ], deep = ( o ) => ( railway && o.brink ? 0.9 : DEEP + ( 0.9 - DEEP ) * o.ride ), off = ( o ) => o.side + ( o.brink ? - 1.2 : THICK + 0.6 * ( 1 - o.ride ) );
		if ( ! mine.length ) { strip( KIND.road, ( o ) => [ - o.w, 0 ], () => [ 0, 0 ], flat, true ); strip( KIND.road, () => [ 0, 0 ], ( o ) => [ o.w, 0 ], flat, true ); } else {

			// (round the pits: cut across wherever one begins or ends)
			const cut = [ ...new Set( [ - 99, 0, 99, ...mine.flatMap( ( h ) => [ h.u - h.w, h.u + h.w ] ) ] ) ].sort( ( x, y ) => x - y ), held = ( c, o ) => Math.max( - o.w, Math.min( o.w, c ) );
			for ( let c = 1; c < cut.length; c ++ ) strip( KIND.road, ( o ) => [ held( cut[ c - 1 ], o ), 0 ], ( o ) => [ held( cut[ c ], o ), 0 ], flat, 2 );

		}
		for ( const d of [ - 1, 1 ] ) {

			strip( KIND.verge, ( o ) => [ d * o.w, 0 ], ( o ) => [ d * o.side, 0 ], flat, true );
			const top = ( o ) => ( o.mouth === d || o.cut ? 0 : o.top ); /* (none where a shortcut leaves the road, or comes back to it) */
			strip( KIND.wall, ( o ) => [ d * o.side, 0 ], ( o ) => [ d * o.side, top( o ) ], () => [ - d, 0 ], false );
			strip( KIND.wall, ( o ) => [ d * o.side, top( o ) ], ( o ) => [ d * ( o.side + ( o.brink ? 0 : THICK ) ), top( o ) ], flat, false );
			strip( KIND.wall, ( o ) => [ d * ( o.side + ( o.brink ? 0 : THICK ) ), top( o ) ], ( o ) => [ d * ( o.side + ( o.brink ? 0 : THICK ) ), 0 ], () => [ d, 0 ], false );
			strip( KIND.bank, ( o ) => [ d * ( o.side + ( o.brink ? 0 : THICK ) ), 0 ], ( o ) => [ d * off( o ), - deep( o ) ], () => [ d, 0.2 ], true );

		}
		// (where it's off the ground, its underside)
		if ( rows.some( ( { s } ) => T.S[ Math.floor( s / T.STEP ) % T.N ].off ) ) {

			// (a coaster's: open right through where its planks are gone)
			const cut = [ ...new Set( [ - 99, 0, 99, ...mine.filter( ( h ) => h.every || T.inside( T.coasters, h.s ) ).flatMap( ( h ) => [ h.u - h.w, h.u + h.w ] ) ] ) ].sort( ( x, y ) => x - y ), held = ( c, o ) => Math.max( - off( o ), Math.min( off( o ), c ) );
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
	for ( const p of T.pads ) { const m = new THREE.Mesh( laid( p.s, p.len, p.u ?? 0, p.u === undefined ? T.at( p.s ).w - 0.7 : p.w ?? 1.6, () => ( T.mode( p.s, 0, 0 ) ? 0.14 : T.theme === 'peaks' && T.at( p.s ).y > 46 ? 0.17 : 0.05 ) ), padMat ); m.receiveShadow = true; root.add( m ); }
	// ---- ramps: planks up to the edge, the wedge's sides
	const plank = fract( uv().y.div( 1.1 ) ), rampMat = toon( { side: THREE.DoubleSide, colorNode: mix( mix( vec3( 0.95, 0.55, 0.16 ), vec3( 1, 0.8, 0.34 ), step( 0.5, fract( uv().y.div( 2.2 ) ) ) ), vec3( 0.42, 0.2, 0.07 ), step( 0.93, plank ) ) } );
	const cardMat = casino ? toon( { side: THREE.DoubleSide, colorNode: casinoRoad( uv().x, uv().y, float( 2 ), float( 9 ) ) } ) : null; if ( cardMat ) cardMat.emissiveNode = cardMat.emissiveNode.add( cardMat.colorNode.mul( 0.2 ) ); // (a card tipped up)
	for ( const q of T.airs ) if ( ! q.w ) for ( const e of [ q.s, q.s + q.len ] ) { // (where the road breaks off: its end)

		const o = T.at( e ), w = o.wall + THICK, g = new THREE.BufferGeometry(); g.setAttribute( 'position', new THREE.Float32BufferAttribute( [ T.place( e, - w, - 0.01 ), T.place( e, w, - 0.01 ), T.place( e, - w, - 6 ), T.place( e, w, - 6 ) ].flat(), 3 ) ); g.setAttribute( 'normal', new THREE.Float32BufferAttribute( Array( 4 ).fill( o.f ).flat(), 3 ) ); g.setAttribute( 'uv', new THREE.Float32BufferAttribute( [ - w, 0, w, 0, - w, 6, w, 6 ], 2 ) ); g.setIndex( [ 0, 2, 1, 1, 2, 3 ] ); const m = new THREE.Mesh( g, rampMat ); m.castShadow = true; root.add( m );

	}
	for ( const g of T.tops ) {

		if ( ! g.ramp || g.w ) continue; // (narrow ones: course-view.js)
		const w = T.at( g.s ).wall - 0.02, geos = [ laid( g.s, g.len, 0, w, ( k ) => 0.03 + k * g.rise ) ], e = g.s + g.len, o = T.at( e ), face = new THREE.BufferGeometry();
		face.setAttribute( 'position', new THREE.Float32BufferAttribute( [ T.place( e, - w, g.rise ), T.place( e, w, g.rise ), T.place( e, - w, - DEEP ), T.place( e, w, - DEEP ) ].flat(), 3 ) ); face.setAttribute( 'normal', new THREE.Float32BufferAttribute( Array( 4 ).fill( o.f ).flat(), 3 ) ); face.setAttribute( 'uv', new THREE.Float32BufferAttribute( [ - w, 0, w, 0, - w, 3, w, 3 ], 2 ) ); face.setIndex( [ 0, 2, 1, 1, 2, 3 ] );
		// (and the far side, where the road goes on)
		const f = e + ( g.gap ?? 0 ), back = face.clone(); back.attributes.position.array.set( [ T.place( f, - w, 0 ), T.place( f, w, 0 ), T.place( f, - w, - DEEP ), T.place( f, w, - DEEP ) ].flat() );
		const m = new THREE.Mesh( mergeGeometries( [ ...geos, face, ...( g.gap ? [ back ] : [] ) ] ), casino && T.inside( T.opens, g.s ) ? cardMat : rampMat ); m.castShadow = m.receiveShadow = true; root.add( m );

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
