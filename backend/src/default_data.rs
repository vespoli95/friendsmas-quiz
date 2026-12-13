use crate::models::{Category, Question, QuizPack};

pub fn default_quiz_pack() -> QuizPack {
    let categories = vec![
        Category {
            id: "padel".to_string(),
            name: "Padel".to_string(),
            icon: "🎾".to_string(),
            tagline: "Glass walls, bandejas & court craft".to_string(),
        },
        Category {
            id: "lol".to_string(),
            name: "League of Legends".to_string(),
            icon: "⚔️".to_string(),
            tagline: "Summoner's Rift, champs & Worlds lore".to_string(),
        },
        Category {
            id: "mtg".to_string(),
            name: "Magic: The Gathering".to_string(),
            icon: "🧙".to_string(),
            tagline: "Mana curves, stacks & mythic cards".to_string(),
        },
        Category {
            id: "lotr".to_string(),
            name: "Lord of the Rings".to_string(),
            icon: "💍".to_string(),
            tagline: "Middle-earth quests, blades & riddles".to_string(),
        },
        Category {
            id: "friends-lore".to_string(),
            name: "Friends Lore".to_string(),
            icon: "🎄".to_string(),
            tagline: "Inside jokes & Friendsmas legends (editable!)".to_string(),
        },
    ];

    let questions = vec![
        // --- PADEL ---
        Question {
            id: "padel-1".to_string(),
            category_id: "padel".to_string(),
            prompt: "How does point scoring work inside a standard game of Padel?".to_string(),
            choices: [
                "Same as tennis: 15, 30, 40, game".to_string(),
                "Rally scoring to 11 points, win by 2".to_string(),
                "Rally scoring to 21 points like badminton".to_string(),
                "First to 5 points with alternating serves".to_string(),
            ],
            correct_index: 0,
            difficulty: 1,
            explanation: Some(
                "Padel borrows tennis scoring (15-30-40-game), with many social and tour matches using a Golden Point at 40-40."
                    .to_string(),
            ),
        },
        Question {
            id: "padel-2".to_string(),
            category_id: "padel".to_string(),
            prompt: "What is the name of the signature defensive overhead slice shot in padel, literally meaning 'tray' in Spanish?"
                .to_string(),
            choices: [
                "Chiquita".to_string(),
                "Bandeja".to_string(),
                "Bajada".to_string(),
                "Globo".to_string(),
            ],
            correct_index: 1,
            difficulty: 2,
            explanation: Some(
                "The Bandeja keeps you at the net after a lob without giving opponents an easy counter off the back glass."
                    .to_string(),
            ),
        },
        Question {
            id: "padel-3".to_string(),
            category_id: "padel".to_string(),
            prompt: "Which serving technique is strictly required on every legal padel serve?".to_string(),
            choices: [
                "Overhead serve tossed above the shoulder".to_string(),
                "Underhand hit after one bounce at or below waist height".to_string(),
                "Direct volley serve without letting the ball bounce".to_string(),
                "Bouncing the ball off your own back glass first".to_string(),
            ],
            correct_index: 1,
            difficulty: 3,
            explanation: Some(
                "Padel serves must be struck underhand at or below waist level after bouncing once behind the service line."
                    .to_string(),
            ),
        },
        Question {
            id: "padel-4".to_string(),
            category_id: "padel".to_string(),
            prompt: "In padel tactics, what is a 'Chiquita'?".to_string(),
            choices: [
                "A soft, low ball played slowly to the feet of opponents at the net".to_string(),
                "A smash that bounces out of the court over the 3-meter side fence".to_string(),
                "A high defensive lob hit off the back glass".to_string(),
                "A serve aimed directly at the side glass corner".to_string(),
            ],
            correct_index: 0,
            difficulty: 4,
            explanation: Some(
                "A crisp Chiquita forces net players to volley upwards from below net height, helping you reclaim the net."
                    .to_string(),
            ),
        },
        Question {
            id: "padel-5".to_string(),
            category_id: "padel".to_string(),
            prompt: "What are the official interior dimensions of a standard doubles padel court?".to_string(),
            choices: [
                "20 meters long by 10 meters wide".to_string(),
                "24 meters long by 12 meters wide".to_string(),
                "18 meters long by 9 meters wide".to_string(),
                "23.77 meters long by 10.97 meters wide".to_string(),
            ],
            correct_index: 0,
            difficulty: 5,
            explanation: Some(
                "A regulation padel court is 20m × 10m — roughly one-third the footprint of a full tennis court."
                    .to_string(),
            ),
        },
        Question {
            id: "padel-6".to_string(),
            category_id: "padel".to_string(),
            prompt: "In which country was modern padel invented by Enrique Corcuera in 1969?".to_string(),
            choices: [
                "Spain".to_string(),
                "Argentina".to_string(),
                "Mexico".to_string(),
                "Sweden".to_string(),
            ],
            correct_index: 2,
            difficulty: 3,
            explanation: Some(
                "Enrique Corcuera built the very first enclosed padel court at his home in Acapulco, Mexico in 1969."
                    .to_string(),
            ),
        },
        Question {
            id: "padel-7".to_string(),
            category_id: "padel".to_string(),
            prompt: "How many players are on the court during a standard official padel match?".to_string(),
            choices: [
                "2 players (1v1 singles)".to_string(),
                "4 players (2v2 doubles)".to_string(),
                "6 players (3v3 triples)".to_string(),
                "Either 2 or 4 depending on the set".to_string(),
            ],
            correct_index: 1,
            difficulty: 1,
            explanation: Some(
                "Padel is almost exclusively played as 2v2 doubles on the standard 20m × 10m court."
                    .to_string(),
            ),
        },
        Question {
            id: "padel-8".to_string(),
            category_id: "padel".to_string(),
            prompt: "What happens if your shot hits the opponent's back glass directly BEFORE bouncing on their floor?".to_string(),
            choices: [
                "Play continues normally off the rebound".to_string(),
                "It is a fault (out) and you lose the point".to_string(),
                "The point is replayed as a let".to_string(),
                "You win a bonus point for style".to_string(),
            ],
            correct_index: 1,
            difficulty: 2,
            explanation: Some(
                "You can rebound off your OWN glass to send the ball over the net, but it must always bounce on the opponent's floor before touching their walls."
                    .to_string(),
            ),
        },
        Question {
            id: "padel-9".to_string(),
            category_id: "padel".to_string(),
            prompt: "What is the faster, aggressive sidespin cousin of the Bandeja called in padel?".to_string(),
            choices: [
                "Víbora ('Viper')".to_string(),
                "Globo ('Balloon')".to_string(),
                "Boast".to_string(),
                "Tweener".to_string(),
            ],
            correct_index: 0,
            difficulty: 4,
            explanation: Some(
                "The Víbora cuts across the ball with heavy sidespin and pace so it skids low off the back glass instead of sitting up."
                    .to_string(),
            ),
        },
        Question {
            id: "padel-10".to_string(),
            category_id: "padel".to_string(),
            prompt: "What do padel players call a dramatic smash that bounces in the opponent's court and flies out over the 3-meter side wall?".to_string(),
            choices: [
                "Por Tres (x3)".to_string(),
                "Por Cuatro (x4)".to_string(),
                "Remate Plano".to_string(),
                "Salida de Pared".to_string(),
            ],
            correct_index: 0,
            difficulty: 5,
            explanation: Some(
                "'Por Tres' (x3) exits over the 3m side wall (allowing crazy out-of-court recoveries!), while 'Por Cuatro' (x4) clears the 4m back glass."
                    .to_string(),
            ),
        },

        // --- LEAGUE OF LEGENDS ---
        Question {
            id: "lol-1".to_string(),
            category_id: "lol".to_string(),
            prompt: "Which epic neutral monster spawns in the top-side river pit and grants a minion-empowering siege buff?"
                .to_string(),
            choices: [
                "Elder Dragon".to_string(),
                "Baron Nashor".to_string(),
                "Rift Scuttler".to_string(),
                "Blue Sentinel".to_string(),
            ],
            correct_index: 1,
            difficulty: 1,
            explanation: Some(
                "Slaying Baron Nashor grants Hand of Baron: faster recall, adaptive stats, and supercharged nearby minions."
                    .to_string(),
            ),
        },
        Question {
            id: "lol-2".to_string(),
            category_id: "lol".to_string(),
            prompt: "How many Elemental Drakes must a single team slay to claim the permanent Dragon Soul?"
                .to_string(),
            choices: [
                "2 drakes".to_string(),
                "3 drakes".to_string(),
                "4 drakes".to_string(),
                "5 drakes".to_string(),
            ],
            correct_index: 2,
            difficulty: 2,
            explanation: Some(
                "The first team to secure 4 Elemental Drakes claims the Rift's Dragon Soul, unlocking Elder Dragon spawns."
                    .to_string(),
            ),
        },
        Question {
            id: "lol-3".to_string(),
            category_id: "lol".to_string(),
            prompt: "Which champion's ultimate ability is called 'Chronobreak', rewinding them back 4 seconds in time?"
                .to_string(),
            choices: [
                "Zilean".to_string(),
                "Ekko".to_string(),
                "LeBlanc".to_string(),
                "Kassadin".to_string(),
            ],
            correct_index: 1,
            difficulty: 3,
            explanation: Some(
                "Ekko returns to where his hologram was 4 seconds earlier, healing and blasting nearby enemies."
                    .to_string(),
            ),
        },
        Question {
            id: "lol-4".to_string(),
            category_id: "lol".to_string(),
            prompt: "Which iconic mage item activates Stasis for 2.5 seconds, making you untargetable and invulnerable?"
                .to_string(),
            choices: [
                "Rabadon's Deathcap".to_string(),
                "Zhonya's Hourglass".to_string(),
                "Banshee's Veil".to_string(),
                "Seraph's Embrace".to_string(),
            ],
            correct_index: 1,
            difficulty: 3,
            explanation: Some(
                "Golden statue plays with Zhonya's Hourglass have saved (and occasionally doomed) countless teamfights."
                    .to_string(),
            ),
        },
        Question {
            id: "lol-5".to_string(),
            category_id: "lol".to_string(),
            prompt: "Which legendary mid-laner captained T1 to back-to-back Worlds titles in 2023 and 2024?"
                .to_string(),
            choices: [
                "Chovy".to_string(),
                "Caps".to_string(),
                "Faker".to_string(),
                "ShowMaker".to_string(),
            ],
            correct_index: 2,
            difficulty: 4,
            explanation: Some(
                "Lee 'Faker' Sang-hyeok claimed his fourth and fifth World Championships with T1 in 2023 and 2024."
                    .to_string(),
            ),
        },
        Question {
            id: "lol-6".to_string(),
            category_id: "lol".to_string(),
            prompt: "In Runeterra (and Arcane), which undercity region are sisters Vi and Jinx originally from?"
                .to_string(),
            choices: [
                "Noxus".to_string(),
                "Zaun".to_string(),
                "Demacia".to_string(),
                "Bilgewater".to_string(),
            ],
            correct_index: 1,
            difficulty: 2,
            explanation: Some(
                "Vi and Jinx grew up in the lanes of Zaun, beneath the gleaming spires of Piltover."
                    .to_string(),
            ),
        },
        Question {
            id: "lol-7".to_string(),
            category_id: "lol".to_string(),
            prompt: "What is the name of League of Legends' flagship 5v5 competitive map?".to_string(),
            choices: [
                "Howling Abyss".to_string(),
                "Summoner's Rift".to_string(),
                "Twisted Treeline".to_string(),
                "Crystal Scar".to_string(),
            ],
            correct_index: 1,
            difficulty: 1,
            explanation: Some(
                "Summoner's Rift features Top, Jungle, Mid, Bot, and Support battling across three lanes to destroy the enemy Nexus."
                    .to_string(),
            ),
        },
        Question {
            id: "lol-8".to_string(),
            category_id: "lol".to_string(),
            prompt: "Which support champion throws a lantern ('Dark Passage') that allies can click to dash to safety — assuming they actually click it?".to_string(),
            choices: [
                "Blitzcrank".to_string(),
                "Thresh".to_string(),
                "Nautilus".to_string(),
                "Pyke".to_string(),
            ],
            correct_index: 1,
            difficulty: 3,
            explanation: Some(
                "Flashing right past Thresh's lantern instead of clicking it is a sacred League of Legends rite of passage."
                    .to_string(),
            ),
        },
        Question {
            id: "lol-9".to_string(),
            category_id: "lol".to_string(),
            prompt: "What does the popular single-lane, snowballs-flying game mode 'ARAM' stand for?".to_string(),
            choices: [
                "All Ranked All Mid".to_string(),
                "All Random All Mid".to_string(),
                "Always Rush After Minions".to_string(),
                "Arena Rumble At Midnight".to_string(),
            ],
            correct_index: 1,
            difficulty: 4,
            explanation: Some(
                "All Random All Mid takes place on the frozen bridge of the Howling Abyss with nonstop 5v5 skirmishes."
                    .to_string(),
            ),
        },
        Question {
            id: "lol-10".to_string(),
            category_id: "lol".to_string(),
            prompt: "Which early-game neutral monsters spawn in the Baron pit and grant a teamwide turret-melting Voidmite buff?".to_string(),
            choices: [
                "Voidgrubs".to_string(),
                "Raptors".to_string(),
                "Gromps".to_string(),
                "Krugs".to_string(),
            ],
            correct_index: 0,
            difficulty: 5,
            explanation: Some(
                "Securing Voidgrubs grants Touch of the Void, dealing bonus true damage to structures and summoning helpful Voidmites."
                    .to_string(),
            ),
        },

        // --- MAGIC: THE GATHERING ---
        Question {
            id: "mtg-1".to_string(),
            category_id: "mtg".to_string(),
            prompt: "What are the five classic colors of mana in Magic: The Gathering (WUBRG)?".to_string(),
            choices: [
                "White, Blue, Black, Red, Green".to_string(),
                "White, Gold, Black, Red, Green".to_string(),
                "Silver, Blue, Purple, Red, Green".to_string(),
                "White, Blue, Brown, Red, Yellow".to_string(),
            ],
            correct_index: 0,
            difficulty: 1,
            explanation: Some(
                "WUBRG stands for White, blUe, Black, Red, and Green — arranged in clockwise order on the back of every card."
                    .to_string(),
            ),
        },
        Question {
            id: "mtg-2".to_string(),
            category_id: "mtg".to_string(),
            prompt: "How much damage does the iconic 1-mana red instant 'Lightning Bolt' deal to any target?"
                .to_string(),
            choices: [
                "2 damage".to_string(),
                "3 damage".to_string(),
                "4 damage".to_string(),
                "5 damage".to_string(),
            ],
            correct_index: 1,
            difficulty: 2,
            explanation: Some(
                "'Bolt the Bird!' — Lightning Bolt's clean 3 damage for 1 red mana is the gold standard of Magic efficiency."
                    .to_string(),
            ),
        },
        Question {
            id: "mtg-3".to_string(),
            category_id: "mtg".to_string(),
            prompt: "In the popular Commander (EDH) format, exactly how many cards make up a legal deck (including your commander)?"
                .to_string(),
            choices: [
                "60 cards".to_string(),
                "80 cards".to_string(),
                "100 cards".to_string(),
                "120 cards".to_string(),
            ],
            correct_index: 2,
            difficulty: 3,
            explanation: Some(
                "Commander decks are strictly 100-card singleton decks (except basic lands), led by a legendary creature."
                    .to_string(),
            ),
        },
        Question {
            id: "mtg-4".to_string(),
            category_id: "mtg".to_string(),
            prompt: "In what order do spells and abilities resolve on the Stack in Magic: The Gathering?"
                .to_string(),
            choices: [
                "First-In, First-Out (FIFO)".to_string(),
                "Last-In, First-Out (LIFO)".to_string(),
                "Lowest mana value resolves first".to_string(),
                "Active player chooses the exact order".to_string(),
            ],
            correct_index: 1,
            difficulty: 4,
            explanation: Some(
                "The Stack is Last-In, First-Out — which is why a Counterspell cast in response resolves before the spell below it."
                    .to_string(),
            ),
        },
        Question {
            id: "mtg-5".to_string(),
            category_id: "mtg".to_string(),
            prompt: "What does the keyword ability 'Trample' allow an attacking creature to do?".to_string(),
            choices: [
                "Attack the same turn it enters the battlefield".to_string(),
                "Deal combat damage before creatures without First Strike".to_string(),
                "Assign excess combat damage past lethal blocker toughness to the defending player or planeswalker".to_string(),
                "Block creatures with Flying".to_string(),
            ],
            correct_index: 2,
            difficulty: 5,
            explanation: Some(
                "If a 6/6 with Trample is blocked by a 2/2, 2 lethal damage goes to the blocker and 4 tramples over."
                    .to_string(),
            ),
        },
        Question {
            id: "mtg-6".to_string(),
            category_id: "mtg".to_string(),
            prompt: "Which legendary 0-mana artifact from the Power Nine sacrifices to add three mana of any one color?"
                .to_string(),
            choices: [
                "Sol Ring".to_string(),
                "Black Lotus".to_string(),
                "Mox Sapphire".to_string(),
                "Mana Crypt".to_string(),
            ],
            correct_index: 1,
            difficulty: 3,
            explanation: Some(
                "Black Lotus is Magic's most famous and valuable card, originally printed in Alpha, Beta, and Unlimited."
                    .to_string(),
            ),
        },
        Question {
            id: "mtg-7".to_string(),
            category_id: "mtg".to_string(),
            prompt: "In a standard 1v1 game of Magic: The Gathering (not Commander), how much starting life does each player begin with?".to_string(),
            choices: [
                "20 life".to_string(),
                "25 life".to_string(),
                "30 life".to_string(),
                "40 life".to_string(),
            ],
            correct_index: 0,
            difficulty: 1,
            explanation: Some(
                "Classic 1v1 constructed and Limited Magic start at 20 life, while multiplayer Commander starts at 40."
                    .to_string(),
            ),
        },
        Question {
            id: "mtg-8".to_string(),
            category_id: "mtg".to_string(),
            prompt: "What does the keyword ability 'Deathtouch' do when a creature deals any amount of damage to another creature?".to_string(),
            choices: [
                "Deals double damage to blocking creatures".to_string(),
                "Destroys that creature regardless of its toughness (unless indestructible)".to_string(),
                "Exiles the opposing player's graveyard".to_string(),
                "Gains you life equal to the damage dealt".to_string(),
            ],
            correct_index: 1,
            difficulty: 2,
            explanation: Some(
                "Even a humble 1/1 creature with Deathtouch can trade with a colossal 12/12 dragon in combat."
                    .to_string(),
            ),
        },
        Question {
            id: "mtg-9".to_string(),
            category_id: "mtg".to_string(),
            prompt: "Which 1-mana artifact — an auto-include in nearly every Commander deck — taps to add two colorless mana?".to_string(),
            choices: [
                "Arcane Signet".to_string(),
                "Sol Ring".to_string(),
                "Command Tower".to_string(),
                "Thought Vessel".to_string(),
            ],
            correct_index: 1,
            difficulty: 4,
            explanation: Some(
                "Turn-1 Land into Sol Ring is the universal signal for the entire Commander table to immediately target you."
                    .to_string(),
            ),
        },
        Question {
            id: "mtg-10".to_string(),
            category_id: "mtg".to_string(),
            prompt: "Under normal Magic rules, what happens if you must draw a card from an empty library?".to_string(),
            choices: [
                "You reshuffle your graveyard into a new library".to_string(),
                "You lose the game".to_string(),
                "You lose 5 life and skip your draw step".to_string(),
                "The game immediately ends in a draw".to_string(),
            ],
            correct_index: 1,
            difficulty: 5,
            explanation: Some(
                "Running out of cards to draw ('decking out') loses you the game — unless you have a sneaky win-con like Laboratory Maniac!"
                    .to_string(),
            ),
        },

        // --- LORD OF THE RINGS ---
        Question {
            id: "lotr-1".to_string(),
            category_id: "lotr".to_string(),
            prompt: "How many companions originally set out from Rivendell in the Fellowship of the Ring?"
                .to_string(),
            choices: [
                "7 companions".to_string(),
                "8 companions".to_string(),
                "9 companions".to_string(),
                "12 companions".to_string(),
            ],
            correct_index: 2,
            difficulty: 1,
            explanation: Some(
                "Nine Walkers to stand against the Nine Riders: Frodo, Sam, Merry, Pippin, Gandalf, Aragorn, Legolas, Gimli, and Boromir."
                    .to_string(),
            ),
        },
        Question {
            id: "lotr-2".to_string(),
            category_id: "lotr".to_string(),
            prompt: "What Elvish word must be spoken to open the Doors of Durin into the Mines of Moria?"
                .to_string(),
            choices: [
                "Mellon ('Friend')".to_string(),
                "Mithril ('True-silver')".to_string(),
                "Elen ('Star')".to_string(),
                "Valar ('Powers')".to_string(),
            ],
            correct_index: 0,
            difficulty: 2,
            explanation: Some(
                "Speak 'Friend' and enter — Frodo cracked the riddle that stumped even Gandalf outside the West-gate."
                    .to_string(),
            ),
        },
        Question {
            id: "lotr-3".to_string(),
            category_id: "lotr".to_string(),
            prompt: "What name is given to the sword reforged from the shards of Narsil for Aragorn?"
                .to_string(),
            choices: [
                "Glamdring".to_string(),
                "Sting".to_string(),
                "Andúril".to_string(),
                "Orcrist".to_string(),
            ],
            correct_index: 2,
            difficulty: 3,
            explanation: Some(
                "Andúril means 'Flame of the West', forged anew by the Elven smiths of Rivendell for the heir of Isildur."
                    .to_string(),
            ),
        },
        Question {
            id: "lotr-4".to_string(),
            category_id: "lotr".to_string(),
            prompt: "What unforgettable parting gift does Lady Galadriel give to Gimli in Lothlórien?"
                .to_string(),
            choices: [
                "An Elven-forged battle axe".to_string(),
                "Three strands of her golden hair".to_string(),
                "A phial of starlight".to_string(),
                "A silver belt of Lorien".to_string(),
            ],
            correct_index: 1,
            difficulty: 4,
            explanation: Some(
                "Gimli humbly asked for just one strand; Galadriel gave him three — a legendary honor she once denied even Fëanor."
                    .to_string(),
            ),
        },
        Question {
            id: "lotr-5".to_string(),
            category_id: "lotr".to_string(),
            prompt: "What is the name of the ancient giant spider lurking in the pass of Cirith Ungol?"
                .to_string(),
            choices: [
                "Ungoliant".to_string(),
                "Shelob".to_string(),
                "Glaurung".to_string(),
                "Caradhras".to_string(),
            ],
            correct_index: 1,
            difficulty: 5,
            explanation: Some(
                "Shelob is the last great offspring of Ungoliant, driven back by Samwise wielding Sting and the Phial of Galadriel."
                    .to_string(),
            ),
        },
        Question {
            id: "lotr-6".to_string(),
            category_id: "lotr".to_string(),
            prompt: "What was Gollum's original name before he encountered the One Ring?".to_string(),
            choices: [
                "Déagol".to_string(),
                "Sméagol".to_string(),
                "Bandobras".to_string(),
                "Beregond".to_string(),
            ],
            correct_index: 1,
            difficulty: 2,
            explanation: Some(
                "Sméagol's cousin Déagol actually fished the Ring out of the River Anduin on Sméagol's birthday."
                    .to_string(),
            ),
        },
        Question {
            id: "lotr-7".to_string(),
            category_id: "lotr".to_string(),
            prompt: "Which peaceful Shire village is home to Bilbo and Frodo Baggins at Bag End?".to_string(),
            choices: [
                "Hobbiton".to_string(),
                "Bree".to_string(),
                "Edoras".to_string(),
                "Rivendell".to_string(),
            ],
            correct_index: 0,
            difficulty: 1,
            explanation: Some(
                "Bag End sits proudly at the top of Bagshot Row in Hobbiton, famed for its round green door and well-stocked pantry."
                    .to_string(),
            ),
        },
        Question {
            id: "lotr-8".to_string(),
            category_id: "lotr".to_string(),
            prompt: "What is the name of Gandalf's swift, silver-grey steed, Lord of all horses?".to_string(),
            choices: [
                "Brego".to_string(),
                "Shadowfax".to_string(),
                "Asfaloth".to_string(),
                "Bill".to_string(),
            ],
            correct_index: 1,
            difficulty: 3,
            explanation: Some(
                "Shadowfax is one of the Mearas of Rohan, capable of understanding human speech and outrunning the wind."
                    .to_string(),
            ),
        },
        Question {
            id: "lotr-9".to_string(),
            category_id: "lotr".to_string(),
            prompt: "Who delivers the iconic line 'I am no man!' before vanquishing the Witch-king of Angmar at Pelennor Fields?".to_string(),
            choices: [
                "Arwen".to_string(),
                "Éowyn".to_string(),
                "Galadriel".to_string(),
                "Rosie Cotton".to_string(),
            ],
            correct_index: 1,
            difficulty: 4,
            explanation: Some(
                "With crucial help from Merry's Barrow-blade, Éowyn fulfilled Glorfindel's ancient prophecy that no man could kill the Witch-king."
                    .to_string(),
            ),
        },
        Question {
            id: "lotr-10".to_string(),
            category_id: "lotr".to_string(),
            prompt: "Which treacherous mountain pass forces the Fellowship to turn back and brave the Mines of Moria instead?".to_string(),
            choices: [
                "The Pass of Caradhras".to_string(),
                "The Gap of Rohan".to_string(),
                "Cirith Ungol".to_string(),
                "The Paths of the Dead".to_string(),
            ],
            correct_index: 0,
            difficulty: 5,
            explanation: Some(
                "Caradhras ('the Cruel') buried the Misty Mountains pass in relentless snow, leaving Moria as the Fellowship's reluctant route."
                    .to_string(),
            ),
        },

        // --- FRIENDS LORE (Customizable!) ---
        Question {
            id: "friends-1".to_string(),
            category_id: "friends-lore".to_string(),
            prompt: "Group Chat Law: When a friend texts 'Literally walking out the door right now,' what are they actually doing?"
                .to_string(),
            choices: [
                "Already parked outside waiting patiently".to_string(),
                "Just stepping into the shower".to_string(),
                "Halfway down the block in a sprint".to_string(),
                "Picking up snacks for everyone".to_string(),
            ],
            correct_index: 1,
            difficulty: 1,
            explanation: Some(
                "Universal friend-group physics! Tip: Open Question Studio anytime to swap Friends Lore questions with your own group's inside jokes."
                    .to_string(),
            ),
        },
        Question {
            id: "friends-2".to_string(),
            category_id: "friends-lore".to_string(),
            prompt: "Late-Night Gaming Lore: What is the #1 reflex excuse right after losing a totally winnable match?"
                .to_string(),
            choices: [
                "'I was clearly outplayed, fair play to them'".to_string(),
                "'My ping spiked right as I pressed it!'".to_string(),
                "'Let's review the VOD calmly'".to_string(),
                "'I intentionally gave them a head start'".to_string(),
            ],
            correct_index: 1,
            difficulty: 2,
            explanation: Some(
                "Blaming the ISP or a mysterious lag spike is an unbroken tradition since the dawn of Discord."
                    .to_string(),
            ),
        },
        Question {
            id: "friends-3".to_string(),
            category_id: "friends-lore".to_string(),
            prompt: "Group Trip Lore: What usually happens after someone proposes 'We should book a weekend cabin trip'?"
                .to_string(),
            choices: [
                "Flights and Airbnb are booked within 20 minutes".to_string(),
                "Someone builds a gorgeous spreadsheet that nobody opens again".to_string(),
                "Everyone agrees on the exact same weekend immediately".to_string(),
                "The cabin owner sends a holiday discount".to_string(),
            ],
            correct_index: 1,
            difficulty: 3,
            explanation: Some(
                "Pour one out for the mythical group-trip Google Sheet. (Customize this question in Studio with your group's real trip chaos!)"
                    .to_string(),
            ),
        },
        Question {
            id: "friends-4".to_string(),
            category_id: "friends-lore".to_string(),
            prompt: "Secret Santa Lore: What is the undisputed champion of 'bought 90 minutes before Friendsmas' gifts?"
                .to_string(),
            choices: [
                "A hand-carved cedar jewelry box".to_string(),
                "A scented candle paired with fancy grocery-store chocolate".to_string(),
                "A custom oil painting of their pet".to_string(),
                "First-edition hardcover books".to_string(),
            ],
            correct_index: 1,
            difficulty: 4,
            explanation: Some(
                "Zero shame — a great candle and good chocolate still beat an awkward novelty mug!"
                    .to_string(),
            ),
        },
        Question {
            id: "friends-5".to_string(),
            category_id: "friends-lore".to_string(),
            prompt: "Friendsmas Feast Law: Which dish mysteriously vanishes before anyone even sits down for dinner?"
                .to_string(),
            choices: [
                "The decorative raw celery platter".to_string(),
                "Warm garlic bread / pigs in a blanket straight off the tray".to_string(),
                "The mysterious untouched fruitcake".to_string(),
                "Plain sparkling water".to_string(),
            ],
            correct_index: 1,
            difficulty: 5,
            explanation: Some(
                "The kitchen counter graze tax claims at least 40% of appetizers before dinner is announced."
                    .to_string(),
            ),
        },
        Question {
            id: "friends-6".to_string(),
            category_id: "friends-lore".to_string(),
            prompt: "Board Game Night Lore: What phrase guarantees a peaceful Friendsmas evening is about to get intensely competitive?"
                .to_string(),
            choices: [
                "'Don't worry, this game is super chill'".to_string(),
                "'Let's just read the rulebook quietly'".to_string(),
                "'We're all winners here'".to_string(),
                "'Let's put on some lo-fi holiday jazz'".to_string(),
            ],
            correct_index: 0,
            difficulty: 2,
            explanation: Some(
                "'Super chill' is famous last words right before a three-way alliance betrayal! Edit Friends Lore in Studio to add your crew's stories."
                    .to_string(),
            ),
        },
        Question {
            id: "friends-7".to_string(),
            category_id: "friends-lore".to_string(),
            prompt: "Group Dinner Lore: What inevitably happens the exact millisecond the server drops the bill on the table?".to_string(),
            choices: [
                "Everyone splits tax and tip mentally in 3 seconds flat".to_string(),
                "Everyone suddenly forgets basic third-grade multiplication".to_string(),
                "Someone insists on paying exclusively in quarters".to_string(),
                "The restaurant comps the meal out of admiration".to_string(),
            ],
            correct_index: 1,
            difficulty: 1,
            explanation: Some(
                "Even with a room full of engineers and spreadsheets, splitting shared apps + tip somehow takes 14 minutes."
                    .to_string(),
            ),
        },
        Question {
            id: "friends-8".to_string(),
            category_id: "friends-lore".to_string(),
            prompt: "Voice Note Lore: When a friend drops a 6-minute voice note into the group chat, what is the opening line 95% of the time?".to_string(),
            choices: [
                "'I have prepared three concise bullet points'".to_string(),
                "'Okay, super quick update—'".to_string(),
                "'Zero drama to report today'".to_string(),
                "'Please listen at 0.5x speed'".to_string(),
            ],
            correct_index: 1,
            difficulty: 3,
            explanation: Some(
                "'Super quick update' is universally followed by a 3-act screenplay with subplots."
                    .to_string(),
            ),
        },
        Question {
            id: "friends-9".to_string(),
            category_id: "friends-lore".to_string(),
            prompt: "Friday Night Lore: What is the most painfully honest excuse for bailing on late plans?".to_string(),
            choices: [
                "'I accidentally sat on my couch for 3 minutes and my body powered down'".to_string(),
                "'I am training for a midnight ultramarathon'".to_string(),
                "'I misplaced every single shoe I own simultaneously'".to_string(),
                "'My houseplant needed emotional support'".to_string(),
            ],
            correct_index: 0,
            difficulty: 4,
            explanation: Some(
                "Once sweatpants go on after 8 PM, the activation energy required to leave the house approaches infinity."
                    .to_string(),
            ),
        },
        Question {
            id: "friends-10".to_string(),
            category_id: "friends-lore".to_string(),
            prompt: "Friendsmas Trophy Lore: Who is statistically most likely to win tonight's quiz after claiming 'I barely even know this stuff'?".to_string(),
            choices: [
                "The person currently leaning forward at a 45-degree angle".to_string(),
                "Whoever brought the strongest holiday snacks".to_string(),
                "The quiet one who hasn't missed a single question yet".to_string(),
                "Whoever loses the first round and locks in for revenge".to_string(),
            ],
            correct_index: 2,
            difficulty: 5,
            explanation: Some(
                "Tip: Swap these 4 choices in Question Studio with four real names from your friend group before party night!"
                    .to_string(),
            ),
        },
    ];

    QuizPack {
        title: "Friendsmas Trivia".to_string(),
        subtitle: "Five realms, four choices, one holiday champion".to_string(),
        categories,
        questions,
    }
}
