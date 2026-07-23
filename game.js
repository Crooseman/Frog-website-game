import * as THREE from 'three';
import { LEVELS, getLevelConfig } from './levels.js';

/**
 * Game Class
 * ==========
 * Orchestrates: state machine, level loading, collision resolution,
 * particle effects, lethal fish detection, and procedural BGM.
 */
export class Game {
    /**
     * @param {THREE.Scene} scene
     * @param {Frog}        frog
     * @param {World}       world
     * @param {Input}       input
     * @param {UI}          ui
     * @param {object}      lightingCallbacks  { setNight(bool) }
     */
    constructor(scene, frog, world, input, ui, lightingCallbacks) {
        this.scene = scene;
        this.frog = frog;
        this.world = world;
        this.input = input;
        this.ui = ui;
        this.lighting = lightingCallbacks;   // { setNight(bool) }

        // ── State ────────────────────────────────────────────
        this.state = 'START';   // START | PLAYING | LEVEL_COMPLETE | GAMEOVER | VICTORY
        this.currentLevel = 1;
        this.lives = 3;
        this.score = 0;
        this.fliesThisLevel = 0;      // collected flies in current level

        // Safe respawn tile (last grass or home-row tile the frog stood on)
        this.lastSafeGridX = 0;
        this.lastSafeGridZ = 0;

        // Still timer variables for predator shark
        this.stillTimer = 0;
        this.stillWarningActive = false;
        this.hunterSharkTriggered = false;

        // Pet ability variables
        this.turtleShieldActive = false;
        this.waterDrownTimer = 0;

        // Anti-bounce: track last water-fall time to avoid double damage
        this.lastWaterFallTime = -999;
        this.waterFallCooldown = 0.8;   // seconds

        // ── Particles ────────────────────────────────────────
        this.particles = [];

        // ── Web Audio ────────────────────────────────────────
        this.audioCtx = null;
        this.bgmNodes = [];          // oscillators for the background loop
        this.bgmRunning = false;
        this.bgmTimer = 0;
        this.bgmStep = 0;

        // Cheat code mode
        this.waterWalkCheat = false;
        window.onWaterWalkCheatToggle = () => {
            if (this.currentLevel > 5) {
                this.waterWalkCheat = false;
                this.ui.showToast('❌ J3VU Code Expired! Cheat only works up to Level 5!');
                this._playSound('warning');
                return;
            }
            this.waterWalkCheat = !this.waterWalkCheat;
            this.ui.showToast(this.waterWalkCheat ? '⚡ CHEAT ENABLED: Walk on Water (J3VU) ⚡' : 'CHEAT DISABLED: Walk on Water');
            this._playSound('collect');
        };

        this._init();
    }

    // ══════════════════════════════════════════════════════════
    // INIT
    // ══════════════════════════════════════════════════════════
    _init() {
        // UI button callbacks
        this.ui.onNewGame(() => this._startGame(1));
        this.ui.onContinue(lvl => this._startGame(lvl));
        this.ui.onRestart(() => this._startGame(1));
        this.ui.onNextLevel(() => this._advanceLevel());

        // Cosmetics sync
        if (typeof this.frog.setCosmetic === 'function') {
            this.frog.setCosmetic(this.ui.equippedCosmetic);
        }
        this.ui.onEquipCosmetic(id => {
            if (typeof this.frog.setCosmetic === 'function') {
                this.frog.setCosmetic(id);
            }
        });

        // Pets sync
        if (typeof this.frog.setEquippedPet === 'function') {
            this.frog.setEquippedPet(this.ui.equippedPet);
        }
        this.ui.onEquipPet(id => {
            if (typeof this.frog.setEquippedPet === 'function') {
                this.frog.setEquippedPet(id);
                this._applyPetAbilities();
            }
        });

        // Input → frog movement
        this.input.onMove(dir => {
            if (this.state !== 'PLAYING') return;
            const jumped = this.frog.jump(dir, this.world.bounds);
            if (jumped) {
                this._ensureAudio();
                this._playSound('jump');
                this._tickBGM();
                // Reset still timer on jump
                this.stillTimer = 0;
                this.stillWarningActive = false;
                this.hunterSharkTriggered = false;
                this.frog.warningLevel = 0;
            }
        });
    }

    // ══════════════════════════════════════════════════════════
    // LEVEL MANAGEMENT
    // ══════════════════════════════════════════════════════════
    _getLevelConfig(levelNum) {
        return getLevelConfig(levelNum);
    }

    _startGame(levelNum) {
        this.lives = 3;
        this.score = 0;
        this.fliesThisLevel = 0;
        this.currentLevel = levelNum;
        this.state = 'PLAYING';

        this.stillTimer = 0;
        this.stillWarningActive = false;
        this.hunterSharkTriggered = false;

        this._loadLevel(levelNum);
        this.ui.updateHUD(this.currentLevel, this.lives, this.score);
    }

    _loadLevel(levelNum) {
        const cfg = this._getLevelConfig(levelNum);
        if (!cfg) return;

        // Apply level lighting (night mode override)
        if (cfg.night) {
            this.lighting.setNight(true);
            this.ui.setNightMode(true);
        } else {
            this.lighting.setNight(false);
            this.ui.setNightMode(false);
        }

        // Build world from config
        this.world.buildLevel(cfg);

        // Reset boss properties
        this.bossSurvivalTimer = 30.0;
        this.bossMaxSurvivalTime = 30.0;
        this.bossSpitTimer = 1.0; // Spit shortly after loading
        this.bossPortalActivated = false;
        this.ui.showBossTimer(!!cfg.isBossLevel, cfg.bossTitle);
        this.ui.updateBossTimer(this.bossSurvivalTimer, this.bossMaxSurvivalTime);

        // Register landing callback for water spits
        this.world.onSpitLand = (gridX, gridZ, px, pz) => {
            this._createSplash(new THREE.Vector3(px, 0.42, pz));
            this._playSound('splash');
            
            if (this.frog.gridX === gridX && this.frog.gridZ === gridZ && this.state === 'PLAYING') {
                this._waterFall(0); // deals damage
            }
        };

        // Reset frog to start position
        this.lastSafeGridX = 0;
        this.lastSafeGridZ = 0;
        this.frog.resetPosition();
        this.frog.teleportTo(0, 0);

        this.stillTimer = 0;
        this.stillWarningActive = false;
        this.hunterSharkTriggered = false;

        // Reset pet abilities and shields
        if (this.lives === 1 && this.ui.equippedPet === 'cat') {
            this.lives = 2;
            this.ui.updateHUD(this.currentLevel, this.lives, this.score);
            this._playSound('collect');
        }
        this.turtleShieldActive = (this.ui.equippedPet === 'turtle');
        this.alligatorShieldTimer = 0;
        this.waterDrownTimer = 0;
        
        // Alligator Pet Ability: Kills 1 shark in the level & grants 5s invincibility shield!
        if (this.ui.equippedPet === 'alligator') {
            const removedPos = this.world.removeOneShark();
            if (removedPos) {
                this.alligatorShieldTimer = 5.0; // 5 seconds invincibility!
                this._createSplash(removedPos);
                this._playSound('shark-bite');
                this.ui.showToast('🐊 Alligator killed a Shark! Granted 5s Invincibility Shield!');
            }
        }
        
        this._applyPetAbilities();
    }

    _advanceLevel() {
        const nextLevel = this.currentLevel + 1;
        this.fliesThisLevel = 0;

        if (nextLevel > 100) {
            // All 100 levels complete! Grant 200 extra flies as a reward!
            this.ui.addFlies(200);
            this.ui.showToast('🏆 CONGRATULATIONS! You completed all 100 levels and won +200 Extra Flies! 🪰');
            this.state = 'VICTORY';
            this.ui.showVictory(this.score, this.lives);
            this._playSound('win');
            return;
        }

        this.currentLevel = nextLevel;

        // Fade transition between levels
        this.ui.fadeTransition(() => {
            this._loadLevel(this.currentLevel);
            this.ui.updateHUD(this.currentLevel, this.lives, this.score);
            this.state = 'PLAYING';
        });
    }

    // ══════════════════════════════════════════════════════════
    // MAIN UPDATE  (called every frame from main.js)
    // ══════════════════════════════════════════════════════════
    update(deltaTime) {
        // Always update world animations
        this.world.update(deltaTime);

        // Update frog, pass landing callback
        this.frog.update(deltaTime, () => this._handleFrogLanding());

        // Game-logic only while playing
        if (this.state === 'PLAYING') {
            if (this.alligatorShieldTimer > 0) {
                this.alligatorShieldTimer -= deltaTime;
                if (this.alligatorShieldTimer <= 0) {
                    this.alligatorShieldTimer = 0;
                }
            }

            const cfg = this._getLevelConfig(this.currentLevel);
            if (cfg && cfg.isBossLevel) {
                if (this.bossSurvivalTimer > 0) {
                    this.bossSurvivalTimer -= deltaTime;
                    if (this.bossSurvivalTimer <= 0) {
                        this.bossSurvivalTimer = 0;
                        this.bossPortalActivated = true;
                        this.world.activateBossPortal();
                        this._playSound('collect');
                    }
                    this.ui.updateBossTimer(this.bossSurvivalTimer, this.bossMaxSurvivalTime);
                }

                this.bossSpitTimer -= deltaTime;
                if (this.bossSpitTimer <= 0 && this.bossSurvivalTimer > 0) {
                    const bossName = cfg.bossTitle || '🦈 MEGALODON';
                    
                    // ── BOSS SPECIALTY BEHAVIORS ──
                    if (bossName.includes('KRAKEN') || bossName.includes('SQUID')) {
                        // KRAKEN/SQUID: Spits 2 simultaneous projectile ink bubbles!
                        for (let i = 0; i < 2; i++) {
                            const targetX = this.frog.gridX + Math.floor(Math.random() * 5) - 2;
                            const targetZ = this.frog.gridZ + Math.floor(Math.random() * 5) - 2;
                            const clampedX = Math.max(cfg.bounds.minX, Math.min(cfg.bounds.maxX, targetX));
                            const clampedZ = Math.max(cfg.bounds.minZ, Math.min(cfg.bounds.maxZ, targetZ));
                            this.world.spitWater(clampedX, clampedZ);
                        }
                    } else if (bossName.includes('LEVIATHAN') || bossName.includes('BEHEMOTH')) {
                        // LEVIATHAN/BEHEMOTH: Heavy bombardment targeting the frog's exact position!
                        this.world.spitWater(this.frog.gridX, this.frog.gridZ);
                    } else if (bossName.includes('DRAGON') || bossName.includes('HYDRA')) {
                        // DRAGON/HYDRA: Rapid fire spitballs (Faster spit cooldown)
                        const targetX = this.frog.gridX + Math.floor(Math.random() * 3) - 1;
                        const targetZ = this.frog.gridZ + Math.floor(Math.random() * 3) - 1;
                        const clampedX = Math.max(cfg.bounds.minX, Math.min(cfg.bounds.maxX, targetX));
                        const clampedZ = Math.max(cfg.bounds.minZ, Math.min(cfg.bounds.maxZ, targetZ));
                        this.world.spitWater(clampedX, clampedZ);
                    } else {
                        // SHARK/CROC: Classic spread targeting
                        const targetX = this.frog.gridX + Math.floor(Math.random() * 3) - 1;
                        const targetZ = this.frog.gridZ + Math.floor(Math.random() * 3) - 1;
                        const clampedX = Math.max(cfg.bounds.minX, Math.min(cfg.bounds.maxX, targetX));
                        const clampedZ = Math.max(cfg.bounds.minZ, Math.min(cfg.bounds.maxZ, targetZ));
                        this.world.spitWater(clampedX, clampedZ);
                    }

                    this._playSound('warning');

                    // Adjust speed scaling based on boss specialty
                    const ratio = this.bossSurvivalTimer / this.bossMaxSurvivalTime;
                    if (bossName.includes('DRAGON') || bossName.includes('HYDRA')) {
                        this.bossSpitTimer = 0.4 + ratio * 0.7; // Rapid-fire!
                    } else if (bossName.includes('KRAKEN') || bossName.includes('SQUID')) {
                        this.bossSpitTimer = 1.0 + ratio * 1.5; // Slower due to dual spits
                    } else {
                        this.bossSpitTimer = 0.8 + ratio * 1.2; // Standard
                    }
                }
            }

            if (!this.frog.isJumping) {
                this.stillTimer += deltaTime;

                // 12 seconds of standing still starts the warning
                if (this.stillTimer >= 12.0) {
                    this.stillWarningActive = true;
                    // Warning level goes from 0.0 to 1.0 between 12s and 15s
                    const duration = 3.0; // 15s - 12s = 3s
                    this.frog.warningLevel = Math.min(1.0, (this.stillTimer - 12.0) / duration);

                    // play warning sound beep every 0.5 seconds
                    if (Math.floor(this.stillTimer * 4) % 4 === 0 && !this.hunterSharkTriggered) {
                        this._playSound('warning');
                    }
                } else {
                    this.stillWarningActive = false;
                    this.frog.warningLevel = 0;
                }

                // At 15.0 seconds, spawn the Hunter Shark!
                if (this.stillTimer >= 15.0 && !this.hunterSharkTriggered) {
                    this.hunterSharkTriggered = true;
                    const fx = this.frog.mesh.position.x;
                    const fz = this.frog.mesh.position.z;
                    this.world.spawnHunterShark(fx, fz, 0.85); // 0.85s jump duration
                    this._playSound('shark-roar');
                }
            } else {
                this.stillTimer = 0;
                this.stillWarningActive = false;
                this.frog.warningLevel = 0;
            }

            // Check if hunter shark landed on the frog!
            if (this.hunterSharkTriggered && this.world.hunterShark) {
                const hs = this.world.hunterShark;
                if (hs.progress >= 0.5) {
                    this.lives = 0;
                    this.ui.updateHUD(this.currentLevel, this.lives, this.score);
                    this._createSplash(this.frog.mesh.position);
                    this._playSound('splash');
                    this._playSound('shark-bite');

                    this.state = 'GAMEOVER';
                    this.ui.showGameOver(this.currentLevel, this.score);
                    this._playSound('game-over');

                    // Clean up and remove the hunter shark immediately
                    this.scene.remove(hs.mesh);
                    hs.mesh.traverse(child => {
                        if (child.isMesh) {
                            if (child.geometry) child.geometry.dispose();
                            if (child.material) {
                                if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
                                else child.material.dispose();
                            }
                        }
                    });
                    this.world.hunterShark = null;
                }
            }

            this._processFrame(deltaTime);
        }

        // Particles
        this._updateParticles(deltaTime);
    }

    // ══════════════════════════════════════════════════════════
    // PER-FRAME LOGIC
    // ══════════════════════════════════════════════════════════
    _processFrame(deltaTime) {
        if (this.frog.isJumping) return;   // mid-air – skip checks

        const { gridX, gridZ } = this.frog;
        const tileType = this.world.checkTileType(gridX, gridZ);

        // 1. Fly collection (works on any tile type)
        let fly = null;
        if (this.ui.equippedPet === 'bee') {
            for (let dx = -1; dx <= 1; dx++) {
                for (let dz = -1; dz <= 1; dz++) {
                    fly = this.world.checkFlyCollision(gridX + dx, gridZ + dz);
                    if (fly) break;
                }
                if (fly) break;
            }
        } else {
            fly = this.world.checkFlyCollision(gridX, gridZ);
        }

        if (fly) {
            let scoreAdded = this.ui.equippedPet === 'parrot' ? 15 : 10;
            if (this.ui.equippedPet === 'stroller_fish') {
                scoreAdded = Math.round(scoreAdded * 1.2);
            }
            this.score += scoreAdded;
            this.fliesThisLevel += 1;
            this.ui.addFlies(1);
            this.ui.updateHUD(this.currentLevel, this.lives, this.score);
            this._playSound('collect');
        }

        // 2. Water logic
        if (tileType === 'water') {
            const pad = this.world.getPlatformUnderFrog(this.frog.mesh.position, gridZ);

            if (pad) {
                // Drift with platform
                let driftBoost = 1.0;
                if (this.ui.equippedPet === 'butterfly') driftBoost = 1.20;
                const drift = pad.speed * pad.direction * deltaTime * driftBoost;
                this.frog.drift(drift);

                // Check if drifted off screen edges
                const rx = this.frog.mesh.position.x;
                const limit = (this.world.bounds.maxX + 1.0) * this.world.tileSize;
                if (Math.abs(rx) > limit) this._waterFall(deltaTime);

                this.waterDrownTimer = 0;
            } else if (this.waterWalkCheat) {
                // Secret Code J3VU enabled: Walk on water safely!
                this.waterDrownTimer = 0;
            } else {
                // Landed in open water
                if (this.ui.equippedPet === 'duck' || this.ui.equippedPet === 'stroller_fish') {
                    if (!this.waterDrownTimer) this.waterDrownTimer = 0;
                    this.waterDrownTimer += deltaTime;
                    if (Math.random() < 0.20) {
                        this._createBubbleParticle(this.frog.mesh.position);
                    }
                    const maxHover = this.ui.equippedPet === 'stroller_fish' ? 2.0 : 1.2;
                    if (this.waterDrownTimer >= maxHover) {
                        this.waterDrownTimer = 0;
                        this._waterFall(deltaTime);
                    }
                } else {
                    this._waterFall(deltaTime);
                }
            }
        } else {
            this.waterDrownTimer = 0;
        }

        // 3. Lethal fish/eel/goby collision (while on water, standing on a pad)
        if (tileType === 'water' && !this.waterWalkCheat) {
            const fish = this.world.getLethalFishNearFrog(this.frog.mesh.position);
            if (fish) {
                this._waterFall(deltaTime);
            } else {
                const eel = this.world.getLethalEelNearFrog(this.frog.mesh.position);
                if (eel) {
                    this._waterFall(deltaTime);
                } else {
                    const goby = this.world.getLethalGobyNearFrog(this.frog.mesh.position);
                    if (goby) this._waterFall(deltaTime);
                }
            }
        }

        // 3.5. Snake Collision
        const snake = this.world.getLethalSnakeNearFrog(this.frog.mesh.position);
        if (snake) {
            this._waterFall(deltaTime);
        }

        // 3.8. Dog Proximity Warning
        if (this.ui.equippedPet === 'dog') {
            let hazardNear = false;
            for (const f of this.world.fishes) {
                if (f.lethal && this.frog.mesh.position.distanceTo(f.mesh.position) < 4.0) {
                    hazardNear = true;
                    break;
                }
            }
            if (!hazardNear) {
                for (const e of this.world.eels) {
                    if (e.lethal && this.frog.mesh.position.distanceTo(e.mesh.position) < 4.0) {
                        hazardNear = true;
                        break;
                    }
                }
            }
            if (!hazardNear) {
                for (const g of this.world.gobies) {
                    if (g.lethal && this.frog.mesh.position.distanceTo(g.mesh.position) < 4.0) {
                        hazardNear = true;
                        break;
                    }
                }
            }
            if (!hazardNear) {
                for (const s of this.world.snakes) {
                    if (s.lethal && this.frog.mesh.position.distanceTo(s.mesh.position) < 4.0) {
                        hazardNear = true;
                        break;
                    }
                }
            }
            if (hazardNear) {
                this.ui.showBarkAlert();
                const now = performance.now() / 1000;
                if (!this.lastBarkTime || now - this.lastBarkTime > 2.0) {
                    this.lastBarkTime = now;
                    this._playSound('warning');
                }
            }
        }

        // 4. Jumping Shark Collision (if touching shark mid-air or on pad, frog dies)
        for (const shark of this.world.sharks) {
            if (shark.isJumping) {
                const dist = this.frog.mesh.position.distanceTo(shark.mesh.position);
                if (dist < 1.15) {
                    this._waterFall(deltaTime);
                    break;
                }
            }
        }

        // 5. Home tile reached → level complete
        if (tileType === 'home') {
            const cfg = this._getLevelConfig(this.currentLevel);
            if (cfg && cfg.isBossLevel && !this.bossPortalActivated) {
                // Ignore home tile until portal is active
            } else {
                this._completedLevel();
            }
        }
    }

    // ══════════════════════════════════════════════════════════
    // ON LANDING
    // ══════════════════════════════════════════════════════════
    _handleFrogLanding() {
        const { gridX, gridZ } = this.frog;
        const tileType = this.world.checkTileType(gridX, gridZ);

        if (tileType === 'grass' || tileType === 'home-row') {
            // Save safe checkpoint
            this.lastSafeGridX = gridX;
            this.lastSafeGridZ = gridZ;
        }

        if (tileType === 'home') {
            const cfg = this._getLevelConfig(this.currentLevel);
            if (cfg && cfg.isBossLevel && !this.bossPortalActivated) {
                // Ignore home tile until portal is active
            } else {
                this._completedLevel();
                return;
            }
        }

        // Pad check on landing
        if (tileType === 'water' && !this.waterWalkCheat) {
            const pad = this.world.getPlatformUnderFrog(this.frog.mesh.position, gridZ);
            if (!pad) {
                this._waterFall(0);
            }
        }
    }

    // ══════════════════════════════════════════════════════════
    // WATER FALL
    // ══════════════════════════════════════════════════════════
    _waterFall(deltaTime) {
        if (this.waterWalkCheat) return; // Completely invincible on water when J3VU cheat is enabled!
        if (this.alligatorShieldTimer > 0) return; // Invincible while Alligator 5s shield is active!

        const now = performance.now() / 1000;
        if (now - this.lastWaterFallTime < this.waterFallCooldown) return;

        // Turtle shield check
        if (this.turtleShieldActive) {
            this.turtleShieldActive = false;
            this.lastWaterFallTime = now;
            this._playSound('collect'); // shield pop sound
            this._createShieldBreakParticles(this.frog.mesh.position);
            this.frog.teleportTo(this.lastSafeGridX, this.lastSafeGridZ);
            return;
        }

        this.lastWaterFallTime = now;

        this.lives--;
        this.ui.updateHUD(this.currentLevel, this.lives, this.score);
        this._createSplash(this.frog.mesh.position);
        this._playSound('splash');

        if (this.lives <= 0) {
            this.state = 'GAMEOVER';
            this.ui.showGameOver(this.currentLevel, this.score);
            this._playSound('game-over');
        } else {
            this._playSound('lose-life');
            this.frog.teleportTo(this.lastSafeGridX, this.lastSafeGridZ);
        }
    }

    // ══════════════════════════════════════════════════════════
    // LEVEL COMPLETE
    // ══════════════════════════════════════════════════════════
    _completedLevel() {
        if (this.state !== 'PLAYING') return;   // guard double-fire
        this.state = 'LEVEL_COMPLETE';

        const cfg = this._getLevelConfig(this.currentLevel);

        // Level 10 → final victory dance
        if (this.currentLevel === LEVELS.length) {
            this.frog.celebrate();
        }

        this._playSound('win');
        this.ui.showLevelComplete(cfg, this.fliesThisLevel, this.lives, this.score);
    }

    // ══════════════════════════════════════════════════════════
    // SPLASH PARTICLES
    // ══════════════════════════════════════════════════════════
    _createSplash(position) {
        const geo = new THREE.SphereGeometry(0.08, 4, 4);
        const mat = new THREE.MeshBasicMaterial({ color: 0x85C1E9 });
        for (let i = 0; i < 18; i++) {
            const m = new THREE.Mesh(geo, mat);
            m.position.set(position.x, 0.05, position.z);
            this.scene.add(m);
            this.particles.push({
                mesh: m,
                velocity: new THREE.Vector3(
                    (Math.random() - 0.5) * 3.5,
                    Math.random() * 4.5 + 2,
                    (Math.random() - 0.5) * 3.5
                ),
                life: 1.0,
                decay: 1.6 + Math.random() * 1.0
            });
        }
    }

    _createBubbleParticle(pos) {
        const geo = new THREE.SphereGeometry(0.04, 4, 4);
        const mat = new THREE.MeshBasicMaterial({ color: 0xE0F7FA, transparent: true, opacity: 0.7 });
        const m = new THREE.Mesh(geo, mat);
        m.position.set(pos.x + (Math.random() - 0.5) * 0.4, 0.02, pos.z + (Math.random() - 0.5) * 0.4);
        this.scene.add(m);
        this.particles.push({
            mesh: m,
            velocity: new THREE.Vector3(0, 0.6 + Math.random() * 0.6, 0),
            life: 0.8,
            decay: 1.2
        });
    }

    _createShieldBreakParticles(pos) {
        const geo = new THREE.SphereGeometry(0.06, 5, 5);
        const mat = new THREE.MeshBasicMaterial({ color: 0xF1C40F });
        for (let i = 0; i < 20; i++) {
            const m = new THREE.Mesh(geo, mat);
            m.position.copy(pos);
            m.position.y = 0.2;
            this.scene.add(m);
            const angle = Math.random() * Math.PI * 2;
            const speed = 1.5 + Math.random() * 2;
            this.particles.push({
                mesh: m,
                velocity: new THREE.Vector3(Math.cos(angle) * speed, 2.5 + Math.random() * 3, Math.sin(angle) * speed),
                life: 1.0,
                decay: 1.5
            });
        }
    }

    _applyPetAbilities() {
        const pet = this.ui.equippedPet;

        // 1. Snail Ability (Sticky Shell)
        if (this.world) {
            if (pet === 'snail') {
                this.world.VISIBLE_DURATION = 4.5;
            } else {
                this.world.VISIBLE_DURATION = 3.0;
            }
            this.world.totalCycleTime = this.world.VISIBLE_DURATION + this.world.HIDDEN_DURATION;
        }

        // 2. Butterfly Ability (Float Hop / Floaty jump duration)
        if (this.frog) {
            if (pet === 'butterfly') {
                this.frog.jumpDuration = 0.42;
            } else {
                this.frog.jumpDuration = 0.28;
            }
        }
    }

    _updateParticles(dt) {
        const g = -9.81;
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.velocity.y += g * dt;
            p.mesh.position.addScaledVector(p.velocity, dt);
            p.life -= p.decay * dt;
            if (p.life > 0) {
                p.mesh.scale.setScalar(p.life);
            } else {
                this.scene.remove(p.mesh);
                p.mesh.geometry.dispose();
                p.mesh.material.dispose();
                this.particles.splice(i, 1);
            }
        }
    }

    // ══════════════════════════════════════════════════════════
    // AUDIO  –  lazy-init Web Audio Context
    // ══════════════════════════════════════════════════════════
    _ensureAudio() {
        if (this.audioCtx) return;
        this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }

    // ── Sound effects ──────────────────────────────────────────
    _playSound(type) {
        try {
            this._ensureAudio();
            const ctx = this.audioCtx;
            if (ctx.state === 'suspended') ctx.resume();
            const now = ctx.currentTime;

            const note = (freq, start, dur, type = 'triangle', vol = 0.12) => {
                const o = ctx.createOscillator();
                const g = ctx.createGain();
                o.type = type;
                o.frequency.setValueAtTime(freq, now + start);
                g.gain.setValueAtTime(vol, now + start);
                g.gain.exponentialRampToValueAtTime(0.001, now + start + dur);
                o.connect(g); g.connect(ctx.destination);
                o.start(now + start); o.stop(now + start + dur);
            };

            switch (type) {
                case 'warning':
                    note(880, 0, 0.08, 'sine', 0.15);
                    break;

                case 'shark-roar': {
                    const o = ctx.createOscillator(), g = ctx.createGain();
                    o.type = 'sawtooth'; o.frequency.setValueAtTime(80, now);
                    o.frequency.linearRampToValueAtTime(30, now + 0.6);
                    g.gain.setValueAtTime(0.3, now);
                    g.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
                    o.connect(g); g.connect(ctx.destination);
                    o.start(now); o.stop(now + 0.6);
                    break;
                }

                case 'shark-bite': {
                    const o = ctx.createOscillator(), g = ctx.createGain();
                    o.type = 'sawtooth'; o.frequency.setValueAtTime(200, now);
                    o.frequency.exponentialRampToValueAtTime(20, now + 0.15);
                    g.gain.setValueAtTime(0.4, now);
                    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
                    o.connect(g); g.connect(ctx.destination);
                    o.start(now); o.stop(now + 0.15);
                    break;
                }

                case 'jump':
                    note(160, 0, 0.12);
                    {
                        const o = ctx.createOscillator(), g = ctx.createGain();
                        o.type = 'triangle'; o.frequency.setValueAtTime(160, now);
                        o.frequency.exponentialRampToValueAtTime(320, now + 0.12);
                        g.gain.setValueAtTime(0.15, now);
                        g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
                        o.connect(g); g.connect(ctx.destination);
                        o.start(now); o.stop(now + 0.12);
                    }
                    break;

                case 'splash': {
                    const buf = ctx.createBuffer(1, ctx.sampleRate * 0.28, ctx.sampleRate);
                    const data = buf.getChannelData(0);
                    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
                    const src = ctx.createBufferSource();
                    src.buffer = buf;
                    const flt = ctx.createBiquadFilter();
                    flt.type = 'lowpass';
                    flt.frequency.setValueAtTime(900, now);
                    flt.frequency.exponentialRampToValueAtTime(150, now + 0.28);
                    const g = ctx.createGain();
                    g.gain.setValueAtTime(0.28, now);
                    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
                    src.connect(flt); flt.connect(g); g.connect(ctx.destination);
                    src.start(now); src.stop(now + 0.28);
                    break;
                }

                case 'collect':
                    note(523.25, 0.00, 0.2, 'sine', 0.12);
                    note(783.99, 0.06, 0.2, 'sine', 0.10);
                    note(1046.5, 0.12, 0.2, 'sine', 0.08);
                    break;

                case 'lose-life':
                    {
                        const o = ctx.createOscillator(), g = ctx.createGain();
                        o.type = 'sawtooth'; o.frequency.setValueAtTime(260, now);
                        o.frequency.linearRampToValueAtTime(100, now + 0.4);
                        g.gain.setValueAtTime(0.15, now);
                        g.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
                        o.connect(g); g.connect(ctx.destination);
                        o.start(now); o.stop(now + 0.4);
                    }
                    break;

                case 'win':
                    [523.25, 587.33, 659.25, 783.99, 1046.5].forEach((f, i) => {
                        note(f, i * 0.09, 0.3, 'triangle', 0.11);
                    });
                    break;

                case 'game-over':
                    [196, 233.08, 293.66].forEach(f => {
                        const o = ctx.createOscillator(), g = ctx.createGain();
                        o.type = 'triangle'; o.frequency.setValueAtTime(f, now);
                        o.frequency.linearRampToValueAtTime(f - 25, now + 0.9);
                        g.gain.setValueAtTime(0.10, now);
                        g.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
                        o.connect(g); g.connect(ctx.destination);
                        o.start(now); o.stop(now + 0.9);
                    });
                    break;
            }
        } catch (e) {
            console.warn('Audio synthesis error:', e);
        }
    }

    // ── Background Music sequencer ─────────────────────────────
    /**
     * Called each time the frog hops.  Plays the next note in
     * a simple 8-step chip-tune sequence.
     */
    _tickBGM() {
        try {
            this._ensureAudio();
            const ctx = this.audioCtx;
            if (ctx.state === 'suspended') ctx.resume();

            // Detect night mode for minor vs major scale
            const cfg = this._getLevelConfig(this.currentLevel);
            const isNight = cfg && cfg.night;

            // Two scales (major & minor), using C4 as root (261.63 Hz)
            const major = [261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 493.88, 523.25];
            const minor = [261.63, 293.66, 311.13, 349.23, 392.00, 415.30, 466.16, 523.25];
            const scale = isNight ? minor : major;

            // 8-step melodic pattern (scale indices)
            const melody = [0, 2, 4, 2, 5, 4, 2, 0];
            const bass = [0, 0, 4, 4, 5, 5, 2, 2];

            const noteIdx = this.bgmStep % melody.length;
            const mFreq = scale[melody[noteIdx]];
            const bFreq = scale[bass[noteIdx]] / 2; // one octave lower

            const now = ctx.currentTime;
            const dur = 0.22;

            // Melody note
            const oM = ctx.createOscillator();
            const gM = ctx.createGain();
            oM.type = 'square';
            oM.frequency.setValueAtTime(mFreq, now);
            gM.gain.setValueAtTime(0.045, now);
            gM.gain.exponentialRampToValueAtTime(0.001, now + dur);
            oM.connect(gM); gM.connect(ctx.destination);
            oM.start(now); oM.stop(now + dur);

            // Bass note
            const oB = ctx.createOscillator();
            const gB = ctx.createGain();
            oB.type = 'sawtooth';
            oB.frequency.setValueAtTime(bFreq, now);
            gB.gain.setValueAtTime(0.03, now);
            gB.gain.exponentialRampToValueAtTime(0.001, now + dur * 1.5);
            oB.connect(gB); gB.connect(ctx.destination);
            oB.start(now); oB.stop(now + dur * 1.5);

            this.bgmStep++;
        } catch (e) {
            // BGM errors are non-critical, swallow silently
        }
    }
}
