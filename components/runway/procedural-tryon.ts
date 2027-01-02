import * as THREE from "three";

export interface ProceduralTryOnItem {
  title: string;
  categorySlug: string | null;
  size: string;
  colorHex: string;
}

export interface ProceduralTryOnOptions {
  gender: "male" | "female";
  bodyProfile: string;
  items: ProceduralTryOnItem[];
}

interface BodyProfile {
  height: number;
  shoulder: number;
  chest: number;
  waist: number;
  hips: number;
}

const BODY_PROFILES: Record<string, BodyProfile> = {
  "Baby Small": { height: 1.08, shoulder: 0.24, chest: 0.23, waist: 0.21, hips: 0.24 },
  Small: { height: 1.58, shoulder: 0.39, chest: 0.36, waist: 0.29, hips: 0.35 },
  Medium: { height: 1.7, shoulder: 0.43, chest: 0.4, waist: 0.32, hips: 0.38 },
  Large: { height: 1.78, shoulder: 0.46, chest: 0.44, waist: 0.36, hips: 0.41 },
  XL: { height: 1.84, shoulder: 0.49, chest: 0.48, waist: 0.4, hips: 0.44 },
  XXL: { height: 1.88, shoulder: 0.52, chest: 0.52, waist: 0.44, hips: 0.48 },
};

const DEFAULT_PROFILE = BODY_PROFILES.Medium;
const DEFAULT_GARMENT_COLOR = "#737373";

function hexColor(value: string) {
  return /^#[\da-f]{3}(?:[\da-f]{3})?$/i.test(value) ? value : DEFAULT_GARMENT_COLOR;
}

function garmentKind(
  item: ProceduralTryOnItem
): "set" | "watch" | "shoes" | "bag" | "bottom" | "top" | "unsupported" {
  const value = `${item.categorySlug ?? ""} ${item.title}`.toLowerCase();
  if (/suit|co-?ord|matching set/.test(value)) return "set";
  if (/watch|watches/.test(value)) return "watch";
  if (/shoe|shoes|sneaker|footwear/.test(value)) return "shoes";
  if (/bag|backpack|handbag/.test(value)) return "bag";
  if (/pant|trouser|jean|shalwar/.test(value)) return "bottom";
  if (/shirt|tee|t-shirt|top|jacket|coat|hoodie|kurta/.test(value)) return "top";
  if (/accessor/.test(value)) return "unsupported";
  return "top";
}

function fabricMaterial(color: string) {
  return new THREE.MeshPhysicalMaterial({
    color: hexColor(color),
    roughness: 0.76,
    metalness: 0.015,
    sheen: 0.18,
    side: THREE.DoubleSide,
  });
}

function meshWithMaterial(
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  name: string
) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
}

function addEllipsoid(
  parent: THREE.Object3D,
  name: string,
  position: THREE.Vector3,
  scale: THREE.Vector3,
  material: THREE.Material,
  segments = 24
) {
  const mesh = meshWithMaterial(
    new THREE.SphereGeometry(1, segments, Math.max(12, Math.floor(segments * 0.7))),
    material,
    name
  );
  mesh.position.copy(position);
  mesh.scale.copy(scale);
  parent.add(mesh);
  return mesh;
}

function addSegment(
  parent: THREE.Object3D,
  name: string,
  start: THREE.Vector3,
  end: THREE.Vector3,
  startRadius: number,
  endRadius: number,
  material: THREE.Material
) {
  const direction = end.clone().sub(start);
  const mesh = meshWithMaterial(
    new THREE.CylinderGeometry(endRadius, startRadius, direction.length(), 20, 1, false),
    material,
    name
  );
  mesh.position.copy(start).add(end).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  parent.add(mesh);
  return mesh;
}

function addBodySurface(
  parent: THREE.Object3D,
  name: string,
  rings: Array<{ y: number; width: number; depth: number }>,
  material: THREE.Material,
  segments = 40
) {
  const positions: number[] = [];
  const indices: number[] = [];
  const profileCurve = new THREE.CatmullRomCurve3(
    rings.map((ring) => new THREE.Vector3(ring.width, ring.y, ring.depth)),
    false,
    "centripetal"
  );
  const smoothRings = profileCurve.getPoints(Math.max((rings.length - 1) * 8, 8));
  for (const ring of smoothRings) {
    for (let segment = 0; segment <= segments; segment += 1) {
      const angle = (segment / segments) * Math.PI * 2;
      positions.push(
        Math.cos(angle) * Math.max(ring.x, 0.01),
        ring.y,
        Math.sin(angle) * Math.max(ring.z, 0.01)
      );
    }
  }
  for (let ring = 0; ring < smoothRings.length - 1; ring += 1) {
    const ringStart = ring * (segments + 1);
    const nextStart = (ring + 1) * (segments + 1);
    for (let segment = 0; segment < segments; segment += 1) {
      const a = ringStart + segment;
      const b = a + 1;
      const c = nextStart + segment;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = meshWithMaterial(geometry, material, name);
  parent.add(mesh);
  return mesh;
}

function addTorsoLayer(
  parent: THREE.Object3D,
  name: string,
  profile: BodyProfile,
  gender: "male" | "female",
  factor: number,
  material: THREE.Material,
  cropped = false
) {
  const scale = profile.height / DEFAULT_PROFILE.height;
  const shoulder = profile.shoulder * (gender === "female" ? 0.94 : 1);
  const chest = profile.chest * (gender === "female" ? 1.02 : 1);
  const waist = profile.waist * (gender === "female" ? 0.96 : 1);
  const hips = profile.hips * (gender === "female" ? 1.08 : 1);
  const rings = cropped
    ? [
        { y: 1.48 * scale, width: shoulder * 0.48 * factor, depth: 0.17 * scale * factor },
        { y: 1.39 * scale, width: chest * 0.5 * factor, depth: 0.145 * scale * factor },
        { y: 1.27 * scale, width: chest * 0.49 * factor, depth: 0.14 * scale * factor },
      ]
    : [
        { y: 1.48 * scale, width: shoulder * 0.47 * factor, depth: 0.17 * scale * factor },
        { y: 1.38 * scale, width: chest * 0.5 * factor, depth: 0.15 * scale * factor },
        { y: 1.25 * scale, width: chest * 0.48 * factor, depth: 0.145 * scale * factor },
        { y: 1.12 * scale, width: waist * 0.51 * factor, depth: 0.125 * scale * factor },
        { y: 0.98 * scale, width: hips * 0.5 * factor, depth: 0.145 * scale * factor },
      ];
  return addBodySurface(parent, name, rings, material);
}

function addTop(
  parent: THREE.Object3D,
  item: ProceduralTryOnItem,
  profile: BodyProfile,
  gender: "male" | "female"
) {
  const factor = 1;
  const scale = profile.height / DEFAULT_PROFILE.height;
  const color = fabricMaterial(item.colorHex);
  addTorsoLayer(parent, `garment-top-${item.title}`, profile, gender, factor, color);
  const collar = meshWithMaterial(
    new THREE.TorusGeometry(0.082 * scale, 0.012 * scale, 8, 32),
    color,
    `garment-collar-${item.title}`
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.465 * scale;
  parent.add(collar);
  const sleeveLength = /jacket|coat|hoodie/.test(item.title.toLowerCase()) ? 0.43 : 0.19;
  for (const side of [-1, 1]) {
    const shoulder = new THREE.Vector3(side * profile.shoulder * 0.47, 1.41 * scale, 0);
    const elbow = new THREE.Vector3(side * (profile.shoulder * 0.47 + 0.17 * factor), 1.29 * scale, 0);
    const sleeveEnd = new THREE.Vector3(
      side * (profile.shoulder * 0.47 + sleeveLength * factor),
      (1.41 - sleeveLength * 0.62) * scale,
      0
    );
    addSegment(parent, `garment-sleeve-${item.title}-${side}`, shoulder, sleeveEnd, 0.09 * factor * scale, 0.07 * factor * scale, color);
    if (sleeveLength > 0.3) {
      addSegment(parent, `garment-sleeve-cuff-${item.title}-${side}`, elbow, sleeveEnd, 0.075 * factor * scale, 0.062 * factor * scale, color);
    }
  }
}

function addBottom(
  parent: THREE.Object3D,
  item: ProceduralTryOnItem,
  profile: BodyProfile
) {
  const factor = 1;
  const scale = profile.height / DEFAULT_PROFILE.height;
  const material = fabricMaterial(item.colorHex);
  addBodySurface(
    parent,
    `garment-waist-${item.title}`,
    [
      { y: 1.055 * scale, width: profile.hips * 0.52 * factor, depth: 0.155 * scale * factor },
      { y: 0.91 * scale, width: profile.hips * 0.49 * factor, depth: 0.15 * scale * factor },
    ],
    material
  );
  for (const side of [-1, 1]) {
    const legOffset = profile.hips * 0.28;
    const hip = new THREE.Vector3(side * legOffset, 0.95 * scale, 0);
    const knee = new THREE.Vector3(side * legOffset * 1.08, 0.48 * scale, 0);
    const ankle = new THREE.Vector3(side * legOffset * 1.08, 0.08 * scale, 0);
    addSegment(parent, `garment-trouser-upper-${item.title}-${side}`, hip, knee, 0.105 * factor * scale, 0.078 * factor * scale, material);
    addSegment(parent, `garment-trouser-lower-${item.title}-${side}`, knee, ankle, 0.078 * factor * scale, 0.055 * factor * scale, material);
  }
}

function addShoes(parent: THREE.Object3D, item: ProceduralTryOnItem, profile: BodyProfile) {
  const scale = profile.height / DEFAULT_PROFILE.height;
  const material = fabricMaterial(item.colorHex);
  for (const side of [-1, 1]) {
    addEllipsoid(
      parent,
      `garment-shoe-${item.title}-${side}`,
      new THREE.Vector3(side * 0.12 * scale, 0.045 * scale, 0.055 * scale),
      new THREE.Vector3(0.078 * scale, 0.055 * scale, 0.16 * scale),
      material
    );
  }
}

function addWatch(parent: THREE.Object3D, item: ProceduralTryOnItem, profile: BodyProfile) {
  const scale = profile.height / DEFAULT_PROFILE.height;
  const wristX = (profile.shoulder * 0.48 + 0.32) * scale;
  const watch = new THREE.Group();
  watch.name = `garment-watch-${item.title}`;
  const wrist = new THREE.Vector3(-wristX, 1.02 * scale, 0.005);
  const strap = meshWithMaterial(
    new THREE.TorusGeometry(0.042 * scale, 0.012 * scale, 8, 24),
    fabricMaterial(item.colorHex),
    `watch-strap-${item.title}`
  );
  strap.rotation.y = Math.PI / 2;
  strap.position.copy(wrist);
  watch.add(strap);
  const face = meshWithMaterial(
    new THREE.CylinderGeometry(0.037 * scale, 0.037 * scale, 0.018 * scale, 24),
    new THREE.MeshStandardMaterial({ color: "#d7b56d", metalness: 0.72, roughness: 0.28 }),
    `watch-face-${item.title}`
  );
  face.position.copy(wrist).add(new THREE.Vector3(0, 0.005, 0.02 * scale));
  face.rotation.x = Math.PI / 2;
  watch.add(face);
  parent.add(watch);
}

function addBag(parent: THREE.Object3D, item: ProceduralTryOnItem, profile: BodyProfile) {
  const scale = profile.height / DEFAULT_PROFILE.height;
  const bag = new THREE.Group();
  bag.name = `garment-bag-${item.title}`;
  const material = fabricMaterial(item.colorHex);
  const body = meshWithMaterial(
    new THREE.BoxGeometry(0.23 * scale, 0.27 * scale, 0.11 * scale),
    material,
    `bag-body-${item.title}`
  );
  body.position.set(0.34 * scale, 0.88 * scale, 0.1 * scale);
  bag.add(body);
  const strapPath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.24 * scale, 1.42 * scale, 0.03),
    new THREE.Vector3(0.42 * scale, 1.25 * scale, 0.12),
    new THREE.Vector3(0.4 * scale, 0.98 * scale, 0.16),
    new THREE.Vector3(0.34 * scale, 0.76 * scale, 0.15),
  ]);
  bag.add(meshWithMaterial(
    new THREE.TubeGeometry(strapPath, 28, 0.018 * scale, 8, false),
    fabricMaterial(item.colorHex),
    `bag-strap-${item.title}`
  ));
  parent.add(bag);
}

function addBaseAvatar(
  parent: THREE.Object3D,
  profile: BodyProfile,
  gender: "male" | "female",
  idleParts: THREE.Object3D[]
) {
  const scale = profile.height / DEFAULT_PROFILE.height;
  const skin = new THREE.MeshPhysicalMaterial({ color: "#b98970", roughness: 0.56, metalness: 0 });
  const hair = new THREE.MeshStandardMaterial({ color: "#28231f", roughness: 0.88 });
  const baseLayer = "#55534f";
  const shoulder = profile.shoulder * (gender === "female" ? 0.94 : 1);
  const chest = profile.chest * (gender === "female" ? 1.02 : 1);
  const waist = profile.waist * (gender === "female" ? 0.96 : 1);
  const hips = profile.hips * (gender === "female" ? 1.08 : 1);

  addBodySurface(
    parent,
    "avatar-body",
    [
      { y: 1.48 * scale, width: shoulder * 0.47, depth: 0.17 * scale },
      { y: 1.38 * scale, width: chest * 0.5, depth: 0.15 * scale },
      { y: 1.25 * scale, width: chest * 0.48, depth: 0.145 * scale },
      { y: 1.12 * scale, width: waist * 0.51, depth: 0.125 * scale },
      { y: 0.98 * scale, width: hips * 0.5, depth: 0.145 * scale },
      { y: 0.88 * scale, width: hips * 0.46, depth: 0.14 * scale },
    ],
    skin
  );
  addBodySurface(
    parent,
    "neutral-base-shirt",
    [
      { y: 1.47 * scale, width: shoulder * 0.45, depth: 0.174 * scale },
      { y: 1.37 * scale, width: chest * 0.51, depth: 0.155 * scale },
      { y: 1.23 * scale, width: chest * 0.49, depth: 0.15 * scale },
      { y: 1.11 * scale, width: waist * 0.53, depth: 0.13 * scale },
    ],
    new THREE.MeshStandardMaterial({ color: baseLayer, roughness: 0.9, side: THREE.DoubleSide })
  );
  addBodySurface(
    parent,
    "neutral-base-shorts",
    [
      { y: 1.0 * scale, width: hips * 0.52, depth: 0.15 * scale },
      { y: 0.88 * scale, width: hips * 0.49, depth: 0.15 * scale },
      { y: 0.73 * scale, width: hips * 0.44, depth: 0.13 * scale },
    ],
    new THREE.MeshStandardMaterial({ color: baseLayer, roughness: 0.9, side: THREE.DoubleSide })
  );
  addSegment(
    parent,
    "avatar-neck",
    new THREE.Vector3(0, 1.43 * scale, 0),
    new THREE.Vector3(0, 1.57 * scale, 0),
    0.075 * scale,
    0.065 * scale,
    skin
  );
  addEllipsoid(
    parent,
    "avatar-head",
    new THREE.Vector3(0, 1.67 * scale, 0),
    new THREE.Vector3(0.105 * scale, 0.14 * scale, 0.105 * scale),
    skin,
    32
  );
  addEllipsoid(
    parent,
    "avatar-hair",
    new THREE.Vector3(0, 1.76 * scale, -0.005),
    new THREE.Vector3(0.108 * scale, 0.068 * scale, 0.11 * scale),
    hair,
    28
  );
  if (gender === "female") {
    addEllipsoid(
      parent,
      "avatar-long-hair",
      new THREE.Vector3(0, 1.63 * scale, -0.07 * scale),
      new THREE.Vector3(0.096 * scale, 0.19 * scale, 0.07 * scale),
      hair,
      24
    );
    for (const side of [-1, 1]) {
      addEllipsoid(
        parent,
        `avatar-hair-lock-${side}`,
        new THREE.Vector3(side * 0.09 * scale, 1.62 * scale, 0.015 * scale),
        new THREE.Vector3(0.032 * scale, 0.13 * scale, 0.04 * scale),
        hair,
        16
      );
    }
  }
  const eyeMaterial = new THREE.MeshStandardMaterial({ color: "#282522", roughness: 0.44 });
  for (const side of [-1, 1]) {
    addEllipsoid(
      parent,
      `avatar-eye-${side}`,
      new THREE.Vector3(side * 0.038 * scale, 1.69 * scale, 0.094 * scale),
      new THREE.Vector3(0.012 * scale, 0.009 * scale, 0.008 * scale),
      eyeMaterial,
      12
    );
    addEllipsoid(
      parent,
      `avatar-ear-${side}`,
      new THREE.Vector3(side * 0.106 * scale, 1.66 * scale, 0),
      new THREE.Vector3(0.022 * scale, 0.038 * scale, 0.027 * scale),
      skin,
      16
    );
  }
  addEllipsoid(
    parent,
    "avatar-nose",
    new THREE.Vector3(0, 1.66 * scale, 0.104 * scale),
    new THREE.Vector3(0.018 * scale, 0.034 * scale, 0.026 * scale),
    skin,
    12
  );

  for (const side of [-1, 1]) {
    const shoulderPoint = new THREE.Vector3(side * shoulder * 0.48, 1.39 * scale, 0);
    const elbow = new THREE.Vector3(side * (shoulder * 0.48 + 0.17), 1.22 * scale, 0);
    const wrist = new THREE.Vector3(side * (shoulder * 0.48 + 0.32), 1.04 * scale, 0);
    const upperArm = addSegment(parent, `avatar-upper-arm-${side}`, shoulderPoint, elbow, 0.067 * scale, 0.05 * scale, skin);
    const forearm = addSegment(parent, `avatar-forearm-${side}`, elbow, wrist, 0.05 * scale, 0.034 * scale, skin);
    idleParts.push(upperArm, forearm);
    addEllipsoid(
      parent,
      `avatar-shoulder-${side}`,
      shoulderPoint,
      new THREE.Vector3(0.082 * scale, 0.086 * scale, 0.076 * scale),
      skin
    );
    addEllipsoid(
      parent,
      `avatar-elbow-${side}`,
      elbow,
      new THREE.Vector3(0.052 * scale, 0.054 * scale, 0.051 * scale),
      skin
    );
    addEllipsoid(
      parent,
      `avatar-wrist-${side}`,
      wrist,
      new THREE.Vector3(0.036 * scale, 0.04 * scale, 0.036 * scale),
      skin
    );
    addEllipsoid(
      parent,
      `avatar-hand-${side}`,
      new THREE.Vector3(side * (shoulder * 0.48 + 0.35), 1.005 * scale, 0),
      new THREE.Vector3(0.039 * scale, 0.075 * scale, 0.027 * scale),
      skin
    );
    const hip = new THREE.Vector3(side * 0.105 * scale, 0.91 * scale, 0);
    const knee = new THREE.Vector3(side * 0.12 * scale, 0.49 * scale, 0);
    const ankle = new THREE.Vector3(side * 0.12 * scale, 0.08 * scale, 0);
    addSegment(parent, `avatar-thigh-${side}`, hip, knee, 0.095 * scale, 0.068 * scale, skin);
    addSegment(parent, `avatar-calf-${side}`, knee, ankle, 0.068 * scale, 0.04 * scale, skin);
    addEllipsoid(
      parent,
      `avatar-knee-${side}`,
      knee,
      new THREE.Vector3(0.071 * scale, 0.071 * scale, 0.067 * scale),
      skin
    );
    addEllipsoid(
      parent,
      `avatar-foot-${side}`,
      new THREE.Vector3(side * 0.12 * scale, 0.045 * scale, 0.04 * scale),
      new THREE.Vector3(0.055 * scale, 0.042 * scale, 0.12 * scale),
      skin
    );
  }
}

function addRunwayStage(parent: THREE.Object3D) {
  const platform = meshWithMaterial(
    new THREE.CylinderGeometry(0.58, 0.66, 0.1, 64),
    new THREE.MeshStandardMaterial({ color: "#d8d1c6", roughness: 0.75, metalness: 0.08 }),
    "runway-platform"
  );
  platform.position.y = -0.055;
  parent.add(platform);
  const rim = meshWithMaterial(
    new THREE.TorusGeometry(0.61, 0.008, 8, 64),
    new THREE.MeshStandardMaterial({ color: "#ad8d58", metalness: 0.68, roughness: 0.3 }),
    "runway-platform-rim"
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.0;
  parent.add(rim);

  const arch = meshWithMaterial(
    new THREE.TorusGeometry(1.05, 0.012, 8, 72),
    new THREE.MeshStandardMaterial({ color: "#b8a27e", metalness: 0.4, roughness: 0.45 }),
    "runway-backdrop-arch"
  );
  arch.position.set(0, 1.02, -0.48);
  parent.add(arch);
  const centerLine = meshWithMaterial(
    new THREE.BoxGeometry(0.018, 2.0, 0.018),
    new THREE.MeshStandardMaterial({ color: "#e1d6c6", roughness: 0.6 }),
    "runway-backdrop-line"
  );
  centerLine.position.set(0, 1.0, -0.51);
  parent.add(centerLine);
}

export function createProceduralTryOnModel(options: ProceduralTryOnOptions) {
  const profile = BODY_PROFILES[options.bodyProfile] ?? DEFAULT_PROFILE;
  const root = new THREE.Group();
  root.name = "procedural-runway-demo";
  const body = new THREE.Group();
  body.name = "procedural-avatar";
  root.add(body);
  const idleParts: THREE.Object3D[] = [];

  addRunwayStage(root);
  addBaseAvatar(body, profile, options.gender, idleParts);
  for (const item of options.items) {
    switch (garmentKind(item)) {
      case "set":
        addTop(body, item, profile, options.gender);
        addBottom(body, item, profile);
        break;
      case "bottom":
        addBottom(body, item, profile);
        break;
      case "shoes":
        addShoes(body, item, profile);
        break;
      case "watch":
        addWatch(body, item, profile);
        break;
      case "bag":
        addBag(body, item, profile);
        break;
      case "top":
        addTop(body, item, profile, options.gender);
        break;
      case "unsupported":
    }
  }

  const floor = meshWithMaterial(
    new THREE.PlaneGeometry(200, 200),
    new THREE.MeshStandardMaterial({ color: "#eee9e1", roughness: 0.88 }),
    "runway-floor"
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.112;
  root.add(floor);

  return {
    root,
    height: profile.height,
    update(time: number) {
      body.position.y = Math.sin(time * 1.7) * 0.008;
      body.rotation.y = Math.sin(time * 0.55) * 0.012;
      idleParts.forEach((part, index) => {
        part.rotation.z = Math.sin(time * 1.2 + index * 0.35) * 0.012;
      });
    },
  };
}
