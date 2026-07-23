/**
 * Input Class
 * Handles both desktop keyboard inputs (WASD + Arrow Keys) 
 * and mobile on-screen D-pad button clicks.
 */
export class Input {
    constructor() {
        this.moveCallbacks = [];
        this.initKeyboardListeners();
        this.initTouchListeners();
    }

    /**
     * Register a callback function that is triggered when a move action occurs.
     * @param {function} callback - Callback accepting movement string: 'up' | 'down' | 'left' | 'right'
     */
    onMove(callback) {
        this.moveCallbacks.push(callback);
    }

    /**
     * Triggers all registered move callbacks.
     * @param {string} direction - The direction of movement.
     */
    triggerMove(direction) {
        this.moveCallbacks.forEach(callback => callback(direction));
    }

    /**
     * Initializes keyboard event listeners.
     */
    initKeyboardListeners() {
        window.addEventListener('keydown', (event) => {
            let direction = null;

            // Map keyboard codes to logical directions
            switch (event.code) {
                // Up directions
                case 'ArrowUp':
                case 'KeyW':
                    direction = 'up';
                    break;
                // Down directions
                case 'ArrowDown':
                case 'KeyS':
                    direction = 'down';
                    break;
                // Left directions
                case 'ArrowLeft':
                case 'KeyA':
                    direction = 'left';
                    break;
                // Right directions
                case 'ArrowRight':
                case 'KeyD':
                    direction = 'right';
                    break;
            }

            // Secret code listener: J3VU
            this.cheatCodeBuffer = (this.cheatCodeBuffer || '') + event.key.toUpperCase();
            if (this.cheatCodeBuffer.length > 4) {
                this.cheatCodeBuffer = this.cheatCodeBuffer.slice(-4);
            }
            if (this.cheatCodeBuffer === 'J3VU') {
                this.cheatCodeBuffer = '';
                if (window.onWaterWalkCheatToggle) {
                    window.onWaterWalkCheatToggle();
                }
            }

            // If a valid movement direction was pressed, fire the event
            if (direction) {
                // Prevent browser window from scrolling with arrow keys/space
                event.preventDefault();
                this.triggerMove(direction);
            }
        });
    }

    /**
     * Initializes touch/click event listeners for on-screen mobile D-pad buttons.
     */
    initTouchListeners() {
        const dpadUp = document.getElementById('dpad-up');
        const dpadDown = document.getElementById('dpad-down');
        const dpadLeft = document.getElementById('dpad-left');
        const dpadRight = document.getElementById('dpad-right');

        // Helper to bind events to button elements
        const bindButton = (element, direction) => {
            if (!element) return;

            // Handle both touchstart and mousedown to make it feel responsive
            const handler = (e) => {
                e.preventDefault(); // Prevents zoom/double tap behaviors
                this.triggerMove(direction);
            };

            element.addEventListener('touchstart', handler, { passive: false });
            element.addEventListener('mousedown', handler);
        };

        bindButton(dpadUp, 'up');
        bindButton(dpadDown, 'down');
        bindButton(dpadLeft, 'left');
        bindButton(dpadRight, 'right');
    }
}
