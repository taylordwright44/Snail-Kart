// Two players in two windows of one browser (no internet; --netlib: over the real one): hosted, joined, a lap raced; is each where the other sees them?
// node tools/two-players.mjs [folder] [--netlib]    (needs npm run dev)
import { openChrome, sleep } from './chrome.mjs';
const out = process.argv[ 2 ] ?? '/tmp', way = process.argv.includes( '--netlib' ) ? '' : '&t=loop&lag=60', c = await openChrome( { size: '900,620', limit: 80 } ); let bad = 0;
const ok = ( v, what ) => { console.log( v ? 'ok  ' : 'BAD ', what ); if ( ! v ) bad ++; };
try {

	const a = await c.window( `http://localhost:5183/?name=Ann&host=1${ way }`, 0 ); await a.until( '!!window.__sk?.session' ); const code = await a.ev( '__sk.session.code' );
	const b = await c.window( `http://localhost:5183/?name=Bo&join=${ code }${ way }`, 910 ); await b.until( '!!window.__sk' ); await b.ev( `document.querySelector('.join button').click()` ); await b.until( '!!window.__sk?.session' ); await sleep( 500 );
	ok( await a.ev( '__sk.G.views.size' ) === 1 && await b.ev( '__sk.G.views.size' ) === 1, 'each sees the other' );
	await a.ev( `document.querySelector('[data-a=laps][data-v="1"]').click()` ); await a.ev( `document.querySelector('[data-a=start]').click()` );
	for ( const t of [ a, b ] ) await t.until( `__sk.G.M.state.phase==='race'` ); // (a start puts everyone back in their own hands)
	for ( const [ t, s ] of [ [ a, 1 ], [ b, 0.6 ] ] ) await t.ev( `import('/src/game/kart.js').then(m=>{ __sk.G.auto=m.createDriver({skill:${ s }}); window.__log=[]; const G=__sk.G; const f=()=>{ if(G.M.state.phase==='race'){ const o=[...G.net.others.values()][0]; __log.push([G.M.clock(),G.kart.d,G.kart.u,o.shown?.d,o.shown?.u,G.hud.place,G.hud.done===null]); } requestAnimationFrame(f); }; f(); })` );
	await sleep( 14000 ); ok( await a.ev( '__sk.G.kart.d' ) > 200, 'under way' ); await a.shot( `${ out }/two-a.png` ); await b.shot( `${ out }/two-b.png` );
	for ( const t of [ a, b ] ) await t.until( `__sk.G.M.state.phase==='final'`, 40000 ); await sleep( 400 ); await b.shot( `${ out }/two-final.png` );
	const A = await a.ev( '__log' ), B = await b.ev( '__log' );
	const off = ( mine, theirs ) => { const e = [], x = []; for ( const m of mine ) { if ( m[ 0 ] < 2 || m[ 3 ] == null || ! m[ 6 ] ) continue; const j = theirs.findIndex( ( q ) => q[ 0 ] >= m[ 0 ] ); if ( j < 1 || ! theirs[ j ][ 6 ] ) continue; const p = theirs[ j - 1 ], q = theirs[ j ], k = ( m[ 0 ] - p[ 0 ] ) / ( q[ 0 ] - p[ 0 ] || 1 ); e.push( Math.abs( m[ 3 ] - p[ 1 ] - ( q[ 1 ] - p[ 1 ] ) * k ) ); x.push( Math.abs( m[ 4 ] - p[ 2 ] - ( q[ 2 ] - p[ 2 ] ) * k ) ); } e.sort( ( p, q ) => p - q ); x.sort( ( p, q ) => p - q ); return { n: e.length, along: e[ e.length >> 1 ], along95: e[ Math.floor( e.length * 0.95 ) ], across: x[ x.length >> 1 ], across95: x[ Math.floor( x.length * 0.95 ) ] }; };
	for ( const [ n, r ] of [ [ 'Ann sees Bo', off( A, B ) ], [ 'Bo sees Ann', off( B, A ) ] ] ) { console.log( n, 'off by, m:', JSON.stringify( r ) ); ok( r.n > 300 && r.along95 < 2 && r.across95 < 1, n + ' where they are' ); }
	const pa = await a.ev( 'JSON.stringify(__sk.G.M.state.players)' ), pb = await b.ev( 'JSON.stringify(__sk.G.M.state.players)' ); ok( pa === pb && Object.values( JSON.parse( pa ) ).every( ( p ) => p.done > 20 ), 'the same results: ' + pa );
	for ( const t of [ a, b ] ) ok( ! t.log.length, 'no errors ' + [ ...new Set( t.log ) ].join( ' ' ).slice( 0, 500 ) );

} catch ( e ) { bad ++; console.log( e.message ); } finally { await c.quit(); } process.exit( bad ? 1 : 0 );
