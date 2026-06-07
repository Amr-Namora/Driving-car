import * as THREE from 'three';

// tracks which keys are currently held down
export class InputSystem {
    private keys: Record<string, boolean> = {};

    init() {
        // using old-school onkeydown/onkeyup as the supervisor suggested
        window.onkeydown = (e) => {
            this.keys[e.key] = true;
        };
        window.onkeyup = (e) => {
            this.keys[e.key] = false;
        };
        // if user tabs out, clear everything so car doesnt get stuck accelerating
        window.onblur = () => {
            this.keys = {};
        };
    }

    isDown(key: string): boolean {
        return this.keys[key] === true;
    }

    // convenience - checks both arrow and wasd
    isAccelerating(): boolean {
        return this.isDown('ArrowUp') || this.isDown('w') || this.isDown('W');
    }

    isBraking(): boolean {
        return this.isDown('ArrowDown') || this.isDown('s') || this.isDown('S');
    }

    isTurningLeft(): boolean {
        return this.isDown('ArrowLeft') || this.isDown('a') || this.isDown('A');
    }

    isTurningRight(): boolean {
        return this.isDown('ArrowRight') || this.isDown('d') || this.isDown('D');
    }
}