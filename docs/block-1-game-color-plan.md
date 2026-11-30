# Block 1 color plan for every registered game

This plan covers **199 selectable names**. Some names represent franchises or systems rather than individual games. The table relates the researched color axis to the available card fields: `category`, `subtypeDetail`, and `colorElements`.

The researched axes below are proposals. The application does not implement a separate fixed mapping for every listed type or faction. Its resolver uses the recorded fields and its general hue rules; see the [color reference](block-1-color-reference.md) for actual token values, precedence, offsets and examples.

## Current color selection

- Pokémon retains its 17 existing category and subtype backgrounds.
- For other games, stored colors or elements take precedence; the first two values supply the gradient hues.
- Otherwise, the game and recorded category or subtype determine a stable hue. The selected shade also depends on the recorded classification.
- Similar named colors can receive different hue offsets and shades across games.
- When classification is missing, the card type label or game name supplies a deterministic fallback. A missing game uses the existing neutral background.

The base hues, theme values, opacity, and examples are documented in the [color reference](block-1-color-reference.md). The resolver may offset a hue for a particular game; a hue by itself is not a final rendered color.

### Examples of named color axes

| Game | Type or axis | Background color |
| --- | --- | --- |
| Yu-Gi-Oh! | Normal, Effect, Ritual, Fusion, Synchro, Xyz, Link, Token | Gold, orange, violet, purple, cyan, black, blue, gray tokens, respectively |
| Yu-Gi-Oh! | Spell, Trap, Pendulum | Green, pink, teal tokens |
| One Piece | Red, Green, Blue, Purple, Black, Yellow, DON!! | Recorded color selects the corresponding hue; a recognized DON value selects gold; two colors use two hues |
| Dragon Ball Super / Fusion World | Red, Blue, Green, Yellow, Black | Recorded colors select corresponding hue tokens |
| Digimon | Red, Blue, Yellow, Green, Black, Purple, White | Recorded colors select corresponding hue tokens |
| Disney Lorcana | Amber, Amethyst, Emerald, Ruby, Sapphire, Steel | Gold, purple, green, red, blue, silver hue tokens |
| Magic: The Gathering | White, Blue, Black, Red, Green, Colorless | Ivory, blue, black, red, green, gray hue tokens; two colors use two hues |
| Star Wars: Unlimited | Vigilance, Command, Aggression, Cunning, Heroism, Villainy | Blue, green, red, yellow, ivory, black hue tokens |
| Flesh and Blood | Pitch Red, Yellow, Blue | Red, yellow, blue hue tokens |
| Force of Will | Light, Fire, Water, Wind, Darkness | Yellow, fire, water, cyan, black hue tokens |
| Battle Spirits Saga | Red, Purple, White, Yellow, Green, Blue | Red, purple, ivory, yellow, green, blue hue tokens |

For names that cover multiple editions and the eight rows without a single supported count, the resolver can use recorded card values. Without classification it uses a deterministic fallback derived from the card type label or game name.

## All 199 registered names and researched axes

| # | Registered name | Researched count and axis | Block 1 approach |
| ---: | --- | --- | --- |
| 1 | Pokémon | 17 existing backgrounds by element or subtype | Retain the 17 existing Pokémon backgrounds |
| 2 | Yu-Gi-Oh! | 10: eight Monster frames, green Spell, and pink Trap; Pendulum can combine with its base frame | Use the Yu-Gi-Oh! type tokens listed above |
| 3 | One Piece | 7: red, green, blue, purple, black, yellow, plus gold DON!!; multicolor cards combine hues | Use recorded colors or elements; two colors use two hues |
| 4 | Dragon Ball Super: Fusion World | 5: red, blue, green, yellow, black | Use recorded colors or elements; two colors use two hues |
| 5 | Digimon | 7: red, blue, yellow, green, black, purple, white; multicolor cards combine hues | Use recorded colors or elements; two colors use two hues |
| 6 | Disney Lorcana | 6: Amber, Amethyst, Emerald, Ruby, Sapphire, Steel; dual ink combines colors | Use recorded colors or elements; two colors use two hues |
| 7 | Riftbound: League of Legends | 7: Fury, Calm, Mind, Body, Chaos, Order, and a neutral domainless background | Use a deterministic hue from the game and recorded classification |
| 8 | Cardfight!! Vanguard | 8: six main Nations, a collaboration background, and a background without Nation; map older Clans where possible | Use a deterministic hue from the game and recorded classification |
| 9 | Magic: The Gathering | 6: White, Blue, Black, Red, Green, and Colorless; use the card's color rather than mana produced by a Land | Use recorded colors or elements; two colors use two hues |
| 10 | Gundam | 6: blue, green, red, white, purple, and a Resource/colorless background | Use a deterministic hue from the game and recorded classification |
| 11 | Star Wars: Unlimited | 7: Vigilance blue, Command green, Aggression red, Cunning yellow, Heroism white, Villainy black, and neutral | Use recorded colors or elements; two colors use two hues |
| 12 | 7th Sea | 6 · six main groups for the original CCG; City of Five Sails is a separate edition | Use a deterministic hue from the game and recorded classification |
| 13 | A Game of Thrones | 9 · eight factions: Baratheon, Greyjoy, Lannister, Martell, Night’s Watch, Stark, Targaryen, Tyrell + Neutral | Use a deterministic hue from the game and recorded classification |
| 14 | Age of Empires II | 5 · five deck roles once the edition is confirmed | Use a deterministic hue from the game and recorded classification |
| 15 | Aliens vs. Predator | 3 · three species or factions when identified | Use a deterministic hue from the game and recorded classification |
| 16 | Altered | 6 · Axiom, Bravos, Lyra, Muna, Ordis, Yzmir | Use a deterministic hue from the game and recorded classification |
| 17 | Alpha Clash | 5 · white, blue, black, red, green; use the printed card color | Use a deterministic hue from the game and recorded classification |
| 18 | Anachronism | 5 · five card types | Use a deterministic hue from the game and recorded classification |
| 19 | Ani-Mayhem | 11 · 11 playable card groups; auxiliary cards use a neutral background | Use a deterministic hue from the game and recorded classification |
| 20 | Arcadia | 3 · three card groups | Use a deterministic hue from the game and recorded classification |
| 21 | Argent Saga | 8 · eight card types under the v2 rules | Use a deterministic hue from the game and recorded classification |
| 22 | Austin Powers | 4 · four card types | Use a deterministic hue from the game and recorded classification |
| 23 | Avatar: The Last Airbender | 4* · four Strike elements; the alternative play-type axis has three categories plus Chamber | Use a deterministic hue from the game and recorded classification |
| 24 | Azuki | 4 · four Gates Awakened elements; multielement cards combine hues, and elementless IKZ cards use a neutral background | Use a deterministic hue from the game and recorded classification |
| 25 | Babylon 5 | 8 · eight principal types of the B5 CCG | Use a deterministic hue from the game and recorded classification |
| 26 | Bakugan | 7 · six factions: Pyrus, Aquos, Ventus, Haos, Darkus, Aurelus, plus a factionless background | Use a deterministic hue from the game and recorded classification |
| 27 | Battle Spirits Saga | 6 · red, purple, white, yellow, green, blue | Use recorded colors or elements; two colors use two hues |
| 28 | BattleTech | 3 · three card types | Use a deterministic hue from the game and recorded classification |
| 29 | Battlestar Galactica | 5 · five card types | Use a deterministic hue from the game and recorded classification |
| 30 | Bella Sara | 2* · Horse / Energy; identify the series before assigning Energy subcategories | Use a deterministic hue from the game and recorded classification |
| 31 | Ben 10 | 3 · three card types in the 2008 CCG | Use a deterministic hue from the game and recorded classification |
| 32 | Beyblade | 4 · four card types for Collision | Use a deterministic hue from the game and recorded classification |
| 33 | Bleach | 6* · applies to Score Bleach TCG; consult the rules of other editions separately | Use a deterministic hue from the game and recorded classification |
| 34 | Buffy the Vampire Slayer | 9* · one color per main group; the four character groups are subtypes | Use a deterministic hue from the game and recorded classification |
| 35 | Call of Cthulhu | 9 · eight LCG factions including Silver Twilight, plus Neutral; the original CCG differs | Use a deterministic hue from the game and recorded classification |
| 36 | Cardcaptors | 9* · nine Clow elements, rather than nine card piles | Use a deterministic hue from the game and recorded classification |
| 37 | Case Closed | 5* · five groups in the Score edition | Use a deterministic hue from the game and recorded classification |
| 38 | Chaotic | 6 · OverWorld, UnderWorld, Danian, Mipedian, M’arrillian + neutral for cards without a Tribe | Use a deterministic hue from the game and recorded classification |
| 39 | Club Penguin | 3 · three elements: red, blue, white | Use a deterministic hue from the game and recorded classification |
| 40 | Conan | 7* · seven groups for the Comic Images Conan CCG; distinct from Detective Conan | Use a deterministic hue from the game and recorded classification |
| 41 | CookieRun: Braverse | 5 · red, yellow, green, blue, purple printed colors | Use a deterministic hue from the game and recorded classification |
| 42 | Cyberpunk | 7 / 4* · edition-specific counts: original CCG seven; newer TCG four | Use a deterministic hue from the game and recorded classification |
| 43 | Doomtown: Reloaded | 5 · five card types; Joker may use a shared background | Use a deterministic hue from the game and recorded classification |
| 44 | Dragoborne | 6 · five colors plus neutral when the color cannot be read | Use a deterministic hue from the game and recorded classification |
| 45 | Dragon Ball Super: Masters | 6 · red, blue, green, yellow, black plus colorless; combine hues on multicolor cards | Use a deterministic hue from the game and recorded classification |
| 46 | Dragon Ball Z | 9* · nine applies to Panini only; identify the edition first | Use a deterministic hue from the game and recorded classification |
| 47 | Dragon Storm | 2 · two groups | Use a deterministic hue from the game and recorded classification |
| 48 | Duel Masters | 6 · Light, Water, Darkness, Fire, Nature + Colorless | Use a deterministic hue from the game and recorded classification |
| 49 | Elestrals | 3* · three principal card types; an element-based axis requires edition-specific verification | Use a deterministic hue from the game and recorded classification |
| 50 | Final Fantasy | 8 · Fire, Ice, Wind, Earth, Lightning, Water, Light, Dark | Use a deterministic hue from the game and recorded classification |
| 51 | Flesh and Blood | 4 · red, yellow, blue Pitch plus neutral for cards without Pitch | Use recorded colors or elements; two colors use two hues |
| 52 | Force of Will | 6 · Light, Fire, Water, Wind, Darkness + a neutral background without Attribute; combine hues for multiple Attributes | Use recorded colors or elements; two colors use two hues |
| 53 | Free Realms | 3* · card types | Use a deterministic hue from the game and recorded classification |
| 54 | Future Card Buddyfight | 6 · six types for the original Buddyfight | Use a deterministic hue from the game and recorded classification |
| 55 | Gate Ruler | 6 · five factions plus neutral for factionless cards in this edition | Use a deterministic hue from the game and recorded classification |
| 56 | Godzilla | 3 · three types for the Bushiroad game; Chrono Clash uses a separate system | Use a deterministic hue from the game and recorded classification |
| 57 | Grand Archive | 6 · 6 colors based on Card Type to be used with all sets without adding new colors based on Elements for each set. | Use a deterministic hue from the game and recorded classification |
| 58 | Highlander | 10* · 10 categories in the Second Edition | Use a deterministic hue from the game and recorded classification |
| 59 | hololive | 7 · Official catalog colors plus neutral for colorless cards. | Use a deterministic hue from the game and recorded classification |
| 60 | KeyForge | 5 · 5 colors according to the main type/deck card; Houses are added according to the set without a fixed number. | Use a deterministic hue from the game and recorded classification |
| 61 | Kryptik | 4* · four factions; this is the color axis, not the number of card types | Use a deterministic hue from the game and recorded classification |
| 62 | Legend of the Five Rings | 7* · 7 types in FFG LCG 2E; other editions must be counted separately | Use a deterministic hue from the game and recorded classification |
| 63 | Lightseekers | 6 · Astral, Dread, Mountain, Nature, Storm, Tech | Use a deterministic hue from the game and recorded classification |
| 64 | Luck & Logic | 4 · Four main card types | Use a deterministic hue from the game and recorded classification |
| 65 | MetaZoo | 6* · 6 Original rules only; new versions not included | Use a deterministic hue from the game and recorded classification |
| 66 | Munchkin | 6* · 6 groups according to Munchkin CCG | Use a deterministic hue from the game and recorded classification |
| 67 | My Little Pony | 6* · 6 according to Enterplay CCG; do not include Kayou | Use a deterministic hue from the game and recorded classification |
| 68 | Mythos | 9 · 9 colors according to 8 types in the deck + Investigator | Use a deterministic hue from the game and recorded classification |
| 69 | Naruto | 4 / 5* · Edition-specific counts: original Bandai 4; 2025 game 5 | Use a deterministic hue from the game and recorded classification |
| 70 | Neopets Battledome | 13* · 13 groups under the Upper Deck 2025 rules; this counts types rather than printed Neopet colors. | Use a deterministic hue from the game and recorded classification |
| 71 | Palworld | 5 · five card types; elements are an alternative if card-level catalog data is available. | Use a deterministic hue from the game and recorded classification |
| 72 | Pirates of the Caribbean | 4* · 3 types of QuickStrike roles + Chamber; Use only Upper Deck products | Use a deterministic hue from the game and recorded classification |
| 73 | Power Rangers | — · There is still no single number for the franchise name; the 2013 version uses 5 roles when confirming the version. | Use the recorded classification when available; otherwise use the deterministic fallback |
| 74 | Redakai | 3 · Three card types. If you want to add an Attack color, use the printed color. | Use a deterministic hue from the game and recorded classification |
| 75 | Redemption | 10* · 10 groups from the 5th Edition; Colors based on Brigades are different and require confirmation of sets/rules. | Use a deterministic hue from the game and recorded classification |
| 76 | Shadowfist | 6 · 6 colors by group | Use a deterministic hue from the game and recorded classification |
| 77 | Shadowrun | 7 · 7 colors by type | Use a deterministic hue from the game and recorded classification |
| 78 | Shadowverse: Evolve | 7 · Forestcraft, Swordcraft, Runecraft, Dragoncraft, Abysscraft, Havencraft + Neutral | Use a deterministic hue from the game and recorded classification |
| 79 | Sorcery: Contested Realm | 5 · Air, Earth, Fire, Water, plus neutral, based on the printed threshold | Use a deterministic hue from the game and recorded classification |
| 80 | Stargate | 6 · 6 colors by type | Use a deterministic hue from the game and recorded classification |
| 81 | Star Trek | 17* · 17 Used only in Star Trek CCG 1E; 1E must be specified before coloring. | Use a deterministic hue from the game and recorded classification |
| 82 | Star Wars | 9* · Decipher SWCCG type only | Use a deterministic hue from the game and recorded classification |
| 83 | Star Wars: Destiny | 4 · Red, Blue, Yellow, Gray | Use a deterministic hue from the game and recorded classification |
| 84 | The Simpsons | 3* · 3 groups according to TCG 2003 | Use a deterministic hue from the game and recorded classification |
| 85 | The Wheel of Time | 5 · five card types | Use a deterministic hue from the game and recorded classification |
| 86 | Transformers | 6 · orange, blue, white, black, green Battle Icons, plus neutral for Characters or Stratagems without an icon | Use a deterministic hue from the game and recorded classification |
| 87 | Union Arena | 6 · red, blue, green, yellow, purple, plus neutral for Action Points | Use a deterministic hue from the game and recorded classification |
| 88 | UniVersus | 7 · 7 colors according to the type of frame in the reference rules | Use a deterministic hue from the game and recorded classification |
| 89 | Warhammer Age of Sigmar: Champions | 5 · four factions plus neutral | Use a deterministic hue from the game and recorded classification |
| 90 | Webkinz | 3 · 3 colors according to the basic game groups | Use a deterministic hue from the game and recorded classification |
| 91 | Weiß Schwarz | 4 · Yellow, Green, Red, Blue | Use a deterministic hue from the game and recorded classification |
| 92 | Wing Commander | 2 · 2 colors according to Terran/Kilrathi · Use neutral when the card does not specify a side | Use a deterministic hue from the game and recorded classification |
| 93 | WIXOSS | 6 · White, Red, Blue, Green, Black + Colorless | Use a deterministic hue from the game and recorded classification |
| 94 | World of Warcraft | 3 · Alliance, Horde, Neutral are the starting points. | Use a deterministic hue from the game and recorded classification |
| 95 | .hack//ENEMY | 7 · Fire, Water, Earth, Wood, Thunder, Darkness + No Element | Use a deterministic hue from the game and recorded classification |
| 96 | .hack//G.U. | 3* · three types specific to Crimson VS mode; not a shared TCG taxonomy. | Use a deterministic hue from the game and recorded classification |
| 97 | 24 | 5 · 5 colors by Type | Use a deterministic hue from the game and recorded classification |
| 98 | 007 Spy Cards | 6* · 6 groups in Commander | Use a deterministic hue from the game and recorded classification |
| 99 | Adventure Time Card Wars | 4 · Four card types or use terrain when reliable data fields are available. | Use a deterministic hue from the game and recorded classification |
| 100 | Afterworld | 5* · types in Afterworld: Genesis | Use a deterministic hue from the game and recorded classification |
| 101 | Akora | 6 · 6 color groups by role (Akora, Armament, Battlezone, Eternity, Flash, Resources) | Use a deterministic hue from the game and recorded classification |
| 102 | Aldnoah Zero | — · Neutral background | Use the recorded classification when available; otherwise use the deterministic fallback |
| 103 | Alice x Cross | 2* · 2 product sides; not the number of card types | Use a deterministic hue from the game and recorded classification |
| 104 | Alien Attax | 11* · 11 categories printed on the 2013 Doctor Who card set | Use a deterministic hue from the game and recorded classification |
| 105 | Allegiance: War of Factions | 6* · Card Types from Official Rulebook v80 | Use a deterministic hue from the game and recorded classification |
| 106 | Alternate Souls | 2* · two groups, Character and Action, limited to the reviewed starter/booster | Use a deterministic hue from the game and recorded classification |
| 107 | American Idol | 4* · four groups in the 2004 Fleer CCG only | Use a deterministic hue from the game and recorded classification |
| 108 | Animo | 3 · 3 colors by group Series 3 · Use neutral for other types | Use a deterministic hue from the game and recorded classification |
| 109 | Ange-Vierges | 5 · Blue, Black, Red, White, Green, according to the printed color | Use a deterministic hue from the game and recorded classification |
| 110 | Angelic Layer | 4 · four collection categories when confirmed as the 2001 line | Use a deterministic hue from the game and recorded classification |
| 111 | Aniołowie | 2* · two factions are the proposed color axis, not the card-type count | Use a deterministic hue from the game and recorded classification |
| 112 | Aquarian Age | 6 · 6 Main Factions: E.G.O., Arayashiki, WIZ-DOM, Darklore, Empire of the Eremite, Polestar Empire | Use a deterministic hue from the game and recorded classification |
| 113 | Arcadia Tribe | 3* · 3 starter factions | Use a deterministic hue from the game and recorded classification |
| 114 | Arkna | 6* · six races are the proposed color axis; five is the card-type count. | Use a deterministic hue from the game and recorded classification |
| 115 | BaneMaster: The Adventure | — · Found at least Hero, Quest/Location, Monster, Trap, Treasure, but taxonomy is not complete. | Use the recorded classification when available; otherwise use the deterministic fallback |
| 116 | Battle Spirits | 6 · Red, Purple, Green, White, Yellow, Blue | Use a deterministic hue from the game and recorded classification |
| 117 | Battlelords | 9* · Type according to the game rules list | Use a deterministic hue from the game and recorded classification |
| 118 | Behind | 5* · 5 organizations are color-coded | Use a deterministic hue from the game and recorded classification |
| 119 | Ben 10 Alien Force | 1* · 1 Character Group; Battle Elements are statistics | Use a deterministic hue from the game and recorded classification |
| 120 | Berserk | 4* · four card categories; Elite/Regular is a separate axis | Use a deterministic hue from the game and recorded classification |
| 121 | Berserk: Heroes | 5 · five card types | Use a deterministic hue from the game and recorded classification |
| 122 | Bible Battles | 6* · six factions are the proposed color axis, not the card-type count | Use a deterministic hue from the game and recorded classification |
| 123 | Bionicle: Quest for the Masks | 5 · one principal card group plus four Game Action categories | Use a deterministic hue from the game and recorded classification |
| 124 | Bleach Soul Card Battle | 9* · 9 Classes of Japanese Soul Card Battle | Use a deterministic hue from the game and recorded classification |
| 125 | Blood Wars | 4 · 4 colors by group | Use a deterministic hue from the game and recorded classification |
| 126 | Blue Dragon | 4 · Four card types of the Bandai version | Use a deterministic hue from the game and recorded classification |
| 127 | Build Divide | 4 · 4 colors: white, blue, red, black | Use a deterministic hue from the game and recorded classification |
| 128 | C-23 | 4* · 4 groups according to the C-23/ARC System | Use a deterministic hue from the game and recorded classification |
| 129 | Cannabeast | 11* · 11 labels in the community database; confirm card-level data before assigning colors. | Use a deterministic hue from the game and recorded classification |
| 130 | Captain Tsubasa | 5* · five in Champion of Field only | Use a deterministic hue from the game and recorded classification |
| 131 | Chrono Clash System | — · No single count applies to the system name; count each game separately. | Use the recorded classification when available; otherwise use the deterministic fallback |
| 132 | City of Heroes | 6 · 6 colors by Type | Use a deterministic hue from the game and recorded classification |
| 133 | Clone Wars Adventures | 3* · 3 color categories of game cards; limited to Topps CWA TCG | Use a deterministic hue from the game and recorded classification |
| 134 | Codename: Kids Next Door | 5* · 5 card categories in the Wizards set | Use a deterministic hue from the game and recorded classification |
| 135 | Corunea | — · No comparable card-type/color count; the database has 124 composite Type labels. | Use the recorded classification when available; otherwise use the deterministic fallback |
| 136 | Crown of the Emperor | 5* · five factions are the proposed color axis, not the card-type count | Use a deterministic hue from the game and recorded classification |
| 137 | Dark Age: Feudal Lords | 8 · 8 colors based on the values found in the English version of the catalog | Use a deterministic hue from the game and recorded classification |
| 138 | Dark Eden | 4 · Commander plus three playing-card groups | Use a deterministic hue from the game and recorded classification |
| 139 | Deadlands: Doomtown | 8 · 8 colors by category or grouped by suit when the rules are known | Use a deterministic hue from the game and recorded classification |
| 140 | Deadlands: Lost Colony - Showdown | — · insufficient evidence for a single type or color count | Use the recorded classification when available; otherwise use the deterministic fallback |
| 141 | Death Note | 3* · 3 types in Japanese Death Note TCG | Use a deterministic hue from the game and recorded classification |
| 142 | Digimon D-Tector | 4 · 4 colors by category | Use a deterministic hue from the game and recorded classification |
| 143 | Digimon Digi-Battle | 3 · red, green and yellow by Digimon Battle Type; Power Option uses a shared neutral background. | Use a deterministic hue from the game and recorded classification |
| 144 | Digimon Fusion | 3* · Card Types in Digimon Fusion CCG | Use a deterministic hue from the game and recorded classification |
| 145 | Dinosaur King | 3 · Three card types in Upper Deck's TCG | Use a deterministic hue from the game and recorded classification |
| 146 | Doctor Who: Battles in Time | 7* · 7 colors if following the Battles in Time classic print category; new games/versions must be checked separately | Use a deterministic hue from the game and recorded classification |
| 147 | Doctor Who: Alien Armies | 5 · five printed Alien Armies groups/backgrounds | Use a deterministic hue from the game and recorded classification |
| 148 | Doomtrooper | 12 · 12 Type icons in the base set when complete card data is available | Use a deterministic hue from the game and recorded classification |
| 149 | Dragon Booster | 5 · five types in the Score edition | Use a deterministic hue from the game and recorded classification |
| 150 | Dragon Quest | 4 · four colors in the 2014 catalog: green, red, blue and yellow; arcade sets are separate | Use a deterministic hue from the game and recorded classification |
| 151 | Dreadnought | 4 · four types including Arms | Use a deterministic hue from the game and recorded classification |
| 152 | Dredd | 6* · 6 Groups according to Dredd CCG rules | Use a deterministic hue from the game and recorded classification |
| 153 | Dune | 5* · 5 categories in baseline rules; extended versions may add more | Use a deterministic hue from the game and recorded classification |
| 154 | Epic Battles | 4* · four types in Score Epic Battles | Use a deterministic hue from the game and recorded classification |
| 155 | Exodus | 3 · three card types | Use a deterministic hue from the game and recorded classification |
| 156 | Fight Klub | 7 · 7 Colors by Type | Use a deterministic hue from the game and recorded classification |
| 157 | Fire Emblem Cipher | 7 · Red, Blue, White, Black, Green, Purple, Yellow; Cards without Emblems share a neutral background. | Use a deterministic hue from the game and recorded classification |
| 158 | Fullmetal Alchemist | 5 · 5 colors according to JoyRide Type | Use a deterministic hue from the game and recorded classification |
| 159 | Galactic Empires | 16* · 16 color groups when including N/Ancient under Crew; there are 17 type codes in the rules. | Use a deterministic hue from the game and recorded classification |
| 160 | Gundam M.S. War | 5* · 5 according to the M.S. War edition only | Use a deterministic hue from the game and recorded classification |
| 161 | Gundam War | 6 · Blue, Green, Black, Red, Brown, White | Use a deterministic hue from the game and recorded classification |
| 162 | Harry Potter | 7 · seven types including Match | Use a deterministic hue from the game and recorded classification |
| 163 | Hecatomb | 4 · 4 Doom includes Corruption, Deceit, Destruction, Greed | Use a deterministic hue from the game and recorded classification |
| 164 | Heresy: Kingdom Come | 8* · eight Convictions form the proposed color axis; six main types are counted separately. | Use a deterministic hue from the game and recorded classification |
| 165 | Horus Heresy | 4* · 4 groups according to Sabertooth's CCG | Use a deterministic hue from the game and recorded classification |
| 166 | Huntik | 3 · 3 colors by deck group | Use a deterministic hue from the game and recorded classification |
| 167 | Hyborian Gates | 6 · Black, Green, White, Blue, Yellow, Red according to Dimension | Use a deterministic hue from the game and recorded classification |
| 168 | Imajica | 5 · 5 colors according to Dominion when values can be determined · Neutral cards share the same background | Use a deterministic hue from the game and recorded classification |
| 169 | Inazuma Eleven | 4* · 4 Types of Japanese Inazuma Eleven TCG | Use a deterministic hue from the game and recorded classification |
| 170 | Initial D | 4* · 4 main groups; Driver is not a separate main category | Use a deterministic hue from the game and recorded classification |
| 171 | InuYasha | 4 · Four Score card types | Use a deterministic hue from the game and recorded classification |
| 172 | Jackie Chan Adventures | 11* · 11 collection groups form the proposed axis; five statistics are an alternative axis. | Use a deterministic hue from the game and recorded classification |
| 173 | Jedi Knights | 7* · 7 groups according to the Jedi Knights manual; separated from Decipher Star Wars CCG | Use a deterministic hue from the game and recorded classification |
| 174 | Kaijudo | 5 · Light, Water, Darkness, Fire, Nature | Use a deterministic hue from the game and recorded classification |
| 175 | Kingdom Hearts | 10 · ten types in Break of Dawn; map only the types present in each set. | Use a deterministic hue from the game and recorded classification |
| 176 | Knights of the Zodiac | 4* · 4 card types | Use a deterministic hue from the game and recorded classification |
| 177 | Legend of the Burning Sands | 9* · 9 types in the cited rulebook episode; Action has 5 subtypes | Use a deterministic hue from the game and recorded classification |
| 178 | LEGO Legends of Chima | — · No supported single count for a standalone card system. | Use the recorded classification when available; otherwise use the deterministic fallback |
| 179 | LEGO Ninjago | — · The Blue Ocean series/country must be specified before counting the colors. | Use the recorded classification when available; otherwise use the deterministic fallback |
| 180 | Magi-Nation Duel | 5 · Use four card types + a neutral area for special cases first. If you want to divide by Region, you must count separately by set. | Use a deterministic hue from the game and recorded classification |
| 181 | Marvel Ultimate Battles | 5* · five groups in the 2008 card list; the evidence is a catalog, not a publisher rulebook. | Use a deterministic hue from the game and recorded classification |
| 182 | MegaMan | 4 · four card types | Use a deterministic hue from the game and recorded classification |
| 183 | MetaX | 3 · three card types | Use a deterministic hue from the game and recorded classification |
| 184 | Middle-earth | 5 · 5 colors by main group | Use a deterministic hue from the game and recorded classification |
| 185 | Mitos y Leyendas | 5 · five card types | Use a deterministic hue from the game and recorded classification |
| 186 | MLB Showdown | 3 · 3 colors: Pitcher, Position Player, Strategy | Use a deterministic hue from the game and recorded classification |
| 187 | Monster Rancher | 3* · 3 categories in Artbox CCG | Use a deterministic hue from the game and recorded classification |
| 188 | Mortal Kombat | 7 · 7 colors by type BradyGames | Use a deterministic hue from the game and recorded classification |
| 189 | Mystical Empire | 6* · 6 card types of Mystical Empire CCG | Use a deterministic hue from the game and recorded classification |
| 190 | Netrunner | 10* · 10 according to Null Signal v26.03; do not use this number with the original Wizards 1996 | Use a deterministic hue from the game and recorded classification |
| 191 | On the Edge | 7 · 7 Colors by Type | Use a deterministic hue from the game and recorded classification |
| 192 | Ophidian 2350 | 5 · one Gladiator group plus four Strategy subtypes | Use a deterministic hue from the game and recorded classification |
| 193 | OverPower | 8* · 8 According to the current rules cited; old editions must be checked separately. | Use a deterministic hue from the game and recorded classification |
| 194 | Rage | 3* · three in the original CCG | Use a deterministic hue from the game and recorded classification |
| 195 | Sailor Moon | 5 · 5 colors by main group | Use a deterministic hue from the game and recorded classification |
| 196 | Shaman King | 4 · Four basic card types · Vanguard is separated according to Vanguard rules. | Use a deterministic hue from the game and recorded classification |
| 197 | Sonic X | 4 · 4 colors printed in the game | Use a deterministic hue from the game and recorded classification |
| 198 | Spellfire | 14* · 14 based on the 4th Edition; must be separated by version/expansion | Use a deterministic hue from the game and recorded classification |
| 199 | Spycraft | 5 · 5 Colors by Type | Use a deterministic hue from the game and recorded classification |
