// Canonical colors: each registered game/classification pair owns a distinct code.
// These are design colors, not official publisher color specifications.
export const gameVaultColors = Object.freeze({
  'One Piece': {red: '#D93025', green: '#269B51', blue: '#2865C5', purple: '#8A47B6', black: '#101010', yellow: '#E6C82D', 'don': '#C99A22'},
  'Digimon': {red: '#D93125', blue: '#2866C5', yellow: '#E6C92D', green: '#269C51', black: '#111111', purple: '#8B47B6', white: '#F5F5F0'},
  'Dragon Ball Super: Fusion World': {red: '#D93225', blue: '#2867C5', green: '#269D51', yellow: '#E6CA2D', black: '#121212'},
  'Disney Lorcana': {amber: '#DCA122', amethyst: '#8C48B6', emerald: '#269E51', ruby: '#D93325', sapphire: '#2868C5', steel: '#929AA4'},
  'Magic: The Gathering': {white: '#F5F5F1', blue: '#2869C5', black: '#131313', red: '#D93425', green: '#269F51', colorless: '#646464'},
  'Battle Spirits Saga': {red: '#D93525', purple: '#8D48B6', white: '#F5F5F2', yellow: '#E6CB2D', green: '#26A051', blue: '#286AC5'},
  'Weiß Schwarz': {yellow: '#E6CC2D', green: '#26A151', red: '#D93625', blue: '#286BC5'}
  , 'Yu-Gi-Oh!': {normal: '#D8AC50', effect: '#D77832', ritual: '#486AB5', fusion: '#8D53A7', synchro: '#F1F0EB', xyz: '#202128', link: '#295DBA', token: '#9CA2A7', spell: '#339A7C', trap: '#CD568A', pendulum: '#42A28C'}
  , 'Final Fantasy': {fire: '#D93725', ice: '#8FCDE2', wind: '#26A251', earth: '#8D673F', lightning: '#AC64C7', water: '#286CC5', light: '#F5F4EC', dark: '#202129'}
  , 'Duel Masters': {light: '#E6CD2D', water: '#286DC5', darkness: '#20212A', fire: '#D93825', nature: '#26A351', colorless: '#656565'}
  , 'Dragon Ball Super: Masters': {red: '#D93925', blue: '#286EC5', green: '#26A451', yellow: '#E6CE2D', black: '#141414', colorless: '#666666'}  , 'Union Arena': {red: '#D93A25', blue: '#286FC5', green: '#26A551', yellow: '#E6CF2D', purple: '#8E48B6', neutral: '#777780'}
  , 'Gundam': {blue: '#2870C5', green: '#26A651', red: '#D93B25', white: '#F5F5F3', purple: '#8F48B6', colorless: '#676767'}
  , 'Star Wars: Unlimited': {vigilance: '#2871C5', command: '#26A751', aggression: '#D93C25', cunning: '#E6D02D', heroism: '#F5F4EA', villainy: '#20212C', neutral: '#686868'}  , 'Riftbound: League of Legends': {fury: '#D93D25', calm: '#2872C5', mind: '#9048B6', body: '#26A851', chaos: '#E98527', order: '#E6D12D', neutral: '#777778'}
  , 'CookieRun: Braverse': {red: '#D93E25', yellow: '#E6D22D', green: '#26A951', blue: '#2873C5', purple: '#9148B6'}
  , 'WIXOSS': {white: '#F5F5F4', red: '#D93F25', blue: '#2874C5', green: '#26AA51', black: '#151515', colorless: '#696969'}  , 'Force of Will': {light: '#E6D32D', fire: '#D94025', water: '#2875C5', wind: '#26AB51', darkness: '#20212E', neutral: '#77777A'}
  , 'Alpha Clash': {white: '#F5F5F5', blue: '#2876C5', black: '#161616', red: '#D94125', green: '#26AC51'}
  , 'Sonic X': {red: '#D94225', blue: '#2877C5', yellow: '#E6D42D', gray: '#6A6A6A'}
  , 'Altered': {axiom: '#D94325', bravos: '#E98528', lyra: '#9248B6', muna: '#26AE51', ordis: '#2878C5', yzmir: '#5945A3'}
  , 'World of Warcraft': {alliance: '#2879C5', horde: '#D94425', neutral: '#6B6B6B'}
  , 'Gate Ruler': {volnar: '#D94525', atlas: '#287AC5', 'yomajin front': '#9249B6', wonderverse: '#26AF51', exvader: '#202130', neutral: '#6C6C6C'}
  , '7th Sea': {captain: '#D94625', ship: '#287BC5', crew: '#26B051', adventure: '#E98529', attachment: '#969DAD', action: '#9349B6'}
  , 'BattleTech': {unit: '#D94725', command: '#287CC5', mission: '#26B151'}
  , 'Shadowrun': {runner: '#D94825', gear: '#969DAE', challenge: '#E9852A', objective: '#E6D52D', location: '#26B251', contact: '#287DC5', special: '#9449B6'}
  , 'Austin Powers': {agents: '#287EC5', 'frickin’ bones': '#E9852B', swingers: '#D94925', happenings: '#9549B6'}
  , 'The Simpsons': {character: '#E6D62D', scene: '#26B351', action: '#D94A25'}
  , 'Ben 10': {character: '#26B451', effect: '#D94B25', trick: '#287FC5'}
  , 'Webkinz': {base: '#26B551', action: '#D94C25', challenge: '#2880C5'}
  , 'Anachronism': {warrior: '#D94D25', inspiration: '#E6D72D', weapon: '#969DAF', armor: '#2881C5', special: '#9649B6'}
  , 'Arcadia': {character: '#D94E25', league: '#26B651', story: '#2882C5'}
  , 'Argent Saga': {champion: '#D94F25', spirit: '#9749B6', shard: '#E6D82D', tower: '#969DB0', unit: '#26B751', 'omega unit': '#2883C5', spell: '#28A598', augment: '#E9852C'}
  , 'Babylon 5': {character: '#D95025', fleet: '#2884C5', location: '#26B851', enhancement: '#974AB6', group: '#E9852D', agenda: '#E6D92D', event: '#C84F78', conflict: '#202131'}
  , 'Battlestar Galactica': {base: '#969DB1', event: '#D95125', personnel: '#26B951', mission: '#2885C5', ship: '#974BB6'}
  , 'Beyblade': {blades: '#D95225', actions: '#2886C5', characters: '#26BA51', events: '#E6DA2D'}
  , 'MetaX': {character: '#D95325', 'battle card': '#2887C5', event: '#26BB51'}
  , 'MegaMan': {netnavi: '#2888C5', battlechip: '#D95425', resource: '#26BC51', event: '#E6DB2D'}
  , 'Mitos y Leyendas': {aliado: '#D95525', arma: '#969DB2', talisman: '#974CB6', totem: '#26BD51', oro: '#E6DC2D'}
  , 'MLB Showdown': {pitcher: '#D95625', 'position player': '#2889C5', strategy: '#26BE51'}
  , 'Free Realms': {creature: '#26BF51', resource: '#E6DD2D', trick: '#984CB6'}
  , 'Future Card Buddyfight': {monster: '#D95725', spell: '#288AC5', item: '#E9852E', impact: '#984DB6', flag: '#26C051', 'impact monster': '#E6DE2D'}
  , 'KeyForge': {action: '#D95825', artifact: '#969DB3', creature: '#26C151', upgrade: '#288BC5', archon: '#984EB6'}
  , 'Luck & Logic': {member: '#D95925', tactics: '#288CC5', paradox: '#984FB6', gate: '#26C251'}
  , 'Redakai': {character: '#26C351', attack: '#D95A25', monster: '#288DC5'}
  , 'Shadowfist': {character: '#D95B25', site: '#26C451', 'feng shui site': '#288EC5', event: '#E9852F', state: '#9850B6', edge: '#E6DF2D'}
  , 'Stargate': {character: '#D95C25', mission: '#288FC5', gear: '#969DB4', event: '#26C551', obstacle: '#E98530', adversary: '#9851B6'}
  , 'The Wheel of Time': {advantage: '#E6E02D', challenge: '#D95D25', character: '#288AC6', event: '#9852B6', troop: '#26C651'}
  , '24': {directive: '#288BC6', character: '#D95E25', equipment: '#969DB5', agenda: '#26C751', event: '#E98531'}
  , 'Age of Empires II': {building: '#969DB6', unit: '#D95F25', technology: '#288CC6', upgrade: '#26C851', event: '#E98532'}
  , 'Doomtown: Reloaded': {outfit: '#9853B6', dude: '#D96025', deed: '#26C951', goods: '#969DB7', action: '#288DC6'}
  , 'Godzilla': {monster: '#D96125', battle: '#288EC6', strategy: '#26CA51'}
  , 'MetaZoo': {beastie: '#26CB51', spell: '#9854B6', artifact: '#969DB8', potion: '#288FC6', aura: '#E6E12D', terra: '#A47747'}
  , 'Munchkin': {hero: '#D96225', monster: '#9855B6', loot: '#E6E22D', ally: '#26CC51', mischief: '#E98533', location: '#2890C6'}
  , 'My Little Pony': {'mane character': '#D96325', friend: '#26CD51', problem: '#9856B6', troublemaker: '#202132', event: '#E98534', resource: '#2891C6'}
  , 'Adventure Time Card Wars': {landscape: '#26CE51', creature: '#D96425', building: '#969DB9', spell: '#9857B6'}
  , 'Alternate Souls': {character: '#D96525', action: '#2892C6'}
  , 'American Idol': {singers: '#D96625', songs: '#9858B6', judges: '#2893C6', 'special effects': '#E6E32D'}
  , 'Animo': {animo: '#26CF51', sinnies: '#9859B6', story: '#2894C6'}
  , 'Battle Spirits': {red: '#D32E22', purple: '#985AB6', green: '#26D051', white: '#F5F5F6', yellow: '#E6E42D', blue: '#2895C6'}
  , 'Build Divide': {white: '#F5F5F7', blue: '#2896C6', red: '#D32F22', black: '#171717'}
  , 'Ben 10 Alien Force': {character: '#26D151'}
  , 'Berserk': {creature: '#D96925', artifact: '#969DBA', area: '#26D251', equipment: '#2897C6'}
  , 'Berserk: Heroes': {hero: '#D96A25', creature: '#26D351', spell: '#985BB6', equipment: '#969DBB', event: '#2898C6'}
  , 'Blood Wars': {battlefield: '#26D451', warlord: '#D96B25', legion: '#2899C6', fate: '#985CB6'}
  , 'Blue Dragon': {command: '#289AC6', skill: '#D96C25', partner: '#26D551', shadow: '#202134'}
  , 'C-23': {resource: '#E6E52D', character: '#D96D25', combat: '#289BC6', action: '#26D651'}
  , 'Behind': {vampires: '#D96E25', ghosts: '#985DB6', werewolves: '#26D751', templars: '#289CC6', sisters: '#E6E62D'}
  , 'City of Heroes': {hero: '#D96F25', sidekick: '#26D851', power: '#289DC6', enhancement: '#985EB6', edge: '#E6E72D', mission: '#E98535'}
  , 'Clone Wars Adventures': {red: '#D33022', green: '#26D951', blue: '#289EC6'}
  , 'Dark Age: Feudal Lords': {instant: '#D97125', character: '#26DA51', weapon: '#969DBC', skill: '#289FC6', victory: '#E6E82D', supply: '#A47847', leader: '#985FB6', location: '#26A599'}
  , 'Dark Eden': {commander: '#D97225', establishment: '#26DB51', warrior: '#28A0C6', intrigue: '#9860B6'}
  , 'Death Note': {character: '#202135', special: '#D97325', event: '#28A1C6'}
  , 'Digimon D-Tector': {digimon: '#D97425', digivolve: '#28A2C6', 'digi-modify': '#26DC51', 'digi-destined': '#9861B6'}
  , 'Digimon Fusion': {digimon: '#D97525', digimemory: '#28A3C6', 'code crown': '#E6E92D'}
  , 'Dinosaur King': {move: '#28A4C6', dinosaur: '#26DD51', character: '#D97625'}
  , 'Dragon Booster': {dragon: '#D97725', crew: '#26DE51', gear: '#969DBD', event: '#28A5C6', maneuver: '#9862B6'}
  , 'Dreadnought': {caster: '#9863B6', unit: '#D97825', code: '#28A6C6', arms: '#969DBE'}
  , 'Dredd': {judge: '#28A7C6', perp: '#D97925', crime: '#202136', scene: '#26DF51', event: '#9864B6', incident: '#E98536'}
  , 'Dune': {holding: '#26E051', persona: '#D97A25', resource: '#E6EA2D', plan: '#28A8C6', event: '#9865B6'}
  , 'Epic Battles': {character: '#D97B25', attack: '#E98537', block: '#28A9C6', event: '#9866B6'}
  , 'Exodus': {creature: '#26E151', spell: '#9867B6', energy: '#E6EB2D'}
  , 'Fight Klub': {character: '#D97C25', condition: '#26E251', effect: '#9868B6', 'fight card': '#E98538', gear: '#969DBF', instant: '#28AAC6', universal: '#E6EC2D'}
  , 'Fire Emblem Cipher': {red: '#D33122', blue: '#2A50A0', white: '#F5F5F8', black: '#181818', green: '#26E351', purple: '#9869B6', yellow: '#E6ED2D'}
  , 'Fullmetal Alchemist': {leader: '#D97E25', ally: '#26E451', attachment: '#969DC0', event: '#28ACC6', location: '#986AB6'}
  , 'Gundam War': {blue: '#2A50A1', green: '#26E551', black: '#191919', red: '#D33222', brown: '#A47947', white: '#F5F5F9'}
  , 'Harry Potter': {character: '#D98025', lesson: '#28AEC6', spell: '#986BB6', creature: '#26E651', item: '#969DC1', adventure: '#E98539', match: '#E6EE2D'}
  , 'Horus Heresy': {unit: '#D98125', asset: '#969DC2', ship: '#28AFC6', sector: '#26E751'}
  , 'Huntik': {seeker: '#D98225', titan: '#28B0C6', action: '#26E851'}
  , 'Hyborian Gates': {black: '#1A1A1A', green: '#26E951', white: '#F5F5FA', blue: '#2A50A2', yellow: '#E6EF2D', red: '#D33322'}
  , 'Initial D': {car: '#D98425', 'car mod': '#969DC3', race: '#28B2C6', maneuver: '#26EA51'}
  , 'InuYasha': {character: '#D98525', item: '#969DC4', location: '#26EB51', event: '#28B3C6'}
  , 'Jedi Knights': {character: '#D98625', starship: '#28B4C6', weapon: '#969DC6', event: '#26EC51', theme: '#986CB6', location: '#E9853A', force: '#E6F02D'}
  , 'Kaijudo': {light: '#E6F12D', water: '#28B5C6', darkness: '#20213A', fire: '#D34322', nature: '#26ED51'}
  , 'Knights of the Zodiac': {knight: '#D98825', technique: '#28B6C6', 'power of zodiac': '#986DB6', field: '#26EE51'}
  , 'Legend of the Burning Sands': {stronghold: '#969DC7', 'city section': '#26EF51', hero: '#D98925', action: '#28B7C6', holding: '#A47A47', follower: '#E9853B', item: '#E6F22D', spell: '#986EB6', story: '#C84F79'}
  , 'Marvel Ultimate Battles': {hero: '#D98A25', ally: '#26F051', action: '#28B8C6', 'special action': '#986FB6', upgrade: '#969DC8'}
  , 'Middle-earth': {character: '#D98B25', resource: '#E6F32D', hazard: '#20213B', site: '#26F151', region: '#28B9C6'}
  , 'Monster Rancher': {monster: '#26F251', event: '#D98C25', battle: '#28BAC6'}
  , 'Mystical Empire': {character: '#D98D25', creature: '#26F351', item: '#969DC9', structure: '#A47B47', spell: '#9870B6', effect: '#28BBC6'}
  , 'Rage': {character: '#D98E25', sept: '#26F451', combat: '#28BCC6'}
  , 'Shaman King': {shaman: '#D98F25', strike: '#28BDC6', advantage: '#E6F42D', teamwork: '#26F551'}
  , 'Spycraft': {leader: '#D99025', agent: '#28BEC6', action: '#26F651', gear: '#969DCA', mission: '#9871B6'}
  , 'A Game of Thrones': {baratheon: '#E6F52D', greyjoy: '#20213C', lannister: '#D99125', martell: '#E9853C', "night's watch": '#20213D', stark: '#969DCB', targaryen: '#D99225', tyrell: '#26F751', neutral: '#6D6D6D'}
  , 'Aliens vs. Predator': {alien: '#20213E', predator: '#D99325', marine: '#26F851'}
  , 'Aquarian Age': {'e.g.o.': '#D99425', arayashiki: '#26F951', 'wiz-dom': '#28BFC6', darklore: '#9872B6', 'empire of the eremite': '#E6F62D', 'polestar empire': '#20213F'}
  , 'Bible Battles': {romans: '#D99525', israelites: '#28C0C6', assyrians: '#A47C47', babylonians: '#9873B6', canaanites: '#26FA51', egyptians: '#E6F72D'}
  , 'Crown of the Emperor': {'choy inc': '#D99625', 'truman winthorpe': '#28C1C6', 'democratic union': '#26FB51', 'layton industries': '#9874B6', 'baker alliance': '#E6F82D'}
  , 'Hecatomb': {corruption: '#26FC51', deceit: '#28C2C6', destruction: '#D99725', greed: '#E6F92D'}
  , 'Kryptik': {humans: '#28C3C6', ascendant: '#E6FA2D', mystics: '#9875B6', undead: '#202140'}
  , 'Warhammer Age of Sigmar: Champions': {order: '#28C4C6', chaos: '#D99825', death: '#202141', destruction: '#26FD51', neutral: '#6E6E6E'}
  , 'Star Wars: Destiny': {red: '#D33422', blue: '#2A50A3', yellow: '#E6FB2D', gray: '#6F6F6F'}
  , 'Dragon Quest': {green: '#26FE51', red: '#D42F23', blue: '#2A50A4', yellow: '#E6FC2D'}
  , 'Club Penguin': {red: '#D43023', blue: '#2A50A5', white: '#F5F5FB'}  , 'Flesh and Blood': {red: '#D43123', yellow: '#E6FD2D', blue: '#2A50A6', neutral: '#77777D'}
  , 'Lightseekers': {astral: '#9877B6', dread: '#202142', mountain: '#A47D47', nature: '#25A151', storm: '#28CAC6', tech: '#969DCF'}
  , 'Shadowverse: Evolve': {forestcraft: '#25A251', swordcraft: '#E9853D', runecraft: '#9878B6', dragoncraft: '#D99E25', abysscraft: '#202143', havencraft: '#F5F4E1', neutral: '#707070'}
  , '.hack//ENEMY': {fire: '#D34422', water: '#28CBC6', earth: '#A47E47', wood: '#25A351', thunder: '#E6D12E', darkness: '#202144', elementless: '#969DD1'}  , 'Transformers': {orange: '#E9853E', blue: '#2A50A7', white: '#F5F5FC', black: '#1B1B1B', green: '#25A451', neutral: '#77777F'}
  , 'Palworld': {pal: '#25A551', structure: '#969DD2', gear: '#E9853F', event: '#D9A025', soul: '#9879B6'}
  , 'Grand Archive': {champion: '#D9A125', ally: '#25A651', action: '#2A51A0', attack: '#E98540', regalia: '#E6D12F', domain: '#987AB6'}
  , 'Elestrals': {elestral: '#25A751', rune: '#987BB6', spirit: '#2A51A1'}
  , 'Dragon Storm': {player: '#2A51A2', gamemaster: '#D9A225'}  , 'Magi-Nation Duel': {magi: '#D9A325', creature: '#25A851', relic: '#E6D130', spell: '#987CB6', neutral: '#777781'}
  , 'On the Edge': {resource: '#E6D131', character: '#D9A425', whammy: '#987DB6', gear: '#969DD3', condition: '#25A951', environmental: '#2A51A3', secret: '#202146'}
  , 'Ophidian 2350': {gladiator: '#D9A525', minion: '#25AA51', pump: '#E98541', 'quick-hit': '#2A51A4', zone: '#987EB6'}
  , 'Sailor Moon': {scout: '#D9A625', monster: '#202147', power: '#987FB6', item: '#E6D132', event: '#2A51A5'}
  , 'OverPower': {character: '#D9A725', universe: '#9880B6', power: '#E6D133', special: '#2A51A6', 'mission objective': '#25AB51', event: '#E98542', location: '#969DD4', aspect: '#202148'}
  , 'Mortal Kombat': {kombatant: '#D9A825', 'basic attack': '#E98543', 'special move': '#9873B7', defense: '#2A52A0', 'special effect': '#25AC51', kombo: '#E6D134', 'finishing move': '#202149'}
  , 'Inazuma Eleven': {'field character': '#25AD51', 'level character': '#D9A925', goalkeeper: '#2A52A1', 'special technique': '#9874B7'}
  , 'Captain Tsubasa': {player: '#25AE51', 'head coach': '#D9AA25', supporter: '#2A52A2', tactics: '#9875B7', reverse: '#E6D135'}
  , 'Doctor Who: Battles in Time': {hero: '#2A52A3', human: '#25AF51', alien: '#9876B7', cyberman: '#969DD5', dalek: '#A47F47', monster: '#D9AB25', robot: '#20214A'}
  , 'Doctor Who: Alien Armies': {doctor: '#2A52A4', 'children of time': '#E6D136', villain: '#D9AC25', ally: '#27A697', equipment: '#9877B7'}
  , 'Digimon Digi-Battle': {red: '#D43223', green: '#25B051', yellow: '#E6D137'}
  , 'Dragon Ball Z': {'main personality': '#D9AE25', mastery: '#9878B7', 'physical combat': '#E98544', 'energy combat': '#2A52A5', event: '#25B151', setup: '#969DD6', drill: '#A48047', ally: '#E6D138', 'dragon ball': '#D99F26'}
  , 'Buffy the Vampire Slayer': {essence: '#9879B7', character: '#D9AF25', challenge: '#E98545', location: '#25B251', action: '#2A52A6', episode: '#E6D139', skill: '#987AB7', item: '#969DD7', event: '#A48147'}
  , 'Netrunner': {identity: '#D9B025', agenda: '#E6D13A', asset: '#969DD8', ice: '#2A52A7', operation: '#E98546', upgrade: '#25B351', event: '#987BB7', hardware: '#A48247', program: '#27A698', resource: '#C84F7A'}
  , 'Spellfire': {rule: '#D9B125', realm: '#25B451', holding: '#A48347', champion: '#E98547', artifact: '#E6D13B', 'magical item': '#969DD9', event: '#2A53A0', ally: '#25B551', 'blood ability': '#D9B225', 'cleric spell': '#F5F4DF', 'psionic power': '#987CB7', 'thief ability': '#20214B', 'unarmed combat': '#E98548', 'wizard spell': '#987DB7'}
  , 'Codename: Kids Next Door': {heroes: '#D9B325', villains: '#20214C', tech: '#969DDA', action: '#2A53A1', scene: '#25B651'}
  , 'Allegiance: War of Factions': {structures: '#969DDB', personalities: '#D9B425', wanderers: '#25B751', items: '#A48447', invocations: '#987EB7', events: '#2A53A2'}
  , 'Angelic Layer': {character: '#D9B525', 'opening/ending': '#987FB7', frame: '#969DDC', scene: '#25B851'}
  , 'Bionicle: Quest for the Masks': {character: '#D9B625', 'infected mask': '#20214D', reward: '#E6D13C', bonus: '#25B951', penalty: '#9870B7'}
  , 'Deadlands: Doomtown': {action: '#D9B725', dude: '#25BA51', goods: '#A48547', event: '#2A53A3', deed: '#E6D13D', spell: '#9871B7', improvement: '#969DDD', joker: '#20214E'}
  , 'Cardcaptors': {wind: '#27A699', fire: '#D34522', wood: '#25BB51', thunder: '#E6D13E', light: '#F5F4DE', water: '#2A53A4', earth: '#A48647', rain: '#2A53A5', cloud: '#969DDE'}
  , 'Case Closed': {character: '#D9B925', gadget: '#969DDF', case: '#2A53A6', clue: '#E6D13F', event: '#25BC51'}
  , 'Conan': {conan: '#D9BA25', foe: '#20214F', ally: '#25BD51', region: '#A48747', move: '#2A53A7', item: '#969DE0', action: '#E98549'}
  , 'Highlander': {attacks: '#D9BB25', blocks: '#2A54A0', dodges: '#25BE51', edges: '#E9854A', events: '#9872B7', illusions: '#9873B8', locations: '#A48847', objects: '#969DE1', plots: '#E6D140', situations: '#202150'}
  , 'Legend of the Five Rings': {stronghold: '#969DE2', province: '#25BF51', role: '#9874B8', character: '#D9BC25', holding: '#A48947', attachment: '#E6D141', event: '#2A54A1'}
  , 'Mythos': {location: '#25C051', ally: '#2A54A2', artifact: '#E6D142', tome: '#A48A47', spell: '#9875B8', monster: '#202151', event: '#D9BD25', adventure: '#E9854B', investigator: '#969DE3'}
  , 'Pirates of the Caribbean': {strike: '#D9BE25', advantage: '#2A54A3', ally: '#25C151', chamber: '#A48B47'}
  , 'Star Wars': {location: '#25C251', character: '#D9BF25', starship: '#2A54A4', vehicle: '#969DE4', weapon: '#E9854C', device: '#E6D143', effect: '#9876B8', interrupt: '#202152', objective: '#A48C47'}
  , 'Afterworld': {territory: '#25C351', commander: '#D9C025', item: '#969DE5', character: '#2A54A5', event: '#9877B8'}
  , 'Ange-Vierges': {blue: '#2A54A6', black: '#1C1C1C', red: '#D43323', white: '#F5F5FD', green: '#25C451'}
  , 'Chaotic': {overworld: '#2A54A7', underworld: '#D9C225', danian: '#E6D144', mipedian: '#A48D47', "m'arrillian": '#9878B8', neutral: '#717171'}  , 'Sorcery: Contested Realm': {air: '#27A69A', earth: '#A48E47', fire: '#D34622', water: '#2A55A0', neutral: '#77777E'}
  , 'Wing Commander': {terran: '#2A55A1', kilrathi: '#D9C425', neutral: '#727272'}
  , '.hack//G.U.': {snipe: '#2A55A2', assault: '#D9C525', shield: '#25C551'}
  , '007 Spy Cards': {bonds: '#2A55A3', allies: '#25C651', villains: '#202154', bonuses: '#E6D145', gadgets: '#969DE8', vehicles: '#D9C625'}
  , 'Avatar: The Last Airbender': {fire: '#D34722', water: '#2A55A4', earth: '#A48F47', air: '#27A69B'}  , 'Bakugan': {pyrus: '#D9C825', aquos: '#2A55A5', ventus: '#25C751', haos: '#F5F4DC', darkus: '#202155', aurelus: '#E6D146', neutral: '#77777B'}
  , 'Azuki': {fire: '#D34822', water: '#2A55A6', earth: '#A49047', lightning: '#E6D147', neutral: '#737373'}
  , 'Bella Sara': {horse: '#D9CA25', energy: '#9879B8'}
  , 'Bleach': {guardian: '#D9CB25', character: '#25C851', item: '#969DEA', battleground: '#A49147', event: '#2A55A7', energy: '#E6D148'}
  , 'Bleach Soul Card Battle': {'assist soul': '#25C951', ability: '#2A56A0', event: '#D9CC25', battle: '#E9854D', 'bankai soul': '#987AB8', 'blast soul': '#E6D149', 'pair main soul': '#27A69C', 'main soul': '#969DEB', zanpakuto: '#202156'}
  , 'Alice x Cross': {'side queen': '#D9CD25', 'side joker': '#987BB8'}  , 'Aniołowie': {angels: '#F5F4DB', demons: '#202157'}
  , 'Battlelords': {battlelords: '#D9CE25', puds: '#25CA51', operations: '#2A56A1', equipment: '#969DEC', matrix: '#987DB8', hotspots: '#E9854E', missions: '#E6D14A', 'wild events': '#A49247', battle: '#202158'}
  , 'Neopets Battledome': {neopet: '#D9CF25', 'rainbow pool neopet': '#987EB8', faerie: '#F5F4DA', hero: '#2A56A2', villain: '#202159', 'paint brush': '#E9854F', legend: '#E6D14B', equipment: '#969DED', potion: '#27A69D', food: '#A49347', location: '#25CB51', 'map piece': '#25CC51', codestone: '#987FB8'}
  , 'Redemption': {'lost souls': '#20215A', heroes: '#2A56A3', 'evil characters': '#D9D025', 'good enhancements': '#25CD51', 'evil enhancements': '#9880B8', 'good dominants': '#F5F4D9', 'evil dominants': '#20215B', artifacts: '#E6D14C', fortresses: '#A49447', sites: '#969DEE'}
  , 'Ani-Mayhem': {haven: '#25CE51', location: '#25CF51', item: '#969DEF', character: '#D9D125', 'flash effect': '#E98550', enhancement: '#E6D14D', 'global effect': '#9871B9', equipment: '#969DF0', disaster: '#D9D225', 'major disaster': '#20215C', combat: '#2A56A4'}
  , 'Alien Attax': {aliens: '#25D051', companions: '#2A56A5', cyborgs: '#969DF1', demons: '#20215D', 'humanoid cats': '#A49547', humanoids: '#E98551', humans: '#D9D325', robots: '#969DF2', 'time lords': '#9872B9', vehicle: '#E6D14E', zombie: '#25D151'}
  , 'Cannabeast': {ambush: '#20215E', concentrate: '#E6D14F', fungi: '#9873B9', hybrid: '#25D251', indica: '#9874B9', nutrient: '#A49647', sativa: '#25D351', sorcery: '#2A56A6', special: '#E98552', stoners: '#D9D425', tournament: '#969DF3'}
  , 'Jackie Chan Adventures': {jackie: '#D9D525', 'chan clan': '#25D451', 'j-team': '#2A56A7', 'daolon wong': '#9875B9', 'demon vortex': '#20215F', 'dark hand': '#202160', ultimates: '#E6D150', talismans: '#A49747', 'code-breakers': '#969DF4', nightmares: '#9876B9', dragons: '#E98553'}
  , 'Heresy: Kingdom Come': {acquisition: '#E6D151', devotion: '#F5F4D8', evolution: '#25D551', preservation: '#2A57A0', rebellion: '#D9D625', stagnation: '#A49847', technology: '#969DF5', tradition: '#9877B9'}
  , 'Naruto': {ninja: '#D9D725', jutsu: '#2A57A1', mission: '#25D651', client: '#E6D152'}
  , 'Power Rangers': {ranger: '#D9D825', villain: '#202161', zord: '#2A57A2', megazord: '#9878B9', support: '#25D751'}
  , 'hololive': {white: '#F5F5EC', green: '#25D851', red: '#D34022', blue: '#2A57A3', purple: '#9879B9', yellow: '#E6D153', neutral: '#757575'}  , 'Dragoborne': {yellow: '#E6D155', green: '#25DA51', blue: '#2A57A5', red: '#D34122', black: '#2D2D2D', neutral: '#77777C'}
  , 'Call of Cthulhu': {'the agency': '#2A57A6', 'miskatonic university': '#E6D156', 'the syndicate': '#A49A47', cthulhu: '#25DB51', hastur: '#E6D157', 'yog-sothoth': '#987BB9', 'shub-niggurath': '#A49B47', 'the order of the silver twilight': '#969DF7', neutral: '#767676'}  , 'Kingdom Hearts': {player: '#D9DB25', friend: '#25DC51', world: '#2A57A7', magic: '#987CB9', 'magic/friend': '#27A69E', dark: '#202162', nobody: '#969DF8', equipment: '#E6D158', attack: '#E98554', event: '#3C607A'}
  , 'UniVersus': {action: '#D9DC25', asset: '#25DD51', attack: '#D34222', backup: '#2A57A8', character: '#987FB9', foundation: '#969DF9', token: '#777777'}
  , 'Doomtrooper': {warrior: '#D9DD25', equipment: '#969DFA', 'art spell': '#987DB9', 'dark symmetry': '#202163', fortification: '#A49C47', mission: '#2A57A9', special: '#25DE51'}
  , 'Gundam M.S. War': {'m.s.': '#D9DE25', pilot: '#2A57AA', 'event card': '#987EB9', 'terrain card': '#25DF51', 'colony card': '#969DFB'}  , 'Akora': {akora: '#D9D925', armament: '#969DF6', battlezone: '#25D951', eternity: '#987AB9', flash: '#2A57A4', resource: '#E6D154'}
  , 'Cyberpunk': {sponsor: '#3D3D3D', location: '#9F5A2D', operation: '#2C498C', runner: '#8C2D2C', cyberware: '#403F3F', equipment: '#9F802D', event: '#2C8C2F', legend: '#8B2C8C', unit: '#2C9030', program: '#583B28', gear: '#2C8C85'}
  , 'Star Trek': {mission: '#979030', dilemma: '#97303A', artifact: '#9C8130', doorway: '#304D97', event: '#97306C', incident: '#9C6F30', objective: '#0B0505', interrupt: '#0E0606', personnel: '#973830', ship: '#306997', equipment: '#309795', facility: '#120808', site: '#30976F', 'time location': '#309738', tribble: '#973072', tactic: '#333097', treaty: '#5A3097'}
  , 'Aldnoah Zero': {red: '#D83126', blue: '#2866C6', yellow: '#E6C72E', green: '#269A52'}
  , 'Arcadia Tribe': {red: '#D83226', blue: '#2867C6', yellow: '#E6C92E', black: '#131314', colorless: '#90929A'}
  , 'Arkna': {benzyl: '#33A399', ganech: '#3373A3', karhata: '#A33375', uriahs: '#34A89E', ghoruths: '#33A33C', errantes: '#3533A3'}
  , 'BaneMaster: The Adventure': {hero: '#8F892D', quest: '#8F8C2D', location: '#8D5B2D', monster: '#474243', obstacle: '#484244', treasure: '#8F2D8F'}
  , 'Chrono Clash System': {character: '#88322B', action: '#2B4288'}
  , 'Corunea': {character: '#93352F', positional: '#932F39', allegiance: '#160909', sanctuary: '#938E2F', site: '#2F9366', action: '#2F4893', effect: '#93332F', ability: '#552F93', spell: '#752F93', gift: '#2F6A93', attack: '#93472F', item: '#932F54', climate: '#932F92', event: '#932F6A', 'battle state': '#2F7E93', 'battle advantage': '#E3E3E3'}
  , 'Deadlands: Lost Colony - Showdown': {card: '#4B4444'}
  , 'Galactic Empires': {ability: '#502B88', base: '#190A0A', crew: '#88722B', dragon: '#A0622C', equipment: '#2B8883', field: '#882B34', agenda: '#882B61', hazard: '#882B63', installation: '#88402B', luck: '#88732B', monster: '#474342', ancient: '#882B39', occurrence: '#2B4188', psy: '#A0732C', headquarters: '#882B4D', ship: '#2B6088', terrain: '#A0602C'}
  , 'Imajica': {character: '#8F322D', site: '#2D8F68', 'ally action': '#9E702E', flash: '#8F8F2D', dictate: '#6E2D8F', path: '#2D778F', 'combat maneuver': '#16090A', 'influence maneuver': '#2D8F32'}
  , 'LEGO Legends of Chima': {character: '#8C312C', speedor: '#8C2C67', 'speedor upgrade': '#8C2C66', 'chi weapon': '#9F712D', 'chi shrine': '#728C2C', obstacle: '#90312C'}
  , 'LEGO Ninjago': {character: '#95322D', action: '#2C438C', trap: '#8C2C3B', vehicle: '#2C648C', puzzle: '#902C6A', xxl: '#2C8C34'}
  , 'Cardfight!! Vanguard': {'dragon empire': '#D99D25', 'dark states': '#9876B6', 'brandt gate': '#28C9C6', 'keter sanctuary': '#E6FE2D', stoicheia: '#25A051', 'lyrical monasterio': '#DB6C9C', collaboration: '#735A8C', neutral: '#777779'}
});
