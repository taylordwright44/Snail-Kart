// Someone comes in while two others race: they watch, go from one to the other, hear a horn; whoever's in watches too; one leaves; the next race has them all.
// node tools/watch.mjs [folder]    (needs npm run dev)
import { openChrome, sleep } from './chrome.mjs';
const out = process.argv[ 2 ] ?? '/tmp', way = '&t=loop&lag=60', c = await openChrome( { size: '900,620', limit: 85 } ); let bad = 0;
const ok = ( v, what ) => { console.log( v ? 'ok  ' : 'BAD ', what ); if ( ! v ) bad ++; };
try {

	const page = 'http://localhost:5183/', a = await c.window( `${ page }?name=Ann&host=1${ way }`, 0 ); await a.until( '!!window.__sk?.session' ); const code = await a.ev( '__sk.session.code' );
	const join = async ( n, x ) => { const t = await c.window( `${ page }?name=${ n }&join=${ code }${ way }`, x ); await t.until( '!!window.__sk' ); await t.ev( `document.querySelector('.join button').click()` ); await t.until( '!!window.__sk?.session' ); return t; };
	const b = await join( 'Bo', 500 ), drive = ( t, s ) => t.ev( `import('/src/game/kart.js').then(m=>{__sk.G.auto=m.createDriver({skill:${ s }});0})` ), hud = ( t ) => t.ev( `(({watch,late,others,place,of,done,phase,speed,lap,order})=>({watch,late,others,place,of,done,phase,speed,lap,n:order.length}))(__sk.G.hud)` ), said = ( t ) => t.ev( `document.querySelector('#shout').innerText` );
	await a.ev( `document.querySelector('[data-a=laps][data-v="1"]').click();document.querySelector('[data-a=start]').click()` ); for ( const t of [ a, b ] ) await t.until( `__sk.G.M.state.phase==='race'` ); await drive( a, 1 ); await drive( b, 0.6 ); await sleep( 1500 );
	const d = await join( 'Cat', 1000 ); await d.until( `!!__sk.G.hud.watch`, 20000 ); const first = await said( d ); let h = await hud( d );
	ok( h.late && [ 'Ann', 'Bo' ].includes( h.watch ) && h.others === 2 && h.of === 2, 'Cat comes in: watching ' + JSON.stringify( h ) ); ok( /Race under way/.test( first ), 'and is told: ' + first.replace( /\n/g, ' / ' ) );
	ok( ( await hud( a ) ).n === 2 && await a.ev( `![...__sk.G.net.others.values()].find(o=>o.name==='Cat').shown` ), 'to the others they\'re not in it' );
	await sleep( 5000 ); if ( h.watch === 'Bo' ) { await d.ev( `__sk.G.input.keys.add('KeyE');0` ); await sleep( 200 ); await d.ev( `__sk.G.input.keys.delete('KeyE');0` ); await sleep( 400 ); } // (whoever's heard of first)
	await d.shot( `${ out }/watch-a.png` ); ok( /Watching Ann · click to switch/.test( await said( d ) ), await said( d ) );
	const near = ( t, n ) => t.ev( `(()=>{const G=__sk.G,o=[...G.net.others.values()].find(q=>q.name==='${ n }');return G.camera.position.distanceTo(G.views.get(o.id).pos)})()` );
	const press = async ( t, button ) => { for ( const type of [ 'mousePressed', 'mouseReleased' ] ) { await t.send( 'Input.dispatchMouseEvent', { type, button, clickCount: 1, x: 450, y: 330 } ); await sleep( 70 ); } };
	ok( await near( d, 'Ann' ) < 9, 'close behind Ann' ); await press( d, 'left' ); await sleep( 400 ); h = await hud( d ); ok( h.watch === 'Bo' && h.speed > 5 && await near( d, 'Bo' ) < 9, `a click: Bo, at ${ h.speed.toFixed( 0 ) } m/s` ); await d.shot( `${ out }/watch-b.png` );
	await press( d, 'right' ); await sleep( 200 ); ok( ( await hud( d ) ).watch === 'Ann', 'a right click: Ann again' ); await d.ev( `dispatchEvent(new KeyboardEvent('keydown',{code:'KeyD'}));0` ); await sleep( 400 ); ok( ( await hud( d ) ).watch === 'Bo', 'D, held: Bo, once' ); await d.ev( `dispatchEvent(new KeyboardEvent('keyup',{code:'KeyD'}));0` );
	for ( const t of [ a, b, d ] ) await t.ev( `import(performance.getEntriesByType('resource').map(e=>e.name).find(n=>n.includes('/src/game/audio.js'))).then(m=>{window.__horn=0;const f=m.sound.horn;m.sound.horn=(...q)=>{__horn++;f(...q)};0})` );
	await a.ev( `(()=>{const o=[...__sk.G.net.others.values()].find(q=>q.name==='Bo');Object.assign(__sk.G.kart,{d:o.shown.d+12,ghost:2});0})()` ); await sleep( 400 ); await press( a, 'middle' ); await sleep( 400 ); await press( d, 'middle' ); await sleep( 300 );
	const horns = ( await Promise.all( [ a, b, d ].map( ( t ) => t.ev( '__horn' ) ) ) ).join(); ok( horns === '1,1,1', 'Ann\'s horn, by the middle button: once, heard by all three; Cat has none: ' + horns );
	await a.ev( `Object.assign(__sk.G.kart,{d:__sk.G.route.laps[0].L-40,u:0,a:0,v:28,h:0});0` ); await a.until( '__sk.G.hud.done!==null', 9000 ); await sleep( 3600 ); h = await hud( a ); ok( h.watch === 'Bo' && ! h.late && h.others === 1, 'Ann, in: watching Bo' ); await a.shot( `${ out }/watch-in.png` );
	ok( ( await hud( d ) ).watch === 'Bo' && ( await hud( d ) ).others === 1, 'only Bo is left to watch' );
	await b.ev( `document.querySelector('[data-a=leave]').click()` ); await a.until( `__sk.G.net.others.size===1`, 8000 ); ok( true, 'Bo leaves in the middle of it' ); for ( const t of [ a, d ] ) await t.until( `__sk.G.hud.phase==='final'`, 9000 ); await sleep( 300 ); await d.shot( `${ out }/watch-final.png` );
	ok( await d.ev( `(l=>l.length===2&&/Ann/.test(l[0].innerText)&&/CPU/.test(l[1].innerText))(document.querySelectorAll('#results tbody tr'))` ), 'and it\'s over, nobody waiting for the CPU that drove on for Bo: ' + ( await d.ev( `document.querySelector('#results tbody').innerText` ) ).replace( /\s+/g, ' ' ) );
	await a.ev( `document.querySelector('#results [data-a=start]').click()` ); await d.until( `__sk.G.M.state.phase==='race'`, 20000 ); await d.ev( `__sk.G.input.keys.add('KeyW');0` ); await sleep( 1800 ); h = await hud( d ); ok( ! h.late && ! h.watch && h.of === 2 && h.speed > 8, 'the next race: Cat drives' );
	for ( const t of [ a, b, d ] ) ok( ! t.log.length, 'no errors ' + [ ...new Set( t.log ) ].join( ' ' ).slice( 0, 500 ) );

} catch ( e ) { bad ++; console.log( e.message ); } finally { await c.quit(); } process.exit( bad ? 1 : 0 );
