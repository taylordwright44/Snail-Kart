// Pictures of a race, driven by itself: node tools/look.mjs [folder] [port] [track]    (needs npm run dev)
import { openChrome, sleep } from './chrome.mjs';
const out = process.argv[ 2 ] ?? '/tmp', port = process.argv[ 3 ] ?? 5183, track = process.argv[ 4 ] ?? 0, c = await openChrome( { size: '1920,1080', limit: 110 } );
try {

	const t = await c.tab( `http://localhost:${ port }/?name=Test` ); console.log( 'loaded in', await t.until( '!!window.__sk || !!document.querySelector(".bad")', 40000 ), 'ms' ); if ( ! await t.ev( '!!window.__sk' ) ) throw new Error( t.log.join( '\n' ) ); await sleep( 1200 ); await t.shot( `${ out }/title.png` );
	await t.ev( `document.querySelector('[data-a=solo]').click()` ); await sleep( 700 ); await t.shot( `${ out }/lobby.png` );
	await t.ev( `document.querySelector('[data-a=laps][data-v="1"]').click()` ); await sleep( 200 ); await t.ev( `document.querySelector('[data-a=track][data-v="${ track }"]').click()` ); await sleep( 200 ); await t.ev( `document.querySelector('[data-a=start]').click()` ); await sleep( 2900 ); await t.shot( `${ out }/ready.png` );
	await t.ev( `import('/src/game/kart.js').then(m=>{ __sk.G.auto = m.createDriver({skill:1}); let n=performance.now(); window.__f=[]; const f=()=>{ const q=performance.now(); __f.push(q-n); n=q; requestAnimationFrame(f); }; f(); })` );
	for ( let i = 0; i < 9; i ++ ) { await sleep( i ? 3300 : 2300 ); console.log( i, await t.ev( `(({d,u,h,v,slide,level,mode,tow,draft})=>JSON.stringify({d,u,h,v,slide,level,mode,tow,draft}))(__sk.G.kart)` ) ); await t.shot( `${ out }/race${ i }.png` ); }
	console.log( await t.ev( `(()=>{const a=__f.slice(5).sort((x,y)=>x-y);return JSON.stringify({frames:a.length,median:a[a.length>>1],p99:a[Math.floor(a.length*.99)],worst:a.at(-1),size:[innerWidth,innerHeight],draws:__sk.engine.renderer.info.render.drawCalls,tris:__sk.engine.renderer.info.render.triangles})})()` ) );
	await t.until( `__sk.G.M.state.phase==='final'`, 25000 ).catch( ( e ) => console.log( e.message ) ); await sleep( 300 ); await t.shot( `${ out }/final.png` ); console.log( [ ...new Set( t.log ) ].join( '\n' ) || 'no errors' );

} finally { await c.quit(); }
