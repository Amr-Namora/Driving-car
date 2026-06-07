import * as THREE from 'three';

export class LightingSystem {
    private lamps: THREE.Group[] = [];
    private readonly LAMP_LOOP = 110;

    init(scene: THREE.Scene, world: THREE.Group) {
        // sunset directional light - low angle like real sunset
        const sunLight = new THREE.DirectionalLight(0xff6422, 1.8);
        sunLight.position.set(0, 8, -100);
        sunLight.castShadow = true;
        sunLight.shadow.mapSize.width = 2048;
        sunLight.shadow.mapSize.height = 2048;
        sunLight.shadow.camera.near = 0.5;
        sunLight.shadow.camera.far = 500;
        sunLight.shadow.camera.left = -50;
        sunLight.shadow.camera.right = 50;
        sunLight.shadow.camera.top = 50;
        sunLight.shadow.camera.bottom = -50;
        scene.add(sunLight);

        // dim ambient - evening feel
        const ambientLight = new THREE.AmbientLight(0x1a0a00, 0.6);
        scene.add(ambientLight);

        // sky/ground color variation
        const hemiLight = new THREE.HemisphereLight(0xff4500, 0x0d1a00, 0.5);
        scene.add(hemiLight);

        // sunset sky dome
        this.createSunsetSky(scene);

        // grass ground
        const grassGeo = new THREE.PlaneGeometry(300, 300);
        const grassMat = new THREE.MeshStandardMaterial({
            color: 0x1a3d0f,
            roughness: 0.9,
        });
        const grass = new THREE.Mesh(grassGeo, grassMat);
        grass.rotation.x = -Math.PI / 2;
        grass.position.set(0, -0.12, -50);
        grass.receiveShadow = true;
        scene.add(grass);

        // warm fog matching sunset
        scene.fog = new THREE.FogExp2(0xff6b35, 0.007);

        // street lamps - stored so we can recycle them
        const lampZPositions = [-12, -28, -47, -65, -88];
        lampZPositions.forEach(z => {
            this.lamps.push(this.createStreetLamp(world, 4.5, z));
            this.lamps.push(this.createStreetLamp(world, -4.5, z));
        });
    }

    private createSunsetSky(scene: THREE.Scene) {
        const skyGeo = new THREE.SphereGeometry(400, 32, 32);
        const skyMat = new THREE.ShaderMaterial({
            side: THREE.BackSide,
            uniforms: {
                topColor:     { value: new THREE.Color(0x03001a) },
                midColor:     { value: new THREE.Color(0xc0390a) },
                horizonColor: { value: new THREE.Color(0xff6a00) },
                sunColor:     { value: new THREE.Color(0xffee88) },
                sunPosition:  { value: new THREE.Vector3(0, -0.08, -1).normalize() },
            },
            vertexShader: `
                varying vec3 vWorldPosition;
                void main() {
                    vec4 worldPos = modelMatrix * vec4(position, 1.0);
                    vWorldPosition = worldPos.xyz;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                uniform vec3 topColor;
                uniform vec3 midColor;
                uniform vec3 horizonColor;
                uniform vec3 sunColor;
                uniform vec3 sunPosition;
                varying vec3 vWorldPosition;

                void main() {
                    float h = normalize(vWorldPosition).y;
                    vec3 sky;
                    if (h > 0.15) {
                        float t = (h - 0.15) / 0.85;
                        sky = mix(midColor, topColor, t);
                    } else {
                        float t = (h + 1.0) / 1.15;
                        sky = mix(horizonColor, midColor, t);
                    }
                    vec3 dir = normalize(vWorldPosition);
                    float sunDot = max(dot(dir, sunPosition), 0.0);
                    float glow = pow(sunDot, 6.0) * 0.9;
                    float core = pow(sunDot, 80.0) * 1.5;
                    sky = mix(sky, sunColor * 1.3, glow);
                    sky = mix(sky, vec3(1.0, 0.98, 0.85), core);
                    gl_FragColor = vec4(sky, 1.0);
                }
            `,
        });
        scene.add(new THREE.Mesh(skyGeo, skyMat));

        // sun disc
        const sunGeo = new THREE.CircleGeometry(6, 32);
        const sunMat = new THREE.MeshBasicMaterial({ color: 0xffdd44, side: THREE.DoubleSide });
        const sun = new THREE.Mesh(sunGeo, sunMat);
        sun.position.set(0, -2, -380);
        scene.add(sun);

        const coreGeo = new THREE.CircleGeometry(3.5, 32);
        const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
        const core = new THREE.Mesh(coreGeo, coreMat);
        core.position.set(0, -2, -379);
        scene.add(core);
    }

    private createStreetLamp(world: THREE.Group, x: number, z: number): THREE.Group {
        const group = new THREE.Group();

        const metalMat = new THREE.MeshStandardMaterial({
            color: 0x1a1a1a, metalness: 0.85, roughness: 0.2,
        });

        // vertical pole
        const post = new THREE.Mesh(
            new THREE.CylinderGeometry(0.06, 0.12, 5, 8), metalMat
        );
        post.position.set(0, 2.5, 0);
        post.castShadow = true;
        group.add(post);

        // horizontal arm
        const armOffsetX = x > 0 ? -0.6 : 0.6;
        const arm = new THREE.Mesh(
            new THREE.CylinderGeometry(0.04, 0.04, 1.2, 6), metalMat
        );
        arm.rotation.z = Math.PI / 2;
        arm.position.set(armOffsetX, 5.1, 0);
        group.add(arm);

        // lamp head
        const head = new THREE.Mesh(
            new THREE.BoxGeometry(0.35, 0.15, 0.5),
            new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.7, roughness: 0.3 })
        );
        head.position.set(armOffsetX * 2, 5.0, 0);
        group.add(head);

        // glowing bulb
        const bulb = new THREE.Mesh(
            new THREE.SphereGeometry(0.22, 8, 8),
            new THREE.MeshBasicMaterial({ color: 0xfffde7 })
        );
        bulb.position.set(armOffsetX * 2, 4.8, 0);
        group.add(bulb);

        // glow halo
        const glow = new THREE.Mesh(
            new THREE.SphereGeometry(0.38, 8, 8),
            new THREE.MeshBasicMaterial({ color: 0xffdd44, transparent: true, opacity: 0.55 })
        );
        glow.position.set(armOffsetX * 2, 4.8, 0);
        group.add(glow);

        // actual light source
        const pointLight = new THREE.PointLight(0xffdd88, 3.5, 18);
        pointLight.position.set(armOffsetX * 2, 4.7, 0);
        group.add(pointLight);

        // place the whole group at correct position
        group.position.set(x, 0, z);
        world.add(group);

        return group;
    }

    update(cameraZ: number) {
        this.lamps.forEach(lamp => {
            const worldZ = lamp.position.z + (lamp.parent?.position.z ?? 0);
            if (worldZ > cameraZ + 18) {
                lamp.position.z -= this.LAMP_LOOP;
            }
        });
    }
}