// The land about each track: never through the road, water under the jump, nothing growing on it; and everything that stands there can be made
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TRACKS, getTrack } from '../src/game/tracks.js';
import { landOf } from '../src/render/world.js';
import { THEMES } from '../src/render/themes.js';
import { KINDS } from '../src/render/props.js';

for ( const [ i, def ] of TRACKS.entries() ) test( `${ def.name }: the ground stays under the road, as it's drawn`, () => {

	const T = getTrack( i ), land = landOf( T ), C = 4, x0 = land.box.x0 - 90, z0 = land.box.z0 - 90, memo = new Map();
	const h = ( a, b ) => { const k = a * 9999 + b; if ( ! memo.has( k ) ) memo.set( k, land.heightAt( x0 + a * C, z0 + b * C ) ); return memo.get( k ); };
	let worst = - 9, where; for ( let s = 0; s < T.L; s += 2 ) for ( let u = - 44; u <= 44; u += 1 ) { const o = T.at( s ); if ( Math.abs( u ) > o.wall || o.y > 40 ) continue; const [ x, y, z ] = T.place( s, u, 0 ), a = ( x - x0 ) / C, b = ( z - z0 ) / C, m = Math.floor( a ), n = Math.floor( b ), p = a - m, q = b - n, g = p > q ? h( m, n ) * ( 1 - p ) + h( m + 1, n ) * ( p - q ) + h( m + 1, n + 1 ) * q : h( m, n ) * ( 1 - q ) + h( m, n + 1 ) * ( q - p ) + h( m + 1, n + 1 ) * p; if ( g - y > worst ) { worst = g - y; where = [ s, u ]; } }
	assert.ok( worst < - 0.05, `${ worst } at ${ where }` );
	// (and well down under where there's none)
	for ( const q of T.holes ) { const u = q.w > 50 ? 0 : q.u, [ x, y, z ] = T.place( q.s + q.len / 2, u, 0 ); if ( y < 30 ) assert.ok( land.heightAt( x, z ) < y - 3, `${ q.s }` ); }
	for ( const q of T.opens ) { const [ x, y, z ] = T.place( q.s + q.len / 2, T.wall( q.s + q.len / 2 ) - 1, 0 ); if ( y < 30 ) assert.ok( land.heightAt( x, z ) < y - 6, `${ q.s }: ${ land.heightAt( x, z ) } ${ y }` ); }
	if ( T.def.lake ) for ( const g of T.tops.filter( ( q ) => q.gap && Math.abs( q.s - T.def.lake.s ) < 40 ) ) assert.ok( land.heightAt( ...T.place( g.s + g.len + g.gap / 2, 0, 0 ).filter( ( _, k ) => k !== 1 ) ) < - 2 );

} );
test( 'everything a place grows can be made, and its size is known', () => { for ( const { theme } of TRACKS ) for ( const k of new Set( THEMES[ theme ].trees ) ) { const g = mergeGeometries( KINDS[ k ]() ); assert.ok( g.attributes.own && g.attributes.color, k ); g.computeBoundingBox(); assert.equal( THEMES[ theme ].sizes[ k ]?.length, 3, k ); } } );
