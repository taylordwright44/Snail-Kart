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

**Open games.** A game is private (its code gets you in) until the host switches it to public in the lobby. Then it's in everyone's *Find a game*,
with its name, players and what's being played, and *Quick race* joins one, or starts one if there's none. Voice starts off in a public game, and anyone
can mute anyone. Only games of the same build are listed (`net/lobbies.js`, over Netlib's own lobby list), and a code only gets the same build in: whoever is older is told to reload; `tools/lobbies.mjs` checks all of it in two windows.


Every push to `main` is tested, built and put on GitHub Pages (`.github/workflows/deploy.yml`; once, in the repository: Settings → Pages →
Source: GitHub Actions).

## Playing

W or ↑ to go, A and D or the arrows to steer, S or ↓ to brake. Hold Space round a bend to drift: with the wheel let go it follows most bends, steered in it tightens, steered out it opens nearly straight, and a tap is a little of either. The sparks go blue, orange,
pink, and letting go gives a longer boost for each. Let go and drift again at once the other way, and it's one drift: most of its charge is kept. Before the start, holding W revs: be in the green at "Go!" for a boost; in the red, the wheels spin. R puts
you back on the road. A gamepad does all of it: RT or A goes, B brakes, RB drifts, X or Y uses
the item, LB looks back, the right stick pressed swaps items, the left one is the horn, View puts you back on the road, LT held talks, Start is the menu, a push of the stick high in the air is a flip that way (the Controls panel can turn that off), and the D-pad or the stick with A and B goes through the menus. **Controls**, in the menu and the lobby, changes any of those, and any key or mouse button (`game/keys.js`, `game/pad.js`, `ui/pad-ui.js`), and sets the rumble: the heavy motor for hits, the light one while speed shakes the picture (Chrome, Edge, Safari on a Mac; not Firefox). `tools/pad.mjs` plays with a pretend one, on Linux. On a phone the kart goes by itself: the left thumb steers, buttons drift and brake (before the start, Drift is Rev).

High in the air (off a ramp, a hill, a spring), each tap of Space is a flip, whichever way it's steered; landed, they give a boost, the longer
the more of them; caught half way round, a stumble. At sea, hold Space and let go to leap, higher off a wave. Coins, up to a hundred, make a
kart faster; a knock or a fall costs some. A "?" box gives an item, and there's room for two: E or a click uses the first (with S or Shift held, behind you), Q
swaps them, the middle mouse button or H is the horn, Shift looks back (on a phone, their pictures and the eye). Up front they're
to guard with: banana peels or mines (a mine throws everyone near it), slime, a bubble that takes one hit, a guard shell that goes round the kart and takes the next hit from any side. In the middle, shells and homing shells.
At the back, cans of Turbo Fizz, a golden shell, and the salt missile, which goes for whoever leads (three of them a race, for everyone together; the host can make it more, fewer, or as many as come). What's coming at you is shown, and heard; a banana dropped behind stops a
shell, a guard shell or a bubble stops anything.

Come in while a race is on and you watch it: a click, E, or A and D go from one racer to the next (`game/watch.js`), and you're in the next race. Once you're in yourself, you watch whoever's still racing the same way.

Online, the host can add CPU racers in the lobby, up to twelve karts in all (`game/rivals.js`). Whoever runs the race drives them, and what the next one needs goes round with the race's state, so they carry on when that player tabs out or leaves. With *Latecomers can take over a CPU* on, someone who comes in during a race can take the place of the one they're watching (Space, the drift button, or the button on the screen). Whoever leaves in the middle of a race has a CPU drive on for them, in their color, from where they were. `tools/cpus.mjs` checks it.

Karts shove: run into someone harder than they run into you, and they're thrown aside, held up, and lose coins to you. *Customize → Tuning* shares fifteen points between speed,
acceleration, power (how hard it shoves, how soon it shakes a hit off, its grip on grass and ice), boost and handling.
Run into someone and you bounce apart: whoever had more behind it, by power and by speed, gets a short boost, the other is slowed. Drive into a hole and you're in it; hop (Space) at its edge at speed and you're over. Mind the holes, the edges with no wall, and whatever lives there.

Some tracks go over the sea, where a kart grows floats and slides more, and through the air, where it grows wings: W climbs, S dives, or the other way about (the menu's *Flying up and down*) (a stick or
a thumb, forward and back), and each hoop gone through is a boost. Close behind someone their slipstream pulls you along; a second or so of it throws
you forward.

*Final Orbit* falls 600 m through space: a loop, tunnels to be driven on any side of, a belt of asteroids and satellites, then a glass tube all the way back round the map. A mech flies ahead of whoever is first in there and attacks (red lines
and rings show where). Only a space blaster harms it, out of the green boxes that track alone has: ten shots, fired while the button's held, carried on top of the other two items. Its health is one bar for everyone; when it's down, all who are in the tube
get a boost and an item, and half a minute later it's back. It shoots straight ahead, and hurts karts as well, though each has a shield that takes two bolts (`SHIELD` in `game/kart.js`; green, yellow, red, by the coins): the third spins it out, and then the shield's whole again. The mech's own beams go through it. (Green corners round the mech: it's in your sights.)

Some bends have a shortcut over the inside, under a sign: a log in *Snail Trail*, a leap off the cliff road and a chain between the gardens in *Shell Summit* (boosts on the chain), bouncy caps in *Glowcap Hollow*, a mine (with mines in it) and a log in *Runaway Canyon*. Rails hold you on them.

*Runaway Canyon* is laid with rails. Trains come down them at you, whistling, and over the crossings, whose lamps blink and bells ring while one's near; a hit throws you off the line. One train goes your way: drive up the ramp of rock onto its roofs. The bridge's
yellow-edged pieces shake, then fall, and come back a little later (`crumble` in `game/course.js`); then it's down a river's rapids, over the dunes, and through a field of cactuses, or over it along a trestle. `render/canyon-view.js` draws it.
*Neon Jackpot* is two places in one lap, with a song each (`songs` in a track: `game/lay.js`). First a neon city by night: hairpins to drift, traffic both ways on an expressway with a flyover over it and trucks with a ramp for a back to leap off (`rides` with a `rise`), an alley over the inside of a bend. Then in at the Monkey Casino's
door, twice round to its roof, and over the town on what it plays with: cards that shake and turn over, dice, slot machines (one reel is always down: through the gap it pays), roulette tables that carry you round, a flight, or a card road with gaps to leap and tricks to land, from one to the other (as quick, either way),
and home down a pinball machine whose flippers throw you. The rules are in `game/course.js` (`car`, `die`, `orb`, `slot`, `flipper`, `spins`); `render/city-view.js` draws the city and the casino, `render/casino-view.js` what's on the road; signs and card faces come from Monkey Roll.

*Midnight Manor* is a graveyard by moonlight, then in at a haunted house's front door: up its stairs, past suits of armour that let their axes fall, round the inside of a hall until you're on its ceiling (a stretch with `roll`: the road goes round, the room stays as it is), through the library or the wall
behind its books, over floorboards that give way, through a ball the dead are at, out over the roofs, through the face of a clock and down round the bell tower. Then along the chapel's floor, or down into the crypt under it; by boat through a vampire's court on a river of blood; and home by the catacombs and a wood with eyes in it.
Seashell Bay goes under the sea: `game/whirl.js` knows where its whirlpool's water is, `render/deep-view.js` draws all that's down there, and `engine.dive` changes the light.

*Sunny Meadows* is a quiet drive in the country: sheep, windmills, a lake, and a ranger's sign asking people not to litter or open warp portals. It's three tracks with one layout (`game/park.js`: `by( calm, uneasy, hell )` is what differs): the lobby shows
only the first, and a race of more than one lap always ends on the last, where the ranger was right to warn you. `LATER` in `game/tracks.js` and `routeOf` in `game/race.js` say which lap is on which: with portals to other tracks off, the portals at its line go to its own later selves. `render/park-view.js` draws it.

On that last lap, too, something is waiting over the long straight after the lake: the Eye, a boss like the mech (`FOES` in `game/mech.js`; `boss: true` on a stretch in `game/park.js`). It flies ahead of whoever leads, glares (beams down a lane, or across the road), rains fireballs, and charges; red lines and rings say where. Every kart grows a launcher (`render/launcher.js`) while it's near: hold the item button for as many rockets as you like (`rockets` in `game/items.js`). They bend after the Eye and hurt nobody else, and the launcher drops off once the Eye's dead or behind you. Half beaten, its pupil tears open. (Both it and the mech take fewer hits the faster the race is set, as there's less time to shoot.) Drawn by `render/eye-view.js`, what it and the mech throw by `render/shots.js`.

On that last lap the bridge before the line is out, and the road goes straight down through the burning river instead: `below` in `game/park.js`, some 3 km more of it, laid with `dive` and `plunge` (`game/lay.js`). It's `under` the land, which takes no notice of it but for the two holes in it (`mawsOf` in `render/world.js`); `render/hell-view.js` draws the cavern, and the runes: circles that glow on the floor for `WARN` s, then burn for `BURN` s (`game/course.js`).

Wherever the manor says it's indoors (`room` in `game/lay.js`), `render/rooms.js` sweeps walls, ceilings and roofs along the road; `render/haunted-view.js` draws what's in the rooms and what haunts them. The rules are in `game/course.js` (`ghost`, `waltz`, `axe`, `hand`, `bat`, `coffin`).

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
- **Tracks** (`game/tracks.js`) are laid out in stretches: so far, turning so much, so wide, with this and that on it (`game/lay.js`); two of
  them are made as long as they have to be to close the loop. Bends lean by themselves. Holes, bridges, hills, springs, open fields, ways
  that part (all within one wide road, so places and walls are none the wiser): `game/course.js`, drawn by `render/course-view.js`. `npm test` says whether a new one can be raced: not too tight, not through itself, no ground through the road. What's alive among them (sheep, ladybugs, crabs, frogs, sharks, snails, devils) is in `render/beasts.js`: limbs turn about their joints in the vertex shader, legs by how far it's walked.
- **A cave to drive anywhere in** (`tube` in `game/tracks.js`, `track.js`, `render/cave.js`): open ground that curls up till its edges meet overhead. `u` goes right round it, so
  whatever compares two of them has to ask `T.across( s, du )`, which is the short way; `T.frame( s, u )` is which way is up there.
- **Bouncy caps** (`bouncy`): no road, only mushrooms' caps side by side, some missing; each throws whoever lands on it on to the next.
- **Big scenery** (`sights` in `game/tracks.js`, `render/sights.js`): a snake round a loop, a hollow log, a temple, a great tree, a greater mushroom. Only to look at; what can hit you is a `hazard`.
- **Temple Tumble's mountain** (`render/mountain.js`, `render/temple-view.js`): legs with a `room` whose look is `shrine`, `forest`, `lake`, `rapids` or `pass` lie inside a mountain: how wide and how high each is, and the land heaped over them, is in the first; the temple, the caves, the rain forest and the water in the second. `test/palace.test.js` sees that none of it stands in the road.
- **Nobody's kart lags for them.** Each player's machine moves its own and sends where it is 30 times a second (`net/pack.js`); the others
  are drawn where they'd be by now, along the road and round its bends (`net/link.js`).
- **The race is shared** (`game/race.js`): one machine runs the clock and the results, and hands it over when that player tabs out (`net/session.js`).
- **It trusts the players:** a machine says for itself when it's through the line. Fine among friends.
- **Speed** (the host's: Slow to Turbo) makes a kart's own steps longer, so every line, jump and drift is the same, only sooner.
- **What moves goes by the race's clock** (`course.js`): waves, crabs, snowballs are where that says, the same for everyone, with nothing sent.
- **Items** (`game/items.js`): a throw is sent once and every machine moves it by the same rules; only the machine of whoever is hit says so, and only that of whoever dropped something, that it stopped a shell.
- **The lobby as they like it** (`game/liked.js`): what someone sets as the host is kept in their browser, and set again in the next one they open.
- **Looks** (`game/looks.js`, `game/colors.js`): each character's own colours, the kart's and its stripes'; kept per character, and sent along with the rest. `render/drivers.js` says which parts take which.
- **Tuning** (`game/tune.js`): what each point does. Everyone's goes along with their colour; whatever's sent that breaks the rules counts as the plain kart. `npm test` races the ready-made ones against each other.
- **Bumps** (`bump` in `game/kart.js`): each machine moves its own kart by its part, by how heavy each is.
- **Six drivers** race against someone playing alone (`game/driver.js`); they pick ways, coins and boxes, flip, and use items.
- **Drawn in pieces**: the road, the plants and the grass are cut up along the track, so only what's in view is drawn.

## Whose it is

Snailcat and the monkey are drawn in code (`render/drivers.js`; `tools/drivers.html` on the dev server shows them from all sides, `tools/portraits.mjs` makes their small pictures). Snailcat's look comes from a model a friend made with AI for this game's owner, the monkey's from Monkey Roll's. The songs, by their file names: the title's is "Nyan Cat E-House Remix" by MuckProductions, the garden's
"Aurec House" (by whom isn't given); Candy Coil's is the one Monkey Roll has for its candy land; Shell Summit has two, "The Maximum Value" by yoshiyuki_tatsuya and, over the clouds, "Castle in the Mist (Magical Orchestral)" by geoffharvey; Sunny Meadows has Monkey Roll's meadow song, "The Mountain (Retro Game)" (by whom isn't given), till its last lap, which has "And He Descended Into Hell (Thrash Metal Instrumental)" by nickpanek; Seashell Bay's its "Dangerous Love (Eurobeat)" by ztmusic; Temple Tumble's its "Drum and Bass Jungle" by echoes_of_lumen; Glowcap Hollow's is "Enchanted Waveform" by psychronic; Neon Jackpot's city has "Arcade Drift" by kissan4; Midnight Manor's is "Halloween Rock Instrumental: A Pumpkin's Farewell" by Back_Drop; their terms aren't recorded here yet.
