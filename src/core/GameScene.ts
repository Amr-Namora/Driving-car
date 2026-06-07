import * as THREE from 'three';

export class GameScene {
    scene:    THREE.Scene;
    camera:   THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    world:    THREE.Group;

    private isZoomed:  boolean = false;
    private targetFOV: number  = 75;

    constructor() {
        this.scene = new THREE.Scene();
        this.world = new THREE.Group();
        this.scene.add(this.world);

        this.camera = new THREE.PerspectiveCamera(
            75,
            window.innerWidth / window.innerHeight,
            0.1,
            1000
        );

        // y controls the height/angle of the camera above the car
        // was 3 before - now 4.2 for a slightly higher overhead feel
        // to test: change the y value below, higher = more top-down
        this.camera.position.set(0, 4.2, 11);
        this.camera.lookAt(0, 0, -50);

        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.toneMapping          = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure  = 1.2;
        this.renderer.shadowMap.enabled    = true;
        this.renderer.shadowMap.type       = THREE.PCFSoftShadowMap;

        document.body.appendChild(this.renderer.domElement);

        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });
    }

    toggleZoom() {
        this.isZoomed  = !this.isZoomed;
        this.targetFOV = this.isZoomed ? 35 : 75;
    }

    update() {
        if (Math.abs(this.camera.fov - this.targetFOV) > 0.1) {
            this.camera.fov += (this.targetFOV - this.camera.fov) * 0.08;
            this.camera.updateProjectionMatrix();
        }
        this.renderer.render(this.scene, this.camera);
    }
}