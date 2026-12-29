# SnailKart

Snailcats, and a monkey, in karts: a cel-shaded racer for one player, or up to twelve over the internet, with no server of our own. In three.js
(WebGPU, or WebGL 2 where there is none). Begun from Monkey Roll's session, look and sounds.

    npm install
    npm run dev        # http://localhost:5183
    npm test           # the driving, the walls, every track raced by a driver, the race's rules, the session
    npm run build      # dist/: a static site, for any host

With the dev server running, in a real Chrome: `node tools/keys.mjs [folder]` plays by key presses and thumbs, `tools/two-players.mjs`
races two windows against each other (`--netlib`: over the real network), `tools/look.mjs` takes pictures of a lap (`[folder] 5183 3`: of the fourth track),
`tools/portal.mjs` of the portal, the loop and the ceiling (`--webgl`: as where there's no WebGPU).

Every push to `main` is tested, built and put on GitHub Pages (`.github/workflows/deploy.yml`; once, in the repository: Settings → Pages →
Source: GitHub Actions).

## Playing

W or ↑ to go, A and D or the arrows to steer, S or ↓ to brake. Hold Space (or Shift) round a bend to drift; the sparks go blue, orange,
pink, and letting go gives a longer boost for each. Let go and drift again at once the other way, and it's one drift: most of its charge is kept. Before the start, holding W revs: be in the green at "Go!" for a boost; in the red, the wheels spin. R puts
you back on the road. A gamepad works too. On a phone the kart goes by itself: the left thumb steers, buttons drift and brake (before the start, Drift is Rev).

Some tracks go over the sea, where a kart grows floats and slides more, and through the air, where it grows wings: W climbs, S dives (a stick or
a thumb, forward and back), and each hoop gone through is a boost. Close behind someone their slipstream pulls you along; a second or so of it throws
you forward.

Laps can be on other tracks (the lobby's *Portals*): the first and last are at home, every other one in between is somewhere else,
picked at random as the race starts.

## How it works

- **Nobody can leave the track** (`game/track.js`, `game/kart.js`). A kart has no x, y, z of its own: only how far along the track it is, how far
  across and how high over it. Across is kept between the walls and high under a ceiling, so there's nowhere else to be, whatever happens. `npm test` throws karts
  about at random to check.
- **Portals** (`game/route.js`, `render/portal.js`). A race is a list of tracks, one a lap; at its line a ring opens on the next. A kart's
  place is how far it has come in all, so places, bumps and the walls work through it. The far world is drawn only while the ring is in
  view, first, into a picture the ring shows.
- **Walls and ceilings**: a track's point can say which way is up there; leaning, the road holds whoever is on it, at any speed (Monkey
  Roll's track to ride does, over 10 m/s).
- **Ice**: a track can have stretches where tyres hardly hold (`ice` in `game/tracks.js`): start turning early.
- **Sea and air** (`sea`, `air`, `hoops` in `game/tracks.js`): only stretches of the same track, driven differently, so nobody can leave those either. In the
  air how high is theirs to choose, up to a limit that comes down again to where the road goes on. What marks the way: `render/way-view.js`.
- **Who drives** (`game/characters.js`): someone who stands is sat down as the model's loaded (`render/kart-view.js`).
- **Quiet when tabbed out**: `game/audio.js`; the music only when the tab's hidden.
- **Tracks** (`game/tracks.js`) are points the road goes through; its bends lean by themselves. Pads and ramps are put on by how far
  along. `npm test` says whether a new one can be raced: not too tight, not through itself, no ground through the road.
- **Nobody's kart lags for them.** Each player's machine moves its own and sends where it is 30 times a second (`net/pack.js`); the others
  are drawn where they'd be by now, along the road and round its bends (`net/link.js`).
- **The race is shared** (`game/race.js`): one machine runs the clock and the results, and hands it over when that player tabs out (`net/session.js`).
- **It trusts the players:** a machine says for itself when it's through the line. Fine among friends.
- **Speed** (the host's: Slow to Turbo) makes a kart's own steps longer, so every line, jump and drift is the same, only sooner.
- **Five drivers** race against someone playing alone (`createDriver` in `game/kart.js`).
- **Drawn in pieces**: the road, the plants and the grass are cut up along the track, so only what's in view is drawn.

## Whose it is

Snailcat was made with AI by a friend, for this game's owner. The monkey is Monkey Roll's; who made it, and on what terms, isn't recorded there. The songs, by their file names: the title's is "Monkey Game" by danyvin, the garden's
"Aurec House" (by whom isn't given); Candy Coil's is the one Monkey Roll has for its candy land; Shell Summit's is the one it has for its snowy peaks; Seashell Bay's its "Dangerous Love (Eurobeat)" by ztmusic; their terms aren't recorded here yet.
