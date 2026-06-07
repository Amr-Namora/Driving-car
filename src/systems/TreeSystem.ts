import * as THREE from 'three';

// trees also recycle - same trick as road segments
const TREE_LOOP_LENGTH = 110;

interface TreeGroup {
    group: THREE.Group;
    side: number; // -1 left, +1 right
}

export class TreeSystem {
    private trees: TreeGroup[] = [];

    init(world: THREE.Group) {
        // positions picked to look natural, not perfectly spaced
        const zPositions = [-8, -22, -36, -51, -64, -78, -92, -106];

        zPositions.forEach((z, i) => {
            // one tree each side per z position
            this.spawnTree(world, -7.2 - (i % 3) * 0.8, z, i);
            this.spawnTree(world, 7.5 + (i % 2) * 0.6, z + 7, i + 4);
        });
    }

    private spawnTree(world: THREE.Group, x: number, z: number, seed: number) {
        const group = new THREE.Group();
        // scale varies slightly per tree so they dont look copy-pasted
        const scale = 0.78 + (seed % 5) * 0.1;

        // trunk
        const trunkGeo = new THREE.CylinderGeometry(0.15 * scale, 0.28 * scale, 2.2 * scale, 8);
        const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3d1e, roughness: 0.95 });
        const trunk = new THREE.Mesh(trunkGeo, trunkMat);
        trunk.position.y = scale;
        trunk.castShadow = true;
        group.add(trunk);

        const foliageColors = [0x2d7a2d, 0x388e38, 0x4aab4a];
        const fc = foliageColors[seed % 3];

        // three foliage layers
        const layers = [
            { r: 1.25, y: 2.6, color: fc,       sy: 0.75 },
            { r: 1.0,  y: 3.6, color: 0x3cb371,  sy: 1.0  },
            { r: 0.65, y: 4.4, color: 0x267326,  sy: 1.0  },
        ];
        layers.forEach(l => {
            const geo = new THREE.SphereGeometry(l.r * scale, 9, 9);
            const mat = new THREE.MeshStandardMaterial({ color: l.color, roughness: 0.82 });
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.y = l.y * scale;
            mesh.scale.y = l.sy;
            mesh.castShadow = true;
            group.add(mesh);
        });

        group.position.set(x, 0, z);
        world.add(group);

        this.trees.push({ group, side: x < 0 ? -1 : 1 });
    }

    update(cameraZ: number) {
        this.trees.forEach(tree => {
            const worldZ = tree.group.position.z + (tree.group.parent?.position.z ?? 0);
            // if tree is behind camera, jump it forward
            if (worldZ > cameraZ + 18) {
                tree.group.position.z -= TREE_LOOP_LENGTH;
            }
        });
    }
}