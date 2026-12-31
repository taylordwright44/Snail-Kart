// The portal and the road that goes up walls: pictures before, in and after it, on the loop, the wall and the ceiling; then driven, timed.
// node tools/portal.mjs [folder] [--webgl] [--to 2]    (--to: which track is through it, 1 if not said; needs npm run dev)
import { TRACKS } from '../src/game/tracks.js';
import { openChrome, sleep } from './chrome.mjs';
const out = process.argv[ 2 ] ?? '/tmp', old = process.argv.includes( '--webgl' ) ? '&webgl' : '', to = process.argv.includes( '--to' ) ? + process.argv[ process.argv.indexOf( '--to' ) + 1 ] : 1, c = await openChrome( { size: '1600,900', limit: 80 } ); let bad = 0; const ok = ( v, what ) => { console.log( v ? 'ok  ' : 'BAD ', what ); if ( ! v ) bad ++; };
try {

	const t = await c.tab( `http://localhost:5183/?name=Test${ old }${ to === 3 ? '&character=monkey' : '' }` ); console.log( 'loaded in', await t.until( '!!window.__sk || !!document.querySelector(".bad")', 40000 ), 'ms' ); if ( ! await t.ev( '!!window.__sk' ) ) throw new Error( t.log.join( '\n' ) );
	const press = async ( s ) => { await t.until( `!!document.querySelector('${ s }')` ); await t.ev( `document.querySelector('${ s }').click()` ); };
	await press( '[data-a=solo]' ); await sleep( 300 ); await t.shot( `${ out }/p-lobby.png` ); await t.ev( `Math.random=()=>${ ( to - 0.5 ) / ( TRACKS.length - 1 ) };0` ); /* (which tracks: picked anew by the switch) */ for ( const _ of [ 0, 1 ] ) { await press( '[data-a=portals]' ); await sleep( 150 ); } await press( '[data-a=start]' ); await t.until( `__sk.G.M.state.phase==='ready'&&!__sk.G.M.state.hold` ); await sleep( 900 ); await t.shot( `${ out }/p-start.png` ); ok( ! await t.ev( '!!__sk.G.gate.root.parent' ), 'no ring at the start' ); await t.until( `__sk.G.M.state.phase==='race'` );
	const L = JSON.parse( await t.ev( 'JSON.stringify(__sk.G.route.laps.map(l=>l.L))' ) ), A = L[ 0 ], B = L[ 1 ]; ok( await t.ev( '__sk.G.route.laps[0]!==__sk.G.route.laps[1]' ), 'lap 2 is on another track' ); ok( await t.ev( '__sk.G.M.state.route[1]' ) === to, 'the one asked for' );
	// (stood still at a place, and looked at)
	const at = async ( name, d, u = 0, more = {} ) => { await t.ev( `Object.assign(__sk.G.kart,${ JSON.stringify( { d, u, h: 0, a: 0, v: 0, w: 0, vh: 0, ground: true, slide: 0, boost: 0, ...more } ) });__sk.G.cam.snap=true;0` ); await sleep( 350 ); await t.shot( `${ out }/p-${ name }.png` ); };
	await at( 'far', A - 150 ); await at( 'open', A - 100 ); await at( 'near', A - 35, 3 ); await at( 'close', A - 6 ); await at( 'in', A + 2.5 ); ok( await t.ev( '__sk.G.main!==__sk.G.mine.at' ), 'the kart is through, my eye not yet' ); await at( 'through', A + 12 ); ok( await t.ev( '__sk.G.main===__sk.G.mine.at' ), 'both through' );
	for ( const k of [ 0.05, 0.15, 0.3, 0.5, 0.7, 0.9 ] ) await at( `there${ Math.round( k * 100 ) }`, A + B * k );
	// driven through both, every picture timed
	await t.ev( `import('/src/game/kart.js').then(m=>{ const G=__sk.G; Object.assign(G.kart,{d:${ A - 190 },u:0,a:0,v:28}); G.cam.snap=true; G.auto=m.createDriver(); let n=performance.now(); window.__f=[]; const f=()=>{ const q=performance.now(); __f.push([G.kart.d,q-n,__sk.engine.renderer.info.render.drawCalls,G.camera.position.distanceTo(G.mine.pos)]); n=q; requestAnimationFrame(f); }; f(); })` );
	await sleep( 9000 ); const F = JSON.parse( await t.ev( 'JSON.stringify(__f.slice(5))' ) ), some = ( a, b ) => { const x = F.filter( ( q ) => q[ 0 ] >= a && q[ 0 ] < b ).map( ( q ) => q[ 1 ] ).sort( ( p, q ) => p - q ), d = F.filter( ( q ) => q[ 0 ] >= a && q[ 0 ] < b ).map( ( q ) => q[ 2 ] ); return { frames: x.length, median: x[ x.length >> 1 ], worst: x.at( - 1 ), draws: Math.max( ...d ) }; };
	console.log( 'before it', JSON.stringify( some( A - 185, A - 170 ) ), '\nin view ', JSON.stringify( some( A - 170, A + 6 ) ), '\nafter   ', JSON.stringify( some( A + 6, A + 80 ) ) );
	ok( some( A - 170, A + 6 ).worst < 50, 'no stutter at it' );
	ok( ! t.log.length, 'no errors ' + [ ...new Set( t.log ) ].join( '\n' ).slice( 0, 1500 ) );

} catch ( e ) { bad ++; console.log( e.message ); } finally { await c.quit(); } process.exit( bad ? 1 : 0 );
