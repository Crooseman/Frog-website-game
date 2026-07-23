import * as THREE from 'three';
import { Frog } from './frog.js';
import { World } from './world.js';
import { Input } from './input.js';
import { UI } from './ui.js';
import { Game } from './game.js';

/**
 * main.js  –  The Frog's Journey Home (Multi-Level)
 * ===================================================
 * Sets up:
 *   • WebGL renderer with soft shadows
 *   • Perspective camera (Crossy Road–style angled follow)
 *   • Hemisphere + Directional lighting
 *   • Day/Night smooth colour interpolation
 *   • requestAnimationFrame game loop
 *   • Wires all modules together
 */
document.addEventListener('DOMContentLoaded', () => {

    // ══════════════════════════════════════════════════════════
    // 1. RENDERER
    // ══════════════════════════════════════════════════════════
    const container = document.getElementById('game-container');
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // ══════════════════════════════════════════════════════════
    // 2. SCENE  &  FOG
    // ══════════════════════════════════════════════════════════
    const scene = new THREE.Scene();
    let currentFogColor = new THREE.Color(0xAED6F1);
    let targetFogColor = new THREE.Color(0xAED6F1);
    scene.fog = new THREE.FogExp2(currentFogColor, 0.032);

    let currentClearColor = new THREE.Color(0xAED6F1);
    let targetClearColor = new THREE.Color(0xAED6F1);
    renderer.setClearColor(currentClearColor);

    // ══════════════════════════════════════════════════════════
    // 3. CAMERA  (angled, follows frog smoothly)
    // ══════════════════════════════════════════════════════════
    const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 120);
    camera.position.set(0, 10, 8);

    // Camera "look-at" target that smoothly lerps toward frog
    const camTarget = new THREE.Vector3(0, 0, 0);

    // ══════════════════════════════════════════════════════════
    // 4. LIGHTING
    // ══════════════════════════════════════════════════════════
    // Hemisphere light = sky colour from above + ground bounce
    const hemiLight = new THREE.HemisphereLight(0xddeeff, 0x58D68D, 0.75);
    hemiLight.position.set(0, 20, 0);
    scene.add(hemiLight);

    // Directional "sun" light casts shadows
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.85);
    dirLight.position.set(5, 15, 8);
    dirLight.castShadow = true;
    dirLight.shadow.camera.top = 14;
    dirLight.shadow.camera.bottom = -14;
    dirLight.shadow.camera.left = -12;
    dirLight.shadow.camera.right = 12;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 50;
    dirLight.shadow.mapSize.width = dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.bias = -0.0006;
    scene.add(dirLight);

    // ── Day/Night interpolation targets ────────────────────────
    let tHemiSky = new THREE.Color(0xddeeff);
    let tHemiGround = new THREE.Color(0x58D68D);
    let tHemiInt = 0.75;
    let tDirColor = new THREE.Color(0xffffff);
    let tDirInt = 0.85;

    /**
     * Called by Game when a level forces night / day mode.
     * Also wired to the UI theme toggle button.
     */
    const setNight = (night) => {
        if (night) {
            targetClearColor.setHex(0x0F172A);
            targetFogColor.setHex(0x0F172A);
            tHemiSky.setHex(0x1E293B);
            tHemiGround.setHex(0x064E3B);
            tHemiInt = 0.30;
            tDirColor.setHex(0x818CF8);
            tDirInt = 0.28;
        } else {
            targetClearColor.setHex(0xAED6F1);
            targetFogColor.setHex(0xAED6F1);
            tHemiSky.setHex(0xddeeff);
            tHemiGround.setHex(0x58D68D);
            tHemiInt = 0.75;
            tDirColor.setHex(0xffffff);
            tDirInt = 0.85;
        }
    };

    // ══════════════════════════════════════════════════════════
    // 5. GAME SYSTEMS
    // ══════════════════════════════════════════════════════════
    const TILE = 2.0;
    const world = new World(scene, TILE);
    const frog = new Frog(scene, TILE);
    const input = new Input();
    const ui = new UI();

    // Connect manual theme toggle to the same setNight function
    ui.onThemeToggle(night => setNight(night));

    const game = new Game(scene, frog, world, input, ui, { setNight });

    // ══════════════════════════════════════════════════════════
    // 6. RESIZE HANDLER
    // ══════════════════════════════════════════════════════════
    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });

    // ══════════════════════════════════════════════════════════
    // 7. RENDER LOOP
    // ══════════════════════════════════════════════════════════
    const clock = new THREE.Clock();

    function animate() {
        requestAnimationFrame(animate);

        // Delta time (capped to avoid huge jumps when tab is hidden)
        const dt = Math.min(clock.getDelta(), 0.1);

        // ── Update game logic ──────────────────────────────────
        game.update(dt);

        // ── Camera follow ─────────────────────────────────────
        // Smoothly slide the look-at target toward the frog
        const targetX = frog.mesh.position.x * 0.4;   // subtle horizontal follow
        const targetZ = frog.mesh.position.z + 0.8;    // slightly ahead of frog

        camTarget.x = THREE.MathUtils.lerp(camTarget.x, targetX, 0.06);
        camTarget.z = THREE.MathUtils.lerp(camTarget.z, targetZ, 0.06);

        camera.position.x = camTarget.x;
        camera.position.z = camTarget.z + 7.5;
        camera.position.y = 9.5;
        camera.lookAt(camTarget.x, 0.3, camTarget.z - 2.0);

        // Keep shadow frustum centered on the frog so shadows don't clip
        dirLight.position.set(camTarget.x + 5, 15, camTarget.z + 8);
        if (frog.mesh) dirLight.target = frog.mesh;

        // ── Smooth Day/Night colour lerp ───────────────────────
        const lf = 0.04;   // lerp factor
        currentClearColor.lerp(targetClearColor, lf);
        renderer.setClearColor(currentClearColor);

        currentFogColor.lerp(targetFogColor, lf);
        scene.fog.color.copy(currentFogColor);

        hemiLight.color.lerp(tHemiSky, lf);
        hemiLight.groundColor.lerp(tHemiGround, lf);
        hemiLight.intensity = THREE.MathUtils.lerp(hemiLight.intensity, tHemiInt, lf);

        dirLight.color.lerp(tDirColor, lf);
        dirLight.intensity = THREE.MathUtils.lerp(dirLight.intensity, tDirInt, lf);

        // ── Render ────────────────────────────────────────────
        renderer.render(scene, camera);
    }

    animate();
});
