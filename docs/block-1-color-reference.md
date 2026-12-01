# Block 1 color reference

These are the values in the application. Use the CSS variable as the source of truth. The visible result also depends on opacity, theme and the surface behind it.

## Pokémon tint tokens

| Token | RGB | Hex |
| --- | --- | --- |
| `--vault-tint-grass` | 68 163 66 | `#44A342` |
| `--vault-tint-fire` | 230 76 29 | `#E64C1D` |
| `--vault-tint-water` | 31 133 225 | `#1F85E1` |
| `--vault-tint-lightning` | 218 166 0 | `#DAA600` |
| `--vault-tint-psychic` | 154 72 194 | `#9A48C2` |
| `--vault-tint-fighting` | 210 95 34 | `#D25F22` |
| `--vault-tint-darkness` | 74 100 179 | `#4A64B3` |
| `--vault-tint-metal` | 132 139 154 | `#848B9A` |
| `--vault-tint-fairy` | 224 91 155 | `#E05B9B` |
| `--vault-tint-dragon` | 140 88 189 | `#8C58BD` |
| `--vault-tint-colorless` | 145 145 155 | `#91919B` |
| `--vault-tint-item` | 41 125 215 | `#297DD7` |
| `--vault-tint-supporter` | 213 115 46 | `#D5732E` |
| `--vault-tint-stadium` | 50 160 113 | `#32A071` |
| `--vault-tint-pokemon-tool` | 139 94 177 | `#8B5EB1` |
| `--vault-tint-basic-energy` | 226 150 28 | `#E2961C` |
| `--vault-tint-special-energy` | 169 100 207 | `#A964CF` |
| `--vault-tint-unknown` | 150 103 184 | `#9667B8` |

## Game hue tokens

Hue alone is not a complete color. The application adds a game-specific offset for recognized color names; saturation and lightness depend on the selected shade and theme. Yu-Gi-Oh! category matches use the base hue directly.

| Token | Hue (degrees) |
| --- | ---: |
| `--vault-game-hue-red` | 5 |
| `--vault-game-hue-fire` | 15 |
| `--vault-game-hue-orange` | 28 |
| `--vault-game-hue-brown` | 30 |
| `--vault-game-hue-gold` | 43 |
| `--vault-game-hue-yellow` | 49 |
| `--vault-game-hue-grass` | 125 |
| `--vault-game-hue-green` | 132 |
| `--vault-game-hue-teal` | 170 |
| `--vault-game-hue-aqua` | 181 |
| `--vault-game-hue-cyan` | 190 |
| `--vault-game-hue-water` | 207 |
| `--vault-game-hue-blue` | 215 |
| `--vault-game-hue-navy` | 230 |
| `--vault-game-hue-black` | 235 |
| `--vault-game-hue-indigo` | 247 |
| `--vault-game-hue-purple` | 278 |
| `--vault-game-hue-violet` | 282 |
| `--vault-game-hue-magenta` | 314 |
| `--vault-game-hue-pink` | 333 |
| `--vault-game-hue-ivory` | 45 |
| `--vault-game-hue-silver` | 220 |
| `--vault-game-hue-gray` | 220 |
| `--vault-game-hue-fighting` | 27 |
| `--vault-game-hue-earth` | 32 |

## Shade and opacity tokens

| Token | Light | Dark |
| --- | ---: | ---: |
| `--vault-game-saturation-0` | 70% | 68% |
| `--vault-game-saturation-1` | 76% | 75% |
| `--vault-game-saturation-2` | 65% | 62% |
| `--vault-game-saturation-3` | 80% | 80% |
| `--vault-game-saturation-4` | 62% | 60% |
| `--vault-game-saturation-5` | 73% | 72% |
| `--vault-game-lightness-0` | 78% | 46% |
| `--vault-game-lightness-1` | 77% | 44% |
| `--vault-game-lightness-2` | 81% | 49% |
| `--vault-game-lightness-3` | 76% | 43% |
| `--vault-game-lightness-4` | 80% | 48% |
| `--vault-game-lightness-5` | 75% | 42% |
| `--vault-game-edge-lightness-0` | 86% | 55% |
| `--vault-game-edge-lightness-1` | 85% | 53% |
| `--vault-game-edge-lightness-2` | 89% | 58% |
| `--vault-game-edge-lightness-3` | 84% | 52% |
| `--vault-game-edge-lightness-4` | 88% | 57% |
| `--vault-game-edge-lightness-5` | 83% | 50% |
| `--vault-tint-opacity` | .36 | .42 |
| `--vault-tint-edge-opacity` | .14 | .16 |
| `--vault-compact-tint-opacity` | .50 | .50 |
| `--vault-selected-tint-opacity` | .80 | .80 |
| `--vault-selected-tint-middle-opacity` | .28 | .30 |

## Selection and reuse

The resolver is `vaultBackgroundStyle` in `src/utils/vault-background.js`. Pokémon uses `vaultBackground` and the original RGB tokens. For other games, Yu-Gi-Oh! type matches take priority; otherwise the first two `colorElements` are used, then `category` and `subtypeDetail`, then `cardTypeLabel` or the game name. Unknown values receive a deterministic hue generated from the game and value. The shade index is generated from the game and classification.

Use the tokens rather than copying a sample hex: the generated HSL color is blended with the surface and uses a different shade in each theme. See [the game audit](block-1-game-color-audit.md) and [game plan](block-1-game-color-plan.md) for the researched axes.

## Worked examples

These outputs are taken from the resolver for the exact input shown. The hue token and offset select the hue; the shade index selects saturation and lightness from the table above. A second hue is used at the other end of the gradient.

| Game | Input | First hue | Second hue | Shade |
| --- | --- | --- | --- | ---: |
| One Piece | `colorElements: ['Red']` | `--vault-game-hue-red` + 14 = 19° | 19° | 4 |
| One Piece | `colorElements: ['Red', 'Blue']` | `--vault-game-hue-red` + 14 = 19° | `--vault-game-hue-blue` + 14 = 229° | 4 |
| Yu-Gi-Oh! | `category: 'Monster'`, `subtypeDetail: 'Fusion'` | `--vault-game-hue-purple` = 278° | 278° | 3 |
| Disney Lorcana | `colorElements: ['Amber']` | `--vault-game-hue-gold` + 11 = 54° | 54° | 4 |
| Magic: The Gathering | `colorElements: ['Blue', 'Red']` | `--vault-game-hue-blue` + 8 = 223° | `--vault-game-hue-red` + 8 = 13° | 5 |

Compact rows fade from transparent on the left through the first hue at the center to the second hue at the right edge. The center and right-edge opacity values depend on selection and theme as listed above. These are translucent layers, so a single hex value does not describe the final composite color.

Pokémon compact rows apply the same center and right-edge opacity values as a mask over the existing artwork. The artwork's own transparency also affects the final appearance.

## Recognized color and element names

The resolver accepts these normalized names in `colorElements`. It also checks individual English words in a longer value. For ordinary games, the base hue receives the game-specific offset described above. The same names may be recognized in a category or subtype when no colors are recorded.

| Recorded value | Hue token | Base hue |
| --- | --- | ---: |
| `red` | `--vault-game-hue-red` | 5° |
| `fire` | `--vault-game-hue-fire` | 15° |
| `orange` | `--vault-game-hue-orange` | 28° |
| `brown` | `--vault-game-hue-brown` | 30° |
| `gold` | `--vault-game-hue-gold` | 43° |
| `yellow` | `--vault-game-hue-yellow` | 49° |
| `lightning` | `--vault-game-hue-yellow` | 49° |
| `grass` | `--vault-game-hue-grass` | 125° |
| `green` | `--vault-game-hue-green` | 132° |
| `teal` | `--vault-game-hue-teal` | 170° |
| `aqua` | `--vault-game-hue-aqua` | 181° |
| `cyan` | `--vault-game-hue-cyan` | 190° |
| `water` | `--vault-game-hue-water` | 207° |
| `blue` | `--vault-game-hue-blue` | 215° |
| `navy` | `--vault-game-hue-navy` | 230° |
| `black` | `--vault-game-hue-black` | 235° |
| `darkness` | `--vault-game-hue-black` | 235° |
| `indigo` | `--vault-game-hue-indigo` | 247° |
| `psychic` | `--vault-game-hue-purple` | 278° |
| `purple` | `--vault-game-hue-purple` | 278° |
| `violet` | `--vault-game-hue-violet` | 282° |
| `dragon` | `--vault-game-hue-purple` | 278° |
| `pink` | `--vault-game-hue-pink` | 333° |
| `fairy` | `--vault-game-hue-pink` | 333° |
| `magenta` | `--vault-game-hue-magenta` | 314° |
| `white` | `--vault-game-hue-ivory` | 45° |
| `ivory` | `--vault-game-hue-ivory` | 45° |
| `silver` | `--vault-game-hue-silver` | 220° |
| `steel` | `--vault-game-hue-silver` | 220° |
| `metal` | `--vault-game-hue-silver` | 220° |
| `gray` | `--vault-game-hue-gray` | 220° |
| `grey` | `--vault-game-hue-gray` | 220° |
| `colorless` | `--vault-game-hue-gray` | 220° |
| `fighting` | `--vault-game-hue-fighting` | 27° |
| `earth` | `--vault-game-hue-earth` | 32° |
| `stone` | `--vault-game-hue-earth` | 32° |
| `wind` | `--vault-game-hue-cyan` | 190° |
| `cloud` | `--vault-game-hue-aqua` | 181° |
| `rain` | `--vault-game-hue-water` | 207° |
| `wood` | `--vault-game-hue-grass` | 125° |
| `thunder` | `--vault-game-hue-yellow` | 49° |
| `electric` | `--vault-game-hue-yellow` | 49° |
| `shadow` | `--vault-game-hue-indigo` | 247° |
| `sun` | `--vault-game-hue-gold` | 43° |
| `moon` | `--vault-game-hue-indigo` | 247° |
| `light` | `--vault-game-hue-yellow` | 49° |
| `divine` | `--vault-game-hue-gold` | 43° |
| `amber` | `--vault-game-hue-gold` | 43° |
| `amethyst` | `--vault-game-hue-purple` | 278° |
| `emerald` | `--vault-game-hue-green` | 132° |
| `ruby` | `--vault-game-hue-red` | 5° |
| `sapphire` | `--vault-game-hue-blue` | 215° |
| `fury` | `--vault-game-hue-red` | 5° |
| `calm` | `--vault-game-hue-water` | 207° |
| `mind` | `--vault-game-hue-purple` | 278° |
| `body` | `--vault-game-hue-green` | 132° |
| `chaos` | `--vault-game-hue-orange` | 28° |
| `order` | `--vault-game-hue-yellow` | 49° |
| `vigilance` | `--vault-game-hue-blue` | 215° |
| `command` | `--vault-game-hue-green` | 132° |
| `aggression` | `--vault-game-hue-red` | 5° |
| `cunning` | `--vault-game-hue-yellow` | 49° |
| `heroism` | `--vault-game-hue-ivory` | 45° |
| `villainy` | `--vault-game-hue-black` | 235° |
| `don` | `--vault-game-hue-gold` | 43° |


## Explicit Yu-Gi-Oh! category mapping

These matches are checked in the order shown against the combined `category` and `subtypeDetail` text. The first match wins, so a Spell with a Ritual subtype uses Spell. These tokens supply the base hue without a game offset. The shade index still depends on the card classification; see the theme table above.

| Priority | Matched word | Hue token | Hue |
| ---: | --- | --- | ---: |
| 1 | Spell | `--vault-game-hue-green` | 132° |
| 2 | Trap | `--vault-game-hue-pink` | 333° |
| 3 | Xyz | `--vault-game-hue-black` | 235° |
| 4 | Synchro | `--vault-game-hue-cyan` | 190° |
| 5 | Fusion | `--vault-game-hue-purple` | 278° |
| 6 | Ritual | `--vault-game-hue-violet` | 282° |
| 7 | Link | `--vault-game-hue-blue` | 215° |
| 8 | Pendulum | `--vault-game-hue-teal` | 170° |
| 9 | Token | `--vault-game-hue-gray` | 220° |
| 10 | Effect | `--vault-game-hue-orange` | 28° |
| 11 | Normal | `--vault-game-hue-gold` | 43° |

For example, `category: 'Spell', subtypeDetail: 'Ritual'` uses green because Spell is checked first; `category: 'Monster', subtypeDetail: 'Fusion'` uses purple. A category with no match follows the general resolver and can use a recorded color or a computed hue.

## Reproducing a computed hue

Call `vaultBackgroundStyle(card)` from `src/utils/vault-background.js` with the stored card values. Its returned CSS custom properties are the authoritative values for that exact input. The resolver normalizes a game name through `normalizeGameName`; its text comparison lowercases, trims, removes combining accents, and collapses whitespace. For an unrecognized value it applies the FNV-1a-style 32-bit hash in the resolver to `canonicalGame + '|' + normalizedValue`, then takes the unsigned result modulo 360. For recognized color names it adds the hash of the canonical game modulo 15 to the hue token; Yu-Gi-Oh! category matches use the base token directly.

The shade index is the hash of the game plus the recorded classification modulo six. Its input combines all recorded `colorElements`, `category`, and `subtypeDetail` values, or uses `cardTypeLabel` and then the game when those values are empty. This means the exact recorded input matters: the documented default table is only for a card with the game field and no classification. Use the resolver rather than hard-coding a calculated value for a different card.

## Reading game-specific mappings

The [game audit](block-1-game-color-audit.md) lists the researched type and faction axes for each registered name. Most of those axes are **not explicit lookup tables in the current application**. When a recorded value is recognized in the 65-name table, the hue is the listed base token plus the game offset. Other recorded values produce a deterministic numeric hue from the normalized game and recorded text. Therefore a game/type does not have one fixed documented hex independent of input and theme. Use the resolver and tokens for the exact card; do not treat a proposed research axis as an implemented mapping.

## Default values by registered game

The table shows actual resolver output for `{game}` with no category, subtype, color, or card type label. Hue and shade change when classification data is present. Pokémon uses its existing `unknown` background in this case. Numeric hue values are degrees; shade indexes select theme values above.

| Registered game | Default hue | Shade |
| --- | ---: | ---: |
| Pokémon | Pokémon unknown: `#9667B8` | — |
| Yu-Gi-Oh! | `39` | 3 |
| One Piece | `219` | 3 |
| Dragon Ball Super: Fusion World | `calc(var(--vault-game-hue-purple) + 1)` | 5 |
| Digimon | `347` | 5 |
| Disney Lorcana | `307` | 1 |
| Riftbound: League of Legends | `69` | 3 |
| Cardfight!! Vanguard | `3` | 3 |
| Magic: The Gathering | `105` | 3 |
| Gundam | `291` | 3 |
| Star Wars: Unlimited | `55` | 1 |
| 7th Sea | `287` | 5 |
| A Game of Thrones | `71` | 5 |
| Age of Empires II | `123` | 3 |
| Aliens vs. Predator | `295` | 1 |
| Altered | `331` | 1 |
| Alpha Clash | `183` | 3 |
| Anachronism | `63` | 3 |
| Ani-Mayhem | `295` | 1 |
| Arcadia | `191` | 5 |
| Argent Saga | `11` | 5 |
| Austin Powers | `131` | 5 |
| Avatar: The Last Airbender | `59` | 5 |
| Azuki | `247` | 1 |
| Babylon 5 | `303` | 3 |
| Bakugan | `99` | 3 |
| Battle Spirits Saga | `51` | 3 |
| BattleTech | `131` | 5 |
| Battlestar Galactica | `309` | 3 |
| Bella Sara | `205` | 1 |
| Ben 10 | `3` | 3 |
| Beyblade | `323` | 5 |
| Bleach | `357` | 3 |
| Buffy the Vampire Slayer | `73` | 1 |
| Call of Cthulhu | `159` | 3 |
| Cardcaptors | `315` | 3 |
| Case Closed | `123` | 3 |
| Chaotic | `127` | 1 |
| Club Penguin | `127` | 1 |
| Conan | `7` | 1 |
| CookieRun: Braverse | `143` | 5 |
| Cyberpunk | `223` | 1 |
| Doomtown: Reloaded | `285` | 3 |
| Dragoborne | `333` | 3 |
| Dragon Ball Super: Masters | `calc(var(--vault-game-hue-purple) + 7)` | 5 |
| Dragon Ball Z | `calc(var(--vault-game-hue-purple) + 0)` | 5 |
| Dragon Storm | `calc(var(--vault-game-hue-purple) + 5)` | 1 |
| Duel Masters | `189` | 3 |
| Elestrals | `239` | 5 |
| Final Fantasy | `219` | 3 |
| Flesh and Blood | `183` | 3 |
| Force of Will | `275` | 5 |
| Free Realms | `135` | 3 |
| Future Card Buddyfight | `133` | 1 |
| Gate Ruler | `245` | 5 |
| Godzilla | `115` | 1 |
| Grand Archive | `291` | 3 |
| Highlander | `291` | 3 |
| hololive | `283` | 1 |
| KeyForge | `11` | 5 |
| Kryptik | `83` | 5 |
| Legend of the Five Rings | `243` | 3 |
| Lightseekers | `287` | 5 |
| Luck & Logic | `49` | 1 |
| MetaZoo | `227` | 5 |
| Munchkin | `33` | 3 |
| My Little Pony | `259` | 1 |
| Mythos | `27` | 3 |
| Naruto | `185` | 5 |
| Neopets Battledome | `145` | 1 |
| Palworld | `77` | 5 |
| Pirates of the Caribbean | `257` | 5 |
| Power Rangers | `191` | 5 |
| Redakai | `67` | 1 |
| Redemption | `273` | 3 |
| Shadowfist | `67` | 1 |
| Shadowrun | `207` | 3 |
| Shadowverse: Evolve | `39` | 3 |
| Sorcery: Contested Realm | `57` | 3 |
| Stargate | `81` | 3 |
| Star Trek | `223` | 1 |
| Star Wars | `195` | 3 |
| Star Wars: Destiny | `237` | 3 |
| The Simpsons | `21` | 3 |
| The Wheel of Time | `115` | 1 |
| Transformers | `139` | 1 |
| Union Arena | `75` | 3 |
| UniVersus | `3` | 3 |
| Warhammer Age of Sigmar: Champions | `13` | 1 |
| Webkinz | `147` | 3 |
| Weiß Schwarz | `115` | 1 |
| Wing Commander | `129` | 3 |
| WIXOSS | `325` | 1 |
| World of Warcraft | `155` | 5 |
| .hack//ENEMY | `245` | 5 |
| .hack//G.U. | `39` | 3 |
| 24 | `35` | 5 |
| 007 Spy Cards | `203` | 5 |
| Adventure Time Card Wars | `171` | 3 |
| Afterworld | `99` | 3 |
| Akora | `3` | 3 |
| Aldnoah Zero | `181` | 1 |
| Alice x Cross | `315` | 3 |
| Alien Attax | `11` | 5 |
| Allegiance: War of Factions | `47` | 5 |
| Alternate Souls | `211` | 1 |
| American Idol | `83` | 5 |
| Animo | `191` | 5 |
| Ange-Vierges | `17` | 5 |
| Angelic Layer | `211` | 1 |
| Aniołowie | `83` | 5 |
| Aquarian Age | `353` | 5 |
| Arcadia Tribe | `207` | 3 |
| Arkna | `179` | 5 |
| BaneMaster: The Adventure | `67` | 1 |
| Battle Spirits | `283` | 1 |
| Battlelords | `327` | 3 |
| Behind | `219` | 3 |
| Ben 10 Alien Force | `91` | 1 |
| Berserk | `83` | 5 |
| Berserk: Heroes | `27` | 3 |
| Bible Battles | `331` | 1 |
| Bionicle: Quest for the Masks | `243` | 3 |
| Bleach Soul Card Battle | `115` | 1 |
| Blood Wars | `261` | 3 |
| Blue Dragon | `calc(var(--vault-game-hue-blue) + 4)` | 3 |
| Build Divide | `297` | 3 |
| C-23 | `177` | 3 |
| Cannabeast | `243` | 3 |
| Captain Tsubasa | `319` | 1 |
| Chrono Clash System | `43` | 1 |
| City of Heroes | `123` | 3 |
| Clone Wars Adventures | `251` | 5 |
| Codename: Kids Next Door | `219` | 3 |
| Corunea | `111` | 3 |
| Crown of the Emperor | `137` | 5 |
| Dark Age: Feudal Lords | `3` | 3 |
| Dark Eden | `35` | 5 |
| Deadlands: Doomtown | `15` | 3 |
| Deadlands: Lost Colony - Showdown | `11` | 5 |
| Death Note | `347` | 5 |
| Digimon D-Tector | `221` | 5 |
| Digimon Digi-Battle | `279` | 3 |
| Digimon Fusion | `309` | 3 |
| Dinosaur King | `259` | 1 |
| Doctor Who: Battles in Time | `307` | 1 |
| Doctor Who: Alien Armies | `129` | 3 |
| Doomtrooper | `171` | 3 |
| Dragon Booster | `calc(var(--vault-game-hue-purple) + 3)` | 3 |
| Dragon Quest | `calc(var(--vault-game-hue-purple) + 8)` | 5 |
| Dreadnought | `315` | 3 |
| Dredd | `199` | 1 |
| Dune | `339` | 3 |
| Epic Battles | `59` | 5 |
| Exodus | `267` | 3 |
| Fight Klub | `131` | 5 |
| Fire Emblem Cipher | `calc(var(--vault-game-hue-fire) + 9)` | 3 |
| Fullmetal Alchemist | `307` | 1 |
| Galactic Empires | `281` | 5 |
| Gundam M.S. War | `155` | 5 |
| Gundam War | `323` | 5 |
| Harry Potter | `331` | 1 |
| Hecatomb | `349` | 1 |
| Heresy: Kingdom Come | `313` | 1 |
| Horus Heresy | `209` | 5 |
| Huntik | `101` | 5 |
| Hyborian Gates | `299` | 5 |
| Imajica | `43` | 1 |
| Inazuma Eleven | `219` | 3 |
| Initial D | `187` | 1 |
| InuYasha | `75` | 3 |
| Jackie Chan Adventures | `255` | 3 |
| Jedi Knights | `351` | 3 |
| Kaijudo | `3` | 3 |
| Kingdom Hearts | `75` | 3 |
| Knights of the Zodiac | `59` | 5 |
| Legend of the Burning Sands | `247` | 1 |
| LEGO Legends of Chima | `227` | 5 |
| LEGO Ninjago | `45` | 3 |
| Magi-Nation Duel | `83` | 5 |
| Marvel Ultimate Battles | `183` | 3 |
| MegaMan | `79` | 1 |
| MetaX | `211` | 1 |
| Middle-earth | `calc(var(--vault-game-hue-earth) + 8)` | 1 |
| Mitos y Leyendas | `35` | 5 |
| MLB Showdown | `211` | 1 |
| Monster Rancher | `23` | 5 |
| Mortal Kombat | `139` | 1 |
| Mystical Empire | `235` | 1 |
| Netrunner | `179` | 5 |
| On the Edge | `95` | 5 |
| Ophidian 2350 | `79` | 1 |
| OverPower | `151` | 1 |
| Rage | `145` | 1 |
| Sailor Moon | `calc(var(--vault-game-hue-indigo) + 12)` | 3 |
| Shaman King | `31` | 1 |
| Sonic X | `11` | 5 |
| Spellfire | `99` | 3 |
| Spycraft | `307` | 1 |
