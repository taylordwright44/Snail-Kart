// Sounds, all made here (Web Audio): the ball's rumble, knocks, bananas, the countdown, the goal.
let motor = null, screech = null;
let ctx = null, out = null, roll = null, gale = null, noise = null, volume = 0.6;
/** tyres screeching: two notes that rub against each other, shaken by noise so they're rough and never still, and the hiss of the rubber */
export function tyres( ctx, to ) {

	const n = ctx.sampleRate * 2, b = ctx.createBuffer( 1, n, ctx.sampleRate ), d = b.getChannelData( 0 ); for ( let i = 0; i < n; i ++ ) d[ i ] = Math.random() * 2 - 1;
	const node = ( kind, o = {}, type ) => { const q = ctx[ `create${ kind }` ](); for ( const k in o ) q[ k ].value = o[ k ]; if ( type ) q.type = type; return q; }, hum = ( at ) => { const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.start( 0, at ); return s; };
	const a = node( 'Oscillator', {}, 'sawtooth' ), c = node( 'Oscillator', {}, 'sawtooth' ), body = node( 'BiquadFilter', { frequency: 1900, Q: 1.6 }, 'bandpass' ), top = node( 'BiquadFilter', { frequency: 4200 }, 'lowpass' ), cry = node( 'Gain', { gain: 0 } ), hiss = node( 'Gain', { gain: 0 } );
	const slow = node( 'BiquadFilter', { frequency: 45 }, 'lowpass' ), shake = node( 'Gain', { gain: 900 } ), air = node( 'BiquadFilter', { frequency: 2300, Q: 0.8 }, 'bandpass' );
	hum( 0 ).connect( slow ).connect( shake ); shake.connect( a.frequency ); shake.connect( c.frequency ); a.connect( body ); c.connect( body ); body.connect( top ).connect( cry ).connect( to ); hum( 0.9 ).connect( air ).connect( hiss ).connect( to ); a.start(); c.start();
	let on = false;
	return { set( t, k, tight, level, soft ) {

		const hz = 780 + 130 * tight + 55 * level, first = k > 0.05 && ! on; on = k > 0.05;
		if ( first ) for ( const [ o, m ] of [ [ a, 1.35 ], [ c, 1.75 ] ] ) { o.frequency.cancelScheduledValues( t ); o.frequency.setValueAtTime( hz * m, t ); } // (it bites: a chirp, falling to its note)
		a.frequency.setTargetAtTime( hz, t, 0.09 ); c.frequency.setTargetAtTime( hz * 1.29, t, 0.09 );
		cry.gain.setTargetAtTime( soft ? 0 : k * ( 0.06 + 0.025 * tight ), t, on ? 0.035 : 0.07 ); hiss.gain.setTargetAtTime( k * ( soft ? 0.1 : 0.055 ), t, 0.05 );

	} };

}
export function unlock() {

	if ( ctx ) { if ( ctx.state !== 'running' ) ctx.resume(); return ctx; }
	try { ctx = new AudioContext(); } catch { return null; }
	out = ctx.createGain(); hush(); sea = ctx.createBiquadFilter(); sea.type = 'lowpass'; sea.frequency.value = 20000; out.connect( sea ).connect( ctx.destination );
	const n = ctx.sampleRate * 2, b = ctx.createBuffer( 1, n, ctx.sampleRate ), d = b.getChannelData( 0 );
	let last = 0;
	for ( let i = 0; i < n; i ++ ) { last = ( last + 0.03 * ( Math.random() * 2 - 1 ) ) / 1.03; d[ i ] = last * 3.2; }
	const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
	noise = b; src.buffer = b; src.loop = true; f.type = 'lowpass'; f.frequency.value = 200; g.gain.value = 0;
	src.connect( f ).connect( g ).connect( out ); src.start();
	roll = { f, g };
	{ const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; s.loop = true; f.type = 'bandpass'; f.frequency.value = 500; f.Q.value = 0.7; g.gain.value = 0; s.connect( f ).connect( g ).connect( out ); s.start( 0, 0.7 ); gale = { f, g }; }
	{ // (the motor: two buzzes a fifth apart, dulled; the tyres: a thin band of noise)
		const a = ctx.createOscillator(), b = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), k = ctx.createGain(); a.type = 'sawtooth'; b.type = 'triangle'; k.gain.value = 0.7; f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = 0; a.connect( f ); b.connect( k ).connect( f ); f.connect( g ).connect( out ); a.start(); b.start(); motor = { a, b, f, g };
		screech = tyres( ctx, out );
	}
	return ctx;

}
/** under the sea, k of the way in: all of it dull */
let sea = null, sunk = 0; function under( k ) { if ( ! sea || Math.abs( k - sunk ) < 0.02 ) return; sunk = k < 0.02 ? 0 : k; sea.frequency.setTargetAtTime( 20000 * ( 900 / 20000 ) ** sunk, ctx.currentTime, 0.08 ); }
export function setVolume( v ) { volume = v; hush(); }
// (nothing's heard while they're somewhere else: another tab, or, not on a phone, another window)
let away = false; const hush = () => { if ( out ) out.gain.value = away ? 0 : volume; };
if ( typeof document !== 'undefined' ) {

	const phone = matchMedia( '(hover: none) and (pointer: coarse)' ), look = ( gone ) => { away = document.hidden || gone && ! phone.matches; hush(); };
	document.addEventListener( 'visibilitychange', () => look( ! document.hasFocus() ) ); addEventListener( 'blur', () => look( true ) );
	for ( const e of [ 'focus', 'pointerdown', 'keydown' ] ) addEventListener( e, () => look( false ) );

}
/** for the checks: how loud it all is */
export const loudness = () => out?.gain.value ?? null;
function tone( f0, f1, t, { type = 'triangle', gain = 0.25, at = 0 } = {} ) {

	if ( ! ctx || ctx.state !== 'running' ) return;
	const o = ctx.createOscillator(), g = ctx.createGain(), s = ctx.currentTime + at;
	o.type = type; o.frequency.setValueAtTime( f0, s ); o.frequency.exponentialRampToValueAtTime( f1, s + t );
	g.gain.setValueAtTime( 0, s ); g.gain.linearRampToValueAtTime( gain, s + 0.008 ); g.gain.exponentialRampToValueAtTime( 0.001, s + t );
	o.connect( g ).connect( out ); o.start( s ); o.stop( s + t + 0.02 );

}
export const sound = {
	under,
	/** the motor: how fast, 0 … 1 and over; k: how loud */
	engine( v, k = 1, mode = 0 ) { if ( ! motor ) return; const by = [ 1, 0.72, 1.45 ][ mode ], t = ctx.currentTime, gear = v < 0.3 ? v / 0.3 : v < 0.62 ? 0.45 + ( v - 0.3 ) / 0.32 * 0.6 : 0.65 + ( v - 0.62 ) * 1.1, hz = ( 52 + 88 * gear ) * by; motor.a.frequency.setTargetAtTime( hz, t, 0.05 ); motor.b.frequency.setTargetAtTime( hz * 1.5, t, 0.05 ); motor.f.frequency.setTargetAtTime( 260 + 700 * v, t, 0.08 ); motor.g.gain.setTargetAtTime( 0.075 * k, t, 0.08 ); },
	/** tyres sliding: k how much, 0 … 1; tight: how hard it's steered in, − 1 … 1; level: the spark's, a bit higher each; soft: on grass or water, only a hiss */
	skid( k, tight = 0, level = 0, soft = false ) { if ( screech ) screech.set( ctx.currentTime, k, tight, level, soft ); },
	spark( level ) { const f = [ 0, 660, 880, 1175 ][ level ]; tone( f, f * 1.5, 0.16, { type: 'square', gain: 0.07 } ); },
	lap() { [ 784, 1047, 1319 ].forEach( ( f, i ) => tone( f, f, 0.2, { gain: 0.18, at: i * 0.08 } ) ); },
	/** it changes: to a boat, a plane, a kart again */
	change( mode ) { const f = [ [ 660, 440, 330 ], [ 330, 440, 587 ], [ 440, 660, 988 ] ][ mode ]; f.forEach( ( h, i ) => tone( h, h * 1.05, 0.13, { type: 'square', gain: 0.07, at: i * 0.06 } ) ); },
	hoop() { [ 988, 1319, 1760 ].forEach( ( f, i ) => tone( f, f, 0.18, { gain: 0.16, at: i * 0.045 } ) ); },
	/** out of someone's slipstream, thrown forward */
	sling() { sound.pad(); },
	/** a coin: a step higher for each one had already */
	coin( n = 0 ) { const f = 988 * 2 ** ( ( n % 12 ) / 24 ); tone( f, f, 0.07, { type: 'square', gain: 0.07 } ); tone( f * 1.335, f * 1.335, 0.2, { type: 'square', gain: 0.07, at: 0.06 } ); },
	box() { [ 523, 698, 880, 1175 ].forEach( ( f, i ) => tone( f, f * 1.1, 0.09, { type: 'square', gain: 0.06, at: i * 0.035 } ) ); },
	roll() { tone( 1100, 1100, 0.03, { type: 'square', gain: 0.03 } ); }, got() { [ 784, 1175 ].forEach( ( f, i ) => tone( f, f, 0.14, { gain: 0.18, at: i * 0.07 } ) ); },
	lob( near = 1 ) { tone( 700, 240, 0.2, { type: 'square', gain: 0.09 * near } ); tone( 260, 90, 0.16, { type: 'sine', gain: 0.25 * near } ); },
	/** something's coming; near: 0 … 1 */
	warn( near ) { const f = 740 + 520 * near; tone( f, f, 0.07, { type: 'square', gain: 0.07 } ); tone( f * 1.26, f * 1.26, 0.07, { type: 'square', gain: 0.05, at: 0.075 } ); }, swap() { tone( 660, 880, 0.06, { type: 'square', gain: 0.05 } ); },
	launch( near = 1 ) { tone( 110, 760, 0.7, { type: 'sawtooth', gain: 0.12 * near } ); sound.boom( 0.15 * near ); }, slam( h ) { sound.knock( h + 3 ); tone( 150, 48, 0.24, { type: 'sine', gain: Math.min( 0.6, 0.08 * h ) } ); tone( 1900, 700, 0.06, { type: 'square', gain: 0.05 } ); },
	/** a blaster's bolt on a shield: lower the less is left */
	ward( left, k = 1 ) { const f = left > 1 ? 900 : 560; tone( f * 1.6, f, 0.16, { type: 'triangle', gain: 0.3 * k } ); tone( f * 2.4, f * 1.9, 0.1, { type: 'sine', gain: 0.16 * k } ); },
	shield() { tone( 300, 900, 0.3, { type: 'sine', gain: 0.2 } ); tone( 450, 1350, 0.34, { type: 'sine', gain: 0.12, at: 0.05 } ); }, pop() { tone( 1500, 300, 0.09, { type: 'sine', gain: 0.35 } ); },
	gold() { [ 523, 659, 784, 1047, 784, 1047, 1319 ].forEach( ( f, i ) => tone( f, f, 0.12, { type: 'square', gain: 0.07, at: i * 0.07 } ) ); },
	ouch() { tone( 620, 90, 0.5, { type: 'sawtooth', gain: 0.14 } ); tone( 240, 60, 0.28, { type: 'sine', gain: 0.45 } ); },
	flip() { tone( 420, 1250, 0.2, { type: 'sine', gain: 0.18 } ); }, tricks( n ) { for ( let i = 0; i <= Math.min( 4, n ); i ++ ) { const f = [ 784, 988, 1175, 1568, 1976 ][ i ]; tone( f, f, 0.16, { gain: 0.16, at: i * 0.05 } ); } }, botch() { tone( 300, 130, 0.3, { type: 'square', gain: 0.1 } ); },
	splash() { tone( 500, 80, 0.5, { type: 'sine', gain: 0.3 } ); sound.boom( 0.1 ); },
	rolling( speed, on ) { if ( ! roll ) return; const t = ctx.currentTime; roll.g.gain.setTargetAtTime( on ? Math.min( 0.5, speed * 0.035 ) : 0, t, 0.05 ); roll.f.frequency.setTargetAtTime( 120 + speed * 55, t, 0.08 ); },
	/** in a fan's stream, 0 … 1 */
	wind( k ) { if ( ! gale ) return; const t = ctx.currentTime; gale.g.gain.setTargetAtTime( k * 0.55, t, 0.09 ); gale.f.frequency.setTargetAtTime( 350 + 500 * k, t, 0.15 ); },
	knock( h ) { tone( 190, 70, 0.14, { gain: Math.min( 0.5, 0.06 * h ), type: 'sine' } ); tone( 900, 300, 0.05, { gain: Math.min( 0.15, 0.02 * h ) } ); },
	bumper() { tone( 320, 760, 0.16, { type: 'square', gain: 0.12 } ); },
	spring( v ) { tone( 150, 150 + v * 38, 0.24, { type: 'sine', gain: 0.34 } ); tone( 300, 300 + v * 60, 0.18, { gain: 0.1, at: 0.02 } ); },
	jump( big ) { tone( big ? 200 : 260, big ? 820 : 560, big ? 0.26 : 0.15, { type: 'sine', gain: 0.26 } ); },
	boost() { tone( 140, 620, 0.42, { type: 'sawtooth', gain: 0.1 } ); tone( 420, 1240, 0.3, { gain: 0.1, at: 0.03 } ); },
	/** a boost pad: a rush of air and a bright climb, over the ball's rumble (and heard from a phone) */
	pad() {

		if ( ! ctx || ctx.state !== 'running' ) return;
		const s = ctx.currentTime, src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
		src.buffer = noise; f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.setValueAtTime( 500, s ); f.frequency.exponentialRampToValueAtTime( 4200, s + 0.22 ); f.frequency.exponentialRampToValueAtTime( 900, s + 0.6 );
		g.gain.setValueAtTime( 0, s ); g.gain.linearRampToValueAtTime( 1.6, s + 0.05 ); g.gain.exponentialRampToValueAtTime( 0.001, s + 0.6 );
		src.connect( f ).connect( g ).connect( out ); src.start( s, Math.random() ); src.stop( s + 0.62 );
		tone( 330, 990, 0.26, { type: 'sawtooth', gain: 0.16 } ); [ 660, 880, 1320 ].forEach( ( h, i ) => tone( h, h * 1.12, 0.16, { type: 'square', gain: 0.09, at: i * 0.055 } ) );

	},
	/** a crossing's bell, and a train's whistle; near: 0 … 1 */
	bell( near ) { tone( 1480, 1440, 0.3, { gain: 0.2 * near } ); tone( 2210, 2180, 0.18, { type: 'sine', gain: 0.1 * near } ); },
	whistle( near ) { for ( const [ at, t ] of [ [ 0, 0.35 ], [ 0.45, 0.8 ] ] ) for ( const f of [ 466, 587, 698 ] ) tone( f * 0.97, f, t, { type: 'sawtooth', gain: 0.05 * near, at } ); },
	/** a blaster, mine or near by; its bolt on the mech. Quiet: there are many of them */
	zap( k = 1 ) { tone( 1250, 340, 0.1, { type: 'square', gain: 0.045 * k } ); }, rocket( k = 1 ) { tone( 190, 620, 0.2, { type: 'sawtooth', gain: 0.06 * k } ); tone( 900, 260, 0.14, { type: 'square', gain: 0.018 * k } ); }, dent() { tone( 1760, 1500, 0.05, { type: 'sine', gain: 0.08 } ); },
	/** the mech gathering its power, t s of it: a hum that climbs and swells, a shimmer quickening over it, and cut off as it's let go */
	charge( t = 1 ) {

		if ( ! ctx || ctx.state !== 'running' ) return; const s = ctx.currentTime, g = ctx.createGain(), f = ctx.createBiquadFilter(), w = ctx.createOscillator(), wg = ctx.createGain(), trem = ctx.createGain();
		g.gain.setValueAtTime( 0.001, s ); g.gain.exponentialRampToValueAtTime( 0.2, s + t * 0.95 ); g.gain.linearRampToValueAtTime( 0, s + t + 0.03 ); f.type = 'lowpass'; f.Q.value = 5; f.frequency.setValueAtTime( 220, s ); f.frequency.exponentialRampToValueAtTime( 2600, s + t );
		w.frequency.setValueAtTime( 7, s ); w.frequency.exponentialRampToValueAtTime( 32, s + t ); wg.gain.value = 0.35; trem.gain.value = 0.65; w.connect( wg ).connect( trem.gain ); f.connect( trem ).connect( g ).connect( out ); w.start( s ); w.stop( s + t + 0.05 );
		for ( const [ type, a, b ] of [ [ 'sawtooth', 70, 330 ], [ 'sawtooth', 71, 336 ], [ 'triangle', 280, 1320 ] ] ) { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime( a, s ); o.frequency.exponentialRampToValueAtTime( b, s + t ); o.connect( f ); o.start( s ); o.stop( s + t + 0.05 ); }

	},
	/** and let go, t s of it: a crack and a thump, then a roar that falls, and buzzes as it goes */
	beam( t = 0.7 ) {

		if ( ! ctx || ctx.state !== 'running' ) return; const s = ctx.currentTime, g = ctx.createGain(), f = ctx.createBiquadFilter(), src = ctx.createBufferSource(), ng = ctx.createGain(), nf = ctx.createBiquadFilter();
		g.gain.setValueAtTime( 0, s ); g.gain.linearRampToValueAtTime( 0.14, s + 0.012 ); g.gain.exponentialRampToValueAtTime( 0.07, s + t * 0.7 ); g.gain.exponentialRampToValueAtTime( 0.001, s + t + 0.25 ); f.type = 'lowpass'; f.Q.value = 3; f.frequency.setValueAtTime( 3800, s ); f.frequency.exponentialRampToValueAtTime( 500, s + t + 0.2 ); f.connect( g ).connect( out );
		for ( const [ type, a, b ] of [ [ 'sawtooth', 620, 98 ], [ 'sawtooth', 632, 101 ], [ 'square', 155, 49 ] ] ) { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime( a, s ); o.frequency.exponentialRampToValueAtTime( b, s + 0.28 ); o.connect( f ); o.start( s ); o.stop( s + t + 0.3 ); }
		src.buffer = noise; src.loop = true; nf.type = 'bandpass'; nf.Q.value = 0.8; nf.frequency.setValueAtTime( 3200, s ); nf.frequency.exponentialRampToValueAtTime( 700, s + t ); ng.gain.setValueAtTime( 0.75, s ); ng.gain.exponentialRampToValueAtTime( 0.24, s + 0.15 ); ng.gain.exponentialRampToValueAtTime( 0.001, s + t + 0.25 ); src.connect( nf ).connect( ng ).connect( out ); src.start( s, Math.random() ); src.stop( s + t + 0.3 );
		tone( 150, 34, 0.4, { type: 'sine', gain: 0.27 } );

	},
	/** through fire; a swan, run into; through a wall's hole */
	flame() { sound.pad(); tone( 90, 260, 0.35, { type: 'sawtooth', gain: 0.1 } ); }, honk() { for ( const at of [ 0, 0.16 ] ) { tone( 330, 290, 0.13, { type: 'sawtooth', gain: 0.1, at } ); tone( 495, 440, 0.13, { type: 'square', gain: 0.05, at } ); } }, ding() { [ 1568, 2093 ].forEach( ( f, i ) => tone( f, f, 0.22, { type: 'square', gain: 0.05, at: i * 0.07 } ) ); }, holed() { [ 659, 880, 1319 ].forEach( ( f, i ) => tone( f, f, 0.16, { gain: 0.16, at: i * 0.055 } ) ); },
	/** a kart's horn: each a little higher or lower than the next one's */
	horn( near = 1, pitch = 1 ) { for ( const at of [ 0, 0.15 ] ) for ( const [ f, type, gain ] of [ [ 392, 'sawtooth', 0.09 ], [ 494, 'square', 0.05 ], [ 784, 'triangle', 0.05 ] ] ) tone( f * pitch, f * pitch * 0.97, at ? 0.26 : 0.11, { type, gain: gain * near, at } ); },
	/** a bomb let go, near by */
	falls( near ) { tone( 1500, 420, 1.35, { type: 'sine', gain: 0.05 * near } ); },
	/** a puffball bursting near by; a lamp touched */
	puff( near ) { tone( 260, 60, 0.28, { type: 'sine', gain: 0.4 * near } ); tone( 1400, 300, 0.12, { gain: 0.08 * near } ); },
	lamp() { [ 988, 1319, 1760 ].forEach( ( f, i ) => tone( f, f, 0.3, { type: 'sine', gain: 0.1, at: i * 0.05 } ) ); },
	charged() { tone( 1175, 1175, 0.08, { type: 'sine', gain: 0.07 } ); },
	/** a needle dragged off its record */
	scratch() { tone( 900, 190, 0.16, { type: 'sawtooth', gain: 0.16 } ); tone( 260, 1500, 0.13, { type: 'sawtooth', gain: 0.15, at: 0.15 } ); tone( 1700, 90, 0.42, { type: 'sawtooth', gain: 0.18, at: 0.28 } ); tone( 70, 38, 1.1, { type: 'square', gain: 0.12, at: 0.62 } ); },
	warp() { tone( 240, 1500, 0.4, { type: 'sine', gain: 0.22 } ); tone( 1500, 500, 0.35, { gain: 0.1, at: 0.12 } ); },
	banana( big ) { tone( 880, 1320, 0.09, { gain: 0.18 } ); tone( 1320, 1760, 0.14, { gain: 0.16, at: 0.07 } ); if ( big ) { tone( 1760, 2217, 0.14, { gain: 0.16, at: 0.15 } ); tone( 2217, 2637, 0.22, { gain: 0.14, at: 0.23 } ); } },
	haunt() { tone( 180, 420, 0.5, { type: 'sine', gain: 0.1 } ); tone( 186, 440, 0.55, { type: 'sine', gain: 0.1, at: 0.03 } ); },
	unlock() { [ 392, 523, 784 ].forEach( ( f, i ) => tone( f, f, 0.22, { gain: 0.18, at: i * 0.07 } ) ); },
	boo() { tone( 520, 260, 0.7, { type: 'sine', gain: 0.16 } ); tone( 545, 250, 0.75, { type: 'sine', gain: 0.12, at: 0.04 } ); },
	tick() { tone( 520, 520, 0.12, { type: 'square', gain: 0.1 } ); },
	go() { tone( 1040, 1040, 0.4, { type: 'square', gain: 0.12 } ); },
	goal() { [ 523, 659, 784, 1047, 1319 ].forEach( ( f, i ) => tone( f, f, 0.32, { gain: 0.2, at: i * 0.085 } ) ); },
	/** a mine; near: 0 … 1 */
	/** something very big, and not pleased */
	roar() { tone( 150, 48, 1.3, { type: 'sawtooth', gain: 0.17 } ); tone( 158, 41, 1.3, { type: 'sawtooth', gain: 0.14, at: 0.03 } ); tone( 620, 140, 0.9, { type: 'square', gain: 0.03, at: 0.05 } ); },
	/** a pillar of fire, all at once: near 0 … 1 */
	erupt( near ) { tone( 110, 46, 0.5, { type: 'sawtooth', gain: 0.12 * near } ); tone( 340, 900, 0.3, { type: 'sawtooth', gain: 0.05 * near } ); sound.boom( near * 0.35 ); },
	boom( near ) {

		if ( ! ctx || ctx.state !== 'running' ) return;
		const s = ctx.currentTime, k = 0.15 + 0.85 * near, src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
		src.buffer = noise; f.type = 'lowpass'; f.frequency.setValueAtTime( 500 + 3500 * near, s ); f.frequency.exponentialRampToValueAtTime( 90, s + 0.7 );
		g.gain.setValueAtTime( 0.9 * k, s ); g.gain.exponentialRampToValueAtTime( 0.001, s + 0.8 );
		src.connect( f ).connect( g ).connect( out ); src.start( s, Math.random() ); src.stop( s + 0.85 );
		tone( 130, 32, 0.5, { type: 'sine', gain: 0.55 * k } );

	},
	fall() { tone( 700, 90, 0.8, { gain: 0.2 } ); },
	over() { [ 440, 370, 311 ].forEach( ( f, i ) => tone( f, f * 0.97, 0.3, { gain: 0.18, at: i * 0.2 } ) ); }
};
