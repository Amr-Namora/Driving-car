import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { InputSystem } from '../systems/InputSystem';

export class Car {
    mesh: THREE.Group | null = null;

    speed: number = 0;
    private maxSpeed:     number = 27;
    private acceleration: number = 12;
    private deceleration: number = 6;
    private brakeForce:   number = 18;

    lateralPosition: number = 0;
    private maxLateral:  number = 2.8;
    private steerSpeed:  number = 3.6;

    isHit:            boolean = false;
    private hitTimer: number  = 0;
    private readonly HIT_DURATION = 1.8;

    private scene: THREE.Scene | null = null;  // keep reference so we can remove mesh later
    private input: InputSystem;

    constructor(input: InputSystem) {
        this.input = input;
    }

    async load(scene: THREE.Scene): Promise<void> {
        // remove old mesh from scene before loading a new one
        // this is what prevents ghost cars from stacking up on restart
        if (this.mesh && this.scene) {
            this.scene.remove(this.mesh);
            this.mesh = null;
        }

        this.scene = scene;

        return new Promise((resolve, reject) => {
            const loader = new GLTFLoader();
            loader.load(
                '/models/car.glb',
                (gltf) => {
                    this.mesh = gltf.scene;
                    this.mesh.scale.set(1.5, 1.5, 1.5);
                    this.mesh.position.set(0, 0.1, 3);
                    this.mesh.rotation.y = Math.PI;

                    this.mesh.traverse((child) => {
                        if ((child as THREE.Mesh).isMesh) {
                            (child as THREE.Mesh).material = new THREE.MeshStandardMaterial({
                                color: 0xf0f0f0,
                                roughness: 0.3,
                                metalness: 0.6,
                            });
                            child.castShadow    = true;
                            child.receiveShadow = true;
                        }
                    });

                    scene.add(this.mesh);
                    resolve();
                },
                undefined,
                reject
            );
        });
    }

    triggerHit() {
        if (this.isHit) return;
        this.isHit    = true;
        this.hitTimer = 0;
        this.speed    = 0;
    }

    reset() {
        this.isHit           = false;
        this.hitTimer        = 0;
        this.speed           = 0;
        this.lateralPosition = 0;
        if (this.mesh) {
            this.mesh.position.set(0, 0.1, 3);
            this.mesh.rotation.set(0, Math.PI, 0);
        }
    }

    update(delta: number) {
        const dt = Math.min(delta, 0.05);

        if (this.isHit) {
            this.hitTimer += dt;

            if (this.mesh) {
                this.mesh.rotation.y += 0.12;
                this.mesh.position.y  = 0.1 + Math.abs(Math.sin(this.hitTimer * 8)) * 0.4;
            }

            if (this.hitTimer >= this.HIT_DURATION) {
                this.isHit    = false;
                this.hitTimer = 0;
                if (this.mesh) {
                    this.mesh.position.y = 0.1;
                    this.mesh.rotation.y = Math.PI;
                }
            }
            return;
        }

        if (this.input.isAccelerating()) {
            this.speed = Math.min(this.speed + this.acceleration * dt, this.maxSpeed);
        } else if (this.input.isBraking()) {
            this.speed = Math.max(this.speed - this.brakeForce * dt, 0);
        } else {
            this.speed = Math.max(this.speed - this.deceleration * dt, 0);
        }

        if (this.input.isTurningLeft()) {
            this.lateralPosition -= this.steerSpeed * dt;
        }
        if (this.input.isTurningRight()) {
            this.lateralPosition += this.steerSpeed * dt;
        }

        this.lateralPosition = Math.max(
            -this.maxLateral,
            Math.min(this.maxLateral, this.lateralPosition)
        );

        if (this.mesh) {
            this.mesh.position.x = this.lateralPosition;

            const targetTilt = this.input.isTurningLeft()  ?  0.06
                             : this.input.isTurningRight() ? -0.06
                             : 0;
            this.mesh.rotation.z += (targetTilt - this.mesh.rotation.z) * 0.15;
        }
    }
}