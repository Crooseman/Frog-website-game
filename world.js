import * as THREE from 'three';

/**
 * World Class
 * ===========
 * Dynamically builds a 3D level from a level-config object (see levels.js).
 * Handles all scene objects: tiles, platforms, fish, flies, fireflies, decorations.
 * Call world.clear() before loading a new level, then world.buildLevel(config).
 */
export class World {
    /**
     * @param {THREE.Scene} scene
     * @param {number} tileSize  — grid unit size (default 2.0)
     */
    constructor(scene, tileSize = 2.0) {
        this.scene = scene;
        this.tileSize = tileSize;

        // ── Live object lists ──────────────────────────────
        this.platforms = [];   // lily pads + logs  {mesh, gridZ, speed, dir, type}
        this.flies = [];   // collectibles       {mesh, gx, gz, collected, …}
        this.fishes = [];   // swimming critters  {mesh, gridZ, speed, dir, lethal, swimCycle}
        this.sharks = [];   // jumping shark hazards {mesh, gridX, gridZ, interval, timer, isJumping...}
        this.eels = [];     // swimming wriggling eels
        this.gobies = [];   // rapid hopping gobies
        this.snakes = [];   // slithering land snakes
        this.fireflies = [];   // night-level glows  {mesh, light, seed}
        this.waterMeshes = [];   // for wave animation
        this.decorMeshes = [];   // flowers, trees, etc (static, cleared on level change)
        this.allMeshes = [];   // every mesh we add – makes bulk clearing safe
        this.snowParticles = []; // falling snow particles in Winter

        // Disappearing-pad state
        // disappearingLaneSet: Set of gridZ strings that have the disappear mechanic
        this.disappearingLaneSet = new Set();
        this.disappearCycleTime = 0;   // global timer ticks every frame
        this.VISIBLE_DURATION = 3.0; // seconds visible
        this.HIDDEN_DURATION = 2.0; // seconds invisible
        this.totalCycleTime = this.VISIBLE_DURATION + this.HIDDEN_DURATION;

        // Portal references for animation
        this.portalGate = null;
        this.portalDisk = null;

        // Boss and Spits
        this.bossShark = null;
        this.waterSpits = [];

        // Stored level config
        this.levelConfig = null;
        this.bounds = null;
    }

    // ══════════════════════════════════════════════════════════
    // PUBLIC: buildLevel  –  call this to load a new level
    // ══════════════════════════════════════════════════════════
    /**
     * Clears current scene objects and builds a fresh level.
     * @param {object} cfg  — level config object from levels.js
     */
    buildLevel(cfg) {
        this.clear();               // remove previous level meshes
        this.levelConfig = cfg;
        this.bounds = cfg.bounds;

        this.disappearingLaneSet = new Set(cfg.disappearingLanes || []);
        this.disappearCycleTime = 0;

        this._buildTiles(cfg);
        this._buildHomePortal(cfg);
        this._spawnPlatforms(cfg);
        this._spawnFish(cfg);
        this._spawnEels(cfg);
        this._spawnGobies(cfg);
        this._spawnSnakes(cfg);
        this._spawnSharks(cfg);
        this._spawnFlies(cfg);
        this._spawnFireflies(cfg);
        this._spawnDecorations(cfg);

        if (cfg.isBossLevel) {
            this._spawnBossShark(cfg);
        }

        // Spawn snow particles if winter
        this.snowParticles = [];
        if (this.getSeason() === 'winter') {
            const geo = new THREE.SphereGeometry(0.04, 4, 4);
            const mat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.8 });
            const spreadX = (this.bounds.maxX - this.bounds.minX + 4) * this.tileSize;
            const spreadZ = (this.bounds.maxZ - this.bounds.minZ + 4) * this.tileSize;

            for (let i = 0; i < 40; i++) {
                const mesh = new THREE.Mesh(geo, mat);
                mesh.position.set(
                    (Math.random() - 0.5) * spreadX,
                    3 + Math.random() * 6,
                    this.bounds.minZ * this.tileSize + Math.random() * spreadZ
                );
                this.scene.add(mesh);
                this.allMeshes.push(mesh);
                this.snowParticles.push({
                    mesh,
                    speedY: 1.0 + Math.random() * 1.5,
                    speedX: (Math.random() - 0.5) * 0.4
                });
            }
        }
    }

    // ══════════════════════════════════════════════════════════
    // PUBLIC: clear  –  removes all generated scene objects
    // ══════════════════════════════════════════════════════════
    clear() {
        this.allMeshes.forEach(obj => {
            this.scene.remove(obj);
            // Dispose geometry + material to free GPU memory
            if (obj.geometry) obj.geometry.dispose();
            if (obj.material) {
                if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
                else obj.material.dispose();
            }
        });
        this.allMeshes = [];
        this.platforms = [];
        this.flies = [];
        this.fishes = [];
        this.sharks = [];
        this.eels = [];
        this.gobies = [];
        this.snakes = [];
        this.fireflies = [];
        this.waterMeshes = [];
        this.decorMeshes = [];
        this.portalGate = null;
        this.portalDisk = null;
        this.portalGroup = null;
        this.hunterShark = null;
        this.bossShark = null;
        this.waterSpits = [];
        this.snowParticles = [];
    }

    // ══════════════════════════════════════════════════════════
    // PUBLIC: getSeason
    // ══════════════════════════════════════════════════════════
    getSeason() {
        if (!this.levelConfig) return 'spring';
        if (this.levelConfig.season) return this.levelConfig.season;
        const id = this.levelConfig.id;
        if (id <= 2) return 'spring';
        if (id <= 4) return 'summer';
        if (id <= 7) return 'autumn';
        return 'winter';
    }

    // ══════════════════════════════════════════════════════════
    // PRIVATE: _buildTiles
    // ══════════════════════════════════════════════════════════
    _buildTiles(cfg) {
        const season = this.getSeason();
        let grassColor1 = 0x58D68D;
        let grassColor2 = 0x48C9B0;
        let waterColor = 0x3498DB;

        if (season === 'summer') {
            grassColor1 = 0x7DCEA0;
            grassColor2 = 0x52BE80;
        } else if (season === 'autumn') {
            grassColor1 = 0xD35400; // warm orange
            grassColor2 = 0xE67E22; // brown orange
        } else if (season === 'winter') {
            grassColor1 = 0xF2F4F4; // snowy white
            grassColor2 = 0xEAEDED; // snowy light gray
            waterColor = 0x85C1E9; // icy light blue
        }

        const grassMat = new THREE.MeshLambertMaterial({ color: grassColor1, flatShading: true });
        const grass2Mat = new THREE.MeshLambertMaterial({ color: grassColor2, flatShading: true });
        const waterMat = new THREE.MeshLambertMaterial({
            color: waterColor, flatShading: true,
            transparent: true, opacity: 0.82
        });

        for (let z = cfg.bounds.minZ; z <= cfg.bounds.maxZ; z++) {
            const rowType = cfg.rowTypes[String(z)];
            for (let x = cfg.bounds.minX; x <= cfg.bounds.maxX; x++) {
                const px = x * this.tileSize;
                const pz = z * this.tileSize;

                if (rowType === 'grass' || (rowType === 'home-row' && x !== 0)) {
                    const alt = (Math.abs(x + z) % 2 === 0);
                    const h = 0.38 + Math.random() * 0.06;
                    const geo = new THREE.BoxGeometry(this.tileSize * 0.95, h, this.tileSize * 0.95);
                    const m = new THREE.Mesh(geo, alt ? grassMat : grass2Mat);
                    m.position.set(px, h / 2 - 0.2, pz);
                    m.receiveShadow = m.castShadow = true;
                    this.scene.add(m);
                    this.allMeshes.push(m);

                } else if (rowType === 'water') {
                    const geo = new THREE.BoxGeometry(this.tileSize, 0.22, this.tileSize);
                    const m = new THREE.Mesh(geo, waterMat);
                    m.position.set(px, -0.11, pz);
                    m.receiveShadow = true;
                    this.scene.add(m);
                    this.allMeshes.push(m);
                    this.waterMeshes.push(m);
                }
            }
        }
    }

    // ══════════════════════════════════════════════════════════
    // PRIVATE: _buildHomePortal
    // ══════════════════════════════════════════════════════════
    _buildHomePortal(cfg) {
        const portalGroup = new THREE.Group();
        portalGroup.position.set(0, 0, cfg.bounds.minZ * this.tileSize);
        this.portalGroup = portalGroup;
        if (cfg.isBossLevel) {
            portalGroup.visible = false;
        }

        const woodMat = new THREE.MeshLambertMaterial({ color: 0x873B06, flatShading: true });
        const portalMat = new THREE.MeshBasicMaterial({
            color: 0x34E7E4, transparent: true, opacity: 0.65, side: THREE.DoubleSide
        });
        const leafMat = new THREE.MeshLambertMaterial({ color: 0x27AE60, flatShading: true });

        // Pillars
        ['left', 'right'].forEach((side, i) => {
            const p = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.5, 0.25), woodMat);
            p.position.set(i === 0 ? -0.9 : 0.9, 0.75, 0);
            p.castShadow = p.receiveShadow = true;
            portalGroup.add(p);
        });

        // Top bar
        const top = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.25, 0.25), woodMat);
        top.position.set(0, 1.5, 0);
        top.castShadow = true;
        portalGroup.add(top);

        // Gate ring
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.08, 8, 24), portalMat);
        ring.position.set(0, 0.75, 0);
        portalGroup.add(ring);
        this.portalGate = ring;

        // Inner disk
        const disk = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.02, 16), portalMat);
        disk.rotation.x = Math.PI / 2;
        disk.position.set(0, 0.75, 0);
        portalGroup.add(disk);
        this.portalDisk = disk;

        // Leaf canopy
        const leafGeo = new THREE.SphereGeometry(0.18, 6, 6);
        for (let i = 0; i < 6; i++) {
            const leaf = new THREE.Mesh(leafGeo, leafMat);
            leaf.scale.set(1.5, 0.8, 1);
            leaf.position.set(-0.9 + i * 0.36, 1.65 + Math.sin(i) * 0.05, 0.05);
            leaf.rotation.z = Math.sin(i);
            portalGroup.add(leaf);
        }

        // Pink flowers
        const fMat = new THREE.MeshLambertMaterial({ color: 0xFF85A2 });
        const fGeo = new THREE.SphereGeometry(0.08, 5, 5);
        [[-0.7, 1.4], [0.7, 1.4]].forEach(([x, y]) => {
            const f = new THREE.Mesh(fGeo, fMat);
            f.position.set(x, y, 0.15);
            portalGroup.add(f);
        });

        this.scene.add(portalGroup);
        this._trackGroup(portalGroup);
    }

    // helper: push all children of a Group to allMeshes
    _trackGroup(group) {
        group.traverse(child => {
            if (child.isMesh) this.allMeshes.push(child);
        });
        // also track the group itself so scene.remove works
        this.allMeshes.push(group);
    }

    // ══════════════════════════════════════════════════════════
    // PRIVATE: _spawnPlatforms  (lily pads + logs)
    // ══════════════════════════════════════════════════════════
    _spawnPlatforms(cfg) {
        Object.entries(cfg.laneConfig).forEach(([zStr, lane]) => {
            const gz = parseInt(zStr);
            const isDisap = this.disappearingLaneSet.has(zStr);
            const spacing = (this.bounds.maxX - this.bounds.minX) / (lane.count);
            const startX = this.bounds.minX * this.tileSize;

            for (let i = 0; i < lane.count; i++) {
                const spawnX = startX + i * spacing * this.tileSize + spacing * this.tileSize * 0.5;

                if (lane.type === 'log') {
                    this._spawnLog(spawnX, gz, lane.speed, lane.direction, isDisap);
                } else {
                    this._spawnLilyPad(spawnX, gz, lane.speed, lane.direction, isDisap);
                }
            }
        });
    }

    _spawnLilyPad(startX, gridZ, speed, direction, disappearing) {
        const group = new THREE.Group();
        group.position.set(startX, 0.05, gridZ * this.tileSize);

        const padMat = new THREE.MeshLambertMaterial({ color: 0x1E8449, flatShading: true });
        const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.70, 0.12, 10), padMat);
        pad.castShadow = pad.receiveShadow = true;
        group.add(pad);

        // Decorative lotus on 40% of pads
        if (Math.random() < 0.4) {
            const lotusGrp = new THREE.Group();
            lotusGrp.scale.set(0.5, 0.5, 0.5);
            lotusGrp.position.set(-0.15, 0.1, -0.15);
            const pGeo = new THREE.SphereGeometry(0.12, 6, 6);
            const pMat = new THREE.MeshLambertMaterial({ color: 0xFFD1DC });
            for (let i = 0; i < 6; i++) {
                const a = (i / 6) * Math.PI * 2;
                const p = new THREE.Mesh(pGeo, pMat);
                p.scale.set(1.5, 0.5, 0.8);
                p.position.set(Math.cos(a) * 0.12, 0.02, Math.sin(a) * 0.12);
                p.rotation.y = -a;
                p.rotation.z = 0.3;
                lotusGrp.add(p);
            }
            group.add(lotusGrp);
        }

        this.scene.add(group);
        this._trackGroup(group);

        this.platforms.push({
            mesh: group, gridZ, speed, direction,
            type: 'lily', disappearing,
            visible: true, cycleTimer: Math.random() * this.totalCycleTime
        });
    }

    _spawnLog(startX, gridZ, speed, direction, disappearing) {
        const group = new THREE.Group();
        group.position.set(startX, 0.08, gridZ * this.tileSize);

        const logMat = new THREE.MeshLambertMaterial({ color: 0x8B5E3C, flatShading: true });
        const barkMat = new THREE.MeshLambertMaterial({ color: 0x6B4226, flatShading: true });

        // Main log cylinder (lying on its side)
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.6, 8), logMat);
        body.rotation.z = Math.PI / 2;  // lay horizontally
        body.castShadow = body.receiveShadow = true;
        group.add(body);

        // End caps (darker circles)
        [-0.82, 0.82].forEach(xOff => {
            const cap = new THREE.Mesh(new THREE.CircleGeometry(0.32, 8), barkMat);
            cap.rotation.y = Math.PI / 2;
            cap.position.set(xOff, 0, 0);
            group.add(cap);
        });

        this.scene.add(group);
        this._trackGroup(group);

        this.platforms.push({
            mesh: group, gridZ, speed, direction,
            type: 'log', disappearing,
            visible: true, cycleTimer: Math.random() * this.totalCycleTime
        });
    }

    // ══════════════════════════════════════════════════════════
    // PRIVATE: _spawnFish
    // ══════════════════════════════════════════════════════════
    _spawnFish(cfg) {
        (cfg.fish || []).forEach(fishCfg => {
            const group = new THREE.Group();
            const startX = (Math.random() * (this.bounds.maxX - this.bounds.minX) + this.bounds.minX) * this.tileSize;
            group.position.set(startX, -0.22, fishCfg.gz * this.tileSize);

            // Body cone
            const bodyColor = fishCfg.color || (fishCfg.lethal ? 0xFF6B35 : [0xE67E22, 0x3498DB, 0xF1C40F, 0x9B59B6][Math.floor(Math.random() * 4)]);
            const bodyMat = new THREE.MeshLambertMaterial({
                color: bodyColor,
                flatShading: true
            });
            const body = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.45, 5), bodyMat);
            body.rotation.z = Math.PI / 2;
            body.rotation.x = Math.PI / 4;
            group.add(body);

            // Tail fin
            const tail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.18), bodyMat);
            tail.position.set(fishCfg.direction * -0.25, 0, 0);
            group.add(tail);

            // Lethal fish get small spiky dorsal fin for visual warning
            if (fishCfg.lethal) {
                const spikeMat = new THREE.MeshLambertMaterial({ color: 0xC0392B, flatShading: true });
                const spike = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 4), spikeMat);
                spike.position.set(0, 0.2, 0);
                group.add(spike);
            }

            if (fishCfg.direction === -1) group.rotation.y = Math.PI;

            this.scene.add(group);
            this._trackGroup(group);

            this.fishes.push({
                mesh: group,
                gridZ: fishCfg.gz,
                speed: fishCfg.speed,
                direction: fishCfg.direction,
                lethal: fishCfg.lethal,
                swimCycle: Math.random() * 100
            });
        });
    }

    _spawnEels(cfg) {
        (cfg.eels || []).forEach(eCfg => {
            const group = new THREE.Group();
            const startX = (Math.random() * (this.bounds.maxX - this.bounds.minX) + this.bounds.minX) * this.tileSize;
            group.position.set(startX, -0.2, eCfg.gz * this.tileSize);

            const segments = [];
            const eelMat = new THREE.MeshLambertMaterial({ color: 0x1E4620, flatShading: true }); // olive green
            const bellyMat = new THREE.MeshLambertMaterial({ color: 0xF1C40F, flatShading: true }); // yellow
            const eyeMat = new THREE.MeshBasicMaterial({ color: 0x00FFFF });

            const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), eelMat);
            head.position.set(0, 0, 0);
            group.add(head);
            segments.push(head);

            [-0.06, 0.06].forEach(zOffset => {
                const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 4, 4), eyeMat);
                eye.position.set(0.08, 0.04, zOffset);
                head.add(eye);
            });

            const numSegments = 5;
            for (let i = 1; i <= numSegments; i++) {
                const radius = 0.14 - (i * 0.015);
                const seg = new THREE.Mesh(new THREE.SphereGeometry(radius, 6, 6), eelMat);
                seg.position.set(-i * 0.22, 0, 0);
                group.add(seg);
                segments.push(seg);
            }

            if (eCfg.direction === -1) group.rotation.y = Math.PI;

            this.scene.add(group);
            this._trackGroup(group);

            this.eels.push({
                mesh: group,
                segments: segments,
                gridZ: eCfg.gz,
                speed: eCfg.speed,
                direction: eCfg.direction,
                lethal: eCfg.lethal !== undefined ? eCfg.lethal : true,
                wriggleCycle: Math.random() * 100
            });
        });
    }

    _spawnGobies(cfg) {
        (cfg.gobies || []).forEach(gCfg => {
            const group = new THREE.Group();
            const startX = (Math.random() * (this.bounds.maxX - this.bounds.minX) + this.bounds.minX) * this.tileSize;
            group.position.set(startX, -0.22, gCfg.gz * this.tileSize);

            const bodyMat = new THREE.MeshLambertMaterial({ color: 0xA0522D, flatShading: true }); // Sienna brown
            const bellyMat = new THREE.MeshLambertMaterial({ color: 0xF5DEB3, flatShading: true }); // cream belly
            const finMat = new THREE.MeshLambertMaterial({ color: 0x8B4513, flatShading: true }); // brown
            const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
            const gillMat = new THREE.MeshLambertMaterial({ color: 0xCD5C5C, flatShading: true }); // coral red gills

            // Upgraded body (larger, sculpted)
            const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), bodyMat);
            body.scale.set(1.5, 0.8, 1.2);
            group.add(body);

            // Bulging eyes
            [-0.15, 0.15].forEach(z => {
                const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), new THREE.MeshBasicMaterial({ color: 0xFFFFFF }));
                eye.position.set(0.14, 0.10, z);
                body.add(eye);
                const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), eyeMat);
                pupil.position.set(0.19, 0.11, z * 1.1);
                body.add(pupil);
            });

            // Sculpted Mouth (Underbite lip)
            const upperJaw = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.08, 0.22), bodyMat);
            upperJaw.position.set(0.22, -0.04, 0);
            body.add(upperJaw);

            const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.20), bellyMat);
            lowerJaw.position.set(0.24, -0.10, 0);
            body.add(lowerJaw);

            // Gills
            [-0.24, 0.24].forEach(z => {
                const gill = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 0.03), gillMat);
                gill.position.set(0.05, 0.0, z);
                gill.rotation.y = z < 0 ? 0.3 : -0.3;
                body.add(gill);
            });

            // Dorsal Fin
            const dorsalFin = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.35, 4), finMat);
            dorsalFin.position.set(-0.15, 0.25, 0);
            dorsalFin.rotation.z = -0.4;
            group.add(dorsalFin);

            // Tail
            const tail = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.55, 4), bodyMat);
            tail.rotation.z = Math.PI / 2;
            tail.position.set(-0.45, 0, 0);
            group.add(tail);

            // Tail Fin lobes
            const tailFinUpper = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.25, 0.14), finMat);
            tailFinUpper.position.set(-0.70, 0.10, 0);
            tailFinUpper.rotation.z = -0.3;
            group.add(tailFinUpper);

            const tailFinLower = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.25, 0.14), finMat);
            tailFinLower.position.set(-0.70, -0.10, 0);
            tailFinLower.rotation.z = 0.3;
            group.add(tailFinLower);

            // Large side fins
            [-0.30, 0.30].forEach(z => {
                const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 0.22), finMat);
                fin.position.set(-0.1, -0.06, z);
                fin.rotation.y = z < 0 ? 0.6 : -0.6;
                fin.rotation.z = 0.1;
                group.add(fin);
            });

            if (gCfg.direction === -1) group.rotation.y = Math.PI;

            this.scene.add(group);
            this._trackGroup(group);

            this.gobies.push({
                mesh: group,
                gridZ: gCfg.gz,
                speed: gCfg.speed,
                direction: gCfg.direction,
                lethal: gCfg.lethal !== undefined ? gCfg.lethal : false,
                swimCycle: Math.random() * 100
            });
        });
    }

    _spawnSnakes(cfg) {
        (cfg.snakes || []).forEach(sCfg => {
            const group = new THREE.Group();
            const startX = (Math.random() * (this.bounds.maxX - this.bounds.minX) + this.bounds.minX) * this.tileSize;
            group.position.set(startX, 0.12, sCfg.gz * this.tileSize);

            const greenMat = new THREE.MeshLambertMaterial({ color: 0x27AE60, flatShading: true }); // snake green
            const yellowMat = new THREE.MeshLambertMaterial({ color: 0xF1C40F, flatShading: true }); // yellow stripes
            const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
            const tongueMat = new THREE.MeshBasicMaterial({ color: 0xE74C3C });

            const segments = [];
            const segmentCount = 6;
            for (let i = 0; i < segmentCount; i++) {
                const radius = i === 0 ? 0.13 : 0.10 - i * 0.01;
                const mat = i % 2 === 0 ? greenMat : yellowMat;
                const seg = new THREE.Mesh(new THREE.SphereGeometry(radius, 8, 8), mat);
                seg.position.set(-i * 0.16, 0, 0);
                group.add(seg);
                segments.push(seg);
            }

            // Head tongue + eyes
            const head = segments[0];
            [-0.05, 0.05].forEach(z => {
                const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 4, 4), eyeMat);
                eye.position.set(0.07, 0.05, z);
                head.add(eye);
            });
            const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 0.03), tongueMat);
            tongue.position.set(0.12, -0.04, 0);
            head.add(tongue);

            if (sCfg.direction === -1) group.rotation.y = Math.PI;

            this.scene.add(group);
            this._trackGroup(group);

            this.snakes.push({
                mesh: group,
                segments: segments,
                gridZ: sCfg.gz,
                speed: sCfg.speed,
                direction: sCfg.direction,
                lethal: sCfg.lethal !== undefined ? sCfg.lethal : true,
                slitherCycle: Math.random() * 100
            });
        });
    }

    // ══════════════════════════════════════════════════════════
    // PRIVATE: _spawnSharks  –  Jumping 3D Sharks
    // ══════════════════════════════════════════════════════════
    _spawnSharks(cfg) {
        (cfg.sharks || []).forEach(sCfg => {
            const group = new THREE.Group();
            const posX = sCfg.gx * this.tileSize;
            const posZ = sCfg.gz * this.tileSize;
            group.position.set(posX, -1.5, posZ);

            // Dark Navy/Slate Shark Skin
            const bodyMat = new THREE.MeshLambertMaterial({ color: 0x1E293B, flatShading: true });
            const bellyMat = new THREE.MeshLambertMaterial({ color: 0xF1F5F9, flatShading: true });
            const eyeMat = new THREE.MeshBasicMaterial({ color: 0xEF4444 });

            // Main Snout/Body Cone (pointing upward in Y by default, rotated sideways)
            const body = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.3, 8), bodyMat);
            body.rotation.z = -Math.PI / 2;
            group.add(body);

            // White Belly Plate
            const belly = new THREE.Mesh(new THREE.ConeGeometry(0.30, 1.1, 8), bellyMat);
            belly.rotation.z = -Math.PI / 2;
            belly.position.set(0, -0.06, 0);
            group.add(belly);

            // Sharp Dorsal Fin (Top)
            const fin = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.55, 4), bodyMat);
            fin.position.set(-0.1, 0.40, 0);
            fin.rotation.z = -0.2;
            group.add(fin);

            // Pectoral Side Fins
            [-0.22, 0.22].forEach(z => {
                const sideFin = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.45, 4), bodyMat);
                sideFin.position.set(0.1, -0.05, z);
                sideFin.rotation.x = z < 0 ? -0.8 : 0.8;
                group.add(sideFin);
            });

            // Tail Fin
            const tail = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.60, 4), bodyMat);
            tail.position.set(-0.70, 0, 0);
            tail.rotation.z = Math.PI / 2;
            group.add(tail);

            // Red Threatening Eyes
            [-0.12, 0.12].forEach(z => {
                const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), eyeMat);
                eye.position.set(0.48, 0.08, z);
                group.add(eye);
            });

            this.scene.add(group);
            this._trackGroup(group);

            this.sharks.push({
                mesh: group,
                gridX: sCfg.gx,
                gridZ: sCfg.gz,
                interval: sCfg.interval || 3.0,
                timer: Math.random() * (sCfg.interval || 3.0),
                isJumping: false,
                jumpProgress: 0,
                jumpDuration: 1.1,
                maxJumpHeight: 2.3
            });
        });
    }

    removeOneShark() {
        if (!this.sharks || this.sharks.length === 0) return null;
        const shark = this.sharks.shift();
        if (shark && shark.mesh) {
            const pos = shark.mesh.position.clone();
            this.scene.remove(shark.mesh);
            shark.mesh.traverse(child => {
                if (child.isMesh) {
                    if (child.geometry) child.geometry.dispose();
                    if (child.material) {
                        if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
                        else child.material.dispose();
                    }
                }
            });
            return pos;
        }
        return null;
    }

    // ══════════════════════════════════════════════════════════
    // PRIVATE: _spawnFlies
    // ══════════════════════════════════════════════════════════
    _spawnFlies(cfg) {
        (cfg.flies || []).forEach(f => {
            const group = new THREE.Group();
            group.position.set(f.gx * this.tileSize, 0.6, f.gz * this.tileSize);

            // Body
            const bodyMat = new THREE.MeshLambertMaterial({ color: 0x2C3E50, flatShading: true });
            const body = new THREE.Mesh(new THREE.SphereGeometry(0.10, 8, 8), bodyMat);
            body.castShadow = true;
            group.add(body);

            // Wings
            const wingMat = new THREE.MeshBasicMaterial({ color: 0xECF0F1, transparent: true, opacity: 0.72 });
            const wingGeo = new THREE.SphereGeometry(0.08, 8, 6);
            [[-0.10, -0.3], [0.10, 0.3]].forEach(([xOff, zRot]) => {
                const w = new THREE.Mesh(wingGeo, wingMat);
                w.scale.set(1.5, 0.2, 0.8);
                w.position.set(xOff, 0.08, 0);
                w.rotation.z = zRot;
                group.add(w);
            });

            // Glow aura
            const glow = new THREE.Mesh(
                new THREE.SphereGeometry(0.15, 6, 6),
                new THREE.MeshBasicMaterial({ color: 0xF4D03F, transparent: true, opacity: 0.2 })
            );
            group.add(glow);

            this.scene.add(group);
            this._trackGroup(group);

            this.flies.push({
                mesh: group, gridX: f.gx, gridZ: f.gz,
                collected: false, initialY: 0.6,
                bobSeed: Math.random() * 10
            });
        });
    }

    // ══════════════════════════════════════════════════════════
    // PRIVATE: _spawnFireflies  (Level 8+ / night levels)
    // ══════════════════════════════════════════════════════════
    _spawnFireflies(cfg) {
        (cfg.fireflies || []).forEach(ff => {
            const group = new THREE.Group();
            group.position.set(ff.gx * this.tileSize, 0.8, ff.gz * this.tileSize);

            // Glowing sphere
            const geoFF = new THREE.SphereGeometry(0.08, 6, 6);
            const matFF = new THREE.MeshBasicMaterial({ color: 0xAAFF44 });
            const mesh = new THREE.Mesh(geoFF, matFF);
            group.add(mesh);

            // Halo
            const halo = new THREE.Mesh(
                new THREE.SphereGeometry(0.18, 6, 6),
                new THREE.MeshBasicMaterial({ color: 0xAAFF44, transparent: true, opacity: 0.15 })
            );
            group.add(halo);

            // Point light so it illuminates surroundings
            const light = new THREE.PointLight(0xAAFF44, 0.6, 3);
            group.add(light);

            this.scene.add(group);
            this._trackGroup(group);

            this.fireflies.push({
                mesh: group, light,
                seed: Math.random() * 100,
                baseX: ff.gx * this.tileSize,
                baseZ: ff.gz * this.tileSize
            });
        });
    }

    // ══════════════════════════════════════════════════════════
    // PRIVATE: _spawnDecorations  (trees, rocks, flowers, etc.)
    // ══════════════════════════════════════════════════════════
    _spawnDecorations(cfg) {
        const d = cfg.decorations || {};

        // Iterate grass rows and scatter decorations
        Object.entries(cfg.rowTypes).forEach(([zStr, type]) => {
            if (type !== 'grass') return;
            const gz = parseInt(zStr);

            for (let gx = cfg.bounds.minX; gx <= cfg.bounds.maxX; gx++) {
                const px = gx * this.tileSize;
                const pz = gz * this.tileSize;

                if (Math.random() < (d.flowers || 0)) this._makeFlower(px, pz);
                if (Math.random() < (d.rocks || 0)) this._makeRock(px, pz);
                if (Math.random() < (d.reeds || 0)) this._makeReed(px, pz);
            }
        });

        // Trees – 1 per tree count, on grass rows at edges
        const grassRows = Object.entries(cfg.rowTypes)
            .filter(([, t]) => t === 'grass')
            .map(([z]) => parseInt(z));

        for (let t = 0; t < (d.trees || 0); t++) {
            if (grassRows.length === 0) break;
            const gz = grassRows[t % grassRows.length];
            const gx = t % 2 === 0 ? cfg.bounds.minX : cfg.bounds.maxX;
            this._makeTree(gx * this.tileSize, gz * this.tileSize);
        }

        // Butterflies – floating on grass rows
        for (let b = 0; b < (d.butterflies || 0); b++) {
            if (grassRows.length === 0) break;
            const gz = grassRows[Math.floor(Math.random() * grassRows.length)];
            const gx = Math.floor(Math.random() * (cfg.bounds.maxX - cfg.bounds.minX)) + cfg.bounds.minX;
            this._makeButterfly(gx * this.tileSize, gz * this.tileSize);
        }

        // Clouds – high up, drift slowly
        for (let c = 0; c < (d.clouds || 0); c++) {
            this._makeCloud(cfg, c);
        }
    }

    _makeFlower(x, z) {
        const season = this.getSeason();
        if (season === 'winter') {
            const g = new THREE.Group();
            const iceMat = new THREE.MeshLambertMaterial({ color: 0xAED6F1, transparent: true, opacity: 0.8 });
            const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.12), iceMat);
            crystal.position.y = 0.08;
            g.add(crystal);
            g.position.set(x + (Math.random() * 0.8 - 0.4), 0.08, z + (Math.random() * 0.8 - 0.4));
            this.scene.add(g);
            this._trackGroup(g);
            return;
        }

        const g = new THREE.Group();
        // stem
        const stem = new THREE.Mesh(
            new THREE.CylinderGeometry(0.02, 0.02, 0.22, 5),
            new THREE.MeshLambertMaterial({ color: 0x27AE60 })
        );
        stem.position.y = 0.11;
        g.add(stem);
        // core
        const core = new THREE.Mesh(
            new THREE.SphereGeometry(0.055, 5, 5),
            new THREE.MeshLambertMaterial({ color: 0xF4D03F })
        );
        core.position.y = 0.22;
        g.add(core);
        // petals
        let petalColor = 0xFF85A2; // Spring pink
        if (season === 'summer') petalColor = 0xF1C40F; // Summer yellow
        else if (season === 'autumn') petalColor = 0xE67E22; // Autumn orange/brown

        const pMat = new THREE.MeshLambertMaterial({ color: petalColor });
        const pGeo = new THREE.SphereGeometry(0.055, 5, 5);
        for (let i = 0; i < 5; i++) {
            const a = (i / 5) * Math.PI * 2;
            const p = new THREE.Mesh(pGeo, pMat);
            p.scale.set(1.4, 0.4, 0.8);
            p.position.set(Math.cos(a) * 0.09, 0.22, Math.sin(a) * 0.09);
            p.rotation.y = -a;
            g.add(p);
        }
        g.position.set(
            x + (Math.random() * 0.8 - 0.4),
            0.08,
            z + (Math.random() * 0.8 - 0.4)
        );
        g.rotation.y = Math.random() * Math.PI;
        const s = 0.6 + Math.random() * 0.4;
        g.scale.set(s, s, s);
        this.scene.add(g);
        this._trackGroup(g);
    }

    _makeRock(x, z) {
        const mat = new THREE.MeshLambertMaterial({ color: 0x7F8C8D, flatShading: true });
        const geo = new THREE.SphereGeometry(0.2 + Math.random() * 0.15, 5, 4);
        const m = new THREE.Mesh(geo, mat);
        m.scale.set(1, 0.55 + Math.random() * 0.3, 1);
        m.position.set(
            x + (Math.random() * 0.9 - 0.45),
            0.0,
            z + (Math.random() * 0.9 - 0.45)
        );
        m.rotation.y = Math.random() * Math.PI;
        m.castShadow = m.receiveShadow = true;
        this.scene.add(m);
        this.allMeshes.push(m);
    }

    _makeReed(x, z) {
        const g = new THREE.Group();
        const mat = new THREE.MeshLambertMaterial({ color: 0x6B8E23, flatShading: true });
        const cnt = 2 + Math.floor(Math.random() * 2);
        for (let i = 0; i < cnt; i++) {
            const h = 0.4 + Math.random() * 0.3;
            const m = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, h, 5), mat);
            m.position.set((Math.random() - 0.5) * 0.3, h / 2, (Math.random() - 0.5) * 0.3);
            g.add(m);
            // tip
            const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.02, 0.1, 5),
                new THREE.MeshLambertMaterial({ color: 0x8B4513 }));
            tip.position.set(0, h + 0.05, 0);
            m.add(tip);
        }
        g.position.set(x + (Math.random() - 0.5), 0.05, z + (Math.random() - 0.5));
        this.scene.add(g);
        this._trackGroup(g);
    }

    _makeTree(x, z) {
        const season = this.getSeason();
        const g = new THREE.Group();
        const trunkMat = new THREE.MeshLambertMaterial({ color: 0x795548, flatShading: true });
        
        let leafColor = 0x2E7D32; // Spring green
        if (season === 'summer') leafColor = 0x1E8449; // Summer dark green
        else if (season === 'autumn') leafColor = 0xBA4A00; // Autumn red-orange
        else if (season === 'winter') leafColor = 0xD5D8DC; // Winter snowy white/gray

        const leafMat = new THREE.MeshLambertMaterial({ color: leafColor, flatShading: true });
        // trunk
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.8, 6), trunkMat);
        trunk.position.y = 0.4;
        trunk.castShadow = trunk.receiveShadow = true;
        g.add(trunk);
        // three cone layers
        [1.1, 1.5, 1.8].forEach((y, i) => {
            const r = 0.55 - i * 0.1;
            const h = 0.7 - i * 0.1;
            const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), leafMat);
            c.position.y = y;
            c.castShadow = true;
            g.add(c);
        });
        g.position.set(x + (Math.random() - 0.5) * 0.4, 0, z + (Math.random() - 0.5) * 0.4);
        const s = 0.85 + Math.random() * 0.3;
        g.scale.set(s, s, s);
        this.scene.add(g);
        this._trackGroup(g);
        this.decorMeshes.push(g);
    }

    _makeButterfly(x, z) {
        const g = new THREE.Group();
        const colors = [0xFF85A2, 0xFFD700, 0x87CEEB, 0xDA70D6];
        const col = colors[Math.floor(Math.random() * colors.length)];
        const wMat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.8 });
        const wGeo = new THREE.SphereGeometry(0.1, 6, 6);
        [[-0.1, 0], [0.1, 0]].forEach(([xOff]) => {
            const w = new THREE.Mesh(wGeo, wMat);
            w.scale.set(1.8, 0.2, 1);
            w.position.x = xOff;
            g.add(w);
        });
        g.position.set(x + (Math.random() - 0.5), 0.7 + Math.random() * 0.4, z + (Math.random() - 0.5));
        g.userData.butterflyBase = { x: g.position.x, y: g.position.y, z: g.position.z };
        g.userData.seed = Math.random() * 100;
        this.scene.add(g);
        this._trackGroup(g);
        this.decorMeshes.push(g);
    }

    _makeCloud(cfg, index) {
        const g = new THREE.Group();
        const mat = new THREE.MeshBasicMaterial({ color: 0xECF0F1, transparent: true, opacity: 0.85 });
        const cnt = 3 + Math.floor(Math.random() * 3);
        for (let i = 0; i < cnt; i++) {
            const r = 0.5 + Math.random() * 0.4;
            const p = new THREE.Mesh(new THREE.SphereGeometry(r, 7, 5), mat);
            p.position.set((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 0.3, 0);
            g.add(p);
        }
        const spread = (cfg.bounds.maxX - cfg.bounds.minX) * this.tileSize;
        g.position.set(
            (Math.random() - 0.5) * spread,
            8 + Math.random() * 3,
            (cfg.bounds.minZ + Math.random() * (cfg.bounds.maxZ - cfg.bounds.minZ)) * this.tileSize
        );
        g.userData.cloudSpeed = 0.3 + Math.random() * 0.5;
        g.userData.cloudDir = Math.random() < 0.5 ? 1 : -1;
        this.scene.add(g);
        this._trackGroup(g);
        this.decorMeshes.push(g);
    }

    // ══════════════════════════════════════════════════════════
    // PUBLIC: resetFlies  –  re-show collected flies
    // ══════════════════════════════════════════════════════════
    resetFlies() {
        this.flies.forEach(f => {
            f.collected = false;
            f.mesh.visible = true;
        });
    }

    // ══════════════════════════════════════════════════════════
    // PUBLIC: checkFlyCollision
    // ══════════════════════════════════════════════════════════
    checkFlyCollision(frogGridX, frogGridZ) {
        for (const fly of this.flies) {
            if (!fly.collected && fly.gridX === frogGridX && fly.gridZ === frogGridZ) {
                fly.collected = true;
                fly.mesh.visible = false;
                return fly;
            }
        }
        return null;
    }

    // ══════════════════════════════════════════════════════════
    // PUBLIC: checkTileType
    // ══════════════════════════════════════════════════════════
    checkTileType(gridX, gridZ) {
        if (!this.bounds) return 'out-of-bounds';
        if (gridX < this.bounds.minX || gridX > this.bounds.maxX ||
            gridZ < this.bounds.minZ || gridZ > this.bounds.maxZ) {
            return 'out-of-bounds';
        }
        if (gridZ === this.bounds.minZ && gridX === 0) return 'home';
        return this.levelConfig.rowTypes[String(gridZ)] || 'out-of-bounds';
    }

    // ══════════════════════════════════════════════════════════
    // PUBLIC: getPlatformUnderFrog
    // Returns the platform object if frog is on one, or null.
    // Also returns null if the platform is currently invisible (disappearing phase).
    // ══════════════════════════════════════════════════════════
    getPlatformUnderFrog(frogPos, frogGridZ) {
        const rowPads = this.platforms.filter(p => p.gridZ === frogGridZ);
        for (const pad of rowPads) {
            // Skip invisible disappearing pads – frog falls through them
            if (pad.disappearing && !pad.visible) continue;
            const dx = Math.abs(frogPos.x - pad.mesh.position.x);
            const radius = pad.type === 'log' ? 0.85 : 0.72;
            if (dx < radius) return pad;
        }
        return null;
    }

    // ══════════════════════════════════════════════════════════
    // PUBLIC: getLethalFishNearFrog
    // Returns a lethal fish mesh if within danger radius, else null
    // ══════════════════════════════════════════════════════════
    getLethalFishNearFrog(frogPos) {
        for (const fish of this.fishes) {
            if (!fish.lethal) continue;
            const dx = Math.abs(frogPos.x - fish.mesh.position.x);
            const dz = Math.abs(frogPos.z - fish.mesh.position.z);
            if (dx < 0.55 && dz < 0.55) return fish;
        }
        return null;
    }

    getLethalEelNearFrog(frogPos) {
        for (const eel of this.eels) {
            if (!eel.lethal) continue;
            const dx = Math.abs(frogPos.x - eel.mesh.position.x);
            const dz = Math.abs(frogPos.z - eel.mesh.position.z);
            if (dx < 0.65 && dz < 0.55) return eel;
        }
        return null;
    }

    getLethalGobyNearFrog(frogPos) {
        for (const goby of this.gobies) {
            if (!goby.lethal) continue;
            const dx = Math.abs(frogPos.x - goby.mesh.position.x);
            const dz = Math.abs(frogPos.z - goby.mesh.position.z);
            if (dx < 0.55 && dz < 0.55) return goby;
        }
        return null;
    }

    getLethalSnakeNearFrog(frogPos) {
        for (const snake of this.snakes) {
            if (!snake.lethal) continue;
            const dx = Math.abs(frogPos.x - snake.mesh.position.x);
            const dz = Math.abs(frogPos.z - snake.mesh.position.z);
            if (dx < 0.60 && dz < 0.55) return snake;
        }
        return null;
    }

    // ══════════════════════════════════════════════════════════
    // PUBLIC: update  –  called every frame
    // ══════════════════════════════════════════════════════════
    update(deltaTime) {
        const boundX = (this.bounds
            ? (this.bounds.maxX + 2) * this.tileSize
            : 12);

        // ─ Disappearing pads cycle timer ──────────────────────
        this.disappearCycleTime += deltaTime;

        // ─ Platforms ──────────────────────────────────────────
        this.platforms.forEach(pad => {
            // Drift movement
            pad.mesh.position.x += pad.speed * pad.direction * deltaTime;

            // Wrap around
            if (pad.direction > 0 && pad.mesh.position.x > boundX) pad.mesh.position.x = -boundX;
            if (pad.direction < 0 && pad.mesh.position.x < -boundX) pad.mesh.position.x = boundX;

            // Subtle bobbing rotation
            const t = Date.now() * 0.002;
            pad.mesh.rotation.z = Math.sin(t + pad.mesh.position.x) * 0.02;
            pad.mesh.rotation.x = Math.cos(t + pad.mesh.position.x) * 0.015;

            // Disappearing pads – individual cycle timer
            if (pad.disappearing) {
                pad.cycleTimer += deltaTime;
                if (pad.cycleTimer > this.totalCycleTime) pad.cycleTimer -= this.totalCycleTime;

                const wasVisible = pad.visible;
                pad.visible = pad.cycleTimer < this.VISIBLE_DURATION;
                pad.mesh.visible = pad.visible;

                // Fade the opacity smoothly
                const ratio = pad.visible
                    ? Math.min(1, pad.cycleTimer / 0.4)
                    : Math.max(0, 1 - (pad.cycleTimer - this.VISIBLE_DURATION) / 0.4);

                pad.mesh.traverse(child => {
                    if (child.isMesh && child.material) {
                        child.material.transparent = true;
                        child.material.opacity = ratio * 0.95;
                    }
                });
            }
        });

        // ─ Fish ───────────────────────────────────────────────
        this.fishes.forEach(fish => {
            fish.mesh.position.x += fish.speed * fish.direction * deltaTime;
            if (fish.direction > 0 && fish.mesh.position.x > boundX) fish.mesh.position.x = -boundX;
            if (fish.direction < 0 && fish.mesh.position.x < -boundX) fish.mesh.position.x = boundX;

            fish.swimCycle += deltaTime * 6;
            fish.mesh.position.y = -0.22 + Math.sin(fish.swimCycle) * 0.04;
            const tail = fish.mesh.children[1];
            if (tail) tail.rotation.y = Math.sin(fish.swimCycle * 2) * 0.35;
        });

        // ─ Eels ───────────────────────────────────────────────
        this.eels.forEach(eel => {
            eel.mesh.position.x += eel.speed * eel.direction * deltaTime;
            if (eel.direction > 0 && eel.mesh.position.x > boundX) eel.mesh.position.x = -boundX;
            if (eel.direction < 0 && eel.mesh.position.x < -boundX) eel.mesh.position.x = boundX;

            eel.wriggleCycle += deltaTime * 8;
            for (let i = 0; i < eel.segments.length; i++) {
                const seg = eel.segments[i];
                seg.position.z = Math.sin(eel.wriggleCycle - i * 0.8) * 0.12;
            }
        });

        // ─ Gobies ──────────────────────────────────────────────
        this.gobies.forEach(goby => {
            goby.mesh.position.x += goby.speed * goby.direction * deltaTime;
            if (goby.direction > 0 && goby.mesh.position.x > boundX) goby.mesh.position.x = -boundX;
            if (goby.direction < 0 && goby.mesh.position.x < -boundX) goby.mesh.position.x = boundX;

            goby.swimCycle += deltaTime * 12;
            goby.mesh.position.y = -0.22 + Math.abs(Math.sin(goby.swimCycle)) * 0.05;
            const leftFin = goby.mesh.children[5];
            const rightFin = goby.mesh.children[6];
            if (leftFin) leftFin.rotation.z = Math.sin(goby.swimCycle) * 0.4;
            if (rightFin) rightFin.rotation.z = -Math.sin(goby.swimCycle) * 0.4;
            const tail = goby.mesh.children[2];
            if (tail) tail.rotation.y = Math.sin(goby.swimCycle) * 0.25;
            const tfU = goby.mesh.children[3];
            const tfL = goby.mesh.children[4];
            if (tfU) tfU.rotation.y = Math.sin(goby.swimCycle) * 0.35;
            if (tfL) tfL.rotation.y = Math.sin(goby.swimCycle) * 0.35;
        });

        // ─ Snakes ─────────────────────────────────────────────
        this.snakes.forEach(snake => {
            snake.mesh.position.x += snake.speed * snake.direction * deltaTime;
            if (snake.direction > 0 && snake.mesh.position.x > boundX) snake.mesh.position.x = -boundX;
            if (snake.direction < 0 && snake.mesh.position.x < -boundX) snake.mesh.position.x = boundX;

            snake.slitherCycle += deltaTime * 8;
            for (let i = 1; i < snake.segments.length; i++) {
                const seg = snake.segments[i];
                seg.position.z = Math.sin(snake.slitherCycle - i * 0.8) * 0.15;
            }
        });

        // ─ Snow particles ──────────────────────────────────────
        if (this.snowParticles && this.snowParticles.length > 0) {
            const spreadX = (this.bounds ? (this.bounds.maxX - this.bounds.minX + 4) * this.tileSize : 16);
            const minZ = this.bounds ? this.bounds.minZ * this.tileSize : -10;
            const maxZ = this.bounds ? this.bounds.maxZ * this.tileSize : 10;
            const spreadZ = (maxZ - minZ + 4);

            this.snowParticles.forEach(p => {
                p.mesh.position.y -= p.speedY * deltaTime;
                p.mesh.position.x += p.speedX * deltaTime;

                if (p.mesh.position.y < -0.2) {
                    p.mesh.position.y = 8 + Math.random() * 3;
                    p.mesh.position.x = (Math.random() - 0.5) * spreadX;
                    p.mesh.position.z = minZ + Math.random() * spreadZ;
                }
            });
        }

        // ─ Jumping Sharks ──────────────────────────────────────
        this.sharks.forEach(shark => {
            shark.timer += deltaTime;
            if (!shark.isJumping) {
                shark.mesh.position.y = -1.5;
                if (shark.timer >= shark.interval) {
                    shark.timer = 0;
                    shark.isJumping = true;
                    shark.jumpProgress = 0;
                }
            } else {
                shark.jumpProgress += deltaTime / shark.jumpDuration;
                if (shark.jumpProgress >= 1.0) {
                    shark.isJumping = false;
                    shark.mesh.position.y = -1.5;
                } else {
                    const t = shark.jumpProgress;
                    // Y parabolic jump arc: leaps up out of water and dives back
                    shark.mesh.position.y = -0.3 + shark.maxJumpHeight * Math.sin(t * Math.PI);

                    // Pitch rotation: points upward when rising, dives downward when falling
                    shark.mesh.rotation.z = (0.5 - t) * 2.0;
                }
            }
        });

        // ─ Fly bobbing ────────────────────────────────────────
        this.flies.forEach(fly => {
            if (!fly.collected) {
                fly.mesh.position.y = fly.initialY + Math.sin(Date.now() * 0.003 + fly.bobSeed) * 0.12;
                fly.mesh.rotation.y += deltaTime * 2;
            }
        });

        // ─ Water wave ─────────────────────────────────────────
        const wt = Date.now() * 0.001;
        this.waterMeshes.forEach((m, i) => {
            m.position.y = -0.11 + Math.sin(wt + i * 0.3) * 0.012;
        });

        // ─ Portal spin ────────────────────────────────────────
        if (this.portalGate) this.portalGate.rotation.z += deltaTime * 0.9;
        if (this.portalDisk) {
            const p = 1 + Math.sin(wt * 3) * 0.05;
            this.portalDisk.scale.set(p, 1, p);
        }

        // ─ Fireflies drift ────────────────────────────────────
        this.fireflies.forEach(ff => {
            ff.seed += deltaTime;
            ff.mesh.position.x = ff.baseX + Math.sin(ff.seed * 0.8) * 0.5;
            ff.mesh.position.y = 0.8 + Math.sin(ff.seed * 1.3) * 0.3;
            ff.mesh.position.z = ff.baseZ + Math.cos(ff.seed * 0.6) * 0.5;
            // Blink intensity
            ff.light.intensity = 0.35 + Math.sin(ff.seed * 4) * 0.3;
        });

        // ─ Butterflies ────────────────────────────────────────
        this.decorMeshes.forEach(m => {
            if (m.userData && m.userData.seed !== undefined && m.userData.butterflyBase) {
                m.userData.seed += deltaTime;
                const base = m.userData.butterflyBase;
                m.position.x = base.x + Math.sin(m.userData.seed * 1.2) * 0.4;
                m.position.y = base.y + Math.sin(m.userData.seed * 2.0) * 0.15;
                m.rotation.y += deltaTime * 2.5;
                // Wing flap (scale X of children)
                m.children.forEach((w, wi) => {
                    w.scale.x = 1.8 + Math.sin(m.userData.seed * 8 + wi) * 0.8;
                });
            }
            // Drifting clouds
            if (m.userData && m.userData.cloudSpeed) {
                m.position.x += m.userData.cloudSpeed * m.userData.cloudDir * deltaTime;
            }
        });

        // ─ Hunter Shark ────────────────────────────────────────
        if (this.hunterShark) {
            const hs = this.hunterShark;
            hs.progress += deltaTime / hs.duration;
            if (hs.progress >= 1.0) {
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
                this.hunterShark = null;
            } else {
                const t = hs.progress;
                hs.mesh.position.z = THREE.MathUtils.lerp(hs.startZ, hs.targetZ, t);
                hs.mesh.position.x = THREE.MathUtils.lerp(hs.startX, hs.targetX, t);
                hs.mesh.position.y = -2.5 + hs.maxHeight * Math.sin(t * Math.PI);

                // Pitch rotation to face forward and rotate downward as it dives
                // Moving along -Z axis: at t=0 points up, at t=0.5 horizontal, at t=1 points down
                hs.mesh.rotation.x = Math.PI / 2 + (0.5 - t) * 1.5;
            }
        }

        // ─ Boss Shark updates ──────────────────────────────────
        if (this.bossShark) {
            const bs = this.bossShark;
            bs.bobTimer += deltaTime;
            bs.mesh.position.y = 1.8 + Math.sin(bs.bobTimer * 2.0) * 0.25;
            bs.mesh.rotation.x = Math.sin(bs.bobTimer * 2.0) * 0.08;
            bs.mesh.rotation.y = Math.PI + Math.sin(bs.bobTimer * 4.0) * 0.05;
        }

        // ─ Water Spits updates ─────────────────────────────────
        for (let i = this.waterSpits.length - 1; i >= 0; i--) {
            const spit = this.waterSpits[i];
            spit.progress += deltaTime / spit.duration;

            if (spit.progress >= 1.0) {
                if (typeof this.onSpitLand === 'function') {
                    this.onSpitLand(spit.targetGridX, spit.targetGridZ, spit.targetX, spit.targetZ);
                }
                this.scene.remove(spit.projectileMesh);
                this.scene.remove(spit.warningMesh);
                if (spit.projectileMesh.geometry) spit.projectileMesh.geometry.dispose();
                if (spit.projectileMesh.material) spit.projectileMesh.material.dispose();
                if (spit.warningMesh.geometry) spit.warningMesh.geometry.dispose();
                if (spit.warningMesh.material) spit.warningMesh.material.dispose();
                this.waterSpits.splice(i, 1);
            } else {
                const t = spit.progress;
                const px = THREE.MathUtils.lerp(spit.startX, spit.targetX, t);
                const pz = THREE.MathUtils.lerp(spit.startZ, spit.targetZ, t);
                const heightOffset = 4.0 * Math.sin(t * Math.PI);
                const py = THREE.MathUtils.lerp(spit.startY, spit.targetY, t) + heightOffset;
                spit.projectileMesh.position.set(px, py, pz);

                const scale = THREE.MathUtils.lerp(0.01, 1.2, t);
                spit.warningMesh.scale.set(scale, scale, scale);
                spit.warningMesh.material.opacity = 0.4 + t * 0.6;
            }
        }

        // ─ Portal activation scale animation ───────────────────
        if (this.portalGroup && this.portalGroup.userData && this.portalGroup.userData.activating) {
            const ud = this.portalGroup.userData;
            ud.scaleProgress += deltaTime * 2.0;
            if (ud.scaleProgress >= 1.0) {
                this.portalGroup.scale.set(1.0, 1.0, 1.0);
                delete this.portalGroup.userData.activating;
            } else {
                const s = THREE.MathUtils.lerp(0.01, 1.0, ud.scaleProgress);
                this.portalGroup.scale.set(s, s, s);
            }
        }
    }

    // ══════════════════════════════════════════════════════════
    // PUBLIC: spawnHunterShark
    // ══════════════════════════════════════════════════════════
    spawnHunterShark(tx, tz, duration = 1.0) {
        if (this.hunterShark) {
            this.scene.remove(this.hunterShark.mesh);
            this.hunterShark.mesh.traverse(child => {
                if (child.isMesh) {
                    if (child.geometry) child.geometry.dispose();
                    if (child.material) {
                        if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
                        else child.material.dispose();
                    }
                }
            });
            this.hunterShark = null;
        }

        const group = new THREE.Group();
        group.position.set(tx, -2.5, tz + 4.0);

        // Scary blood red/black styling
        const bodyMat = new THREE.MeshLambertMaterial({ color: 0x0F172A, flatShading: true });
        const bellyMat = new THREE.MeshLambertMaterial({ color: 0xEF4444, flatShading: true });
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0xFFEF00 });

        const body = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.8, 8), bodyMat);
        body.rotation.x = Math.PI / 2;
        group.add(body);

        const belly = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.5, 8), bellyMat);
        belly.rotation.x = Math.PI / 2;
        belly.position.set(0, -0.1, 0);
        group.add(belly);

        const fin = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.8, 4), bodyMat);
        fin.position.set(0, 0.6, -0.2);
        fin.rotation.x = 0.2;
        group.add(fin);

        [-0.3, 0.3].forEach(x => {
            const sideFin = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.65, 4), bodyMat);
            sideFin.position.set(x, -0.08, 0.15);
            sideFin.rotation.z = x < 0 ? 0.8 : -0.8;
            group.add(sideFin);
        });

        const tail = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.8, 4), bodyMat);
        tail.position.set(0, 0, 1.0);
        tail.rotation.x = -Math.PI / 2;
        group.add(tail);

        [-0.18, 0.18].forEach(x => {
            const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), eyeMat);
            eye.position.set(x, 0.12, -0.7);
            group.add(eye);
        });

        this.scene.add(group);
        this._trackGroup(group);

        this.hunterShark = {
            mesh: group,
            startX: tx,
            startZ: tz + 4.0,
            targetX: tx,
            targetZ: tz - 4.0,
            progress: 0,
            duration: duration,
            maxHeight: 4.5
        };
    }

    // ══════════════════════════════════════════════════════════
    // PRIVATE: _spawnBossShark  –  Giant Boss Shark
    // ══════════════════════════════════════════════════════════
    _spawnBossShark(cfg) {
        const group = new THREE.Group();
        const posX = 0;
        const posZ = cfg.bounds.minZ * this.tileSize - 3.5;
        group.position.set(posX, 2.5, posZ);
        group.scale.set(5.5, 5.5, 5.5);
        group.rotation.y = Math.PI;

        const title = cfg.bossTitle || '🦈 MEGALODON';

        // ── BOSS THEMES: CUSTOM COLORS & STYLES ──
        let bodyColor = 0x0F172A; // Obsidian Dark
        let bellyColor = 0xEA580C; // Fire Orange
        let eyeColor = 0x00F5FF; // Cyber Cyan
        let style = 'shark'; 

        if (title.includes('LEVIATHAN')) {
            bodyColor = 0x1E3A8A; // Deep Oceanic Blue
            bellyColor = 0x06B6D4; // Cyan Water Glow
            eyeColor = 0xF59E0B; // Gold Eye
            style = 'leviathan';
        } else if (title.includes('KRAKEN')) {
            bodyColor = 0x581C87; // Shadow Purple
            bellyColor = 0xEC4899; // Magenta Glow
            eyeColor = 0x10B981; // Acid Green Eye
            style = 'kraken';
        } else if (title.includes('CROC')) {
            bodyColor = 0x064E3B; // Deep Swamp Green
            bellyColor = 0xD97706; // Muddy Gold
            eyeColor = 0xEF4444; // Blood Red Eye
            style = 'croc';
        } else if (title.includes('DRAGON')) {
            bodyColor = 0x7F1D1D; // Crimson Scale Red
            bellyColor = 0xFBBF24; // Amber Dragon Belly
            eyeColor = 0x10B981; // emerald eye
            style = 'dragon';
        } else if (title.includes('BEHEMOTH')) {
            bodyColor = 0x111827; // Cosmic Black
            bellyColor = 0x374151; // Slate Gray
            eyeColor = 0xFFFFFF; // Star White Eye
            style = 'behemoth';
        } else if (title.includes('HYDRA')) {
            bodyColor = 0x047857; // Poison Green
            bellyColor = 0x10B981; // Venom Green Belly
            eyeColor = 0x8B5CF6; // Royal Purple Eye
            style = 'hydra';
        } else if (title.includes('SQUID')) {
            bodyColor = 0x312E81; // Indigo Cyber Net
            bellyColor = 0x06B6D4; // Neon Cyan Accent
            eyeColor = 0xF43F5E; // Neon Rose Laser Eye
            style = 'squid';
        } else if (title.includes('ISONOMY')) {
            bodyColor = 0x374151; // Steel Armor Gray
            bellyColor = 0x9CA3AF; // Silver Core
            eyeColor = 0xF59E0B; // Yellow Sensor
            style = 'isonomy';
        }

        const bodyMat = new THREE.MeshLambertMaterial({ color: bodyColor, flatShading: true });
        const bellyMat = new THREE.MeshLambertMaterial({ color: bellyColor, flatShading: true });
        const eyeMat = new THREE.MeshBasicMaterial({ color: eyeColor });
        const toothMat = new THREE.MeshLambertMaterial({ color: 0xF8FAFC, flatShading: true });

        if (style === 'croc' || style === 'leviathan') {
            // Reptilian/Serpent Flat Design
            const mainBody = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.40, 1.2), bodyMat);
            group.add(mainBody);

            const snout = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.25, 0.65), bodyMat);
            snout.position.set(0, -0.05, -0.75);
            group.add(snout);

            const plates = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.45, 4), bellyMat);
            plates.position.set(0, 0.35, 0.1);
            group.add(plates);
        } else if (style === 'kraken' || style === 'squid') {
            // Bulbous Kraken / Squid Head shape
            const mantle = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 12), bodyMat);
            mantle.scale.set(1.0, 1.3, 1.0);
            group.add(mantle);

            // Left and Right big glowing eyes
            [-0.30, 0.30].forEach(x => {
                const eye = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), eyeMat);
                eye.position.set(x, 0.1, -0.2);
                group.add(eye);
            });

            // Front tentacle stubs
            [-0.2, 0.0, 0.2].forEach(x => {
                const tentacle = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.45, 4), bellyMat);
                tentacle.position.set(x, -0.4, -0.2);
                tentacle.rotation.x = 0.5;
                group.add(tentacle);
            });
        } else if (style === 'dragon' || style === 'hydra') {
            // Dragon/Hydra horned head design
            const head = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.2, 8), bodyMat);
            head.rotation.x = Math.PI / 2;
            group.add(head);

            // Glowing Horns!
            [-0.18, 0.18].forEach(x => {
                const horn = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.48, 4), bellyMat);
                horn.position.set(x, 0.45, 0.1);
                horn.rotation.x = -0.3;
                group.add(horn);
            });
        } else {
            // Classic Cyber Shark / Megalodon geometry
            const body = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.3, 10), bodyMat);
            body.rotation.x = Math.PI / 2;
            group.add(body);

            const belly = new THREE.Mesh(new THREE.ConeGeometry(0.30, 1.1, 10), bellyMat);
            belly.rotation.x = Math.PI / 2;
            belly.position.set(0, -0.06, 0);
            group.add(belly);

            const fin1 = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.60, 4), bodyMat);
            fin1.position.set(0, 0.45, 0.1);
            fin1.rotation.x = 0.3;
            group.add(fin1);
        }

        // Add cyber eyes and teeth if not kraken style
        if (style !== 'kraken' && style !== 'squid') {
            [-0.14, 0.14].forEach(x => {
                const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), eyeMat);
                eye.position.set(x, 0.09, -0.48);
                group.add(eye);
            });

            [
                [-0.12, -0.10, -0.52],
                [0.12, -0.10, -0.52],
                [-0.05, -0.12, -0.55],
                [0.05, -0.12, -0.55]
            ].forEach(([tx, ty, tz]) => {
                const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.12, 4), toothMat);
                tooth.position.set(tx, ty, tz);
                tooth.rotation.x = -0.5;
                group.add(tooth);
            });
        }

        this.scene.add(group);
        this._trackGroup(group);

        this.bossShark = {
            mesh: group,
            bobTimer: 0
        };
    }

    // ══════════════════════════════════════════════════════════
    // PUBLIC: spitWater  –  Spits projectile water at target tile
    // ══════════════════════════════════════════════════════════
    spitWater(targetGridX, targetGridZ) {
        if (!this.bossShark) return;

        const targetX = targetGridX * this.tileSize;
        const targetZ = targetGridZ * this.tileSize;
        const targetY = 0.2;

        const mouthX = 0;
        const mouthY = 2.2;
        const mouthZ = this.levelConfig.bounds.minZ * this.tileSize;

        const ringGeo = new THREE.RingGeometry(0.55, 0.7, 24);
        const ringMat = new THREE.MeshBasicMaterial({ color: 0xEF4444, side: THREE.DoubleSide, transparent: true, opacity: 0.65 });
        const warningMesh = new THREE.Mesh(ringGeo, ringMat);
        warningMesh.rotation.x = Math.PI / 2;
        warningMesh.position.set(targetX, targetY + 0.02, targetZ);
        warningMesh.scale.set(0.01, 0.01, 0.01);
        this.scene.add(warningMesh);
        this.allMeshes.push(warningMesh);

        const projGeo = new THREE.SphereGeometry(0.35, 12, 12);
        const projMat = new THREE.MeshLambertMaterial({ color: 0x3498DB, transparent: true, opacity: 0.85, flatShading: true });
        const projectileMesh = new THREE.Mesh(projGeo, projMat);
        projectileMesh.position.set(mouthX, mouthY, mouthZ);
        this.scene.add(projectileMesh);
        this.allMeshes.push(projectileMesh);

        this.waterSpits.push({
            projectileMesh,
            warningMesh,
            startX: mouthX,
            startY: mouthY,
            startZ: mouthZ,
            targetX,
            targetY,
            targetZ,
            targetGridX,
            targetGridZ,
            progress: 0,
            duration: 2.5
        });
    }

    // ══════════════════════════════════════════════════════════
    // PUBLIC: activateBossPortal  –  Enables the home portal
    // ══════════════════════════════════════════════════════════
    activateBossPortal() {
        if (this.portalGroup) {
            this.portalGroup.visible = true;
            this.portalGroup.scale.set(0.01, 0.01, 0.01);
            this.portalGroup.userData = { activating: true, scaleProgress: 0 };
        }
    }
}
