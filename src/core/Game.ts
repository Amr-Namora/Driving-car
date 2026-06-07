import * as THREE from 'three';
import { GameScene } from './GameScene';
import { Car } from '../entities/Car';
import { InputSystem } from '../systems/InputSystem';
import { LightingSystem } from '../systems/LightingSystem';
import { RoadSystem } from '../systems/RoadSystem';
import { TreeSystem } from '../systems/TreeSystem';
import { ObstacleSystem } from '../systems/ObstacleSystem';
import { AudioSystem } from '../systems/AudioSystem';
import { UI } from '../systems/UI';

export class Game {
    private gameScene:  GameScene;
    private input:      InputSystem;
    private car:        Car;
    private lighting:   LightingSystem;
    private road:       RoadSystem;
    private trees:      TreeSystem;
    private obstacles:  ObstacleSystem;
    private audio:      AudioSystem;
    private ui:         UI;

    private clock: THREE.Clock;

    private lives:      number  = 3;
    private score:      number  = 0;
    private isGameOver: boolean = false;
    private hitLocked:  boolean = false;

    constructor() {
        this.gameScene  = new GameScene();
        this.input      = new InputSystem();
        this.car        = new Car(this.input);
        this.lighting   = new LightingSystem();
        this.road       = new RoadSystem();
        this.trees      = new TreeSystem();
        this.obstacles  = new ObstacleSystem();
        this.audio      = new AudioSystem();
        this.ui         = new UI();
        this.clock      = new THREE.Clock();

        window.addEventListener('keydown', (e) => {
            if (e.key === 'z' || e.key === 'Z') {
                this.gameScene.toggleZoom();
            }
        });

        this.ui.setZoomCallback(() => this.gameScene.toggleZoom());
    }

    async init() {
        await this.setupScene();
        this.input.init();
        await this.car.load(this.gameScene.scene);
            await this.audio.load();   // add this line

    }

    private async setupScene() {
        const { scene, world } = this.gameScene;

        while (world.children.length > 0) {
            world.remove(world.children[0]);
        }

        const toRemove: THREE.Object3D[] = [];
        scene.children.forEach(child => {
            if (
                child instanceof THREE.DirectionalLight ||
                child instanceof THREE.AmbientLight     ||
                child instanceof THREE.HemisphereLight  ||
                child instanceof THREE.Mesh
            ) {
                toRemove.push(child);
            }
        });
        toRemove.forEach(obj => scene.remove(obj));

        world.position.set(0, 0, 0);

        this.lighting  = new LightingSystem();
        this.road      = new RoadSystem();
        this.trees     = new TreeSystem();
        this.obstacles = new ObstacleSystem();

        this.lighting.init(scene, world);
        this.road.init(world);
        this.trees.init(world);
        this.obstacles.init(world);
    }

    private async restart() {
        this.lives      = 3;
        this.score      = 0;
        this.isGameOver = false;
        this.hitLocked  = false;

        this.gameScene.camera.position.x = 0;

        await this.setupScene();
        await this.car.load(this.gameScene.scene);
        this.car.reset();
    await this.audio.load();   // add this line before audio.resume()

        this.audio.resume();
        this.clock.getDelta();
    }

    update() {
        const delta = this.clock.getDelta();
        const dt    = Math.min(delta, 0.05);

        if (this.isGameOver) return;

        this.car.update(dt);

        if (!this.car.isHit) {
            this.gameScene.world.position.z += this.car.speed * dt;
            this.score += Math.round(this.car.speed * dt * 2);
        }

        const targetCamX = this.car.lateralPosition * 0.4;
        this.gameScene.camera.position.x +=
            (targetCamX - this.gameScene.camera.position.x) * 0.1;

        const camZ   = this.gameScene.camera.position.z;
        const worldZ = this.gameScene.world.position.z;

        this.road.update(this.car.speed, dt, camZ);
        this.trees.update(camZ);
        this.lighting.update(camZ);
        this.obstacles.update(camZ, worldZ);

        // update engine sound every frame
        this.audio.update(this.car.speed, 27);

        if (!this.car.isHit && !this.hitLocked) {
            const playerX = this.car.lateralPosition;

            if (this.obstacles.checkCollision(playerX, worldZ)) {
                this.hitLocked = true;
                this.lives    -= 1;
                this.car.triggerHit();
                this.ui.showHitFlash();

                if (this.lives <= 0) {
                    this.isGameOver = true;
                    this.audio.stop();
                    setTimeout(() => {
                        this.ui.showGameOver(this.score, () => this.restart());
                    }, 1200);
                } else {
                    setTimeout(() => {
                        this.car.reset();
                        setTimeout(() => {
                            this.hitLocked = false;
                        }, 600);
                    }, 1900);
                }
            }
        }

        this.ui.update(this.car.speed, 27, this.lives, this.score);
        this.gameScene.update();
    }
}