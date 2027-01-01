// Two players in two windows of one browser (no internet; --netlib: over the real one): hosted, joined, a lap raced; is each where the other sees them?
// --portal: set down before a portal, and through it one after the other.
// node tools/two-players.mjs [folder] [--netlib] [--portal]    (needs npm run dev)
import { openChrome, sleep } from './chrome.mjs';
const out = process.argv[ 2 ] ?? '/tmp', way = process.argv.includes( '--netlib' ) ? '' : '&t=loop&lag=60', c = await openChrome( { size: '900,620', limit: 80 } ); let bad = 0;
const gate = process.argv.includes( '--portal' ), ok = ( v, what ) => { console.log( v ? 'ok  ' : 'BAD ', what ); if ( ! v ) bad ++; };
try {

	const a = await c.window( `http://localhost:5183/?name=Ann&host=1${ way }`, 0 ); await a.until( '!!window.__sk?.session' ); const code = await a.ev( '__sk.session.code' );
	const b = await c.window( `http://localhost:5183/?name=Bo&character=monkey&join=${ code }${ way }`, 910 ); await b.until( '!!window.__sk' ); await b.ev( `document.querySelector('.join button').click()` ); await b.until( '!!window.__sk?.session' ); await sleep( 500 );
	await a.until( `[...__sk.G.views.values()][0]?.character==='monkey'`, 5000 ).catch( () => {} );
	ok( await a.ev( '__sk.G.views.size' ) === 1 && await b.ev( '__sk.G.views.size' ) === 1, 'each sees the other' ); ok( await a.ev( `[...__sk.G.views.values()][0]?.character` ) === 'monkey', 'and as who they are: a monkey' );
	await b.ev( `document.querySelector('#lobby [data-a=garage]').click()` ); await b.until( `!!document.querySelector('#garage [data-v="fur,#34c759"]')` ); for ( const v of [ 'fur,#34c759', 'fur2,#ff6fb5' ] ) await b.ev( `document.querySelector('#garage [data-v="${ v }"]').click()` ); await b.ev( `document.querySelector('#garage [data-a=tab][data-v="1"]').click()` ); await b.until( `!!document.querySelector('#garage [data-v="stripe,#f7f7f2"]')` ); await b.ev( `document.querySelector('#garage [data-v="stripe,#f7f7f2"]').click()` );
	const seen = `(()=>{const o=[...__sk.G.net.others.values()][0];return [o?.fur,o?.fur2,o?.stripe].join()})()`; await a.until( `${ seen }==='#34c759,#ff6fb5,#f7f7f2'`, 5000 ).catch( () => {} ); ok( await a.ev( seen ) === '#34c759,#ff6fb5,#f7f7f2', 'a green one with a pink belly, its kart striped, once it likes' ); await b.ev( `document.querySelector('#garage .big').click()` );
	await a.ev( `document.querySelector('[data-a=laps][data-v="${ gate ? 3 : 1 }"]').click()` ); await a.ev( `document.querySelector('[data-a=start]').click()` );
	for ( const t of [ a, b ] ) await t.until( `__sk.G.M.state.phase==='race'` ); // (a start puts everyone back in their own hands)
	for ( const [ t, s ] of [ [ a, 1 ], [ b, 0.6 ] ] ) await t.ev( `import('/src/game/kart.js').then(m=>{ __sk.G.auto=m.createDriver({skill:${ s }}); window.__log=[]; const G=__sk.G; const f=()=>{ if(G.M.state.phase==='race'){ const o=[...G.net.others.values()][0]; __log.push([G.M.clock(),G.kart.d,G.kart.u,o.shown?.d,o.shown?.u,G.hud.place,G.hud.done===null]); } requestAnimationFrame(f); }; f(); })` );
	if ( gate ) {

		const route = await a.ev( '__sk.G.M.state.route.join()' ); ok( route === await b.ev( '__sk.G.M.state.route.join()' ) && new Set( route.split( ',' ) ).size > 1, 'the same tracks for both: ' + route );
		for ( const [ t, back ] of [ [ a, 60 ], [ b, 90 ] ] ) await t.ev( `Object.assign(__sk.G.kart,{d:__sk.G.route.laps[0].L-${ back },u:0,a:0,v:28});__sk.G.cam.snap=true;__log.length=0;0` );
		let split = false; for ( let i = 0; i < 150 && ! split; i ++ ) { split = await b.ev( `(()=>{const G=__sk.G,v=[...G.views.values()][0];return G.track===G.route.laps[0]&&v.at!==G.mine.at&&v.visible})()` ); await sleep( 30 ); } ok( split, 'Ann is through it, and drawn in there, while Bo is still outside' );
		await b.shot( `${ out }/two-portal.png` ); await sleep( 7000 ); await b.shot( `${ out }/two-beyond.png` );
		for ( const t of [ a, b ] ) ok( await t.ev( `(()=>{const G=__sk.G,v=[...G.views.values()][0];return G.track===G.route.laps[1]&&v.at===G.mine.at&&v.root.parent===G.mine.root.parent})()` ), 'both in the other world' );

	} else {

	await sleep( 14000 ); ok( await a.ev( '__sk.G.kart.d' ) > 200, 'under way' ); await a.shot( `${ out }/two-a.png` ); await b.shot( `${ out }/two-b.png` );
	// (near the end of the lap: Bo ahead, and Ann throws something at them)
	// (what they've picked up and left about by themselves is cleared first: a guard shell, or a mine in the way, and it would tell of nothing)
	for ( const t of [ a, b ] ) await t.ev( `window.__bare=setInterval(()=>{__sk.G.kart.items.length=0},5);0` ); await sleep( 300 ); for ( const t of [ a, b ] ) await t.ev( `(()=>{const G=__sk.G;for(const q of [...G.things])G.hear({k:'gone',id:q.id,by:null});Object.assign(G.kart,{dizzy:0,slime:0,out:0})})()` );
	for ( const [ t, back ] of [ [ a, 420 ], [ b, 395 ] ] ) await t.ev( `Object.assign(__sk.G.kart,{d:__sk.G.route.laps[0].L-${ back },u:0,a:0,v:28,h:0,bubble:0,star:0,ghost:0});__sk.G.cam.snap=true;0` ); await sleep( 500 );
	await a.ev( `clearInterval(__bare);__sk.G.kart.items=[{id:'seeker',wait:0,uses:1}];window.__notes=new Set();setInterval(()=>__notes.add(__sk.G.hud.note),50);0` ); await b.ev( `window.__hit=0;setInterval(()=>{__sk.G.kart.items.length=0;__hit||=+(__sk.G.kart.dizzy>0)},10);0` ); for ( const type of [ 'keydown', 'keyup' ] ) { await a.ev( `dispatchEvent(new KeyboardEvent('${ type }',{code:'KeyE'}));0` ); await sleep( 80 ); }
	await sleep( 2600 ); await b.shot( `${ out }/two-hit.png` ); ok( await b.ev( '__hit' ), 'a homing shell from Ann: Bo spins' ); ok( await a.ev( `__notes.has('Got Bo!')` ), 'and Ann hears of it' );
	for ( const t of [ a, b ] ) await t.until( `__sk.G.M.state.phase==='final'`, 40000 ); await sleep( 400 ); await b.shot( `${ out }/two-final.png` );
	}
	const A = await a.ev( '__log' ), B = await b.ev( '__log' );
	const off = ( mine, theirs ) => { const e = [], x = []; for ( const m of mine ) { if ( m[ 0 ] < 2 || m[ 3 ] == null || ! m[ 6 ] ) continue; const j = theirs.findIndex( ( q ) => q[ 0 ] >= m[ 0 ] ); if ( j < 1 || ! theirs[ j ][ 6 ] ) continue; const p = theirs[ j - 1 ], q = theirs[ j ], k = ( m[ 0 ] - p[ 0 ] ) / ( q[ 0 ] - p[ 0 ] || 1 ); e.push( Math.abs( m[ 3 ] - p[ 1 ] - ( q[ 1 ] - p[ 1 ] ) * k ) ); x.push( Math.abs( m[ 4 ] - p[ 2 ] - ( q[ 2 ] - p[ 2 ] ) * k ) ); } e.sort( ( p, q ) => p - q ); x.sort( ( p, q ) => p - q ); return { n: e.length, along: e[ e.length >> 1 ], along95: e[ Math.floor( e.length * 0.95 ) ], across: x[ x.length >> 1 ], across95: x[ Math.floor( x.length * 0.95 ) ] }; };
	for ( const [ n, r ] of [ [ 'Ann sees Bo', off( A, B ) ], [ 'Bo sees Ann', off( B, A ) ] ] ) { console.log( n, 'off by, m:', JSON.stringify( r ) ); ok( r.n > 300 && r.along95 < 2 && r.across95 < 1, n + ' where they are' ); }
	if ( ! gate ) { const pa = await a.ev( 'JSON.stringify(__sk.G.M.state.players)' ), pb = await b.ev( 'JSON.stringify(__sk.G.M.state.players)' ); ok( pa === pb && Object.values( JSON.parse( pa ) ).every( ( p ) => p.done > 20 ), 'the same results: ' + pa ); }
	for ( const t of [ a, b ] ) ok( ! t.log.length, 'no errors ' + [ ...new Set( t.log ) ].join( ' ' ).slice( 0, 500 ) );

} catch ( e ) { bad ++; console.log( e.message ); } finally { await c.quit(); } process.exit( bad ? 1 : 0 );
