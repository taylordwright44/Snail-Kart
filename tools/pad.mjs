// Played by gamepad alone, a pretend one the browser takes for real (Linux): the menus, a race, the look back, a changed button, the rumble.
// node tools/pad.mjs [folder]    (needs npm run dev)
import { openChrome, sleep } from './chrome.mjs';
import { plug } from './pad.js';
const out = process.argv[ 2 ] ?? '/tmp', p = await plug(), c = await openChrome( { size: '1280,760', limit: 85 } );
let bad = 0; const ok = ( v, what ) => { console.log( v ? 'ok  ' : 'BAD ', what ); if ( ! v ) bad ++; };
try {

	const t = await c.tab( 'http://localhost:5183/?name=Test' ); await t.until( '!!window.__sk' );
	const at = () => t.ev( `(e=>e.dataset.a?e.dataset.a+':'+(e.dataset.v??''):e.dataset.pad?e.dataset.pad+':'+(e.dataset.v??''):e.id||e.tagName)(document.activeElement)` ), K = () => t.ev( `(({d,u,v,items})=>({d,u,v,n:items.length}))(__sk.G.kart)` ), put = ( o ) => t.ev( `Object.assign(__sk.G.kart,${ JSON.stringify( o ) });0` ), P = `__sk.G.input.pad`;
	await p.tap( 'a' ); await t.until( `${ P }.on`, 5000 ); console.log( await t.ev( `[...navigator.getGamepads()].filter(Boolean).map(g=>g.id+' '+g.mapping+' '+!!g.vibrationActuator).join()` ) );
	await sleep( 150 ); ok( await at() === 'solo:' && ! await t.ev( `document.querySelector('#title').hidden` ), 'the first press only shows where they are: ' + await at() ); await t.shot( `${ out }/pad-title.png` ); await p.tap( 'a' );
	await t.until( `__sk.G.M.state.phase==='lobby'&&!document.querySelector('#lobby').hidden` ); await sleep( 250 ); ok( await at() === 'track:0', 'the lobby: on the track: ' + await at() );
	const way = []; for ( let i = 0; i < 11; i ++ ) { await p.tap( 'down' ); way.push( await at() ); } ok( [ 'track:2', 'track:4', 'track:8' ].every( ( q ) => way.includes( q ) ) && way.some( ( q ) => q.startsWith( 'laps' ) ) && way.includes( 'start:' ), 'down through all of it to Start: ' + way.join( ' ' ) ); await t.shot( `${ out }/pad-lobby.png` );
	await p.tap( 'b' ); await sleep( 120 ); ok( await at() === 'resume:', 'B: the menu: ' + await at() ); for ( let i = 0; i < 12 && await at() !== 'open:'; i ++ ) await p.tap( 'down' ); ok( await at() === 'open:', 'down to Controller' ); await p.tap( 'a' ); await sleep( 120 );
	ok( await at() === 'bind:gas,0', 'its panel: ' + await at() ); await t.shot( `${ out }/pad-panel.png` );
	// (the drift on LB, and the look back, which had it, on what the drift had)
	await p.tap( 'down' ); await p.tap( 'down' ); ok( await at() === 'bind:drift,0', 'to the drift' ); await p.tap( 'a' ); await sleep( 120 ); await t.shot( `${ out }/pad-ask.png` ); await p.tap( 'lb' ); await sleep( 100 ); ok( await t.ev( `(b=>b.drift[0]==='b4'&&b.look[0]==='b5')(${ P }.binds)` ), 'LB drifts now, RB looks back' ); ok( await t.ev( `JSON.parse(localStorage['snailkart.pad']).drift[0]==='b4'` ), 'and it\'s kept' );
	await t.ev( `document.querySelector('[data-pad=usual]').click()` ); ok( await t.ev( `${ P }.binds.drift[0]==='b5'` ), 'reset' );
	for ( let i = 0; i < 12 && await at() !== 'rumble'; i ++ ) await p.tap( 'down' ); p.felt.length = 0; await p.tap( 'left' ); await sleep( 250 ); ok( await at() === 'rumble' && p.felt.some( ( [ a ] ) => a > 0.3 ), 'the rumble slider, and a taste of it: ' + p.felt.slice( 0, 2 ).join( ' / ' ) ); await p.tap( 'right' ); await p.tap( 'b' ); await p.tap( 'b' ); await sleep( 150 ); ok( await t.ev( `document.querySelector('#menu').hidden&&document.querySelector('#pads').hidden` ), 'B, B: back in the lobby' );
	await t.ev( `document.querySelector('[data-a=collide]').click()` ); await p.tap( 'menu' ); await t.until( `__sk.G.M.state.phase!=='lobby'`, 3000 ); ok( true, 'Start starts it' );
	await t.until( `__sk.G.M.state.phase==='race'` ); p.hold( 'rt' ); await sleep( 1500 ); let k = await K(); ok( k.v > 12, `RT goes (${ k.v.toFixed( 1 ) } m/s)` );
	await put( { u: 0, a: 0 } ); p.push( 'lx', 1 ); await sleep( 300 ); p.push( 'lx', 0 ); ok( ( await t.ev( '__sk.G.kart.a' ) ) > 0.03, 'the stick steers' );
	await put( { u: 0, a: 0, items: [ { id: 'banana', wait: 0, uses: 1 } ] } ); p.hold( 'lb' ); await sleep( 220 ); ok( await t.ev( `(()=>{const G=__sk.G,o=G.route.at(G.kart.d),V=G.mine.pos.clone();G.camera.getWorldDirection(V);return V.x*o.f[0]+V.y*o.f[1]+V.z*o.f[2]<-0.6})()` ) && ! await t.ev( '__sk.G.kart.held' ), 'LB looks back, and doesn\'t drift' ); await t.shot( `${ out }/pad-back.png` ); await p.tap( 'y' ); ok( ( await K() ).n === 0, 'Y fires while it does' ); p.hold( 'lb', 0 );
	await put( { d: 100, u: 0, a: 0, v: 22, boost: 0, coins: 0 } ); await sleep( 1200 ); console.log( '     just driving: shaking', await t.ev( '[__sk.engine.speedFx.rush.toFixed(2),__sk.G.kart.v.toFixed(1)].join(" at ")' ) );
	await put( { d: 100, u: 0, a: 0, v: 40, boost: 3 } ); p.felt.length = 0; await sleep( 700 ); const f = p.felt.slice(); ok( f.length > 3 && f.every( ( [ a, b ] ) => a < 0.05 || a <= b ) && f.some( ( [ , b ] ) => b > 0.1 ), `boosting: the light motor (${ f.slice( - 2 ).join( ' / ' ) }), ${ f.length } times` );
	await put( { boost: 0, v: 15 } ); p.felt.length = 0; await sleep( 250 );
	await t.ev( `(()=>{const G=__sk.G,k=G.kart;G.hear({k:'use',q:{id:'zz',kind:'seeker',by:'bot0',d:k.d-14,u:k.u,h:0,vd:70,at:'me'}});return 0})()` ); await sleep( 1200 ); ok( p.felt.some( ( [ a ] ) => a > 0.6 ), `hit: the heavy one (${ Math.max( 0, ...p.felt.map( ( q ) => q[ 0 ] ) ) })` );
	await p.tap( 'menu' ); await sleep( 150 ); ok( await at() === 'resume:', 'Start: the menu' ); p.felt.length = 0; await sleep( 400 ); ok( p.felt.every( ( [ a, b ] ) => a + b < 0.05 ), 'no rumble in it' ); await p.tap( 'a' ); await sleep( 100 ); ok( await t.ev( `document.querySelector('#menu').hidden` ), 'A: back in the race' );
	await put( { d: 300, u: 6, a: 1.2, v: 0 } ); await p.tap( 'view' ); k = await K(); ok( Math.abs( k.u ) < 4, 'View: back on the road' );
	ok( await t.ev( '!!__sk.music.playing' ), 'the music plays, with nothing but the gamepad touched' );
	ok( ! t.log.length, 'no errors ' + [ ...new Set( t.log ) ].join( ' ' ).slice( 0, 600 ) );

} catch ( e ) { bad ++; console.log( e.message ); } finally { p.out(); await c.quit(); } process.exit( bad ? 1 : 0 );
