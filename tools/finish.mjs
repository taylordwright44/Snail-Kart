// In first, alone against the others: the results as they come in after. Their times go on from the race's, later than the winner's; no lap below nought; nobody's place is taken.
//   node tools/finish.mjs <out> (with `npm run dev` going)
import { openChrome, sleep } from './chrome.mjs';
const out = process.argv[ 2 ] ?? '.', c = await openChrome( { size: '1280,720', limit: 55 } ); let bad = 0; const ok = ( v, s ) => { if ( ! v ) bad ++; console.log( v ? 'ok  ' : 'BAD ', s ); };
try {

	const t = await c.tab( 'http://localhost:5183/?name=Test' ); await t.until( '!!window.__sk' ); await t.ev( `document.querySelector('[data-a=solo]').click()` ); await sleep( 900 );
	await t.ev( `__sk.G.act({type:'opts',opts:{track:0,laps:1}});__sk.G.act({type:'start'});0` ); await t.until( `__sk.G.M.state.phase==='race'`, 15000 ); await sleep( 5000 );
	// (nearly there: them a little ahead of the rest, who come in one by one, most of them once the results are up)
	await t.ev( `(()=>{const G=__sk.G,L=G.route.laps[0].L;Object.assign(G.kart,{d:L-25,u:0,h:0,a:0,v:34,w:0});G.bots.forEach((b,i)=>Object.assign(b.k,{d:L-90-i*45,u:0,h:0,a:0,v:30,w:0}));G.cam.snap=true;return 0})()` );
	const see = async () => JSON.parse( await t.ev( `JSON.stringify(__sk.G.hud.order.map(q=>[q.id,q.done,q.best]))` ) );
	await t.until( `__sk.G.M.state.phase==='final'`, 9000 ); const first = await see(); await t.until( `__sk.G.hud.order.every(q=>q.done!==null)`, 20000 ); await sleep( 200 ); const all = await see(), mine = all.find( ( q ) => q[ 0 ] === 'me' );
	console.log( all.map( ( q ) => `${ q[ 0 ] } ${ q[ 1 ].toFixed( 2 ) } (${ q[ 2 ]?.toFixed( 2 ) })` ).join( ' | ' ) ); await t.shot( `${ out }/finish.png` );
	ok( first[ 0 ][ 0 ] === 'me' && first.some( ( q ) => q[ 1 ] === null ), 'in first, others still out when the results come up' ); ok( all[ 0 ][ 0 ] === 'me', 'still first once all are in' );
	ok( all.every( ( q ) => q[ 1 ] >= mine[ 1 ] && q[ 2 ] > 0 && Math.abs( q[ 2 ] - q[ 1 ] ) < 0.5 ), 'their times are the race\'s, their laps too' ); ok( all.every( ( q, i ) => ! i || q[ 1 ] >= all[ i - 1 ][ 1 ] ), 'in the order they came' );
	ok( ! t.log.length, `no errors ${ t.log.join( '\n' ).slice( 0, 400 ) }` );

} catch ( e ) { bad ++; console.log( e.message ); } finally { await c.quit(); } process.exit( bad ? 1 : 0 );
