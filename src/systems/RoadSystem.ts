import * as THREE from 'three';

const SEGMENT_LENGTH = 32;       // slightly longer to reduce visible seams
const NUM_SEGMENTS   = 5;
const TOTAL_ROAD     = SEGMENT_LENGTH * NUM_SEGMENTS;
const MARKING_COUNT  = 30;
const MARKING_LOOP   = MARKING_COUNT * 6;

export class RoadSystem {
    private segments:  THREE.Mesh[] = [];
    private markings:  THREE.Mesh[] = [];
    private edgeLines: THREE.Mesh[] = [];

    init(world: THREE.Group) {
        const roadMat = new THREE.MeshStandardMaterial({
            color:     0x2a2a2a,
            roughness: 0.8,
            metalness: 0.05,
        });

        for (let i = 0; i < NUM_SEGMENTS; i++) {
            // overlap each segment by 0.1 so there is never a visible gap
            const geo = new THREE.PlaneGeometry(8, SEGMENT_LENGTH + 1);
            const seg = new THREE.Mesh(geo, roadMat);
            seg.rotation.x = -Math.PI / 2;
            seg.position.set(0, 0.01, -i * SEGMENT_LENGTH);
            seg.receiveShadow = true;
            world.add(seg);
            this.segments.push(seg);
        }

        const edgeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
        for (let i = 0; i < NUM_SEGMENTS; i++) {
            [-3.8, 3.8].forEach(x => {
                const edge = new THREE.Mesh(
                    new THREE.PlaneGeometry(0.12, SEGMENT_LENGTH + 0.1),
                    edgeMat
                );
                edge.rotation.x = -Math.PI / 2;
                edge.position.set(x, 0.02, -i * SEGMENT_LENGTH);
                world.add(edge);
                this.edgeLines.push(edge);
            });
        }

        const markMat = new THREE.MeshStandardMaterial({
            color:    0xffff00,
            roughness: 0.5,
            emissive: new THREE.Color(0x333300),
        });
        for (let i = 0; i < MARKING_COUNT; i++) {
            const mark = new THREE.Mesh(
                new THREE.PlaneGeometry(0.15, 2.5),
                markMat
            );
            mark.rotation.x = -Math.PI / 2;
            mark.position.set(0, 0.03, -i * 6);
            world.add(mark);
            this.markings.push(mark);
        }
    }

    update(carSpeed: number, delta: number, cameraZ: number) {
        this.segments.forEach(seg => {
            const worldZ = seg.position.z + (seg.parent?.position.z ?? 0);
            if (worldZ > cameraZ + 16) {
                seg.position.z -= TOTAL_ROAD;
            }
        });

        this.edgeLines.forEach(edge => {
            const worldZ = edge.position.z + (edge.parent?.position.z ?? 0);
            if (worldZ > cameraZ + 16) {
                edge.position.z -= TOTAL_ROAD;
            }
        });

        this.markings.forEach(mark => {
            const worldZ = mark.position.z + (mark.parent?.position.z ?? 0);
            if (worldZ > cameraZ + 16) {
                mark.position.z -= MARKING_LOOP;
            }
        });
    }
}