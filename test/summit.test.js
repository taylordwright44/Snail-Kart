// Shell Summit: the storm, the palace over the clouds, the flight, the slide home.
import test from 'node:test';
import assert from 'node:assert/strict';
import { getTrack } from '../src/game/tracks.js';
import { DT, newKart, stepKart } from '../src/game/kart.js';
import { clock } from '../src/game/course.js';

const T = getTrack( 2 ), C = T.def.clouds, of = ( l, look ) => T.def[ l ].find( ( q ) => q.look === look ), hall = of( 'room', 'hall' ), tower = of( 'room', 'tower' ), chain = of( 'look', 'chain' ), slide = of( 'look', 'slide' ), drop = T.airs.at( - 1 );
const hold = ( k, u ) => ( { steer: Math.max( - 1, Math.min( 1, ( Math.atan2( u - k.u, 14 ) - k.a ) * 2.5 + T.at( k.d ).kr * k.v ) ), gas: 1 } );
test( 'up through the clouds once, and down once', () => { let n = 0; for ( let s = 1; s < T.L; s += 1 ) if ( T.at( s ).y > C !== T.at( s - 1 ).y > C ) n ++; assert.equal( n, 2 ); assert.ok( T.at( chain.s ).y < C && T.at( chain.s + chain.len ).y > C + 40 ); assert.ok( T.at( drop.s ).y > C && T.at( drop.s + drop.len ).y < 40 ); for ( let s = chain.s + chain.len; s < drop.s; s += 5 ) assert.ok( T.at( s ).y > C + 15, `${ s }` ); } );
test( 'two songs: the palace\'s from the top of the chain till one falls through the clouds', () => { for ( const [ s, name ] of [ [ 5, 'peaks' ], [ chain.s + 60, 'peaks' ], [ chain.s + chain.len, 'palace' ], [ hall.s, 'palace' ], [ slide.s + 200, 'palace' ], [ drop.s + drop.len, 'peaks' ], [ - 20, 'peaks' ] ] ) assert.equal( T.song( s ), name, `${ s }` ); } );
test( 'the hall: ice only in its canal; a way through the middle with no hole in it; the guardians\' hammers and the pillars come and go', () => {

	const q = T.def.ice.find( ( i ) => i.from !== undefined ), m = hall.s + 150; assert.ok( T.ice( m, ( q.from + q.to ) / 2 ) > 0.9 ); assert.equal( T.ice( m, - 4 ), 0 );
	for ( const h of T.holes ) if ( h.s > hall.s && h.s < hall.s + hall.len ) assert.ok( h.u - h.w > q.from - 0.5 && h.u + h.w < q.to + 0.5, `a crack out of the canal at ${ h.s }` );
	const at = {}; for ( const h of T.hazards ) if ( h.look === 'guardian' || h.look === 'pillar' ) { let safe = 0, near = 0; for ( let t = 0; t < h.every; t += 0.05 ) { T.where( h, t, at ); if ( h.look === 'guardian' ? at.h > 3 : Math.abs( at.u ) > 4 ) safe ++; else near ++; } assert.ok( safe > 10 && near > 4, `${ h.look } ${ h.s }: ${ safe } / ${ near }` ); }

} );
test( 'the tower goes up, the slide down, and who lets go of the wheel on either stays on', () => {

	assert.ok( T.at( tower.s + tower.len ).y - T.at( tower.s ).y > 30 ); assert.ok( T.at( slide.s ).y - T.at( slide.s + slide.len ).y > 60 );
	for ( const q of [ tower, slide ] ) for ( const steer of [ - 0.4, 0, 0.4 ] ) { clock.t = 0; const k = newKart( q.s + 6, 0 ); k.v = 30; for ( let i = 0; i < 120 * 8; i ++ ) { clock.t += DT; stepKart( T, k, { steer, gas: 1 } ); assert.ok( ! k.out, `${ q.look } ${ steer }` ); } } clock.t = 0;

} );
test( 'the shortcut\'s shorter, its rails hold, and it leads back to the road', () => {

	const q = T.shorts.find( ( x ) => x.look === 'links' ); let long = 0; for ( let s = q.s; s < q.s + q.len; s ++ ) { const a = T.place( s, q.u( s ), 0 ), b = T.place( s + 1, q.u( s + 1 ), 0 ); long += Math.hypot( b[ 0 ] - a[ 0 ], b[ 2 ] - a[ 2 ] ); } assert.ok( long < q.len - 35, `${ long } of ${ q.len }` );
	for ( const lean of [ - 0.25, 0, 0.25 ] ) { clock.t = 0; const k = newKart( q.s - 20, - 6 ); k.v = 36; for ( let i = 0; i < 120 * 14 && k.d < q.s + q.len + 20; i ++ ) { const s = T.wrap( k.d ), e = k.d + 14; clock.t += DT; stepKart( T, k, s > q.s && s < q.s + q.len - 14 ? { steer: Math.max( - 1, Math.min( 1, ( Math.atan2( q.u( e ) - k.u, 14 * q.far( e ) ) - k.a ) * 2.5 + q.bend( e ) * k.v + lean ) ), gas: 1 } : hold( k, - 5 ) ); assert.ok( ! k.out, `${ lean }: off at ${ ( k.d - q.s ).toFixed( 0 ) }` ); } assert.ok( k.d > q.s + q.len, `${ lean }: ${ k.d - q.s }` ); } clock.t = 0;

} );
test( 'over the chain: flown on all the way, or down onto it and up it on wheels; neither is the slow way, and nobody is set down who did not ask', () => {

	const a = T.airs.find( ( q ) => q.land ), go = ( lift ) => { clock.t = 0; const k = newKart( a.s - 60, 0 ); Object.assign( k, { v: 42, h: 6, wings: true } ); let t = 0, flew = 0, drove = 0; while ( k.d < a.s + a.len + 20 && t < 30 ) { const u = lift < 0 ? 0 : T.hoop( k.d )?.u ?? 0, h = T.hoop( k.d )?.h ?? 5; clock.t += DT; t += DT; stepKart( T, k, { ...hold( k, u ), lift: lift < 0 ? - 1 : Math.max( - 1, Math.min( 1, ( h - k.h ) * 0.7 ) ) } ); assert.ok( ! k.out ); if ( k.d > a.s + 40 && k.d < a.s + a.len - 20 ) { if ( k.mode === 2 ) flew ++; else drove ++; } } assert.ok( k.d >= a.s + a.len, 'there' ); return { t, flew, drove }; };
	const fly = go( 1 ), drive = go( - 1 ); assert.equal( fly.drove, 0 ); assert.equal( drive.flew, 0 ); assert.ok( Math.abs( fly.t - drive.t ) < 2.5, `flown ${ fly.t }, driven ${ drive.t }` ); clock.t = 0;
	for ( let s = a.s; s < a.s + a.len; s += 5 ) assert.ok( T.span( s ) >= T.wall( s ) - 1e-9 ); assert.ok( T.span( a.s + a.len - 1 ) < T.wall( a.s + a.len - 1 ) + 0.5 );

} );
