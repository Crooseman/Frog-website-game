import * as THREE from 'three';

/**
 * Frog Class
 * ==========
 * Builds the 3D frog model from primitive geometries and
 * handles jump arc interpolation, rotation, drifting, and
 * the celebration dance for completing Level 10.
 */
export class Frog {
    /**
     * @param {THREE.Scene} scene
     * @param {number} tileSize
     */
    constructor(scene, tileSize = 2.0) {
        this.scene = scene;
        this.tileSize = tileSize;

        // Logical grid position
        this.gridX = 0;
        this.gridZ = 0;

        // Jump state
        this.isJumping = false;
        this.jumpProgress = 0;
        this.jumpDuration = 0.28;   // seconds per jump
        this.maxJumpHeight = 1.85;  // increased peak arc height
        this.startPosition = new THREE.Vector3();
        this.targetPosition = new THREE.Vector3();

        // Rotation smoothing
        this.currentRotationY = 0;
        this.targetRotationY = 0;
        this.rotationLerpFactor = 0.25;

        // Celebration state
        this.isCelebrating = false;
        this.celebrateTimer = 0;

        // Warning / shaking state for predator shark
        this.warningLevel = 0; // 0 (none) to 1 (max danger)
        this.greenMaterials = [];
        this.originalGreenColors = [];
        this.equippedPetId = 'none';

        // Build model and add to scene
        this.mesh = this._buildModel();
        this.scene.add(this.mesh);
        this.resetPosition();
    }

    // ══════════════════════════════════════════════════════════
    // MODEL BUILDER
    // ══════════════════════════════════════════════════════════
    _buildModel() {
        const container = new THREE.Group();
        const group = new THREE.Group();
        this.visualGroup = group;
        container.add(group);

        const greenMat = new THREE.MeshLambertMaterial({ color: 0x58D68D, flatShading: true });
        const darkGreenMat = new THREE.MeshLambertMaterial({ color: 0x27AE60, flatShading: true });
        const whiteMat = new THREE.MeshLambertMaterial({ color: 0xFFFFFF, flatShading: true });
        const blackMat = new THREE.MeshLambertMaterial({ color: 0x2C3E50, flatShading: true });

        this.greenMaterials.push(greenMat, darkGreenMat);
        this.originalGreenColors.push(new THREE.Color(0x58D68D), new THREE.Color(0x27AE60));

        // 1. Body
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.40, 16, 16), greenMat);
        body.position.set(0, 0.35, 0);
        body.castShadow = body.receiveShadow = true;
        group.add(body);

        // 2. Head (larger sphere, slightly forward)
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.48, 16, 16), greenMat);
        head.position.set(0, 0.65, -0.10);
        head.castShadow = true;
        group.add(head);

        // 3. Eyes (white)
        const eyeGeo = new THREE.SphereGeometry(0.13, 12, 12);
        [[-0.24, 0.95, -0.22], [0.24, 0.95, -0.22]].forEach(([x, y, z]) => {
            const e = new THREE.Mesh(eyeGeo, whiteMat);
            e.position.set(x, y, z);
            e.castShadow = true;
            group.add(e);
        });

        // 4. Pupils (black)
        const pupilGeo = new THREE.SphereGeometry(0.06, 8, 8);
        [[-0.24, 0.95, -0.32], [0.24, 0.95, -0.32]].forEach(([x, y, z]) => {
            const p = new THREE.Mesh(pupilGeo, blackMat);
            p.position.set(x, y, z);
            group.add(p);
        });

        // 5. Feet (flattened spheres)
        const footGeo = new THREE.SphereGeometry(0.16, 12, 8);
        const feet = [
            [-0.35, 0.08, 0.20, 1.5, 0.4, 1.2],  // back-left
            [0.35, 0.08, 0.20, 1.5, 0.4, 1.2],  // back-right
            [-0.32, 0.08, -0.25, 1.2, 0.4, 1.4],  // front-left
            [0.32, 0.08, -0.25, 1.2, 0.4, 1.4],  // front-right
        ];
        feet.forEach(([x, y, z, sx, sy, sz]) => {
            const f = new THREE.Mesh(footGeo, darkGreenMat);
            f.scale.set(sx, sy, sz);
            f.position.set(x, y, z);
            f.castShadow = true;
            group.add(f);
        });

        // 6. Cosmetic Accessories Group (positioned on head)
        this.cosmeticGroup = new THREE.Group();
        this.cosmeticGroup.position.set(0, 0.65, -0.10);
        group.add(this.cosmeticGroup);

        // 7. Pet Group (positioned on back/shoulders of the frog)
        this.petGroup = new THREE.Group();
        this.petGroup.position.set(0, 0.40, 0.35); // on the back
        group.add(this.petGroup);

        return container;
    }

    // ══════════════════════════════════════════════════════════
    // COSMETICS SYSTEM
    // ══════════════════════════════════════════════════════════
    setCosmetic(cosmeticId) {
        if (!this.cosmeticGroup) return;

        // Ensure cosmeticGroup is visible
        this.cosmeticGroup.visible = true;

        // Clear existing cosmetic meshes
        while (this.cosmeticGroup.children.length > 0) {
            const child = this.cosmeticGroup.children[0];
            this.cosmeticGroup.remove(child);
            if (child.geometry) child.geometry.dispose();
            if (child.material) {
                if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
                else child.material.dispose();
            }
        }

        if (!cosmeticId || cosmeticId === 'none') return;

        const goldMat   = new THREE.MeshBasicMaterial({ color: 0xF59E0B });
        const redMat    = new THREE.MeshBasicMaterial({ color: 0xEF4444 });
        const orangeMat = new THREE.MeshBasicMaterial({ color: 0xFF5722 });
        const yellowMat = new THREE.MeshBasicMaterial({ color: 0xFBBF24 });
        const blackMat  = new THREE.MeshBasicMaterial({ color: 0x111111 });
        const purpleMat = new THREE.MeshBasicMaterial({ color: 0x7C3AED });
        const darkGlass = new THREE.MeshBasicMaterial({ color: 0x1F2937 });

        switch (cosmeticId) {
            case 'party-hat': {
                const cone = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.70, 16), orangeMat);
                cone.position.set(0, 0.85, -0.05);
                this.cosmeticGroup.add(cone);

                const pom = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), yellowMat);
                pom.position.set(0, 1.22, -0.05);
                this.cosmeticGroup.add(pom);
                break;
            }

            case 'sunglasses': {
                // Frame bar pushed forward in front of snout (z = -0.40)
                const bar = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.22, 0.15), blackMat);
                bar.position.set(0, 0.32, -0.40);
                this.cosmeticGroup.add(bar);

                // Left & Right Lenses
                [-0.24, 0.24].forEach(x => {
                    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.16), darkGlass);
                    lens.position.set(x, 0.32, -0.42);
                    this.cosmeticGroup.add(lens);
                });
                break;
            }

            case 'top-hat': {
                const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.60, 0.60, 0.08, 16), blackMat);
                brim.position.set(0, 0.52, -0.05);
                this.cosmeticGroup.add(brim);

                const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.60, 16), blackMat);
                cap.position.set(0, 0.82, -0.05);
                this.cosmeticGroup.add(cap);

                const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.12, 16), redMat);
                ribbon.position.set(0, 0.58, -0.05);
                this.cosmeticGroup.add(ribbon);
                break;
            }

            case 'wizard-hat': {
                const brim = new THREE.Mesh(new THREE.ConeGeometry(0.65, 0.15, 16), purpleMat);
                brim.position.set(0, 0.52, -0.05);
                this.cosmeticGroup.add(brim);

                const cap = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.85, 16), purpleMat);
                cap.position.set(0, 0.95, -0.10);
                cap.rotation.x = -0.15;
                this.cosmeticGroup.add(cap);

                const star = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), yellowMat);
                star.position.set(0, 1.38, -0.15);
                this.cosmeticGroup.add(star);
                break;
            }

            case 'crown': {
                const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.40, 0.25, 16), goldMat);
                ring.position.set(0, 0.60, -0.05);
                this.cosmeticGroup.add(ring);

                // 4 crown spikes
                [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].forEach(angle => {
                    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.28, 4), goldMat);
                    const r = 0.34;
                    spike.position.set(r * Math.sin(angle), 0.84, -0.05 + r * Math.cos(angle));
                    this.cosmeticGroup.add(spike);
                });

                const gem = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), redMat);
                gem.position.set(0, 0.60, -0.44);
                this.cosmeticGroup.add(gem);
                break;
            }
        }
    }

    // ══════════════════════════════════════════════════════════
    // PET SYSTEM
    // ══════════════════════════════════════════════════════════
    setEquippedPet(petId) {
        if (!this.petGroup) return;

        this.equippedPetId = petId || 'none';
        this.petGroup.visible = true;

        // Clear existing pet meshes
        while (this.petGroup.children.length > 0) {
            const child = this.petGroup.children[0];
            this.petGroup.remove(child);
            if (child.geometry) child.geometry.dispose();
            if (child.material) {
                if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
                else child.material.dispose();
            }
        }

        if (!petId || petId === 'none') return;

        const greenMat   = new THREE.MeshLambertMaterial({ color: 0x27AE60, flatShading: true }); // dark green
        const lightGreen = new THREE.MeshLambertMaterial({ color: 0x58D68D, flatShading: true });
        const brownMat   = new THREE.MeshLambertMaterial({ color: 0x8B4513, flatShading: true });
        const beigeMat   = new THREE.MeshLambertMaterial({ color: 0xF5F5DC, flatShading: true });
        const yellowMat  = new THREE.MeshLambertMaterial({ color: 0xFFEB3B, flatShading: true });
        const orangeMat  = new THREE.MeshLambertMaterial({ color: 0xFF9800, flatShading: true });
        const blackMat   = new THREE.MeshBasicMaterial({ color: 0x111111 });
        const whiteMat   = new THREE.MeshBasicMaterial({ color: 0xFFFFFF });
        const blueMat    = new THREE.MeshLambertMaterial({ color: 0x2196F3, flatShading: true });

        // Reset positions (pets walk next to us on the right side)
        this.petGroup.position.set(0.68, 0.08, 0.0);

        switch (petId) {
            case 'snail': {
                const snailSpecies = localStorage.getItem('pet_variant_snail') || 'default';
                switch (snailSpecies) {
                    default:
                    case 'default': {
                        const sMat = new THREE.MeshLambertMaterial({ color: 0xF5F5DC, flatShading: true });
                        const shMat = new THREE.MeshLambertMaterial({ color: 0x8B4513, flatShading: true });
                        const body = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.38), sMat);
                        body.position.set(0, 0.04, 0); this.petGroup.add(body);
                        const shell = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), shMat);
                        shell.scale.set(1.2, 1.2, 0.9); shell.position.set(0, 0.16, -0.04); this.petGroup.add(shell);
                        [-0.04, 0.04].forEach(x => {
                            const f = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.1, 4), sMat);
                            f.position.set(x, 0.12, 0.16); f.rotation.x = -0.3; this.petGroup.add(f);
                            const e = new THREE.Mesh(new THREE.SphereGeometry(0.018, 4, 4), blackMat);
                            e.position.set(x, 0.18, 0.18); this.petGroup.add(e);
                        }); break;
                    }
                    case 'slug': {
                        const slugMat = new THREE.MeshLambertMaterial({ color: 0x6B8E23, flatShading: true });
                        const slugBelly = new THREE.MeshLambertMaterial({ color: 0xBDB76B, flatShading: true });
                        const body = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.06, 0.40), slugBelly);
                        body.position.set(0, 0.03, 0); this.petGroup.add(body);
                        const back = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.36), slugMat);
                        back.position.set(0, 0.08, 0); this.petGroup.add(back);
                        const head = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), slugMat);
                        head.position.set(0, 0.08, 0.20); this.petGroup.add(head);
                        [-0.03, 0.03].forEach(x => {
                            const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.08, 4), slugMat);
                            ant.position.set(x, 0.14, 0.22); ant.rotation.x = -0.4; this.petGroup.add(ant);
                            const e = new THREE.Mesh(new THREE.SphereGeometry(0.014, 4, 4), blackMat);
                            e.position.set(x, 0.18, 0.24); this.petGroup.add(e);
                        }); break;
                    }
                    case 'ladybug': {
                        const redMat = new THREE.MeshLambertMaterial({ color: 0xE74C3C, flatShading: true });
                        const body = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), redMat);
                        body.scale.set(1.2, 0.7, 1.4); body.position.set(0, 0.10, 0); this.petGroup.add(body);
                        const head = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), blackMat);
                        head.position.set(0, 0.10, 0.18); this.petGroup.add(head);
                        // Spots
                        const spotPositions = [[0.06, 0.16, 0.04], [-0.06, 0.16, 0.04], [0.04, 0.16, -0.08], [-0.04, 0.16, -0.08], [0, 0.17, -0.02]];
                        spotPositions.forEach(([x, y, z]) => {
                            const spot = new THREE.Mesh(new THREE.SphereGeometry(0.025, 4, 4), blackMat);
                            spot.position.set(x, y, z); this.petGroup.add(spot);
                        });
                        // Line down middle
                        const line = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.24), blackMat);
                        line.position.set(0, 0.17, 0); this.petGroup.add(line);
                        [-0.03, 0.03].forEach(x => {
                            const e = new THREE.Mesh(new THREE.SphereGeometry(0.015, 4, 4), whiteMat);
                            e.position.set(x, 0.13, 0.22); this.petGroup.add(e);
                        }); break;
                    }
                    case 'caterpillar': {
                        const catMat = new THREE.MeshLambertMaterial({ color: 0x27AE60, flatShading: true });
                        const catLight = new THREE.MeshLambertMaterial({ color: 0xF1C40F, flatShading: true });
                        this.eelSegments = [];
                        for (let i = 0; i < 6; i++) {
                            const mat = i % 2 === 0 ? catMat : catLight;
                            const seg = new THREE.Mesh(new THREE.SphereGeometry(0.06 - i * 0.003, 6, 6), mat);
                            seg.position.set(0, 0.06, 0.12 - i * 0.08); this.petGroup.add(seg);
                            this.eelSegments.push(seg);
                        }
                        const head = this.eelSegments[0];
                        [-0.02, 0.02].forEach(x => {
                            const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.06, 4), catMat);
                            ant.position.set(x, 0.06, 0.02); ant.rotation.x = -0.5; head.add(ant);
                            const e = new THREE.Mesh(new THREE.SphereGeometry(0.012, 4, 4), blackMat);
                            e.position.set(x, 0.08, 0.04); head.add(e);
                        }); break;
                    }
                }
                break;
            }

            case 'turtle': {
                this.petGroup.position.set(0.40, 0.08, 0.0);
                const turtleVariant = localStorage.getItem('pet_variant_turtle') || 'default';
                switch (turtleVariant) {
                    default:
                    case 'default':
                    case 'tortoise': {
                        const isTortoise = turtleVariant === 'tortoise';
                        const shellColor = isTortoise ? 0x6E2C00 : 0x8B4513;
                        const skinColor = isTortoise ? 0xD4AC0D : 0x58D68D;
                        const tShellMat = new THREE.MeshLambertMaterial({ color: shellColor, flatShading: true });
                        const tSkinMat = new THREE.MeshLambertMaterial({ color: skinColor, flatShading: true });
                        const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.20, isTortoise ? 0.16 : 0.10, 6), tShellMat);
                        shell.position.set(0, isTortoise ? 0.11 : 0.08, 0);
                        shell.scale.set(1.2, 0.9, 1.4); this.petGroup.add(shell);
                        const head = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), tSkinMat);
                        head.position.set(0, 0.10, -0.24); this.petGroup.add(head);
                        [-0.04, 0.04].forEach(x => {
                            const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 4, 4), whiteMat);
                            eye.position.set(x, 0.13, -0.30); this.petGroup.add(eye);
                        });
                        [[-0.20, -0.15], [0.20, -0.15], [-0.18, 0.15], [0.18, 0.15]].forEach(([x, z]) => {
                            const flip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.02, 0.13), tSkinMat);
                            flip.position.set(x, 0.02, z); flip.rotation.y = x * z > 0 ? 0.4 : -0.4; this.petGroup.add(flip);
                        }); break;
                    }
                    case 'armadillo': {
                        const armMat = new THREE.MeshLambertMaterial({ color: 0x7E5109, flatShading: true });
                        const plateMat = new THREE.MeshLambertMaterial({ color: 0xB9770E, flatShading: true });
                        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.28, 8), armMat);
                        body.rotation.x = Math.PI / 2; body.position.set(0, 0.10, 0); this.petGroup.add(body);
                        const head = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.16, 6), armMat);
                        head.rotation.x = -Math.PI / 3; head.position.set(0, 0.10, -0.20); this.petGroup.add(head);
                        [-0.04, 0.04].forEach(x => {
                            const eye = new THREE.Mesh(new THREE.SphereGeometry(0.016, 4, 4), blackMat);
                            eye.position.set(x, 0.12, -0.22); this.petGroup.add(eye);
                        }); break;
                    }
                    case 'hedgehog': {
                        const bodyMatH = new THREE.MeshLambertMaterial({ color: 0xF5CBA7, flatShading: true });
                        const quillMat = new THREE.MeshLambertMaterial({ color: 0x5D4037, flatShading: true });
                        const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), bodyMatH);
                        body.scale.set(0.9, 0.8, 1.3); body.position.set(0, 0.10, 0); this.petGroup.add(body);
                        for (let i = 0; i < 16; i++) {
                            const q = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.08, 4), quillMat);
                            const rx = (Math.random() - 0.5) * 0.24; const rz = (Math.random() - 0.5) * 0.24;
                            q.position.set(rx, 0.18, rz); q.rotation.x = -0.3; this.petGroup.add(q);
                        } break;
                    }
                }
                break;
            }

            case 'duck': {
                const duckVariant = localStorage.getItem('pet_variant_duck') || 'default';
                switch (duckVariant) {
                    default:
                    case 'default':
                    case 'swan':
                    case 'goose': {
                        const dColors = { default: 0xFFEB3B, swan: 0xFFFFFF, goose: 0x90A4AE };
                        const bColors = { default: 0xFF9800, swan: 0xE65100, goose: 0xE65100 };
                        const dMat = new THREE.MeshLambertMaterial({ color: dColors[duckVariant] || 0xFFEB3B, flatShading: true });
                        const dBeakMat = new THREE.MeshLambertMaterial({ color: bColors[duckVariant] || 0xFF9800, flatShading: true });
                        const body = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), dMat);
                        body.scale.set(1, 0.9, 1.2); body.position.set(0, 0.12, 0); this.petGroup.add(body);
                        const neckH = duckVariant === 'swan' ? 0.38 : (duckVariant === 'goose' ? 0.30 : 0.24);
                        const head = new THREE.Mesh(new THREE.SphereGeometry(0.10, 8, 8), dMat);
                        head.position.set(0, neckH, -0.10); this.petGroup.add(head);
                        const beak = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.10), dBeakMat);
                        beak.position.set(0, neckH - 0.02, -0.18); this.petGroup.add(beak);
                        [-0.04, 0.04].forEach(x => {
                            const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 4, 4), blackMat);
                            eye.position.set(x, neckH + 0.02, -0.17); this.petGroup.add(eye);
                        }); break;
                    }
                    case 'penguin': {
                        const pBlack = new THREE.MeshLambertMaterial({ color: 0x1E293B, flatShading: true });
                        const pWhite = new THREE.MeshLambertMaterial({ color: 0xFFFFFF, flatShading: true });
                        const pBeak = new THREE.MeshLambertMaterial({ color: 0xF59E0B, flatShading: true });
                        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.32, 10), pBlack);
                        body.position.set(0, 0.16, 0); this.petGroup.add(body);
                        const belly = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.28, 8), pWhite);
                        belly.position.set(0, 0.15, -0.04); this.petGroup.add(belly);
                        const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), pBlack);
                        head.position.set(0, 0.34, 0); this.petGroup.add(head);
                        const beak = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.08, 4), pBeak);
                        beak.rotation.x = -Math.PI / 2; beak.position.set(0, 0.32, -0.12); this.petGroup.add(beak);
                        break;
                    }
                }
                break;
            }

            case 'butterfly': {
                this.petGroup.position.set(0.68, 0.35, 0.0);
                const bfVariant = localStorage.getItem('pet_variant_butterfly') || 'default';
                const bfColors = { default: 0x2196F3, moth: 0xA1887F, bfly_dragon: 0x00E676, bfly_ladybug: 0xFF1744 };
                const bfWingMat = new THREE.MeshLambertMaterial({ color: bfColors[bfVariant] || 0x2196F3, flatShading: true });
                const body = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.18, 5), blackMat);
                body.rotation.x = Math.PI / 2; this.petGroup.add(body);
                const wingGeo = new THREE.SphereGeometry(0.12, 6, 6);
                const lw1 = new THREE.Mesh(wingGeo, bfWingMat);
                lw1.scale.set(1.5, 0.02, 0.8); lw1.position.set(-0.12, 0.05, -0.06); lw1.rotation.y = 0.3; this.petGroup.add(lw1);
                const lw2 = new THREE.Mesh(wingGeo, bfWingMat);
                lw2.scale.set(1.0, 0.02, 0.6); lw2.position.set(-0.09, 0.02, 0.06); lw2.rotation.y = -0.3; this.petGroup.add(lw2);
                const rw1 = new THREE.Mesh(wingGeo, bfWingMat);
                rw1.scale.set(1.5, 0.02, 0.8); rw1.position.set(0.12, 0.05, -0.06); rw1.rotation.y = -0.3; this.petGroup.add(rw1);
                const rw2 = new THREE.Mesh(wingGeo, bfWingMat);
                rw2.scale.set(1.0, 0.02, 0.6); rw2.position.set(0.09, 0.02, 0.06); rw2.rotation.y = 0.3; this.petGroup.add(rw2);
                break;
            }

            case 'bee': {
                this.petGroup.position.set(0.68, 0.35, 0.0);
                const beeVariant = localStorage.getItem('pet_variant_bee') || 'default';
                const beeBodyColors = { default: 0xFFEB3B, wasp: 0xF39C12, firefly: 0x27AE60, dragonfly: 0x00BCD4 };
                const beeStripeColors = { default: 0x111111, wasp: 0x111111, firefly: 0xF1C40F, dragonfly: 0x006064 };
                const bBodyMat = new THREE.MeshLambertMaterial({ color: beeBodyColors[beeVariant] || 0xFFEB3B, flatShading: true });
                const bStripeMat = new THREE.MeshBasicMaterial({ color: beeStripeColors[beeVariant] || 0x111111 });

                const body = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 8), bBodyMat);
                body.rotation.x = Math.PI / 2; this.petGroup.add(body);
                [0.03, -0.03].forEach(z => {
                    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.03, 8), bStripeMat);
                    stripe.position.set(0, z, 0); body.add(stripe);
                });
                const head = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), bStripeMat);
                head.position.set(0, 0.10, 0); body.add(head);
                const wingMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.6 });
                [-0.08, 0.08].forEach(x => {
                    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.01, 0.06), wingMat);
                    wing.position.set(x, 0.04, -0.04); this.petGroup.add(wing);
                });
                break;
            }

            case 'crab': {
                const crabVariant = localStorage.getItem('pet_variant_crab') || 'default';
                const crabColors = { default: 0xE74C3C, lobster: 0xC0392B, shrimp: 0xFF7F50, scorpion: 0x2C3E50 };
                const bodyMat = new THREE.MeshLambertMaterial({ color: crabColors[crabVariant] || 0xE74C3C, flatShading: true });
                const body = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.16), bodyMat);
                body.position.set(0, 0.04, 0); this.petGroup.add(body);
                [-0.06, 0.06].forEach(x => {
                    const eyeStalk = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.06, 4), bodyMat);
                    eyeStalk.position.set(x, 0.06, -0.06); body.add(eyeStalk);
                    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.016, 4, 4), blackMat);
                    eye.position.set(x, 0.10, -0.06); body.add(eye);
                });
                [-0.14, 0.14].forEach(x => {
                    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.08), bodyMat);
                    arm.position.set(x, 0, -0.08); body.add(arm);
                    const claw = new THREE.Mesh(new THREE.SphereGeometry(0.04, 5, 5), bodyMat);
                    claw.position.set(x, 0, -0.12); claw.scale.set(1.2, 0.8, 1.2); body.add(claw);
                });
                [[-0.12, -0.06], [-0.12, 0.06], [0.12, -0.06], [0.12, 0.06]].forEach(([x, z]) => {
                    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.02), bodyMat);
                    leg.position.set(x * 1.3, -0.04, z); leg.rotation.z = x < 0 ? -0.4 : 0.4; body.add(leg);
                });
                break;
            }

            case 'parrot': {
                this.petGroup.position.set(0.68, 0.12, 0.0);
                const parrotVariant = localStorage.getItem('pet_variant_parrot') || 'default';
                const parrotBodyColors = { default: 0xE74C3C, toucan: 0x1E293B, eagle: 0x5D4037, owl: 0x795548 };
                const parrotTailColors = { default: 0x2980B9, toucan: 0xF59E0B, eagle: 0xFFFFFF, owl: 0x3E2723 };
                const parrotWingColors = { default: 0x27AE60, toucan: 0x0284C7, eagle: 0x4E342E, owl: 0x8D6E63 };
                const bodyMat = new THREE.MeshLambertMaterial({ color: parrotBodyColors[parrotVariant] || 0xE74C3C, flatShading: true });
                const blueMatTail = new THREE.MeshLambertMaterial({ color: parrotTailColors[parrotVariant] || 0x2980B9, flatShading: true });
                const greenMat2 = new THREE.MeshLambertMaterial({ color: parrotWingColors[parrotVariant] || 0x27AE60, flatShading: true });

                const body = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.12), bodyMat); this.petGroup.add(body);
                const head = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), bodyMat); head.position.set(0, 0.15, 0); this.petGroup.add(head);
                const beakColor = parrotVariant === 'toucan' ? 0xF59E0B : 0xFF9800;
                const beak = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.06, 4), new THREE.MeshLambertMaterial({ color: beakColor, flatShading: true }));
                beak.position.set(0, 0.14, -0.08); beak.rotation.x = -Math.PI / 3; this.petGroup.add(beak);
                const tail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.02), blueMatTail);
                tail.position.set(0, -0.16, 0.06); tail.rotation.x = 0.3; this.petGroup.add(tail);
                [-0.07, 0.07].forEach(x => {
                    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.14, 0.08), greenMat2);
                    wing.position.set(x, 0, 0); this.petGroup.add(wing);
                });
                break;
            }

            case 'bunny': {
                const bunnyVariant = localStorage.getItem('pet_variant_bunny') || 'default';
                const bunnyFurColors = { default: 0xECEFF1, hamster: 0xE67E22, guineapig: 0xD35400, chinchilla: 0x90A4AE };
                const bunnyInnerColors = { default: 0xFFC0CB, hamster: 0xF5CBA7, guineapig: 0xFADBD8, chinchilla: 0xE5E7EB };
                const bunFurMat = new THREE.MeshLambertMaterial({ color: bunnyFurColors[bunnyVariant] || 0xECEFF1, flatShading: true });
                const bunInnerMat = new THREE.MeshLambertMaterial({ color: bunnyInnerColors[bunnyVariant] || 0xFFC0CB, flatShading: true });

                const body = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), bunFurMat);
                body.scale.set(1.0, 0.9, 1.25); body.position.set(0, 0.10, 0); this.petGroup.add(body);
                const head = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), bunFurMat);
                head.position.set(0, 0.21, -0.10); this.petGroup.add(head);
                const earH = (bunnyVariant === 'hamster' || bunnyVariant === 'guineapig') ? 0.06 : 0.16;
                [-0.04, 0.04].forEach(x => {
                    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.03, earH, 0.04), bunFurMat);
                    ear.position.set(x, 0.22 + earH / 2, -0.10); ear.rotation.x = -0.1; this.petGroup.add(ear);
                });
                const tail = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), bunFurMat);
                tail.position.set(0, 0.12, 0.16); this.petGroup.add(tail);
                break;
            }

            case 'dog': {
                const dogVariant = localStorage.getItem('pet_variant_dog') || 'default';
                const dogMainColors = { default: 0xD35400, corgi: 0xE67E22, poodle: 0xFFFFFF, husky: 0x64748B };
                const dogSecColors = { default: 0x875A3C, corgi: 0xFFFFFF, poodle: 0xF1F5F9, husky: 0x0F172A };
                const dogMainMat = new THREE.MeshLambertMaterial({ color: dogMainColors[dogVariant] || 0xD35400, flatShading: true });
                const dogSecMat = new THREE.MeshLambertMaterial({ color: dogSecColors[dogVariant] || 0x875A3C, flatShading: true });
                const body = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.30), dogMainMat);
                body.position.set(0, 0.08, 0); this.petGroup.add(body);
                const head = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), dogMainMat);
                head.position.set(0, 0.20, -0.06); this.petGroup.add(head);
                const snout = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.08), dogSecMat);
                snout.position.set(0, 0.17, -0.14); this.petGroup.add(snout);
                [-0.08, 0.08].forEach(x => {
                    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 0.06), dogSecMat);
                    ear.position.set(x, 0.18, -0.06); ear.rotation.z = x < 0 ? -0.25 : 0.25; this.petGroup.add(ear);
                });
                const tail = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.10, 0.03), dogMainMat);
                tail.position.set(0, 0.14, 0.16); tail.rotation.x = 0.5; this.petGroup.add(tail);
                [[-0.07, -0.10], [0.07, -0.10], [-0.07, 0.10], [0.07, 0.10]].forEach(([x, z]) => {
                    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 0.04), dogMainMat);
                    leg.position.set(x, 0.04, z); this.petGroup.add(leg);
                });
                break;
            }

            case 'cat': {
                const catVariant = localStorage.getItem('pet_variant_cat') || 'default';
                const catFurColors = { default: 0x7F8C8D, siamese: 0xE2E8F0, persian: 0xFFFFFF, sphynx: 0xFCA5A5 };
                const catFurMat = new THREE.MeshLambertMaterial({ color: catFurColors[catVariant] || 0x7F8C8D, flatShading: true });
                const body = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.28), catFurMat);
                body.position.set(0, 0.07, 0); this.petGroup.add(body);
                const head = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), catFurMat);
                head.position.set(0, 0.17, -0.06); this.petGroup.add(head);
                [-0.05, 0.05].forEach(x => {
                    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.06, 4), catFurMat);
                    ear.position.set(x, 0.25, -0.06); ear.rotation.y = Math.PI / 4; this.petGroup.add(ear);
                });
                const tail = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.18, 0.02), catFurMat);
                tail.position.set(0, 0.20, 0.14); tail.rotation.x = -0.4; this.petGroup.add(tail);
                [[-0.06, -0.09], [0.06, -0.09], [-0.06, 0.09], [0.06, 0.09]].forEach(([x, z]) => {
                    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.07, 0.03), catFurMat);
                    leg.position.set(x, 0.035, z); this.petGroup.add(leg);
                });
                break;
            }


            case 'alligator': {
                const gatorVariant = localStorage.getItem('pet_variant_alligator') || 'default';
                const gatorColors = { default: 0x27AE60, caiman: 0x1E8449, albino: 0xF5F5F5 };
                const gatorMat = new THREE.MeshLambertMaterial({ color: gatorColors[gatorVariant] || 0x27AE60, flatShading: true });
                const bellyMat = new THREE.MeshLambertMaterial({ color: gatorVariant === 'albino' ? 0xFFFFFF : 0xD4AC0D, flatShading: true });

                this.petGroup.position.set(0.42, 0.08, 0.0);

                // Body
                const body = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.38), gatorMat);
                body.position.set(0, 0.06, 0);
                this.petGroup.add(body);

                // Long Snout & Head
                const head = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.22), gatorMat);
                head.position.set(0, 0.08, -0.22);
                this.petGroup.add(head);

                const snout = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.18), bellyMat);
                snout.position.set(0, 0.06, -0.38);
                this.petGroup.add(snout);

                // Eyes
                [-0.06, 0.06].forEach(x => {
                    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 4, 4), blackMat);
                    eye.position.set(x, 0.14, -0.22);
                    this.petGroup.add(eye);
                });

                // Tail
                const tail = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.32, 4), gatorMat);
                tail.rotation.x = Math.PI / 2;
                tail.position.set(0, 0.06, 0.32);
                this.petGroup.add(tail);

                // Legs
                [[-0.14, -0.10], [0.14, -0.10], [-0.14, 0.10], [0.14, 0.10]].forEach(([x, z]) => {
                    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.06), gatorMat);
                    leg.position.set(x, 0.02, z);
                    this.petGroup.add(leg);
                });
                break;
            }

            case 'stroller_fish': {
                const metalMat = new THREE.MeshLambertMaterial({ color: 0xBDC3C7, flatShading: true });
                const strollerRed = new THREE.MeshLambertMaterial({ color: 0xE74C3C, flatShading: true });
                const wheelMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
                const glassMat = new THREE.MeshPhysicalMaterial({
                    color: 0xE0F7FA,
                    transparent: true,
                    opacity: 0.4,
                    roughness: 0.1,
                    metalness: 0.1,
                    transmission: 0.9,
                    ior: 1.5
                });
                const waterMat = new THREE.MeshLambertMaterial({ color: 0x3498DB, transparent: true, opacity: 0.6 });

                // Stroller frame — frog-sized (0.80 wide, 0.90 tall)
                const frameLeft = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.90, 0.05), metalMat);
                frameLeft.position.set(-0.40, 0.45, 0);
                this.petGroup.add(frameLeft);

                const frameRight = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.90, 0.05), metalMat);
                frameRight.position.set(0.40, 0.45, 0);
                this.petGroup.add(frameRight);

                // Handle bar across the top
                const handle = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.05, 0.05), strollerRed);
                handle.position.set(0, 0.88, 0.15);
                this.petGroup.add(handle);

                // Base platform
                const base = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.06, 0.70), strollerRed);
                base.position.set(0, 0.10, 0);
                this.petGroup.add(base);

                // Wheels — large
                [[-0.38, 0.06, -0.30], [0.38, 0.06, -0.30], [-0.38, 0.06, 0.30], [0.38, 0.06, 0.30]].forEach(([x, y, z]) => {
                    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.05, 12), wheelMat);
                    wheel.rotation.z = Math.PI / 2;
                    wheel.position.set(x, y, z);
                    this.petGroup.add(wheel);
                });

                // Aquarium glass box — frog-sized
                const aquarium = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.55, 0.55), glassMat);
                aquarium.position.set(0, 0.45, 0);
                this.petGroup.add(aquarium);

                // Water inside
                const water = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.40, 0.50), waterMat);
                water.position.set(0, 0.38, 0);
                this.petGroup.add(water);

                // ── Creature inside the aquarium (customizable) ──
                const creatureType = localStorage.getItem('stroller_creature') || 'eel';
                this.strollerCreature = creatureType;
                this.eelSegments = null;
                this.jellyfishTentacles = null;

                switch (creatureType) {
                    case 'eel': {
                        const eelMat = new THREE.MeshLambertMaterial({ color: 0x1E4620, flatShading: true });
                        const eelEyeMat = new THREE.MeshBasicMaterial({ color: 0x00FFFF });
                        const eelHead = new THREE.Mesh(new THREE.SphereGeometry(0.10, 8, 8), eelMat);
                        eelHead.position.set(0.20, 0.42, 0);
                        this.petGroup.add(eelHead);
                        [-0.04, 0.04].forEach(zOff => {
                            const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 4, 4), eelEyeMat);
                            eye.position.set(0.06, 0.03, zOff);
                            eelHead.add(eye);
                        });
                        this.eelSegments = [eelHead];
                        for (let i = 1; i <= 5; i++) {
                            const radius = 0.10 - (i * 0.01);
                            const seg = new THREE.Mesh(new THREE.SphereGeometry(radius, 6, 6), eelMat);
                            seg.position.set(0.20 - i * 0.08, 0.42, 0);
                            this.petGroup.add(seg);
                            this.eelSegments.push(seg);
                        }
                        break;
                    }
                    case 'goldfish': {
                        const fishMat = new THREE.MeshLambertMaterial({ color: 0xFF8C00, flatShading: true });
                        const fishBody = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), fishMat);
                        fishBody.scale.set(1.4, 1.0, 0.8);
                        fishBody.position.set(0, 0.42, 0);
                        this.petGroup.add(fishBody);
                        // Tail
                        const tailMat = new THREE.MeshLambertMaterial({ color: 0xFFA500, flatShading: true });
                        const tail = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.18, 4), tailMat);
                        tail.position.set(-0.22, 0.42, 0);
                        tail.rotation.z = Math.PI / 2;
                        this.petGroup.add(tail);
                        // Eye
                        const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), new THREE.MeshBasicMaterial({ color: 0xFFFFFF }));
                        eyeW.position.set(0.14, 0.48, -0.08);
                        this.petGroup.add(eyeW);
                        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.02, 4, 4), new THREE.MeshBasicMaterial({ color: 0x111111 }));
                        pupil.position.set(0.17, 0.48, -0.10);
                        this.petGroup.add(pupil);
                        // Dorsal fin
                        const finMat = new THREE.MeshLambertMaterial({ color: 0xE67E22, flatShading: true });
                        const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.12, 3), finMat);
                        dorsal.position.set(0, 0.56, 0);
                        this.petGroup.add(dorsal);
                        break;
                    }
                    case 'pufferfish': {
                        const puffMat = new THREE.MeshLambertMaterial({ color: 0xF1C40F, flatShading: true });
                        const puffBody = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), puffMat);
                        puffBody.position.set(0, 0.42, 0);
                        this.petGroup.add(puffBody);
                        // Spines
                        const spineMat = new THREE.MeshLambertMaterial({ color: 0xD4AC0D, flatShading: true });
                        for (let i = 0; i < 12; i++) {
                            const phi = Math.random() * Math.PI;
                            const theta = Math.random() * Math.PI * 2;
                            const spike = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.08, 4), spineMat);
                            spike.position.set(
                                Math.sin(phi) * Math.cos(theta) * 0.18,
                                Math.cos(phi) * 0.18 + 0.42,
                                Math.sin(phi) * Math.sin(theta) * 0.18
                            );
                            spike.lookAt(new THREE.Vector3(
                                spike.position.x * 2,
                                spike.position.y * 2 - 0.42,
                                spike.position.z * 2
                            ));
                            this.petGroup.add(spike);
                        }
                        // Eyes
                        [0.08, -0.08].forEach(z => {
                            const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), new THREE.MeshBasicMaterial({ color: 0xFFFFFF }));
                            eyeW.position.set(0.14, 0.48, z);
                            this.petGroup.add(eyeW);
                            const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.025, 4, 4), new THREE.MeshBasicMaterial({ color: 0x111111 }));
                            pupil.position.set(0.17, 0.48, z);
                            this.petGroup.add(pupil);
                        });
                        // Tail fin
                        const tailFin = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.10, 3), puffMat);
                        tailFin.position.set(-0.20, 0.42, 0);
                        tailFin.rotation.z = Math.PI / 2;
                        this.petGroup.add(tailFin);
                        break;
                    }
                    case 'jellyfish': {
                        const jellyMat = new THREE.MeshPhysicalMaterial({
                            color: 0xE88AED,
                            transparent: true,
                            opacity: 0.7,
                            roughness: 0.2,
                            flatShading: true
                        });
                        const bell = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10, 0, Math.PI * 2, 0, Math.PI / 2), jellyMat);
                        bell.position.set(0, 0.42, 0);
                        this.petGroup.add(bell);
                        // Tentacles
                        const tentMat = new THREE.MeshLambertMaterial({ color: 0xD980E8, transparent: true, opacity: 0.6 });
                        this.jellyfishTentacles = [];
                        for (let i = 0; i < 6; i++) {
                            const angle = (i / 6) * Math.PI * 2;
                            const tent = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.008, 0.20, 4), tentMat);
                            tent.position.set(Math.cos(angle) * 0.08, 0.30, Math.sin(angle) * 0.08);
                            this.petGroup.add(tent);
                            this.jellyfishTentacles.push(tent);
                        }
                        break;
                    }
                    case 'seahorse': {
                        const shMat = new THREE.MeshLambertMaterial({ color: 0xE67E22, flatShading: true });
                        // Head
                        const shHead = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), shMat);
                        shHead.position.set(0.04, 0.56, 0);
                        this.petGroup.add(shHead);
                        // Snout
                        const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.015, 0.10, 6), shMat);
                        snout.rotation.z = Math.PI / 2;
                        snout.position.set(0.12, 0.54, 0);
                        this.petGroup.add(snout);
                        // Eye
                        const shEye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 4, 4), new THREE.MeshBasicMaterial({ color: 0x111111 }));
                        shEye.position.set(0.08, 0.58, -0.04);
                        this.petGroup.add(shEye);
                        // Body segments (curving downward)
                        this.eelSegments = [shHead];
                        for (let i = 1; i <= 6; i++) {
                            const radius = 0.07 - (i * 0.006);
                            const seg = new THREE.Mesh(new THREE.SphereGeometry(radius, 6, 6), shMat);
                            seg.position.set(0.04 - i * 0.015, 0.56 - i * 0.055, 0);
                            this.petGroup.add(seg);
                            this.eelSegments.push(seg);
                        }
                        // Dorsal fin
                        const finMat = new THREE.MeshLambertMaterial({ color: 0xF39C12, flatShading: true });
                        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.12, 0.06), finMat);
                        fin.position.set(-0.02, 0.46, 0.06);
                        this.petGroup.add(fin);
                        break;
                    }
                }
                break;
            }
        }
    }

    // ══════════════════════════════════════════════════════════
    // PUBLIC: resetPosition  –  back to grid origin
    // ══════════════════════════════════════════════════════════
    resetPosition() {
        this.gridX = 0;
        this.gridZ = 0;
        this.isJumping = false;
        this.isCelebrating = false;
        this.jumpProgress = 0;
        this.celebrateTimer = 0;
        this.currentRotationY = 0;
        this.targetRotationY = 0;
        this.warningLevel = 0;

        this.mesh.position.set(0, 0, 0);
        this.mesh.rotation.set(0, 0, 0);
        this.mesh.scale.set(1, 1, 1);

        if (this.visualGroup) {
            this.visualGroup.position.set(0, 0, 0);
        }
        if (this.greenMaterials && this.originalGreenColors) {
            for (let i = 0; i < this.greenMaterials.length; i++) {
                if (this.greenMaterials[i]) {
                    this.greenMaterials[i].color.copy(this.originalGreenColors[i]);
                }
            }
        }

        if (this.petGroup) {
            if (this.equippedPetId === 'butterfly' || this.equippedPetId === 'bee') {
                this.petGroup.position.set(0.68, 0.35, 0.0);
            } else {
                this.petGroup.position.set(0.68, 0.08, 0.0);
            }
        }
    }

    // ══════════════════════════════════════════════════════════
    // PUBLIC: jump  –  initiate a one-tile hop
    // ══════════════════════════════════════════════════════════
    /**
     * @param {string} direction  'up'|'down'|'left'|'right'
     * @param {object} bounds     world bounds {minX,maxX,minZ,maxZ}
     * @returns {boolean}  true if jump was initiated
     */
    jump(direction, bounds) {
        if (this.isJumping || this.isCelebrating) return false;

        let tx = this.gridX;
        let tz = this.gridZ;

        switch (direction) {
            case 'up': tz -= 1; this.targetRotationY = 0; break;
            case 'down': tz += 1; this.targetRotationY = Math.PI; break;
            case 'left': tx -= 1; this.targetRotationY = Math.PI / 2; break;
            case 'right': tx += 1; this.targetRotationY = -Math.PI / 2; break;
        }

        // Clamp to world boundaries
        if (tx < bounds.minX || tx > bounds.maxX ||
            tz < bounds.minZ || tz > bounds.maxZ) {
            return false;
        }

        this.gridX = tx;
        this.gridZ = tz;

        this.startPosition.copy(this.mesh.position);
        this.targetPosition.set(this.gridX * this.tileSize, 0, this.gridZ * this.tileSize);

        this.isJumping = true;
        this.jumpProgress = 0;
        return true;
    }

    // ══════════════════════════════════════════════════════════
    // PUBLIC: teleportTo  –  instant repositioning (respawn)
    // ══════════════════════════════════════════════════════════
    teleportTo(gx, gz) {
        this.gridX = gx;
        this.gridZ = gz;
        this.isJumping = false;
        this.jumpProgress = 0;

        this.mesh.position.set(gx * this.tileSize, 0, gz * this.tileSize);
        this.targetRotationY = 0;
        this.currentRotationY = 0;
        this.mesh.rotation.y = 0;
    }

    // ══════════════════════════════════════════════════════════
    // PUBLIC: celebrate  –  start the victory dance
    // ══════════════════════════════════════════════════════════
    celebrate() {
        this.isCelebrating = true;
        this.celebrateTimer = 0;
        this.isJumping = false;
    }

    // ══════════════════════════════════════════════════════════
    // PUBLIC: drift  –  sideways slide while on moving platform
    // ══════════════════════════════════════════════════════════
    drift(distance) {
        if (!this.isJumping) {
            this.mesh.position.x += distance;
            this.gridX = Math.round(this.mesh.position.x / this.tileSize);
        }
    }

    // ══════════════════════════════════════════════════════════
    // PUBLIC: update  –  called every frame
    // ══════════════════════════════════════════════════════════
    /**
     * @param {number}   deltaTime
     * @param {function} onLanding  — callback fired exactly when jump ends
     */
    update(deltaTime, onLanding) {
        // 1. Smooth rotation
        let diff = this.targetRotationY - this.currentRotationY;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));  // shortest-arc
        this.currentRotationY += diff * this.rotationLerpFactor;
        this.mesh.rotation.y = this.currentRotationY;

        // 2. Celebration dance
        if (this.isCelebrating) {
            this.celebrateTimer += deltaTime;
            // Spin 720° over ~2 seconds, bounce up-down
            this.mesh.rotation.y = this.celebrateTimer * Math.PI * 2;
            this.mesh.position.y = Math.abs(Math.sin(this.celebrateTimer * 6)) * 0.6;
            // Squash-and-stretch pulse
            const pulse = 1 + Math.sin(this.celebrateTimer * 8) * 0.1;
            this.mesh.scale.set(pulse, 1 / pulse, pulse);
            return;
        }

        // 3. Jump arc interpolation
        if (this.isJumping) {
            let jumpDur = this.jumpDuration;
            if (this.equippedPetId === 'butterfly') {
                jumpDur = 0.42; // floatier jump
            } else if (this.equippedPetId === 'crab' && Math.abs(this.targetPosition.x - this.startPosition.x) > 0.1) {
                jumpDur = this.jumpDuration * 0.65; // Crab: 35% faster horizontal jump
            }
            this.jumpProgress += deltaTime / jumpDur;

            if (this.jumpProgress >= 1.0) {
                this.jumpProgress = 1.0;
                this.isJumping = false;
                this.mesh.position.copy(this.targetPosition);
                if (onLanding) onLanding();
            } else {
                // XZ linear interpolation
                this.mesh.position.x = THREE.MathUtils.lerp(
                    this.startPosition.x, this.targetPosition.x, this.jumpProgress);
                this.mesh.position.z = THREE.MathUtils.lerp(
                    this.startPosition.z, this.targetPosition.z, this.jumpProgress);

                // Asymmetric Y jump arc: smooth rise to peak, then accelerated fast fall
                const t = this.jumpProgress;
                let maxH = this.maxJumpHeight;
                if (this.equippedPetId === 'bunny') maxH = this.maxJumpHeight * 1.40; // Bunny Spring Step: 40% higher

                if (t <= 0.42) {
                    // Rising phase (0 to 0.42): smooth upward trajectory to apex
                    this.mesh.position.y = maxH * Math.sin((t / 0.42) * (Math.PI / 2));
                } else {
                    // Falling phase (0.42 to 1.0): snappy accelerated gravity fall
                    const fallT = (t - 0.42) / 0.58;
                    this.mesh.position.y = maxH * (1.0 - Math.pow(fallT, 1.85));
                }
            }
        }

        // 5. Pet animation
        if (this.equippedPetId === 'butterfly' && this.petGroup.children.length >= 5) {
            const t = Date.now() * 0.015;
            const lw1 = this.petGroup.children[1];
            const lw2 = this.petGroup.children[2];
            const rw1 = this.petGroup.children[3];
            const rw2 = this.petGroup.children[4];

            const flap = Math.sin(t) * 0.8;
            if (lw1) lw1.rotation.z = flap;
            if (lw2) lw2.rotation.z = flap;
            if (rw1) rw1.rotation.z = -flap;
            if (rw2) rw2.rotation.z = -flap;

            this.petGroup.position.y = 1.15 + Math.sin(t * 0.3) * 0.08;
        } else if (this.equippedPetId === 'duck' && this.petGroup.children.length >= 6) {
            const t = Date.now() * 0.005;
            const lw = this.petGroup.children[4];
            const rw = this.petGroup.children[5];
            if (lw) lw.rotation.z = 0.2 + Math.sin(t * 2) * 0.15;
            if (rw) rw.rotation.z = -0.2 - Math.sin(t * 2) * 0.15;
        } else if (this.equippedPetId === 'bee' && this.petGroup.children.length >= 3) {
            const t = Date.now() * 0.02;
            this.petGroup.position.y = 0.35 + Math.sin(t * 0.25) * 0.06;
            const lw = this.petGroup.children[1];
            const rw = this.petGroup.children[2];
            const flap = Math.sin(t) * 0.8;
            if (lw) lw.rotation.z = flap;
            if (rw) rw.rotation.z = -flap;
        } else if (this.equippedPetId === 'parrot') {
            const t = Date.now() * 0.003;
            this.petGroup.position.y = 0.12 + Math.sin(t * 2) * 0.02;
        } else if (this.equippedPetId === 'dog') {
            const t = Date.now() * 0.015;
            const tail = this.petGroup.children[4];
            if (tail) tail.rotation.y = Math.sin(t * 1.5) * 0.4;
        } else if (this.equippedPetId === 'cat') {
            const t = Date.now() * 0.015;
            const tail = this.petGroup.children[3];
            if (tail) tail.rotation.z = Math.sin(t * 0.5) * 0.25;
        } else if (this.equippedPetId === 'stroller_fish') {
            const t = Date.now() * 0.008;
            // Wheel spin on jump
            if (this.isJumping) {
                const rotationDelta = this.jumpProgress * Math.PI * 2;
                for (let i = 4; i <= 7; i++) {
                    const wheel = this.petGroup.children[i];
                    if (wheel) wheel.rotation.x = rotationDelta;
                }
            }
            // Creature-specific animations
            const ct = this.strollerCreature;
            if ((ct === 'eel' || ct === 'seahorse') && this.eelSegments) {
                // Wriggle / sway
                for (let i = 0; i < this.eelSegments.length; i++) {
                    const seg = this.eelSegments[i];
                    seg.position.z = Math.sin(t * 8 - i * 0.8) * 0.06;
                }
            } else if (ct === 'goldfish') {
                // Gentle bob
                const fishBody = this.petGroup.children[10];
                if (fishBody) fishBody.position.y = 0.42 + Math.sin(t * 3) * 0.03;
                const tail = this.petGroup.children[11];
                if (tail) tail.rotation.y = Math.sin(t * 6) * 0.3;
            } else if (ct === 'pufferfish') {
                // Breathing pulse
                const body = this.petGroup.children[10];
                if (body) {
                    const pulse = 1.0 + Math.sin(t * 2) * 0.08;
                    body.scale.set(pulse, pulse, pulse);
                }
            } else if (ct === 'jellyfish' && this.jellyfishTentacles) {
                // Bell bob + tentacle sway
                const bell = this.petGroup.children[10];
                if (bell) bell.position.y = 0.42 + Math.sin(t * 2) * 0.04;
                this.jellyfishTentacles.forEach((tent, i) => {
                    tent.rotation.x = Math.sin(t * 3 + i * 1.0) * 0.3;
                    tent.rotation.z = Math.cos(t * 2.5 + i * 0.8) * 0.2;
                });
            }
        }

        // General walking bounce for all ground pets when jumping
        if (this.isJumping && this.equippedPetId !== 'butterfly' && this.equippedPetId !== 'bee') {
            this.petGroup.position.y = 0.08 + Math.abs(Math.sin(this.jumpProgress * Math.PI)) * 0.22;
        } else if (!this.isJumping && this.equippedPetId !== 'butterfly' && this.equippedPetId !== 'bee') {
            this.petGroup.position.y = 0.08;
        }

        // 4. Warning shake and color animation
        if (this.warningLevel > 0) {
            const shake = this.warningLevel * 0.15;
            this.visualGroup.position.set(
                (Math.random() - 0.5) * shake,
                (Math.random() - 0.5) * shake,
                (Math.random() - 0.5) * shake
            );
            const targetColor = new THREE.Color(0xEF4444);
            for (let i = 0; i < this.greenMaterials.length; i++) {
                if (this.greenMaterials[i]) {
                    this.greenMaterials[i].color.copy(this.originalGreenColors[i]).lerp(targetColor, this.warningLevel);
                }
            }
        } else {
            if (this.visualGroup) {
                this.visualGroup.position.set(0, 0, 0);
            }
            if (this.greenMaterials && this.originalGreenColors) {
                for (let i = 0; i < this.greenMaterials.length; i++) {
                    if (this.greenMaterials[i]) {
                        this.greenMaterials[i].color.copy(this.originalGreenColors[i]);
                    }
                }
            }
        }
    }
}
