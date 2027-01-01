// The land about each track: never through the road, water under the jump, nothing growing on it; and everything that stands there can be made
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TRACKS, getTrack } from '../src/game/tracks.js';
import { landOf, mawsOf } from '../src/render/world.js';
import { funnelOf } from '../src/game/whirl.js';
import { THEMES } from '../src/render/themes.js';
import { KINDS } from '../src/render/props.js';

for ( const [ i, def ] of TRACKS.entries() ) test( `${ def.name }: the ground stays under the road, as it's drawn`, () => {

	const T = getTrack( i ), land = landOf( T ), C = 4, x0 = land.box.x0 - 90, z0 = land.box.z0 - 90, memo = new Map();
	const h = ( a, b ) => { const k = a * 9999 + b; if ( ! memo.has( k ) ) memo.set( k, land.heightAt( x0 + a * C, z0 + b * C ) ); return memo.get( k ); };
	const maws = T.def.shaft?.length ? mawsOf( T ) : []; let worst = - 9, where; for ( let s = 0; s < T.L; s += 2 ) for ( let u = - 44; u <= 44; u += 1 ) { const o = T.at( s ); if ( Math.abs( u ) > o.wall || o.y > 40 || land.hill?.under( s ) || T.S[ Math.floor( s / T.STEP ) % T.N ].under || maws.some( ( q ) => Math.hypot( o.x - q.x, o.z - q.z ) < q.R + 4 ) ) continue; /* (none: where it's deep in it, or a shaft goes down) */ const [ x, y, z ] = T.place( s, u, 0 ), a = ( x - x0 ) / C, b = ( z - z0 ) / C, m = Math.floor( a ), n = Math.floor( b ), p = a - m, q = b - n, g = p > q ? h( m, n ) * ( 1 - p ) + h( m + 1, n ) * ( p - q ) + h( m + 1, n + 1 ) * q : h( m, n ) * ( 1 - q ) + h( m, n + 1 ) * ( q - p ) + h( m + 1, n + 1 ) * p; if ( g - y > worst ) { worst = g - y; where = [ s, u ]; } }
	assert.ok( worst < - 0.05, `${ worst } at ${ where }` );
	// (a road through a mountain: that's over it, all of it, but for a few m where it goes in and comes out)
	if ( land.hill ) { const { a, b, half, high, lev } = land.hill; for ( let s = a + 14; s < b - 14; s += 4 ) for ( let k = - 1; k <= 1; k += 0.25 ) { const u = k * ( half( s, k ) + 2 ), [ x, y, z ] = lev( s, u, high( s ) + 2 ); assert.ok( land.heightAt( x, z ) > y, `the mountain's too low over ${ s.toFixed( 0 ) } ${ u.toFixed( 0 ) }: ${ land.heightAt( x, z ).toFixed( 0 ) } for ${ y.toFixed( 0 ) }` ); } }
	// (and well down under where there's none)
	for ( const q of T.holes ) { const u = q.w > 50 ? 0 : q.u, [ x, y, z ] = T.place( q.s + q.len / 2, u, 0 ); if ( y < 30 && ! ( y < T.def.under ) ) assert.ok( land.heightAt( x, z ) < y - 3, `${ q.s }` ); }
	for ( const q of T.opens ) { const [ x, y, z ] = T.place( q.s + q.len / 2, T.wall( q.s + q.len / 2 ) - 1, 0 ); if ( y < 30 ) assert.ok( land.heightAt( x, z ) < y - 6, `${ q.s }: ${ land.heightAt( x, z ) } ${ y }` ); }
	if ( T.def.lake ) for ( const g of T.tops.filter( ( q ) => q.gap && Math.abs( q.s - T.def.lake.s ) < 40 ) ) assert.ok( land.heightAt( ...T.place( g.s + g.len + g.gap / 2, 0, 0 ).filter( ( _, k ) => k !== 1 ) ) < - 2 );

} );
test( 'the whirlpool: its water just under the road all the way down; and the sea is deep wherever the road is', () => {

	const T = getTrack( TRACKS.findIndex( ( t ) => t.whirl ) ), f = funnelOf( T ), land = landOf( T ); assert.ok( f && f.end - f.s > 300 );
	for ( let s = f.s; s < f.end - 50; s += 3 ) for ( const k of [ - 1, 0, 1 ] ) { const [ x, y, z ] = T.place( s, k * T.wall( s ), 0 ), d = y - f.y( Math.hypot( x - f.x, z - f.z ) ); assert.ok( d > - 0.1 && ( s < f.s + 90 || d < 8 ) /* (till it leans, its inner edge is out over the drop) */, `${ s } ${ k }: ${ d }` ); }
	let deep = 0; for ( let s = 0; s < T.L; s += 5 ) { const o = T.at( s ); if ( o.y > - 40 ) continue; deep ++; assert.ok( land.heightAt( o.x, o.z ) < o.y, `${ s }` ); } assert.ok( deep * 5 > 1500 );
	assert.equal( TRACKS.filter( ( _, i ) => funnelOf( getTrack( i ) ) ).length, 1 );

} );
test( 'everything a place grows can be made, and its size is known', () => { for ( const { theme } of TRACKS ) for ( const k of new Set( THEMES[ theme ].trees ) ) { const g = mergeGeometries( KINDS[ k ]() ); assert.ok( g.attributes.own && g.attributes.color, k ); g.computeBoundingBox(); assert.equal( THEMES[ theme ].sizes[ k ]?.length, 3, k ); } } );
