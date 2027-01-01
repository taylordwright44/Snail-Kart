// The lobby the way they like it: what they set as the host is kept here, in their browser, and set again in the next one they open.
// Only what they changed themselves: someone else's game, taken over, leaves the rest as it was. The track goes by its name: there may be more of them by then.
//   keep( changed, opts, tracks, { saved, save } )      changed: { laps: … }, as it was asked for      opts: all of them, as they are now
//   liked( tracks, saved ) → { track, laps, … }         to ask for; race.js checks it as it does anything asked
export function keep( changed, opts, tracks, { saved, save } ) {

	const l = { ...saved( 'lobby' ) }; for ( const k in changed ) l[ k ] = k === 'track' ? tracks[ opts.track ].name : opts[ k ]; save( 'lobby', l );

}
export function liked( tracks, saved ) {

	const { track, ...l } = { ...saved( 'lobby' ) }, i = tracks.findIndex( ( t ) => t.name === track ); return i < 0 ? l : { ...l, track: i };

}
