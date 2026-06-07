import * as THREE from 'three';

export type ObstacleType = 'static' | 'moving';

export interface Obstacle {
    mesh:  THREE.Group;
    type:  ObstacleType;
    lane:  number;
    speed: number;
}

const LOOP_LENGTH = 110;

// car mesh always sits at local Z=3 in scene space
// the world moves toward the camera, so an obstacle is "at the car"
// when its world-space Z equals the camera Z minus the car offset
// camera is at Z=11, car is at Z=3, so collision zone is around Z=3
const CAR_WORLD_Z = 3;

export class ObstacleSystem {
    obstacles: Obstacle[] = [];

    private rockMat = new THREE.MeshStandardMaterial({ color: 0x777777, roughness: 0.95 });
    private coneMat = new THREE.MeshStandardMaterial({ color: 0xff4400, roughness: 0.8  });
    private carMat  = new THREE.MeshStandardMaterial({ color: 0x1155cc, roughness: 0.4, metalness: 0.5 });

    init(world: THREE.Group) {
        const staticSpawns = [
            { x:  1.2, z:  -40 },
            { x: -1.5, z:  -65 },
            { x:  0.4, z:  -85 },
            { x: -1.0, z:  -55 },
        ];

        staticSpawns.forEach((s, i) => {
            const obs = i % 2 === 0 ? this.makeRock() : this.makeCone();
            obs.position.set(s.x, 0, s.z);
            world.add(obs);
            const label = i % 2 === 0 ? 'rock' : 'cone';
            console.log(`[ObstacleSystem] spawned static ${label} at x=${s.x} z=${s.z}`);
            this.obstacles.push({ mesh: obs, type: 'static', lane: s.x, speed: 0 });
        });

        const movingSpawns = [
            { x:  1.4, z:  -50 },
            { x: -1.3, z:  -80 },
            { x:  0.0, z: -100 },
        ];

        movingSpawns.forEach((s, i) => {
            const car = this.makeMovingCar();
            car.position.set(s.x, 0, s.z);
            world.add(car);
            console.log(`[ObstacleSystem] spawned moving car #${i} at x=${s.x} z=${s.z}`);
            this.obstacles.push({ mesh: car, type: 'moving', lane: s.x, speed: 0.18 });
        });
    }

    private makeRock(): THREE.Group {
        const g = new THREE.Group();

        const main = new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.45, 0),
            this.rockMat
        );
        main.scale.y = 0.55;
        main.position.y = 0.22;
        main.castShadow = true;
        g.add(main);

        const chunk = new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.28, 0),
            this.rockMat
        );
        chunk.scale.y = 0.5;
        chunk.position.set(0.3, 0.14, 0.15);
        chunk.castShadow = true;
        g.add(chunk);

        return g;
    }

    private makeCone(): THREE.Group {
        const g = new THREE.Group();

        const body = new THREE.Mesh(
            new THREE.ConeGeometry(0.28, 0.75, 8),
            this.coneMat
        );
        body.position.y = 0.38;
        body.castShadow = true;
        g.add(body);

        const stripe = new THREE.Mesh(
            new THREE.CylinderGeometry(0.29, 0.29, 0.09, 8),
            new THREE.MeshStandardMaterial({ color: 0xffffff })
        );
        stripe.position.y = 0.28;
        g.add(stripe);

        const base = new THREE.Mesh(
            new THREE.CylinderGeometry(0.32, 0.32, 0.06, 8),
            new THREE.MeshStandardMaterial({ color: 0x222222 })
        );
        base.position.y = 0.03;
        g.add(base);

        return g;
    }

    private makeMovingCar(): THREE.Group {
        const g = new THREE.Group();

        const body = new THREE.Mesh(
            new THREE.BoxGeometry(1.1, 0.38, 2.2),
            this.carMat
        );
        body.position.y = 0.38;
        body.castShadow = true;
        g.add(body);

        const roof = new THREE.Mesh(
            new THREE.BoxGeometry(0.8, 0.32, 1.1),
            this.carMat
        );
        roof.position.set(0, 0.73, -0.1);
        g.add(roof);

        const windshield = new THREE.Mesh(
            new THREE.BoxGeometry(0.78, 0.28, 0.06),
            new THREE.MeshStandardMaterial({ color: 0x88bbdd, roughness: 0.1, metalness: 0.3 })
        );
        windshield.position.set(0, 0.68, 0.46);
        g.add(windshield);

        const wheelGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.14, 10);
        const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });
        [
            [ 0.56,  0.2,  0.72],
            [-0.56,  0.2,  0.72],
            [ 0.56,  0.2, -0.72],
            [-0.56,  0.2, -0.72],
        ].forEach(p => {
            const w = new THREE.Mesh(wheelGeo, wheelMat);
            w.rotation.z = Math.PI / 2;
            w.position.set(p[0], p[1], p[2]);
            g.add(w);
        });

        return g;
    }

    update(cameraZ: number, worldZ: number) {
        this.obstacles.forEach((obs, i) => {
            if (obs.type === 'moving') {
                obs.mesh.position.z += obs.speed * 0.05;
            }

            const absZ = obs.mesh.position.z + worldZ;

            if (absZ > cameraZ + 20) {
                console.log(`[ObstacleSystem] recycling obstacle #${i} (${obs.type}) — absZ=${absZ.toFixed(1)}`);
                obs.mesh.position.z -= LOOP_LENGTH;
            }
        });
    }

    // worldZ is world.position.z — we use it to find where each obstacle
    // is in scene space, then compare against the fixed car Z position
    checkCollision(playerX: number, worldZ: number): boolean {
        for (let i = 0; i < this.obstacles.length; i++) {
            const obs       = this.obstacles[i];
            const obsWorldZ = obs.mesh.position.z + worldZ;
            const obsX      = obs.mesh.position.x;

            const dx = Math.abs(playerX - obsX);
            const dz = Math.abs(CAR_WORLD_Z - obsWorldZ);

            const hitW = obs.type === 'moving' ? 1.0 : 0.5;
            const hitD = obs.type === 'moving' ? 2.2 : 0.6;

            if (dx < hitW && dz < hitD) {
                console.log(`[ObstacleSystem] COLLISION #${i} (${obs.type}) obsX=${obsX.toFixed(2)} obsWorldZ=${obsWorldZ.toFixed(2)} playerX=${playerX.toFixed(2)} dx=${dx.toFixed(2)} dz=${dz.toFixed(2)}`);
                return true;
            }
        }
        return false;
    }
}