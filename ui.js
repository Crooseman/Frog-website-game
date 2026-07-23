/**
 * UI Class
 * ========
 * Controls all DOM overlays, HUD updates, and LocalStorage persistence.
 *
 * LocalStorage keys used:
 *   frog_highscore        – all-time best score (number)
 *   frog_unlocked_level   – highest level ever reached (number 1-10)
 */
export const COSMETICS_CATALOG = [
    { id: 'none', name: 'Default Frog', desc: 'Natural green frog look', price: 0, icon: '🐸' },
    { id: 'party-hat', name: 'Party Hat', desc: 'Fun festive hat with pompom', price: 15, icon: '🎉' },
    { id: 'sunglasses', name: 'Cool Shades', desc: 'Sleek black sunglasses', price: 25, icon: '🕶️' },
    { id: 'top-hat', name: 'Fancy Top Hat', desc: 'Classy top hat with red ribbon', price: 35, icon: '🎩' },
    { id: 'wizard-hat', name: 'Wizard Cap', desc: 'Magical purple wizard hat', price: 50, icon: '🧙‍♂️' },
    { id: 'crown', name: 'Golden Crown', desc: 'Shiny royal crown with gems', price: 75, icon: '👑' }
];

// ── Pet Variant Definitions (species with unique 3D models) ──
export const PET_VARIANTS = {
    snail: [
        { id: 'default',     name: 'Snail',       icon: '🐌' },
        { id: 'slug',        name: 'Slug',         icon: '🪱' },
        { id: 'ladybug',     name: 'Ladybug',      icon: '🐞' },
        { id: 'caterpillar', name: 'Caterpillar',   icon: '🐛' }
    ],
    turtle: [
        { id: 'default',   name: 'Turtle',    icon: '🐢' },
        { id: 'tortoise',  name: 'Tortoise',  icon: '🪨' },
        { id: 'armadillo', name: 'Armadillo', icon: '🦔' },
        { id: 'hedgehog',  name: 'Hedgehog',  icon: '🦔' }
    ],
    duck: [
        { id: 'default', name: 'Duck',    icon: '🦆' },
        { id: 'swan',    name: 'Swan',    icon: '🦢' },
        { id: 'goose',   name: 'Goose',   icon: '🪿' },
        { id: 'penguin', name: 'Penguin', icon: '🐧' }
    ],
    bee: [
        { id: 'default',   name: 'Bee',       icon: '🐝' },
        { id: 'wasp',      name: 'Wasp',      icon: '🐝' },
        { id: 'firefly',   name: 'Firefly',   icon: '✨' },
        { id: 'dragonfly', name: 'Dragonfly', icon: '🪰' }
    ],
    crab: [
        { id: 'default',  name: 'Crab',     icon: '🦀' },
        { id: 'lobster',  name: 'Lobster',  icon: '🦞' },
        { id: 'shrimp',   name: 'Shrimp',   icon: '🦐' },
        { id: 'scorpion', name: 'Scorpion', icon: '🦂' }
    ],
    butterfly: [
        { id: 'default',      name: 'Butterfly',  icon: '🦋' },
        { id: 'moth',         name: 'Moth',        icon: '🪶' },
        { id: 'bfly_dragon',  name: 'Dragonfly',  icon: '🪰' },
        { id: 'bfly_ladybug', name: 'Ladybug',    icon: '🐞' }
    ],
    parrot: [
        { id: 'default', name: 'Parrot', icon: '🦜' },
        { id: 'toucan',  name: 'Toucan', icon: '🐦' },
        { id: 'eagle',   name: 'Eagle',  icon: '🦅' },
        { id: 'owl',     name: 'Owl',    icon: '🦉' }
    ],
    bunny: [
        { id: 'default',    name: 'Bunny',      icon: '🐰' },
        { id: 'hamster',    name: 'Hamster',     icon: '🐹' },
        { id: 'guineapig',  name: 'Guinea Pig', icon: '🐹' },
        { id: 'chinchilla', name: 'Chinchilla', icon: '🐭' }
    ],
    dog: [
        { id: 'default', name: 'Dog',    icon: '🐶' },
        { id: 'corgi',   name: 'Corgi',  icon: '🐕' },
        { id: 'poodle',  name: 'Poodle', icon: '🐩' },
        { id: 'husky',   name: 'Husky',  icon: '🐺' }
    ],
    cat: [
        { id: 'default',  name: 'Cat',     icon: '🐱' },
        { id: 'siamese',  name: 'Siamese', icon: '🐈' },
        { id: 'persian',  name: 'Persian', icon: '😺' },
        { id: 'sphynx',   name: 'Sphynx',  icon: '🐈‍⬛' }
    ],
    stroller_fish: [
        { id: 'eel',        name: 'Eel',        icon: '🐍' },
        { id: 'goldfish',   name: 'Goldfish',   icon: '🐠' },
        { id: 'seahorse',   name: 'Seahorse',   icon: '🦈' }
    ],
    alligator: [
        { id: 'default',   name: 'Alligator',  icon: '🐊' },
        { id: 'caiman',    name: 'Caiman',     icon: '🦎' },
        { id: 'albino',    name: 'Albino',     icon: '⚪' }
    ]
};

export const PETS_CATALOG = [
    { id: 'none', name: 'No Pet', desc: 'No active companion', price: 0, icon: '🍃', ability: 'None' },
    { id: 'snail', name: 'Snail', desc: 'Sticky Shell', price: 20, icon: '🐌', ability: 'Disappearing pads stay visible 50% longer.' },
    { id: 'turtle', name: 'Turtle', desc: 'Shell Armor', price: 40, icon: '🐢', ability: 'Absorbs 1 lethal hit per level.' },
    { id: 'bee', name: 'Bee', desc: 'Honey Magnet', price: 50, icon: '🐝', ability: 'Magnet: Collects flies from adjacent tiles.' },
    { id: 'duck', name: 'Duck', desc: 'Webbed Feet', price: 60, icon: '🦆', ability: 'Hover/stand directly on water for 1.2s.' },
    { id: 'crab', name: 'Crab', desc: 'Sidestep', price: 70, icon: '🦀', ability: 'Horizontal jumps (Left/Right) are 35% faster.' },
    { id: 'butterfly', name: 'Butterfly', desc: 'Float Hop', price: 80, icon: '🦋', ability: 'Floaty jump arc + drift 20% faster.' },
    { id: 'parrot', name: 'Parrot', desc: 'Charm Voice', price: 90, icon: '🦜', ability: 'Tropical feathers: Collected flies give +15 score.' },
    { id: 'bunny', name: 'Bunny', desc: 'Spring Step', price: 100, icon: '🐰', ability: 'Increases jump height visually by 40%.' },
    { id: 'dog', name: 'Dog', desc: 'Loyal Guard', price: 110, icon: '🐶', ability: 'Barks warning when a hazard is within 2 tiles.' },
    { id: 'stroller_fish', name: 'Stroller Fish', desc: 'Stroller Aquarium', price: 120, icon: '🛒', ability: 'Water hover safe for 2.0s, +20% score boost.' },
    { id: 'cat', name: 'Cat', desc: 'Nine Lives', price: 130, icon: '🐱', ability: 'Grants +1 extra life if starting level with 1 life.' },
    { id: 'alligator', name: 'Alligator', desc: 'Apex Predator', price: 400, icon: '🐊', ability: 'Eliminates 1 shark per level and grants 5s invincibility shield!' }
];

export class UI {
    constructor() {
        // ── HUD elements ────────────────────────────────────
        this.hud = document.getElementById('hud');
        this.levelValue = document.getElementById('level-value');
        this.livesValue = document.getElementById('lives-value');
        this.scoreValue = document.getElementById('score-value');
        this.highscoreValue = document.getElementById('highscore-value');
        this.themeToggle = document.getElementById('theme-toggle');
        this.hudShopBtn = document.getElementById('hud-shop-btn');

        // ── Pet Shop elements ────────────────────────────────
        this.hudPetBtn = document.getElementById('hud-pet-btn');
        this.menuPetBtn = document.getElementById('menu-pet-btn');
        this.petShopScreen = document.getElementById('pet-shop-screen');
        this.closePetShopBtn = document.getElementById('close-pet-shop-btn');
        this.petShopFlyBalance = document.getElementById('pet-shop-fly-balance');
        this.petShopItemsContainer = document.getElementById('pet-shop-items-container');

        // ── Overlay screens ──────────────────────────────────
        this.menuScreen = document.getElementById('menu-screen');
        this.levelCompleteScreen = document.getElementById('level-complete-screen');
        this.gameOverScreen = document.getElementById('game-over-screen');
        this.victoryScreen = document.getElementById('victory-screen');
        this.shopScreen = document.getElementById('shop-screen');

        // ── Shop screen elements ─────────────────────────────
        this.menuShopBtn = document.getElementById('menu-shop-btn');
        this.closeShopBtn = document.getElementById('close-shop-btn');
        this.shopFlyBalance = document.getElementById('shop-fly-balance');
        this.shopItemsContainer = document.getElementById('shop-items-container');

        // ── Menu screen elements ─────────────────────────────
        this.newGameBtn = document.getElementById('new-game-btn');
        this.continueBtn = document.getElementById('continue-btn');
        this.continueLvlEl = document.getElementById('continue-level');

        // ── Level Complete elements ──────────────────────────
        this.lcDesc = document.getElementById('level-complete-desc');
        this.lcFlies = document.getElementById('lc-flies');
        this.lcLives = document.getElementById('lc-lives');
        this.lcScore = document.getElementById('lc-score');
        this.nextLvlBtn = document.getElementById('next-level-btn');

        // ── Game Over elements ───────────────────────────────
        this.gameOverLevel = document.getElementById('game-over-level');
        this.gameOverScore = document.getElementById('game-over-score');
        this.gameOverHighscore = document.getElementById('game-over-highscore');
        this.restartGameOverBtn = document.getElementById('restart-game-over-btn');

        // ── Victory elements ─────────────────────────────────
        this.victoryScore = document.getElementById('victory-score');
        this.victoryLives = document.getElementById('victory-lives');
        this.victoryHighscore = document.getElementById('victory-highscore');
        this.restartVictoryBtn = document.getElementById('restart-victory-btn');

        // ── Fade overlay ─────────────────────────────────────
        this.fadeOverlay = document.getElementById('fade-overlay');

        // ── Boss Timer Elements ──────────────────────────────
        this.bossTimerContainer = document.getElementById('boss-timer-container');
        this.bossProgressFill = document.getElementById('boss-progress-fill');
        this.bossTimerText = document.getElementById('boss-timer-text');

        // ── Callbacks ────────────────────────────────────────
        this.onNewGameCb = null;
        this.onContinueCb = null;
        this.onRestartCb = null;
        this.onNextLevelCb = null;
        this.onThemeToggleCb = null;
        // ── Cheat Modal elements ────────────────────────────
        this.hudCheatBtn = document.getElementById('hud-cheat-btn');
        this.cheatModal = document.getElementById('cheat-modal');
        this.cheatCloseBtn = document.getElementById('cheat-close-btn');
        this.cheatInput = document.getElementById('cheat-input');
        this.cheatSubmitBtn = document.getElementById('cheat-submit-btn');
        this.cheatStatusMsg = document.getElementById('cheat-status-msg');

        // ── Info Modal elements ─────────────────────────────
        this.hudInfoBtn = document.getElementById('hud-info-btn');
        this.infoModal = document.getElementById('info-modal');
        this.infoCloseBtn = document.getElementById('info-close-btn');
        this.infoOkBtn = document.getElementById('info-ok-btn');

        this.onEquipCosmeticCb = null;
        this.onEquipPetCb = null;

        // ── Persisted data ───────────────────────────────────
        this.highScore = 0;
        this.unlockedLevel = 1;
        this.isNightMode = false;
        this.totalFlies = 0;
        this.unlockedCosmetics = ['none'];
        this.equippedCosmetic = 'none';
        this.unlockedPets = ['none'];
        this.equippedPet = 'none';

        this._loadSaveData();
        this._initListeners();
        this._updateMenuContinueButton();
    }

    // ══════════════════════════════════════════════════════════
    // SAVE / LOAD
    // ══════════════════════════════════════════════════════════
    _loadSaveData() {
        this.highScore = parseInt(localStorage.getItem('frog_highscore')) || 0;
        this.unlockedLevel = parseInt(localStorage.getItem('frog_unlocked_level')) || 1;
        this.totalFlies = parseInt(localStorage.getItem('frog_total_flies')) || 0;

        try {
            const savedUnlocked = localStorage.getItem('frog_unlocked_cosmetics');
            if (savedUnlocked) this.unlockedCosmetics = JSON.parse(savedUnlocked);
        } catch (e) {
            this.unlockedCosmetics = ['none'];
        }

        try {
            const savedUnlockedPets = localStorage.getItem('frog_unlocked_pets');
            if (savedUnlockedPets) this.unlockedPets = JSON.parse(savedUnlockedPets);
        } catch (e) {
            this.unlockedPets = ['none'];
        }

        this.equippedCosmetic = localStorage.getItem('frog_equipped_cosmetic') || 'none';
        this.equippedPet = localStorage.getItem('frog_equipped_pet') || 'none';
        this.highscoreValue.textContent = this.highScore;
    }

    saveHighScore(score) {
        if (score > this.highScore) {
            this.highScore = score;
            localStorage.setItem('frog_highscore', this.highScore);
            this.highscoreValue.textContent = this.highScore;
        }
    }

    saveUnlockedLevel(level) {
        if (level > this.unlockedLevel) {
            this.unlockedLevel = level;
            localStorage.setItem('frog_unlocked_level', this.unlockedLevel);
        }
    }

    addFlies(count = 1) {
        this.totalFlies += count;
        localStorage.setItem('frog_total_flies', this.totalFlies);
        if (this.shopFlyBalance) this.shopFlyBalance.textContent = this.totalFlies;
    }

    // ══════════════════════════════════════════════════════════
    // INIT LISTENERS
    // ══════════════════════════════════════════════════════════
    _initListeners() {
        // PlaySite Intro Screen – Auto fade after 2.2s or click/keypress to skip
        this.introScreen = document.getElementById('intro-screen');
        if (this.introScreen) {
            const dismissIntro = () => {
                if (this.introScreen.classList.contains('fade-out')) return;
                this.introScreen.classList.add('fade-out');
                setTimeout(() => {
                    if (this.introScreen) this.introScreen.style.display = 'none';
                }, 400);
            };

            const timer = setTimeout(dismissIntro, 2200);
            
            const handleSkip = () => {
                clearTimeout(timer);
                dismissIntro();
            };

            this.introScreen.addEventListener('click', handleSkip);
            window.addEventListener('keydown', handleSkip, { once: true });
        }

        // New Game – always start from Level 1
        this.newGameBtn.addEventListener('click', () => {
            this._hideMenuAndShowHUD();
            if (this.onNewGameCb) this.onNewGameCb();
        });

        // Continue – resume from highest unlocked level
        this.continueBtn.addEventListener('click', () => {
            this._hideMenuAndShowHUD();
            if (this.onContinueCb) this.onContinueCb(this.unlockedLevel);
        });

        // Level Complete → Next Level
        this.nextLvlBtn.addEventListener('click', () => {
            this._hideMenuAndShowHUD();
            if (this.onNextLevelCb) this.onNextLevelCb();
        });

        // Game Over → Restart (from Level 1)
        this.restartGameOverBtn.addEventListener('click', () => {
            this._hideMenuAndShowHUD();
            if (this.onRestartCb) this.onRestartCb();
        });

        // Victory → Play Again (from Level 1)
        this.restartVictoryBtn.addEventListener('click', () => {
            this._hideMenuAndShowHUD();
            if (this.onRestartCb) this.onRestartCb();
        });

        // Day / Night Toggle
        this.themeToggle.addEventListener('click', () => {
            this.isNightMode = !this.isNightMode;
            const icon = this.themeToggle.querySelector('.toggle-icon');
            if (icon) icon.textContent = this.isNightMode ? '🌙' : '☀️';
            if (this.onThemeToggleCb) this.onThemeToggleCb(this.isNightMode);
        });

        // Shop Buttons
        if (this.hudShopBtn) {
            this.hudShopBtn.addEventListener('click', () => this.openShop());
        }
        if (this.menuShopBtn) {
            this.menuShopBtn.addEventListener('click', () => this.openShop());
        }
        if (this.closeShopBtn) {
            this.closeShopBtn.addEventListener('click', () => this.closeShop());
        }

        // Pet Shop Buttons
        if (this.hudPetBtn) {
            this.hudPetBtn.addEventListener('click', () => this.openPetShop());
        }
        if (this.menuPetBtn) {
            this.menuPetBtn.addEventListener('click', () => this.openPetShop());
        }
        if (this.closePetShopBtn) {
            this.closePetShopBtn.addEventListener('click', () => this.closePetShop());
        }
        // Cheat Modal Button & Handlers
        if (this.hudCheatBtn) {
            this.hudCheatBtn.addEventListener('click', () => this.openCheatModal());
        }
        if (this.cheatCloseBtn) {
            this.cheatCloseBtn.addEventListener('click', () => this.closeCheatModal());
        }
        if (this.cheatSubmitBtn) {
            this.cheatSubmitBtn.addEventListener('click', () => this._submitCheatCode());
        }
        if (this.cheatInput) {
            this.cheatInput.addEventListener('keydown', (e) => {
                e.stopPropagation(); // prevent game controls from triggering
                if (e.key === 'Enter') {
                    this._submitCheatCode();
                }
            });
        }

        // Info Modal Button & Handlers
        if (this.hudInfoBtn) {
            this.hudInfoBtn.addEventListener('click', () => this.openInfoModal());
        }
        if (this.infoCloseBtn) {
            this.infoCloseBtn.addEventListener('click', () => this.closeInfoModal());
        }
        if (this.infoOkBtn) {
            this.infoOkBtn.addEventListener('click', () => this.closeInfoModal());
        }
    }

    // ══════════════════════════════════════════════════════════
    // INFO MODAL
    // ══════════════════════════════════════════════════════════
    openInfoModal() {
        if (this.infoModal) {
            this.infoModal.classList.remove('hidden');
        }
    }

    closeInfoModal() {
        if (this.infoModal) {
            this.infoModal.classList.add('hidden');
        }
    }

    // ══════════════════════════════════════════════════════════
    // CHEAT MODAL
    // ══════════════════════════════════════════════════════════
    openCheatModal() {
        if (this.cheatInput) {
            this.cheatInput.value = '';
        }
        if (this.cheatStatusMsg) {
            this.cheatStatusMsg.textContent = '';
        }
        if (this.cheatModal) {
            this.cheatModal.classList.remove('hidden');
            setTimeout(() => this.cheatInput.focus(), 100);
        }
    }

    closeCheatModal() {
        if (this.cheatModal) {
            this.cheatModal.classList.add('hidden');
        }
    }

    _submitCheatCode() {
        if (!this.cheatInput) return;
        const code = this.cheatInput.value.trim().toUpperCase();
        if (code === 'J3VU') {
            if (window.onWaterWalkCheatToggle) {
                window.onWaterWalkCheatToggle();
            }
            if (this.cheatStatusMsg) {
                this.cheatStatusMsg.style.color = '#2ECC71';
                this.cheatStatusMsg.textContent = '✨ Code Accepted: Walk on Water Mode Toggled! ✨';
            }
            setTimeout(() => this.closeCheatModal(), 1200);
        } else if (code === '') {
            if (this.cheatStatusMsg) {
                this.cheatStatusMsg.style.color = '#E74C3C';
                this.cheatStatusMsg.textContent = 'Please enter a code!';
            }
        } else {
            if (this.cheatStatusMsg) {
                this.cheatStatusMsg.style.color = '#E74C3C';
                this.cheatStatusMsg.textContent = '❌ Invalid Code!';
            }
        }
    }

    // ══════════════════════════════════════════════════════════
    // SHOP MODAL
    // ══════════════════════════════════════════════════════════
    openShop() {
        if (this.shopFlyBalance) this.shopFlyBalance.textContent = this.totalFlies;
        this._renderShop();
        if (this.shopScreen) this.shopScreen.classList.remove('hidden');
    }

    closeShop() {
        if (this.shopScreen) this.shopScreen.classList.add('hidden');
    }

    _renderShop() {
        if (!this.shopItemsContainer) return;
        this.shopItemsContainer.innerHTML = '';

        COSMETICS_CATALOG.forEach(item => {
            const isUnlocked = this.unlockedCosmetics.includes(item.id);
            const isEquipped = this.equippedCosmetic === item.id;
            const canAfford = this.totalFlies >= item.price;

            const card = document.createElement('div');
            card.className = `shop-card ${isEquipped ? 'equipped' : ''}`;

            card.innerHTML = `
                <div class="shop-card-icon">${item.icon}</div>
                <div class="shop-card-title">${item.name}</div>
                <div class="shop-card-desc">${item.desc}</div>
                <div class="shop-card-price">${isUnlocked ? 'Unlocked' : item.price + ' 🪰'}</div>
            `;

            const actionBtn = document.createElement('button');
            actionBtn.className = 'shop-btn-action';

            if (isEquipped) {
                actionBtn.textContent = 'Equipped ✓';
                actionBtn.classList.add('btn-equipped');
            } else if (isUnlocked) {
                actionBtn.textContent = 'Equip';
                actionBtn.classList.add('btn-equip');
                actionBtn.addEventListener('click', () => this._equipCosmetic(item.id));
            } else if (canAfford) {
                actionBtn.textContent = `Buy (${item.price} 🪰)`;
                actionBtn.classList.add('btn-buy');
                actionBtn.addEventListener('click', () => this._buyCosmetic(item));
            } else {
                actionBtn.textContent = `Need ${item.price} 🪰`;
                actionBtn.classList.add('btn-disabled');
                actionBtn.disabled = true;
            }

            card.appendChild(actionBtn);
            this.shopItemsContainer.appendChild(card);
        });
    }

    _buyCosmetic(item) {
        if (this.totalFlies < item.price || this.unlockedCosmetics.includes(item.id)) return;

        this.totalFlies -= item.price;
        localStorage.setItem('frog_total_flies', this.totalFlies);

        this.unlockedCosmetics.push(item.id);
        localStorage.setItem('frog_unlocked_cosmetics', JSON.stringify(this.unlockedCosmetics));

        this._equipCosmetic(item.id);
    }

    _equipCosmetic(id) {
        this.equippedCosmetic = id;
        localStorage.setItem('frog_equipped_cosmetic', id);
        this._renderShop();
        if (this.onEquipCosmeticCb) this.onEquipCosmeticCb(id);
    }

    onEquipCosmetic(cb) {
        this.onEquipCosmeticCb = cb;
    }

    // ══════════════════════════════════════════════════════════
    // PET SHOP MODAL
    // ══════════════════════════════════════════════════════════
    openPetShop() {
        if (this.petShopFlyBalance) this.petShopFlyBalance.textContent = this.totalFlies;
        this._renderPetShop();
        if (this.petShopScreen) this.petShopScreen.classList.remove('hidden');
    }

    closePetShop() {
        if (this.petShopScreen) this.petShopScreen.classList.add('hidden');
    }

    _renderPetShop() {
        if (!this.petShopItemsContainer) return;
        this.petShopItemsContainer.innerHTML = '';

        PETS_CATALOG.forEach(item => {
            const isUnlocked = this.unlockedPets.includes(item.id);
            const isEquipped = this.equippedPet === item.id;
            const canAfford = this.totalFlies >= item.price;

            const card = document.createElement('div');
            card.className = `shop-card ${isEquipped ? 'equipped' : ''}`;

            card.innerHTML = `
                <div class="shop-card-icon">${item.icon}</div>
                <div class="shop-card-title">${item.name}</div>
                <div class="shop-card-desc" style="font-weight: bold; color: #F1C40F;">${item.desc}</div>
                <div class="shop-card-desc" style="font-size: 0.85rem; opacity: 0.85; margin-bottom: 10px;">${item.ability}</div>
                <div class="shop-card-price">${isUnlocked ? 'Unlocked' : item.price + ' 🪰'}</div>
            `;

            const actionBtn = document.createElement('button');
            actionBtn.className = 'shop-btn-action';

            if (isEquipped) {
                actionBtn.textContent = 'Equipped ✓';
                actionBtn.classList.add('btn-equipped');
            } else if (isUnlocked) {
                actionBtn.textContent = 'Equip';
                actionBtn.classList.add('btn-equip');
                actionBtn.addEventListener('click', () => this._equipPet(item.id));
            } else if (canAfford) {
                actionBtn.textContent = `Buy (${item.price} 🪰)`;
                actionBtn.classList.add('btn-buy');
                actionBtn.addEventListener('click', () => this._buyPet(item));
            } else {
                actionBtn.textContent = `Need ${item.price} 🪰`;
                actionBtn.classList.add('btn-disabled');
                actionBtn.disabled = true;
            }

            // ── Generic species picker for all pets ──
            const variants = PET_VARIANTS[item.id];
            if (variants && isUnlocked) {
                const storageKey = item.id === 'stroller_fish' ? 'stroller_creature' : `pet_variant_${item.id}`;
                const currentVariant = localStorage.getItem(storageKey) || variants[0].id;
                const pickerContainer = document.createElement('div');
                pickerContainer.style.marginTop = '4px';
                pickerContainer.style.marginBottom = '8px';
                pickerContainer.style.display = 'flex';
                pickerContainer.style.justifyContent = 'center';
                pickerContainer.style.gap = '4px';
                pickerContainer.style.alignItems = 'center';
                pickerContainer.style.flexWrap = 'wrap';
                
                const label = document.createElement('span');
                label.textContent = 'Type:';
                label.style.fontSize = '0.65rem';
                label.style.color = '#ccc';
                label.style.width = '100%';
                label.style.textAlign = 'center';
                label.style.marginBottom = '2px';
                pickerContainer.appendChild(label);

                variants.forEach(v => {
                    const btn = document.createElement('button');
                    const isSelected = currentVariant === v.id;
                    btn.textContent = v.icon;
                    btn.title = v.name;
                    btn.style.width = '30px';
                    btn.style.height = '30px';
                    btn.style.borderRadius = '8px';
                    btn.style.border = isSelected ? '2.5px solid #FFD700' : '2px solid #555';
                    btn.style.backgroundColor = isSelected ? 'rgba(255,215,0,0.2)' : 'rgba(0,0,0,0.3)';
                    btn.style.cursor = 'pointer';
                    btn.style.padding = '0';
                    btn.style.fontSize = '1rem';
                    btn.style.lineHeight = '1';
                    btn.style.transition = 'all 0.2s';
                    btn.style.boxShadow = isSelected ? '0 0 6px rgba(255,215,0,0.5)' : 'none';
                    btn.style.transform = isSelected ? 'scale(1.15)' : 'scale(1)';
                    btn.addEventListener('mouseenter', () => {
                        if (!isSelected) { btn.style.transform = 'scale(1.2)'; btn.style.borderColor = '#AAA'; btn.style.backgroundColor = 'rgba(255,255,255,0.15)'; }
                    });
                    btn.addEventListener('mouseleave', () => {
                        if (!isSelected) { btn.style.transform = 'scale(1)'; btn.style.borderColor = '#555'; btn.style.backgroundColor = 'rgba(0,0,0,0.3)'; }
                    });
                    btn.addEventListener('click', (e) => {
                        e.stopPropagation();
                        localStorage.setItem(storageKey, v.id);
                        if (this.onEquipPetCb) {
                            this.onEquipPetCb(this.equippedPet);
                        }
                        this._renderPetShop();
                    });
                    pickerContainer.appendChild(btn);
                });
                card.appendChild(pickerContainer);
            }

            card.appendChild(actionBtn);
            this.petShopItemsContainer.appendChild(card);
        });
    }

    _buyPet(item) {
        if (this.totalFlies < item.price || this.unlockedPets.includes(item.id)) return;

        this.totalFlies -= item.price;
        localStorage.setItem('frog_total_flies', this.totalFlies);
        if (this.shopFlyBalance) this.shopFlyBalance.textContent = this.totalFlies;
        if (this.petShopFlyBalance) this.petShopFlyBalance.textContent = this.totalFlies;

        this.unlockedPets.push(item.id);
        localStorage.setItem('frog_unlocked_pets', JSON.stringify(this.unlockedPets));

        this._equipPet(item.id);
    }

    _equipPet(id) {
        this.equippedPet = id;
        localStorage.setItem('frog_equipped_pet', id);
        this._renderPetShop();
        if (this.onEquipPetCb) this.onEquipPetCb(id);
    }

    onEquipPet(cb) {
        this.onEquipPetCb = cb;
    }

    _hideMenuAndShowHUD() {
        if (this.introScreen) this.introScreen.classList.add('fade-out');
        if (this.menuScreen) this.menuScreen.classList.add('hidden');
        if (this.levelCompleteScreen) this.levelCompleteScreen.classList.add('hidden');
        if (this.gameOverScreen) this.gameOverScreen.classList.add('hidden');
        if (this.victoryScreen) this.victoryScreen.classList.add('hidden');
        if (this.shopScreen) this.shopScreen.classList.add('hidden');
        if (this.petShopScreen) this.petShopScreen.classList.add('hidden');
        if (this.fadeOverlay) this.fadeOverlay.classList.remove('fade-in', 'fade-out');
        this._showHUD();
    }

    _showHUD() {
        this.hud.classList.remove('hidden');
    }

    _updateMenuContinueButton() {
        if (this.unlockedLevel >= 1) {
            this.continueLvlEl.textContent = this.unlockedLevel;
            this.continueBtn.classList.remove('hidden');
        } else {
            this.continueBtn.classList.add('hidden');
        }
    }

    // ══════════════════════════════════════════════════════════
    // CALLBACK REGISTRATION
    // ══════════════════════════════════════════════════════════
    onNewGame(cb) { this.onNewGameCb = cb; }
    onContinue(cb) { this.onContinueCb = cb; }
    onRestart(cb) { this.onRestartCb = cb; }
    onNextLevel(cb) { this.onNextLevelCb = cb; }
    onThemeToggle(cb) { this.onThemeToggleCb = cb; }

    // ══════════════════════════════════════════════════════════
    // HUD UPDATES
    // ══════════════════════════════════════════════════════════
    updateHUD(level, lives, score) {
        if (this.levelValue) this.levelValue.textContent = level;
        this.livesValue.textContent = lives;
        this.scoreValue.textContent = score;
        this.saveHighScore(score);
    }

    // ══════════════════════════════════════════════════════════
    // SCREEN DISPLAYS
    // ══════════════════════════════════════════════════════════
    showLevelComplete(levelCfg, fliesCollected, lives, score) {
        this.showBossTimer(false);
        this.saveHighScore(score);
        this.saveUnlockedLevel(levelCfg.id + 1);
        this._updateMenuContinueButton();

        this.lcDesc.textContent = `Level ${levelCfg.id}: ${levelCfg.name} – Complete!`;
        this.lcFlies.textContent = fliesCollected;
        this.lcLives.textContent = lives;
        this.lcScore.textContent = score;
        this.levelCompleteScreen.classList.remove('hidden');
    }

    showGameOver(level, score) {
        this.showBossTimer(false);
        this.saveHighScore(score);
        this.gameOverLevel.textContent = level;
        this.gameOverScore.textContent = score;
        this.gameOverHighscore.textContent = this.highScore;
        this.gameOverScreen.classList.remove('hidden');
    }

    showVictory(score, lives) {
        this.showBossTimer(false);
        this.saveHighScore(score);
        this.victoryScore.textContent = score;
        this.victoryLives.textContent = lives;
        this.victoryHighscore.textContent = this.highScore;
        this.victoryScreen.classList.remove('hidden');
    }

    // ══════════════════════════════════════════════════════════
    // FADE TRANSITIONS
    // ══════════════════════════════════════════════════════════
    /**
     * Crossfade to black, call midpoint(), then fade back in.
     * @param {function} midpoint  – called while screen is black
     * @returns {Promise}
     */
    fadeTransition(midpoint) {
        return new Promise(resolve => {
            this.fadeOverlay.classList.add('fade-in');
            setTimeout(() => {
                if (midpoint) midpoint();
                this.fadeOverlay.classList.remove('fade-in');
                this.fadeOverlay.classList.add('fade-out');
                setTimeout(() => {
                    this.fadeOverlay.classList.remove('fade-out');
                    resolve();
                }, 500);
            }, 500);
        });
    }

    /**
     * Force the theme toggle icon to match a given state.
     * Used when a level auto-switches to night mode.
     */
    setNightMode(night) {
        this.isNightMode = night;
        const icon = this.themeToggle.querySelector('.toggle-icon');
        if (icon) icon.textContent = night ? '🌙' : '☀️';
    }

    showBarkAlert() {
        let bark = document.getElementById('bark-bubble');
        if (!bark) {
            bark = document.createElement('div');
            bark.id = 'bark-bubble';
            bark.style.position = 'absolute';
            bark.style.background = '#FFF';
            bark.style.color = '#333';
            bark.style.padding = '4px 8px';
            bark.style.borderRadius = '8px';
            bark.style.fontWeight = 'bold';
            bark.style.fontSize = '0.85rem';
            bark.style.border = '2px solid #333';
            bark.style.pointerEvents = 'none';
            bark.style.transition = 'opacity 0.2s';
            bark.style.zIndex = '10';
            bark.innerHTML = '🐾 Woof! Woof!';
            document.body.appendChild(bark);
        }
        bark.style.opacity = '1';
        bark.style.right = '40%';
        bark.style.bottom = '45%';
        
        if (this.barkTimeout) clearTimeout(this.barkTimeout);
        this.barkTimeout = setTimeout(() => {
            bark.style.opacity = '0';
        }, 1000);
    }

    showBossTimer(visible, bossTitle = '🦈 MEGALODON') {
        if (visible) {
            const titleEl = this.bossTimerContainer.querySelector('.boss-title');
            if (titleEl) titleEl.textContent = bossTitle;
            this.bossTimerContainer.classList.remove('hidden');
        } else {
            this.bossTimerContainer.classList.add('hidden');
        }
    }

    updateBossTimer(timeLeft, maxTime = 30.0) {
        const percentage = Math.max(0, Math.min(100, (timeLeft / maxTime) * 100));
        this.bossProgressFill.style.width = `${percentage}%`;
        this.bossTimerText.textContent = timeLeft <= 0 ? 'Portal Active! Escape!' : `Survive: ${timeLeft.toFixed(1)}s`;
    }

    showToast(message) {
        let toast = document.getElementById('cheat-toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'cheat-toast';
            toast.style.position = 'fixed';
            toast.style.top = '15%';
            toast.style.left = '50%';
            toast.style.transform = 'translateX(-50%)';
            toast.style.backgroundColor = 'rgba(0, 0, 0, 0.85)';
            toast.style.color = '#FFD700';
            toast.style.padding = '10px 20px';
            toast.style.borderRadius = '20px';
            toast.style.border = '2px solid #FFD700';
            toast.style.fontWeight = 'bold';
            toast.style.fontSize = '0.95rem';
            toast.style.zIndex = '9999';
            toast.style.transition = 'opacity 0.3s ease';
            toast.style.pointerEvents = 'none';
            document.body.appendChild(toast);
        }
        toast.textContent = message;
        toast.style.opacity = '1';
        if (this.toastTimeout) clearTimeout(this.toastTimeout);
        this.toastTimeout = setTimeout(() => {
            toast.style.opacity = '0';
        }, 2200);
    }
}
