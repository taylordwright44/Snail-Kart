// The places: light, sky, the land's colours and shapes, the stage's tiles. (song: one it borrows, till it has its own)
export const TILES = { ice: 0x9fdcff, iceB: 0xd9f3ff, pad: 0x3556e8, padB: 0x6fd0ff, cap: 0xa13be0, spot: 0xfff2fb, stem: 0xf3e3cf, solar: 0x1d3fb8, solarB: 0x8fc4ff, rock: 0x8d8496, rockB: 0x5c5468, boost: 0xe8362f, boostB: 0xffe14a, spook: 0x1d6f66, spookB: 0x2f9a86, glow: 0x9dffb8, road: 0x85899e, roadB: 0x9397ac }; // (unless a place has its own)
export const THEMES = {
	garden: { // (a snail's garden: mushrooms and sunflowers as tall as houses.  many: how much stands about; sizes: how wide it is, m, from how big to how big; tints)
		sun: [ 0.42, 0.7, - 0.42 ], sunCol: 0xfff2cc, strength: 3.1, zenith: 0x1f6fe5, horizon: 0xc4ebff, golden: 0.05, cover: 0.5, haze: 480, fill: [ 0xaedcff, 0x5d7a3a, 1.4 ], song: 'breezy',
		ground: 0x55ad3a, rock: 0x9a7a55, cap: 0x7ccc58, capAt: 90, grass: 0x4aa336, many: 520,
		trees: [ 'bloom', 'bloom', 'bloom', 'shroom', 'shroom', 'puffs', 'round', 'round', 'palm', 'bush', 'bush', 'rock', 'fern' ],
		sizes: { bloom: [ 1.1, 1, 2.6 ], shroom: [ 3, 0.8, 2.4 ], puffs: [ 1.6, 1, 1.9 ], round: [ 3, 0.9, 1.6 ], palm: [ 2, 1, 1.6 ], bush: [ 1.2, 0.9, 1.8 ], rock: [ 3.4, 0.5, 1.1 ], fern: [ 1.6, 0.8, 1.3 ] },
		leaves: [ 0x36a83a, 0x55c23f, 0x2b9440, 0x7fcf45 ], tints: { bloom: [ 0xffc21f, 0xff6fb5, 0xff7a2f, 0xf7f7f2, 0xb45cff ], shroom: [ 0xe8362f, 0xff8a2b, 0xb45cff, 0x2f9bff ], puffs: [ 0xff6fb5, 0xffc21f, 0x25d0c8 ], rock: [ 0xa39a8c, 0x8f8a86 ] },
		tiles: { side: 0xa8602c, sideB: 0xc98042, wall: 0x2f7fe8, rail: 0xffd23f }
	},
	bay: { // (islands in a warm sea)
		sun: [ 0.45, 0.72, - 0.36 ], sunCol: 0xfff3d2, strength: 3.1, zenith: 0x1b72e8, horizon: 0xbdeeff, golden: 0.04, cover: 0.47, haze: 620, fill: [ 0xaee4ff, 0x8a8a5a, 1.45 ],
		ground: 0x62bd45, rock: 0xb58a62, cap: 0x86d060, capAt: 120, grass: 0x52ab3a, many: 420,
		trees: [ 'palm', 'palm', 'palm', 'palm', 'fern', 'bush', 'rock', 'parasol', 'conch', 'bloom' ],
		sizes: { palm: [ 2, 1, 1.9 ], fern: [ 1.6, 0.8, 1.3 ], bush: [ 1.2, 0.9, 1.8 ], rock: [ 3.4, 0.5, 1.1 ], parasol: [ 2.8, 0.9, 1.2 ], conch: [ 1.9, 0.8, 1.9 ], bloom: [ 1.1, 0.9, 1.7 ] },
		leaves: [ 0x36a83a, 0x55c23f, 0x2b9440, 0x7fcf45 ], tints: { parasol: [ 0xff5a4a, 0x2f9bff, 0xffb52e, 0xff6fb5 ], conch: [ 0xff9d7a, 0xffb3c7, 0xf7c873, 0xb79cff ], bloom: [ 0xff6fb5, 0xffc21f, 0xff7a2f ], rock: [ 0xb8a88e, 0xa39a8c ] },
		tiles: { side: 0xb07a45, sideB: 0xd09a5c, wall: 0xff7a4a, rail: 0xffd23f, road: 0x8f8d98, roadB: 0x9d9ba6 }
	},
	meadow: {
		sun: [ 0.45, 0.72, 0.35 ], sunCol: 0xffebc0, strength: 3.1, zenith: 0x1c6ae0, horizon: 0xc6e8fa, golden: 0.04, cover: 0.49, haze: 480, fill: [ 0xa8cff5, 0x6a7a4a, 1.4 ], river: - 2.6, farm: true, apart: true,
		ground: 0x5b8f35, rock: 0x8a8f86, cap: 0xf4f8ff, capAt: 95, grass: 0x6aa23a, blades: 1, land: 'hills',
		trees: [ 'round', 'round', 'round', 'pine', 'pine' ], thick: 0.02, flowers: [ 0xe83a2f, 0xffd23f, 0xffffff, 0x4f7ff0, 0xa56be8, 0xff7fb0 ], leaves: [ 0x5f9e38, 0x7fb53e, 0x4c8a3a, 0x93b847 ], pines: [ 0x2c6a3c, 0x37763f ],
		tiles: { tileA: 0x3fb6e8, tileB: 0xe9f7ff, moveA: 0xff9d2e, moveB: 0xffe3ab, side: 0x2b6fb0, rail: 0xffd23f, wall: 0xf25c54, bumper: 0xff4d8d }
	},
	park: { // (a meadow with sheep on it, under high hills; and, below, what becomes of it as the race goes on: park.js, park-view.js)
		sun: [ 0.45, 0.72, 0.35 ], sunCol: 0xffebc0, strength: 3.1, zenith: 0x1c6ae0, horizon: 0xc6e8fa, golden: 0.04, cover: 0.49, haze: 620, fill: [ 0xa8cff5, 0x6a7a4a, 1.4 ], song: 'meadow',
		ground: 0x5b9a35, rock: 0x8a8f86, cap: 0xf4f8ff, capAt: 130, grass: 0x6aa83a, many: 560, sea: [ 0x7fdccb, 0x3aa9d8, 0x2376c4 ], shore: 0xd8c68a,
		trees: [ 'round', 'round', 'round', 'round', 'pine', 'pine', 'pine', 'bush', 'bush', 'bale' ], sizes: { round: [ 2.8, 0.9, 1.8 ], pine: [ 2.2, 0.9, 1.9 ], bush: [ 1.2, 0.9, 1.7 ], bale: [ 1.2, 0.9, 1.3 ] },
		leaves: [ 0x5f9e38, 0x7fb53e, 0x4c8a3a, 0x93b847 ], tints: { pine: [ 0x2c6a3c, 0x37763f ] },
		tiles: { road: 0x8a8d96, roadB: 0x969aa4, moveA: 0x9a6a3c, moveB: 0xc4935a, side: 0x7a5a3a, sideB: 0x8f6c48, wall: 0x3f9a5a, rail: 0xfff3dd }
	},
	uneasy: {
		sun: [ 0.45, 0.4, 0.35 ], sunCol: 0xffcc9a, strength: 2.9, zenith: 0x6a5f9e, horizon: 0xffb98a, golden: 0.34, cover: 0.56, haze: 460, fill: [ 0xd8b4c0, 0x7a6a4a, 1.4 ], song: 'meadow', slow: 0.84,
		ground: 0x7f9638, rock: 0x8a7f78, cap: 0xf4e0d8, capAt: 130, grass: 0x8f9c3a, many: 560, sea: [ 0xa8c49a, 0x6f9a8c, 0x4f7686 ], shore: 0xc8ac78,
		trees: [ 'round', 'round', 'round', 'round', 'pine', 'pine', 'pine', 'bush', 'bush', 'bale' ], sizes: { round: [ 2.8, 0.9, 1.8 ], pine: [ 2.2, 0.9, 1.9 ], bush: [ 1.2, 0.9, 1.7 ], bale: [ 1.2, 0.9, 1.3 ] },
		leaves: [ 0x9a8f38, 0xc08a34, 0x8a7a34, 0xb86a30 ], tints: { pine: [ 0x4c6238, 0x5a6a3a ] },
		tiles: { road: 0x8a848c, roadB: 0x969098, moveA: 0x8f5f38, moveB: 0xb88350, side: 0x7a5a3a, sideB: 0x8f6c48, wall: 0xc98a2e, rail: 0xfff3dd }
	},
	hell: { // (cracks: of light, all over the ground; lava: its sea; gloom: how dark its clouds are)
		sun: [ 0.45, 0.42, 0.35 ], sunCol: 0xffc8a4, strength: 2.9, zenith: 0x3a0610, horizon: 0xf4501c, golden: 0.16, cover: 0.58, gloom: 1, haze: 560, fill: [ 0xd09aa0, 0x7a3a3c, 1.5 ], cracks: true, lava: true,
		ground: 0x4a2a26, rock: 0x3a2428, cap: 0x2a1a1e, capAt: 130, grass: 0x6a2f22, blades: 0.5, many: 560, sea: [ 0xffd23a, 0xff8a1a, 0xf0480c ], shore: 0x6a2a1a,
		trees: [ 'burnt', 'burnt', 'burnt', 'burnt', 'spire', 'spire', 'spire', 'cinders', 'cinders', 'bale' ], sizes: { burnt: [ 2.8, 0.9, 1.8 ], spire: [ 2.2, 0.9, 1.9 ], cinders: [ 1.2, 0.9, 1.7 ], bale: [ 1.2, 0.9, 1.3 ] },
		leaves: [ 0x3a2024, 0x2e1a20, 0x4a2620 ], tints: {},
		tiles: { road: 0x6e6870, roadB: 0x7a747e, moveA: 0x4a2c26, moveB: 0x6a3c2e, side: 0x3a1c1c, sideB: 0x4a2622, wall: 0xc81e14, rail: 0xffb02e, field: 0x5a2e24, boost: 0x1fb8ff, boostB: 0xe8fbff, pad: 0x1fb8ff, padB: 0xe8fbff }
	},
	canyon: {
		sun: [ - 0.6, 0.36, 0.5 ], sunCol: 0xffc98a, strength: 3.1, zenith: 0x1f74dc, horizon: 0xe9e4da, golden: 0.12, mottle: 0.5, cover: 0.44, haze: 620, fill: [ 0xd0d0e0, 0x8a6a4a, 1.4 ], strata: 1, many: 520, // (canyon-view.js)
		ground: 0xd9a868, rock: 0xb0563a, cap: 0xdf9a5e, capAt: 60, grass: 0xb9a04a, land: 'mesas', sizes: { cactus: [ 1.7, 0.8, 1.7 ], bush: [ 1.2, 0.8, 1.5 ], rock: [ 3.4, 0.4, 1 ] }, tints: { rock: [ 0xb0563a, 0xc26a44, 0xd98148 ], bush: [ 0x9a8a3e, 0xb39a48, 0x7f8f46 ] },
		trees: [ 'cactus', 'cactus', 'cactus', 'bush', 'bush', 'rock' ], leaves: [ 0x4f9150, 0x6fa54c, 0x83ad58 ],
		tiles: { plankA: 0x8a5a33, plankB: 0xc4915a, side: 0x8e3626, sideB: 0xa8482f, rail: 0xffc53d, wall: 0x2f8f8a, field: 0xe6b877, road: 0xa39a92, roadB: 0xb3a99f }
	},
	peaks: {
		sun: [ 0.3, 0.5, - 0.6 ], sunCol: 0xffeadc, strength: 2.4, zenith: 0x0c1a52, horizon: 0x6f8fd6, golden: 0, cover: - 1, stars: 0.6, aurora: 1, mottle: 0.12, haze: 480, fill: [ 0xa9c4ff, 0x8a9cd0, 1.5 ], apart: true, // (a polar evening)
		ground: 0xe4edf8, rock: 0x6f7c92, cap: 0xffffff, capAt: 30, grass: 0xd3e4f2, blades: 0.5, land: 'peaks', many: 460,
		sizes: { snowpine: [ 2, 0.9, 2.1 ], crystals: [ 1.9, 0.9, 2 ], igloo: [ 4.6, 0.8, 1.2 ], snowman: [ 1.7, 0.9, 1.7 ] }, tints: { snowpine: [ 0x2f6652, 0x3a7560 ], crystals: [ 0x7fe3ff, 0x9fc4ff, 0xb9a8ff ] },
		trees: [ ...Array( 12 ).fill( 'snowpine' ), 'crystals', 'igloo', 'snowman' ], near: [ ...Array( 6 ).fill( 'snowpine' ), 'crystals', 'crystals', 'igloo', 'snowman', 'snowman' ], thick: 0.1, leaves: [ 0xeaf3ff ], pines: [ 0x2f6652, 0x3a7560 ],
		crystal: [ 0x7fe3ff, 0x9fc4ff, 0xb9a8ff ], bright: [ 0xe8362f, 0x2f7fe8, 0xffb52e, 0x21b8a6, 0xff5fa2 ],
		tiles: { tileA: 0x7a5cff, tileB: 0xece6ff, moveA: 0xff5fa2, moveB: 0xffd9ea, side: 0x3b2f8f, rail: 0x59e0ff, wall: 0x2f7fe0, bumper: 0xff8a2b, road: 0x56628c, roadB: 0x606d99 }
	},
	jungle: {
		sun: [ 0.35, 0.8, - 0.25 ], sunCol: 0xfff1b8, strength: 2.9, zenith: 0x2b8fc0, horizon: 0xd6f2c4, golden: 0.12, cover: 0.5, haze: 260, fill: [ 0xb9e6c0, 0x3f6a35, 1.4 ], sea: [ 0x6fd9b4, 0x2fae98, 0x178f86 ], shore: 0xb39c70, // (a lost temple in it: temple.js, sights.js)
		ground: 0x3f7d2c, rock: 0x6f7a5a, cap: 0x4d8c38, capAt: 60, grass: 0x4f9a2e, many: 620,
		sizes: { canopy: [ 3.6, 0.9, 1.7 ], palm: [ 2, 1, 1.8 ], fern: [ 1.6, 0.8, 1.7 ], blossom: [ 1.3, 1, 2 ], bush: [ 1.2, 0.9, 1.8 ], rock: [ 3.4, 0.5, 1 ] }, tints: { blossom: [ 0xff3f6e, 0xffa02e, 0xff5fc0, 0xb35cff ], rock: [ 0x7d8768, 0x8b9377 ] },
		trees: [ 'canopy', 'canopy', 'canopy', 'palm', 'palm', 'fern', 'fern', 'blossom', 'blossom', 'bush', 'rock' ], leaves: [ 0x2f8a34, 0x4aa53a, 0x237a3c, 0x7bbf3a ], pines: [ 0x2c6a3c ],
		tiles: { tileA: 0x2fa66a, tileB: 0xf3e7b0, moveA: 0xb5702c, moveB: 0xe6b56a, side: 0x6b4a2b, sideB: 0x7f5a35, rail: 0xffc53d, wall: 0xe0662e, road: 0x8d8272, roadB: 0x9a8e7b }
	},
	shrooms: { // (a hollow in an old wood by night: all the light there is, the moon's and the mushrooms' own)
		sun: [ - 0.5, 0.62, - 0.3 ], sunCol: 0xbfe0ff, strength: 1.75, zenith: 0x061428, horizon: 0x17565e, golden: 0, cover: - 1, stars: 0.8, moon: 0.12, lume: 1, haze: 260, mottle: 0.5, fill: [ 0x7fb0d8, 0x3a6a70, 1.7 ],
		ground: 0x1c4a3e, rock: 0x33415c, cap: 0x3a6a70, capAt: 70, grass: 0x2a7355,
		many: 430, // (shines: how far each kind lights the ground, m; how brightly; in what light, if not its own)
		trees: [ 'shroom', 'shroom', 'shroom', 'shroom', 'puffs', 'puffs', 'puffs', 'giant', 'giant', 'trunk', 'house', 'lantern', 'snail', 'frog', 'stone' ], leaves: [ 0x14d8c4, 0xff4fae, 0xffa02e, 0x8f5bff ],
		sizes: { shroom: [ 3, 0.7, 2.2 ], puffs: [ 1.6, 0.9, 1.8 ], giant: [ 9, 0.7, 1.5 ], trunk: [ 6, 0.8, 1.2 ], house: [ 3.8, 1, 1.4 ], lantern: [ 1, 1, 1.3 ], snail: [ 1.4, 1, 2 ], frog: [ 1, 1.1, 1.9 ], stone: [ 1.4, 0.8, 2 ] }, tints: {},
		shines: { shroom: [ 10, 0.75 ], puffs: [ 6, 0.6 ], giant: [ 28, 0.95 ], house: [ 11, 0.8, 0xffb04a ], lantern: [ 9, 0.95, 0xffb04a ], snail: [ 5, 0.7 ] },
		tiles: { tileA: 0x8a48e0, tileB: 0xffe2f6, moveA: 0x22b8a6, moveB: 0xc6fff2, side: 0x4a2f8a, rail: 0xffb52e, wall: 0xe04fa8, bumper: 0x21c0e8, cap: 0xff3f8e, stem: 0xffeedd, road: 0x5a5486, roadB: 0x665f96 }
	},
	breezy: { // (sunny green hills over checkered earth)
		sun: [ 0.4, 0.75, - 0.4 ], sunCol: 0xfff6d8, strength: 3.1, zenith: 0x1f6fe5, horizon: 0xbfe9ff, golden: 0, cover: 0.5, haze: 460, fill: [ 0xaedcff, 0x5d7a3a, 1.4 ],
		ground: 0x4fae35, rock: 0xb0713a, cap: 0x6cc24a, capAt: 90, grass: 0x58c03a, blades: 1, land: 'hills', seed: 83, sea: - 3.4,
		trees: [ 'palm', 'palm', 'round', 'bloom', 'bloom' ], near: [ 'bloom', 'bloom', 'palm' ], thick: 0.2, leaves: [ 0x36a83a, 0x55c23f, 0x2b9440 ], pines: [ 0x2c6a3c ],
		tiles: { tileA: 0x46b83c, tileB: 0xa6e05a, moveA: 0x2f7fe8, moveB: 0xcfe8ff, side: 0xa8602c, sideB: 0xe2a052, rail: 0xffd23f, wall: 0xc9803c, bumper: 0xff4d5e, pad: 0xe8362f, padB: 0xffe9d0 }
	},
	space: { // (no land: stars, a ringed planet, rocks afloat)
		sun: [ 0.5, 0.62, 0.3 ], sunCol: 0xfff3e2, strength: 3, zenith: 0x070a24, horizon: 0x2b1a55, golden: 0, cover: - 1, haze: 2400, stars: 1, fill: [ 0x9fabff, 0x6f55b8, 2 ],
		ground: 0x3b4590, rock: 0x8d8496, cap: 0x000000, capAt: 90, grass: 0x3b4590, blades: 0, land: 'space', trees: [], sizes: {}, tints: { crystals: [ 0xff5fc8, 0x35d6e8, 0x9a62ff, 0xffb52e ] }, leaves: [ 0xff5fc8, 0x35d6e8, 0x9a62ff ], pines: [ 0xffffff ],
		tiles: { road: 0x5560a8, roadB: 0x626eb8, stem: 0x8f97bd, pad: 0xff5fc8, padB: 0xffe0f4, boost: 0x12b8d8, boostB: 0xeaffff, sideB: 0x3b4299, tileA: 0x5a62d8, tileB: 0xdfe6ff, moveA: 0x6a35e0, moveB: 0x35d6e8, side: 0x2a2f78, rail: 0xff5fc8, wall: 0xd9dfee, bumper: 0xff8a2b }
	},
	carnival: { // (a fair at dusk)
		sun: [ - 0.55, 0.42, 0.45 ], sunCol: 0xffc48a, strength: 3, zenith: 0x4a3fa8, horizon: 0xffb58f, golden: 0.45, cover: 0.44, haze: 480, fill: [ 0xcdb8ff, 0x7a5a68, 1.5 ],
		ground: 0x5e9a48, rock: 0x8a7a86, cap: 0x7fb65a, capAt: 120, grass: 0x6aa84e, blades: 0.8, land: 'fair', seed: 91,
		trees: [ 'tent', 'round', 'balloons', 'round', 'stall', 'round' ], near: [ 'stall', 'balloons', 'tent' ], thick: 0.15, leaves: [ 0x5f9e48, 0x7fb550, 0x4c8a4a ], pines: [ 0x2c6a3c ], bright: [ 0xe8362f, 0x2f7fe8, 0xffb52e, 0x8f4dff, 0x21b8a6, 0xff5fa2 ], many: 420,
		sizes: { tent: [ 5.4, 0.8, 1.9 ], round: [ 2.6, 0.9, 1.6 ], balloons: [ 1.4, 1, 1.7 ], stall: [ 2.3, 1, 1.4 ] }, tints: { tent: [ 0xe8362f, 0x2f7fe8, 0xffb52e, 0x8f4dff, 0x21b8a6 ], stall: [ 0xe8362f, 0x2f7fe8, 0xffb52e, 0x21b8a6 ], balloons: [ 0xe8362f, 0x8f4dff, 0xff5fa2, 0x2f7fe8 ] }, sea: [ 0x5fd0d8, 0x2f9fd0, 0x2a6fbe ], shore: 0xe0b98a,
		tiles: { road: 0x7d7390, roadB: 0x8a80a0, tileA: 0xe5383b, tileB: 0xfff3dd, moveA: 0x2f6fe0, moveB: 0xffd23f, side: 0x8c2f39, rail: 0xffc53d, wall: 0x2f6fe0, bumper: 0xff4d8d, stem: 0xf7efe4 }
	},
	candy: { // (pink icing, sweets for trees)
		sun: [ 0.42, 0.7, - 0.38 ], sunCol: 0xfff0e2, strength: 2.7, zenith: 0x9a86f0, horizon: 0xffd3e8, golden: 0.06, cover: 0.5, haze: 420, fill: [ 0xffe2f2, 0xe6b4cc, 1.5 ], apart: true,
		sea: [ 0xffe9f3, 0xffc2dd, 0xffa6cd ], shore: 0xfff1f7,
		ground: 0xff9fc6, rock: 0xa8674a, cap: 0xfff4f8, capAt: 42, grass: 0xffb6d5, blades: 0.45, land: 'hills', seed: 29, many: 420,
		sizes: { lolly: [ 2.1, 0.9, 2.2 ], cane: [ 2.4, 0.9, 2 ], gumdrops: [ 2.5, 0.7, 1.7 ], floss: [ 2.4, 0.9, 1.7 ], cupcake: [ 2.6, 0.8, 1.9 ] }, tints: {},
		trees: [ 'lolly', 'cane', 'gumdrops', 'floss', 'cupcake', 'lolly', 'floss' ], near: [ 'gumdrops', 'cane', 'lolly' ], thick: 0.12, leaves: [ 0xff5f9e, 0x5fd6c4, 0xffc845, 0xa97bff, 0x5fb4ff ], pines: [ 0xffffff ],
		tiles: { tileA: 0xff86ba, tileB: 0xfff3f8, moveA: 0x46c9b8, moveB: 0xdffff6, side: 0x8a5238, sideB: 0xa8694a, rail: 0xffd98a, wall: 0x9b7bff, bumper: 0xff3d7f, ice: 0xffc4e2, iceB: 0xfff0fa, road: 0x93707c, roadB: 0xa07d88, cap: 0xff5f9e, stem: 0xfff6ec, pad: 0xff5fa2, padB: 0xfff0a8 }
	},
	sky: { // (no land either: a sea of clouds far below, and balloons)
		sun: [ 0.45, 0.62, 0.4 ], sunCol: 0xfff3da, strength: 3, zenith: 0x1f78e0, horizon: 0xd6f0ff, golden: 0, cover: 0.5, haze: 900, fill: [ 0xc6e2ff, 0xbcd0f0, 1.6 ],
		ground: 0xffffff, rock: 0xffffff, cap: 0xffffff, capAt: 90, grass: 0xffffff, blades: 0, land: 'sky', trees: [], sizes: {}, tints: {}, leaves: [ 0xf4583e, 0x2f7fe8, 0x8f4dff, 0x21b8a6, 0xff5fa2, 0xff8a1f ], pines: [ 0xffffff ],
		tiles: { road: 0x7f8db0, roadB: 0x8c9abb, tileA: 0x38a4f0, tileB: 0xf2fbff, moveA: 0xff9d2e, moveB: 0xffe9bd, side: 0x3f6fc4, sideB: 0x5a8ade, rail: 0xffc93d, wall: 0xf4583e, bumper: 0xffffff, stem: 0xfff6e6, pad: 0xff5a4a, padB: 0xffe9d0, boost: 0xf2392f, boostB: 0xffe14a }
	},
	casino: { // (a city of neon by night: city-view.js)
		sun: [ 0.4, 0.68, - 0.3 ], sunCol: 0xffe2c4, strength: 2.7, zenith: 0x0d0628, horizon: 0x4a1666, golden: 0, cover: - 1, haze: 760, stars: 0.6, fill: [ 0xc7a4ff, 0x9a4f9c, 1.75 ],
		ground: 0x120726, rock: 0x4a4260, cap: 0x120726, capAt: 90, grass: 0x1a5a3a, blades: 0, land: 'casino', many: 0, trees: [], sizes: {}, tints: {}, leaves: [ 0xffffff ], pines: [ 0xffffff ],
		tiles: { road: 0x1c1a30, roadB: 0x26223e, tileA: 0x0f8a50, tileB: 0x1fb46c, moveA: 0xc21f3a, moveB: 0xffd36a, plankA: 0x3a2f6e, plankB: 0x453a80, side: 0x5a1846, sideB: 0x7a2560, rail: 0xffc73a, wall: 0x7d2fd6, bumper: 0xff2f92, stem: 0xfff8ea, pad: 0x2f6fff, padB: 0xffe14a, boost: 0xe8246c, boostB: 0xffe14a }
	},
	haunted: { // (a graveyard by moonlight, old houses with their lights on)
		sun: [ - 0.42, 0.55, 0.62 ], sunCol: 0xc9d4ff, strength: 2.5, zenith: 0x140c33, horizon: 0x5c4590, golden: 0, cover: - 1, haze: 260, mottle: 0.6, stars: 0.8, moon: 0.15, fill: [ 0xa698f0, 0x8c7cc0, 1.9 ], apart: true,
		ground: 0x3c4a4a, rock: 0x4a4260, cap: 0x5a5270, capAt: 60, grass: 0x4d6a58, blades: 0.8, land: 'hills', seed: 13,
		trees: [ 'bare', 'grave', 'bare', 'pumpkin', 'manor', 'grave', 'fence' ], near: [ 'grave', 'pumpkin', 'bare', 'fence' ], thick: 0.16, many: 210, sizes: { bare: [ 3.4, 0.9, 2.1 ], grave: [ 2.6, 0.8, 1.4 ], pumpkin: [ 1.5, 0.7, 1.7 ], manor: [ 6.5, 1.3, 2.4 ], fence: [ 2.4, 1, 1.5 ] }, tints: { grave: [ 0x8d86a8, 0x7a7494, 0x9c96b4 ], manor: [ 0x5a4a78, 0x4a4468, 0x6a4a6a ] }, sea: [ 0xd8233a, 0x8f0a1b, 0x5c0410 ], shore: 0x4a2a3a, leaves: [ 0x8d86a8, 0x7a7494, 0xa09ab8 ], pines: [ 0xffffff ],
		tiles: { tileA: 0x5b3a78, tileB: 0xd8c9ea, moveA: 0x9a5b34, moveB: 0xe0a45c, side: 0x34264e, sideB: 0x46345f, rail: 0xf2a63c, wall: 0x9672b8, bumper: 0xff7a1f, stem: 0xf1e8d6, pad: 0xe8602c, padB: 0xffd98a, plankA: 0x4a281c, plankB: 0x5a341f, road: 0x4a4668, roadB: 0x565276, field: 0x43604c, boost: 0xe8602c, boostB: 0xffd98a }
	}
};
/** the song that goes with a place */
export const song = ( theme ) => THEMES[ theme ]?.song ?? theme ?? 'title';
