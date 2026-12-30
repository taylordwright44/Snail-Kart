// Tuning a kart (game/tune.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getTrack } from '../src/game/tracks.js';
import { newKart, stepKart, bump, DT } from '../src/game/kart.js';
import { tuned, clean, point, spent, PRESETS, POINTS, EVEN } from '../src/game/tune.js';
import { drive } from './help.js';
const T = getTrack( 0 ), run = ( k, i, s ) => { for ( let t = 0; t < s; t += DT ) stepKart( T, k, i ); };
test( 'tuning: points kept to; each does what it says, and none is the one to have', () => {

	const reel = ( tune ) => { const k = newKart( 125 ); bump( T, k, { d: 125, u: 1.8, h: 0, vd: 0, vu: - 8, m: tuned( tune ).mass } ); return k.reel; }; assert.ok( reel( [ 3, 3, 6, 3, 0 ] ) > reel( EVEN ) * 1.4 );

	for ( const bad of [ null, [ 6, 6, 6, 6, 6 ], [ 3, 3 ], [ - 1, 3, 3, 3, 3 ], [ 3.5, 3, 3, 3, 2 ], 'x' ] ) assert.deepEqual( clean( bad ), EVEN ); assert.deepEqual( point( EVEN, 0, 1 ), EVEN, 'none left' ); assert.deepEqual( point( point( EVEN, 1, - 1 ), 0, 1 ), [ 4, 2, 3, 3, 3 ] ); for ( const [ n, p ] of PRESETS ) assert.ok( spent( p ) === POINTS && clean( p ).join() === p.join(), n );
	const to = ( l, s ) => { const k = newKart( 125, 0, tuned( l ) ); run( k, { steer: 0, gas: 1 }, s ); return k.v; }; assert.ok( to( [ 0, 6, 3, 3, 3 ], 0.8 ) > to( [ 6, 0, 3, 3, 3 ], 0.8 ) * 1.4 );
	const lap = ( l ) => [ 0, 1, 2, 3, 4, 5 ].reduce( ( t, i ) => t + [ 1, 2, 3 ].reduce( ( t, seed ) => t + drive( getTrack( i ), { seed, tune: tuned( l ) } ).t / 3, 0 ), 0 ), all = PRESETS.map( ( [ n, p ] ) => [ n, + lap( p ).toFixed( 1 ) ] ); console.log( JSON.stringify( all ) ); const l = all.map( ( q ) => q[ 1 ] ); assert.ok( Math.max( ...l ) / Math.min( ...l ) < 1.035 );

} );
