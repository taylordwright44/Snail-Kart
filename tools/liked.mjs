// The lobby's settings, changed by clicks, come back after a reload: hosting, and alone.
// node tools/liked.mjs    (needs npm run dev)
import { openChrome, sleep } from './chrome.mjs';
const c = await openChrome( { size: '900,760', limit: 60 } ); let bad = 0; const ok = ( v, what ) => { console.log( v ? 'ok  ' : 'BAD ', what ); if ( ! v ) bad ++; };
try {

	const a = await c.tab( 'http://localhost:5183/?name=Ann' ), press = async ( s ) => { await a.until( `!!document.querySelector('${ s }')&&!document.querySelector('${ s }').disabled` ); await a.ev( `document.querySelector('${ s }').click()` ); await sleep( 120 ); };
	const now = () => a.ev( `JSON.stringify({...__sk.G.M.state.opts,pub:__sk.session?.config.public,voice:__sk.session?.config.voice,auto:__sk.session?.autoAccept,ask:__sk.session?.config.ask})` ), host = async () => { await a.until( `!!window.__sk&&!document.querySelector('#title').hidden` ); await press( '#title [data-a=host]' ); await a.until( '!!__sk.session', 15000 ); await sleep( 300 ); }, again = async () => { await a.send( 'Page.reload' ); await sleep( 1500 ); };
	await host(); console.log( '     first:', await now() ); for ( const s of [ '[data-a=track][data-v="3"]', '[data-a=laps][data-v="5"]', '[data-a=speed][data-v="2"]', '[data-a=portals]', '[data-a=collide]', '[data-a=salts][data-v="1"]', '[data-a=salts][data-v="1"]', '[data-a=cpus][data-v="1"]', '[data-a=fill]', '[data-a=pub]', '[data-a=voiceOn]', '[data-a=auto]' ] ) await press( `#lobby ${ s }` );
	const set = await now(), o = JSON.parse( set ); ok( o.track === 3 && o.laps === 5 && o.speed === 2 && ! o.portals && ! o.collide && o.salts === 5 && o.cpus === 1 && ! o.fill && o.pub && o.voice && ! o.auto && o.ask, 'all changed: ' + set );
	await again(); await host(); ok( await now() === set, 'hosting again, after a reload: all as it was: ' + await now() );
	await press( '#lobby [data-a=salted]' ); await again(); await a.until( `!!window.__sk&&!document.querySelector('#title').hidden` ); await press( '#title [data-a=solo]' ); await sleep( 200 ); const l = JSON.parse( await now() ); ok( l.track === 3 && l.laps === 5 && l.speed === 2 && l.salted === false && l.salts === 5, 'and alone: ' + JSON.stringify( l ) );
	ok( ! a.log.length, 'no errors ' + [ ...new Set( a.log ) ].join( ' ' ).slice( 0, 400 ) );

} catch ( e ) { bad ++; console.log( e.message ); } finally { await c.quit(); } process.exit( bad ? 1 : 0 );
