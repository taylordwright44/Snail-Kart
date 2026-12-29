// The host's options and voice, over the real network, in two windows: talk held and heard, the menu's list, kick, ban, let back in; and the mouse.
// node tools/host.mjs [folder]    (needs npm run dev; a made-up microphone, nothing's heard)
import { openChrome, sleep } from './chrome.mjs';
const out = process.argv[ 2 ] ?? '/tmp', c = await openChrome( { size: '900,620', limit: 75, flags: [ '--mute-audio', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required' ] } ); let bad = 0;
const ok = ( v, what ) => { console.log( v ? 'ok  ' : 'BAD ', what ); if ( ! v ) bad ++; }, soon = ( t, x, ms = 8000 ) => t.until( x, ms ).then( () => true, () => false ), press = ( t, s ) => t.ev( `document.querySelector('${ s }').click()` );
const key = ( t, code, down ) => t.send( 'Input.dispatchKeyEvent', { type: down ? 'keyDown' : 'keyUp', code, key: code } ), mouse = ( t, type, button = 'left' ) => t.send( 'Input.dispatchMouseEvent', { type, x: 450, y: 330, button, clickCount: 1 } );
try {

	const a = await c.window( 'http://localhost:5183/?name=Ann&host=1', 0 ); await a.until( '!!window.__sk?.session' ); const code = await a.ev( '__sk.session.code' );
	const join = async ( t ) => { await t.until( '!!window.__sk' ); await press( t, '.join button' ); }, b = await c.window( `http://localhost:5183/?name=Bo&character=monkey&join=${ code }`, 910 ); await join( b ); await b.until( '!!window.__sk?.session' ); const id = await b.ev( '__sk.session.me' );
	await press( a, '[data-a=start]' ); await a.until( `__sk.G.M.state.phase==='race'` );
	// ---- the mouse
	const give = () => a.ev( `__sk.G.kart.items=[{id:'bubble',wait:0,uses:1}];window.__menu=null;addEventListener('contextmenu',e=>{__menu=e.defaultPrevented});0` );
	await give(); await mouse( a, 'mousePressed' ); await mouse( a, 'mouseReleased' ); ok( await soon( a, '__sk.G.kart.bubble>0', 1500 ), 'a click uses the item' );
	await give(); await mouse( a, 'mousePressed', 'right' ); await mouse( a, 'mouseReleased', 'right' ); await sleep( 200 ); ok( await a.ev( '__menu===true&&__sk.G.kart.items.length===1' ), 'a right click: no menu, and nothing used' );
	// ---- voice
	ok( await soon( b, `!document.querySelector('#talk').hidden` ), 'the talk button is there' ); await b.shot( `${ out }/host-talk.png` ); await a.shot( `${ out }/host-chat.png` ); await mouse( b, 'mousePressed' ); await mouse( b, 'mouseReleased' ); await key( b, 'KeyT', true );
	ok( await soon( a, `!!document.querySelector('.board [data-id="${ id }"].talking')`, 12000 ), 'Bo holds T: Ann hears, and sees who it is' ); await key( b, 'KeyT', false ); ok( await soon( a, `!document.querySelector('.board [data-id="${ id }"].talking')` ), 'and lets go: quiet' );
	// ---- the menu, in the race
	const open = () => press( a, '#menu-btn' ); await open(); await soon( a, `!!document.querySelector('#mlist [data-a=mute]')` ); await press( a, '#mlist [data-a=manage]' ); await sleep( 200 ); await a.shot( `${ out }/host-menu.png` );
	ok( await a.ev( `['pass','kick','ban'].every(q=>document.querySelector('#mlist [data-a='+q+']'))&&!document.querySelector('#menu [data-a=end]').hidden` ), 'make host, kick, ban, end, in the menu' );
	await press( a, '#mlist [data-a=ban]' ); ok( await soon( b, `!document.querySelector('#over').hidden` ), 'banned: Bo is out: ' + await b.ev( `document.querySelector('#over p').textContent` ) ); ok( await soon( a, `!!document.querySelector('#mlist [data-a=unban]')` ), 'and listed, to be let back in' );
	await press( a, '#mlist [data-a=unban]' ); await sleep( 300 ); await b.send( 'Page.reload' ); await sleep( 1200 ); await join( b ); ok( await soon( b, '!!window.__sk?.session', 12000 ), 'let back in, Bo joins again' );
	await soon( a, `!document.querySelector('#menu [data-a=end]').hidden` ); await press( a, '#menu [data-a=end]' ); ok( await soon( b, `!document.querySelector('#over').hidden` ), 'ended for everyone' );
	for ( const t of [ a, b ] ) ok( ! t.log.length, 'no errors ' + [ ...new Set( t.log ) ].join( ' ' ).slice( 0, 400 ) );

} catch ( e ) { bad ++; console.log( e.message ); } finally { await c.quit(); } process.exit( bad ? 1 : 0 );
