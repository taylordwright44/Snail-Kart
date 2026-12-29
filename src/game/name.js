// What this game is called, in one place.
export const GAME_NAME = 'SnailKart';
export const GAME_ID = 'snailkart'; // (what's kept in the browser: name, colour, settings)
export const NETLIB_ID = '5bc47a4d-8934-4db7-aa3c-2fa26c916756'; // (the lobbies' own space on Netlib's server)
export const MAX_PLAYERS = 12;
export const saved = ( k, d = null ) => { try { return JSON.parse( localStorage.getItem( `${ GAME_ID }.${ k }` ) ) ?? d; } catch { return d; } };
export const save = ( k, v ) => { try { localStorage.setItem( `${ GAME_ID }.${ k }`, JSON.stringify( v ) ); } catch { /* private window */ } };
