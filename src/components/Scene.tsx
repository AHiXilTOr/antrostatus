// src/components/Scene.tsx

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  type MutableRefObject,
} from 'react';

import {
  Billboard,
  OrbitControls,
} from '@react-three/drei';

import {
  useFrame,
  useThree,
} from '@react-three/fiber';

import * as THREE from 'three';
import type { Group } from 'three';

import { useStore } from '../store/useStore';

import {
  ALL_ZONES,
  ZONE_MAP,
  SEVERITY_COLORS,
  type BodyZone,
  type ZoneRisk,
} from '../data/zones';

import type {
  ProjectionData,
  ProjectedZone,
} from './LabelsOverlay';

// =========================================================
// CAMERA AND RESPONSIVE SETTINGS
// =========================================================

const CAMERA_Z = 8;
const CAMERA_FOV = 45;

const MODEL_FILL_HEIGHT_DESKTOP = 0.90;
const MODEL_FILL_HEIGHT_MOBILE = 0.78;
const MODEL_FILL_WIDTH = 0.86;

const MOBILE_WIDTH_BREAKPOINT = 900;
const PORTRAIT_ASPECT_BREAKPOINT = 0.85;

const MODEL_COLOR_LIGHT = '#e2d6bc';
const MODEL_COLOR_DARK = '#8f7f63';

const MATERIAL_LIGHT = {
  metalness: 0.12,
  roughness: 0.68,
  envMapIntensity: 0,
};

const MATERIAL_DARK = {
  metalness: 0.08,
  roughness: 0.86,
  envMapIntensity: 0,
};

// =========================================================
// TYPES
// =========================================================

interface ZoneUniforms {
  uPointPos: {
    value: THREE.Vector3[];
  };

  uPointRadius: {
    value: number[];
  };

  uPointColor: {
    value: THREE.Vector3[];
  };

  uPointActive: {
    value: number[];
  };
}

interface ZoneMaterialPair {
  styled: THREE.MeshStandardMaterial;
  textured: THREE.MeshStandardMaterial;
  uniforms: ZoneUniforms;
}

interface ModelTransform {
  scale: number;
  groupY: number;
}

interface SceneProps {
  modelScene: Group;
  projectionRef: MutableRefObject<ProjectionData>;
  onToggleZone: (zoneId: string) => void;
  visibility: Map<string, boolean>;
  showNerves: boolean;
  showMarkers: boolean;
  showTexture?: boolean;
}

type NervePoint = readonly [number, number, number];

// =========================================================
// CONSTANTS
// =========================================================

const noRaycast = () => {};
const NERVE_COLOR = '#ffb000';

// The paths are authored on posterior guide points, then moved toward
// the model's sagittal interior plane. The GLB is a single muscle shell,
// so this is an illustrative internal overlay rather than a volumetric nerve mesh.
const NERVE_INTERIOR_DEPTH_FACTOR = 0.12;
const NERVE_CORE_RADIUS = 0.0032;

// =========================================================
// RESPONSIVE MODEL CALCULATION
// =========================================================

const calculateModelTransform = (
  scene: THREE.Object3D,
  aspect: number,
  isMobile: boolean,
): ModelTransform => {
  scene.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(scene);
  const size = new THREE.Vector3();
  box.getSize(size);

  const safeHeight = Math.max(size.y, 0.001);
  const safeWidth = Math.max(size.x, 0.001);

  const visibleHeight =
    2 *
    CAMERA_Z *
    Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV / 2));

  const visibleWidth = visibleHeight * Math.max(aspect, 0.1);
  const portrait = aspect < PORTRAIT_ASPECT_BREAKPOINT;

  const targetHeight =
    visibleHeight *
    (isMobile && portrait
      ? MODEL_FILL_HEIGHT_MOBILE
      : MODEL_FILL_HEIGHT_DESKTOP);

  const targetWidth = visibleWidth * MODEL_FILL_WIDTH;

  // Model must fit both the available height and width.
  const heightScale = targetHeight / safeHeight;
  const widthScale = targetWidth / safeWidth;
  const scale = Math.min(heightScale, widthScale);

  // Reserve extra room below the model on portrait phones.
  const floorOffset =
    visibleHeight *
    (isMobile && portrait ? 0.14 : 0.08);

  const floorY = -visibleHeight / 2 + floorOffset;
  const groupY = floorY - box.min.y * scale;

  return { scale, groupY };
};

// =========================================================
// POSTERIOR NERVOUS-SYSTEM PATHS
// =========================================================

// Coordinates are in the local coordinate system of the supplied
// human-skeleton.glb model. They were sampled/projected onto its
// posterior mesh surface. The model has one external muscle mesh,
// not separate nerve or organ meshes: these are illustrative surface
// pathways, not a medically exact rendering of peripheral nerves.
//
// +Y is up. -Z is the posterior direction. The arm paths follow the
// posterior/lateral surfaces of the arms; the leg paths follow the
// posterior pelvis, legs and heels. If the GLB asset is replaced, these
// paths should be projected again against the new mesh.

const POSTERIOR_NERVE_PATHS: readonly (readonly NervePoint[])[] = [
  // Central cord: occipital region down the posterior midline.
  [
    [0.00000, 1.72000, -0.12742], [0.00000, 1.69500, -0.12492], [0.00000, 1.67000, -0.11142],
    [0.00000, 1.64500, -0.09641], [0.00000, 1.62000, -0.08445], [0.00000, 1.59500, -0.08277],
    [0.00000, 1.57000, -0.08323], [0.00000, 1.54500, -0.09236], [0.00000, 1.52000, -0.10090],
    [0.00000, 1.49500, -0.10669], [0.00000, 1.47000, -0.11801], [0.00000, 1.44500, -0.12877],
    [0.00000, 1.42000, -0.13644], [0.00000, 1.39500, -0.13541], [0.00000, 1.37000, -0.13654],
    [0.00000, 1.34500, -0.13016], [0.00000, 1.32000, -0.11399], [0.00000, 1.29500, -0.10686],
    [0.00000, 1.27000, -0.09983], [0.00000, 1.24500, -0.09063], [0.00000, 1.22000, -0.08009],
    [0.00000, 1.19500, -0.06937], [0.00000, 1.17000, -0.05986], [0.00000, 1.14500, -0.05418],
    [0.00000, 1.12000, -0.05779], [0.00000, 1.09500, -0.07689], [0.00000, 1.07000, -0.08848],
    [0.00000, 1.04500, -0.10056], [0.00000, 1.02000, -0.10524], [0.00000, 0.99500, -0.11465],
    [0.00000, 0.97000, -0.11843], [0.00000, 0.94500, -0.11769], [0.00000, 0.92000, -0.11190],
    [0.00000, 0.89500, -0.09891],
  ],
  // Brachial pathways: posterior shoulder and arm surfaces.
  [
    [-0.01221, 1.43590, -0.14559], [0.02731, 1.43792, -0.14843], [0.05359, 1.43065, -0.15066],
    [0.07974, 1.42752, -0.15122], [0.10365, 1.41950, -0.15026], [0.12967, 1.40548, -0.14560],
    [0.14548, 1.39825, -0.14046], [0.16135, 1.38805, -0.13054], [0.20056, 1.40211, -0.12230],
    [0.21532, 1.39244, -0.11368], [0.23987, 1.33882, -0.09546], [0.25186, 1.31292, -0.09442],
    [0.26385, 1.29703, -0.09232], [0.27226, 1.27679, -0.09018], [0.27949, 1.25800, -0.08532],
    [0.28556, 1.24776, -0.08111], [0.29558, 1.22095, -0.07159], [0.29812, 1.17608, -0.06613],
    [0.31940, 1.14954, -0.05294], [0.32920, 1.12465, -0.04916], [0.34025, 1.10083, -0.04478],
    [0.34974, 1.08212, -0.04067], [0.35764, 1.06689, -0.03632], [0.36648, 1.04585, -0.02968],
    [0.37616, 1.02529, -0.02275], [0.39689, 0.98513, -0.01077], [0.41532, 0.96098, -0.00404],
  ],
  [
    [-0.01221, 1.43590, -0.14559], [-0.02650, 1.43897, -0.14868], [-0.05398, 1.43054, -0.15072],
    [-0.07950, 1.42715, -0.15129], [-0.10292, 1.42004, -0.15024], [-0.12915, 1.40589, -0.14431],
    [-0.14391, 1.39875, -0.14001], [-0.16031, 1.38564, -0.12968], [-0.20209, 1.40241, -0.12183],
    [-0.21600, 1.39387, -0.11371], [-0.23741, 1.33899, -0.09511], [-0.25172, 1.31363, -0.09369],
    [-0.26330, 1.29793, -0.09157], [-0.26980, 1.27817, -0.09024], [-0.27923, 1.25955, -0.08451],
    [-0.28675, 1.24695, -0.07945], [-0.29502, 1.22368, -0.07170], [-0.29717, 1.17697, -0.06612],
    [-0.31948, 1.14843, -0.05252], [-0.32881, 1.12392, -0.04879], [-0.33917, 1.10227, -0.04470],
    [-0.34931, 1.08399, -0.04043], [-0.35673, 1.06797, -0.03625], [-0.36678, 1.04549, -0.02920],
    [-0.37400, 1.02737, -0.02346], [-0.39337, 0.98858, -0.01158], [-0.41446, 0.96158, -0.00360],
  ],
  // Lumbosacral pathways: posterior pelvis, legs and heels.
  [
    [0.02874, 0.90863, -0.13968], [0.03924, 0.89108, -0.14172], [0.05151, 0.87573, -0.13886],
    [0.06662, 0.85858, -0.12993], [0.07940, 0.83288, -0.11320], [0.09886, 0.75827, -0.09332],
    [0.10846, 0.73026, -0.09748], [0.11308, 0.70477, -0.09897], [0.12549, 0.66907, -0.09709],
    [0.12298, 0.65087, -0.09685], [0.12119, 0.62585, -0.09259], [0.13887, 0.57053, -0.08394],
    [0.14408, 0.50574, -0.09039], [0.14694, 0.48533, -0.09852], [0.15073, 0.46471, -0.10490],
    [0.15256, 0.44653, -0.10921], [0.15428, 0.41870, -0.11390], [0.15566, 0.38957, -0.11678],
    [0.16094, 0.36065, -0.11570], [0.16040, 0.33316, -0.11397], [0.15968, 0.31359, -0.11126],
    [0.15195, 0.26731, -0.10248], [0.14468, 0.23416, -0.10001], [0.14114, 0.19310, -0.09826],
    [0.13994, 0.15210, -0.10036], [0.13979, 0.11398, -0.10848], [0.13843, 0.08678, -0.11841],
    [0.14091, 0.06604, -0.12636], [0.14075, 0.05293, -0.12976], [0.14046, 0.04012, -0.13095],
  ],
  [
    [0.02874, 0.90863, -0.13968], [-0.03937, 0.89048, -0.14184], [-0.05159, 0.87540, -0.13910],
    [-0.06603, 0.85877, -0.13048], [-0.07968, 0.83152, -0.11298], [-0.09842, 0.75913, -0.09343],
    [-0.10772, 0.73225, -0.09742], [-0.11365, 0.70552, -0.09883], [-0.12628, 0.67071, -0.09659],
    [-0.12744, 0.64388, -0.09466], [-0.13321, 0.61120, -0.09029], [-0.13863, 0.58188, -0.08613],
    [-0.14375, 0.50762, -0.08953], [-0.14627, 0.48539, -0.09860], [-0.15014, 0.46770, -0.10404],
    [-0.15340, 0.44611, -0.10893], [-0.15446, 0.41821, -0.11371], [-0.15531, 0.38938, -0.11671],
    [-0.16020, 0.36066, -0.11556], [-0.16101, 0.33264, -0.11365], [-0.15715, 0.31336, -0.11095],
    [-0.15174, 0.26807, -0.10235], [-0.14676, 0.23376, -0.09915], [-0.14004, 0.19386, -0.09779],
    [-0.13959, 0.15312, -0.10001], [-0.13847, 0.11271, -0.10927], [-0.13903, 0.08801, -0.11834],
    [-0.13918, 0.06573, -0.12645], [-0.14039, 0.05312, -0.12968], [-0.14076, 0.03996, -0.13083],
  ],
];

// =========================================================
// BUILD INTERNAL NERVOUS-SYSTEM GEOMETRY
// =========================================================

const buildNerveGeometries = (
  scale: number,
  groupY: number,
): THREE.BufferGeometry[] => {
  return POSTERIOR_NERVE_PATHS.map((path, pathIndex) => {
    // Move the guide coordinates from the posterior surface toward
    // the centre depth of the body. X/Y follow the existing anatomical
    // paths; Z is compressed toward the sagittal interior plane.
    const points = path.map(([x, y, z]) =>
      new THREE.Vector3(
        x * scale,
        groupY + y * scale,
        z * NERVE_INTERIOR_DEPTH_FACTOR * scale,
      ),
    );

    const curve = new THREE.CatmullRomCurve3(
      points,
      false,
      'centripetal',
      0.5,
    );

    const tubularSegments = Math.max(48, path.length * 2);
    const radius = pathIndex === 0
      ? NERVE_CORE_RADIUS * 1.2
      : NERVE_CORE_RADIUS;

    const geometry = new THREE.TubeGeometry(
      curve,
      tubularSegments,
      radius * scale,
      6,
      false,
    );

    geometry.computeBoundingSphere();
    return geometry;
  });
};

// =========================================================
// CREATE THE TWO MATERIAL VARIANTS
// =========================================================

const attachZoneShader = (
  material: THREE.MeshStandardMaterial,
  uniforms: ZoneUniforms,
  pointCount: number,
) => {
  material.userData.zoneUniforms = uniforms;

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uPointPos = uniforms.uPointPos;
    shader.uniforms.uPointRadius = uniforms.uPointRadius;
    shader.uniforms.uPointColor = uniforms.uPointColor;
    shader.uniforms.uPointActive = uniforms.uPointActive;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `
          #include <common>

          varying vec3 vLocalPos;
          varying vec3 vWorldNormal;
          varying vec3 vViewDir;
        `,
      )
      .replace(
        '#include <begin_vertex>',
        `
          #include <begin_vertex>

          vLocalPos = position;

          vWorldNormal = normalize(
            mat3(modelMatrix) * normal
          );

          vec4 worldPos =
            modelMatrix * vec4(position, 1.0);

          vViewDir = normalize(
            cameraPosition - worldPos.xyz
          );
        `,
      );

    let glowCode = '';

    for (let index = 0; index < pointCount; index++) {
      glowCode += `
        {
          float d = distance(
            vLocalPos,
            uPointPos[${index}]
          );

          float w = smoothstep(
            uPointRadius[${index}],
            0.0,
            d
          );

          w = w * w;

          zoneGlow += uPointColor[${index}]
            * (w * uPointActive[${index}]);
        }
      `;
    }

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `
          #include <common>

          varying vec3 vLocalPos;
          varying vec3 vWorldNormal;
          varying vec3 vViewDir;

          uniform vec3 uPointPos[${pointCount}];
          uniform float uPointRadius[${pointCount}];
          uniform vec3 uPointColor[${pointCount}];
          uniform float uPointActive[${pointCount}];
        `,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `
          #include <emissivemap_fragment>

          vec3 zoneGlow = vec3(0.0);

          ${glowCode}

          float fresnel = pow(
            1.0 - max(
              dot(
                normalize(vWorldNormal),
                normalize(vViewDir)
              ),
              0.0
            ),
            2.0
          );

          zoneGlow +=
            vec3(1.0, 0.7, 0.25)
            * fresnel
            * 0.15;

          totalEmissiveRadiance += zoneGlow * 1.35;
        `,
      );
  };

  // The textured and styled materials have different map defines,
  // so let Three.js compile and cache their shader programs separately.
  material.customProgramCacheKey = () =>
    `zoneGlowV3-${pointCount}-${material.map ? 'textured' : 'styled'}`;
};

const createZoneMaterialPair = (
  pointSources: {
    zoneId: string;
    pos: [number, number, number];
    radius: number;
  }[],
  sourceMaterial: THREE.MeshStandardMaterial,
): ZoneMaterialPair => {
  const pointCount = pointSources.length;

  const uniforms: ZoneUniforms = {
    uPointPos: {
      value: pointSources.map(() => new THREE.Vector3()),
    },
    uPointRadius: {
      value: pointSources.map((source) => source.radius),
    },
    uPointColor: {
      value: pointSources.map(() => new THREE.Vector3(0, 0, 0)),
    },
    uPointActive: {
      value: new Array(pointCount).fill(0),
    },
  };

  // TEXTURED MATERIAL:
  // Clone the original GLB material and leave all of its properties
  // untouched: baseColor map, metallic/roughness map, UV settings,
  // texture transforms, sampler settings and color factor.
  const textured = sourceMaterial.clone();
  textured.name = `${sourceMaterial.name || 'GLB'}_originalTexture`;

  // STYLED MATERIAL:
  // A separate clone keeps the app's original monochrome appearance.
  const styled = sourceMaterial.clone();
  styled.name = `${sourceMaterial.name || 'GLB'}_styled`;

  styled.map = null;
  styled.metalnessMap = null;
  styled.roughnessMap = null;
  styled.normalMap = null;
  styled.aoMap = null;
  styled.emissiveMap = null;
  styled.alphaMap = null;
  styled.lightMap = null;
  styled.bumpMap = null;
  styled.displacementMap = null;

  styled.color.set(MODEL_COLOR_LIGHT);
  styled.metalness = MATERIAL_LIGHT.metalness;
  styled.roughness = MATERIAL_LIGHT.roughness;
  styled.envMapIntensity = MATERIAL_LIGHT.envMapIntensity;
  styled.emissive.set('#000000');
  styled.emissiveIntensity = 0;
  styled.toneMapped = true;

  // Both variants share exactly the same risk uniforms, so switching
  // appearance never changes marker positions or risk highlighting.
  attachZoneShader(textured, uniforms, pointCount);
  attachZoneShader(styled, uniforms, pointCount);

  return {
    styled,
    textured,
    uniforms,
  };
};

// =========================================================
// UPDATE POINT POSITIONS IN MESH-LOCAL COORDINATES
// =========================================================

const updatePointPositions = (
  clonedScene: THREE.Group,
  pointSources: {
    zoneId: string;
    pos: [number, number, number];
    radius: number;
  }[],
  scale: number,
  groupY: number,
) => {
  const worldPosition = new THREE.Vector3();
  const inverseMatrix = new THREE.Matrix4();

  // Update parent and child world matrices before converting points.
  clonedScene.updateWorldMatrix(true, true);

  clonedScene.traverse((child) => {
    const mesh = child as THREE.Mesh;

    if (!mesh.isMesh) {
      return;
    }

    mesh.updateWorldMatrix(true, false);
    inverseMatrix.copy(mesh.matrixWorld).invert();

    const uniforms = mesh.userData.zoneUniforms as
      | ZoneUniforms
      | undefined;

    if (!uniforms) {
      return;
    }

    for (let index = 0; index < pointSources.length; index++) {
      const source = pointSources[index];

      // Convert the model-space point to scene/world space,
      // then into the local coordinate space used by the shader.
      worldPosition.set(
        source.pos[0] * scale,
        groupY + source.pos[1] * scale,
        source.pos[2] * scale,
      );

      worldPosition.applyMatrix4(inverseMatrix);
      uniforms.uPointPos.value[index].copy(worldPosition);
    }
  });
};

// =========================================================
// INTERNAL NERVOUS SYSTEM OVERLAY
// =========================================================

const NerveOverlay = ({
  visible,
  scale,
  groupY,
}: {
  visible: boolean;
  scale: number;
  groupY: number;
}) => {
  const geometries = useMemo(
    () => visible
      ? buildNerveGeometries(scale, groupY)
      : [],
    [visible, scale, groupY],
  );

  const material = useMemo(
    () => new THREE.MeshBasicMaterial({
      color: NERVE_COLOR,
      transparent: true,
      opacity: 0.92,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      side: THREE.DoubleSide,
    }),
    [],
  );

  useEffect(() => {
    return () => {
      geometries.forEach((geometry) => geometry.dispose());
    };
  }, [geometries]);

  useEffect(() => {
    return () => material.dispose();
  }, [material]);

  useFrame((state) => {
    if (!visible) {
      return;
    }

    // A restrained pulse keeps the internal paths legible without
    // making them compete with the risk markers.
    material.opacity =
      0.84 + 0.12 * Math.sin(state.clock.elapsedTime * 2.2);
  });

  if (!visible || geometries.length === 0) {
    return null;
  }

  return (
    <group renderOrder={20}>
      {geometries.map((geometry, index) => (
        <mesh
          key={`internal-nerve-${index}`}
          geometry={geometry}
          material={material}
          raycast={noRaycast}
          frustumCulled={false}
          renderOrder={20}
        />
      ))}
    </group>
  );
};

// =========================================================
// MARKER POINT
// =========================================================

const MarkerPoint = ({
  position,
  color,
  pulse,
  onSelect,
}: {
  position: THREE.Vector3;
  color: string;
  pulse: boolean;
  onSelect: () => void;
}) => {
  const pulseRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!pulseRef.current || !pulse) {
      return;
    }

    const time =
      (state.clock.elapsedTime % 2) / 2;

    pulseRef.current.scale.setScalar(
      1 + time * 1.6,
    );

    const material =
      pulseRef.current.material as THREE.MeshBasicMaterial;

    material.opacity =
      Math.max(0, 0.55 * (1 - time));
  });

  return (
    <group
      position={position}
      onClick={(event) => {
        event.stopPropagation();
        onSelect();
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Main marker. */}
      <mesh raycast={noRaycast}>
        <sphereGeometry args={[0.045, 16, 16]} />
        <meshBasicMaterial color={color} />
      </mesh>

      {/* Outer glow. */}
      <mesh raycast={noRaycast}>
        <sphereGeometry args={[0.085, 16, 16]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.18}
          depthWrite={false}
        />
      </mesh>

      {/* Pulsating ring. */}
      {pulse && (
        <Billboard>
          <mesh
            ref={pulseRef}
            raycast={noRaycast}
          >
            <ringGeometry args={[0.1, 0.13, 32]} />
            <meshBasicMaterial
              color={color}
              transparent
              opacity={0.5}
              side={THREE.DoubleSide}
              depthTest={false}
              depthWrite={false}
            />
          </mesh>
        </Billboard>
      )}

      {/* Depth effect. */}
      <mesh raycast={noRaycast}>
        <sphereGeometry args={[0.055, 16, 16]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.4}
          depthFunc={THREE.GreaterDepth}
          depthWrite={false}
        />
      </mesh>

      {/* Invisible interaction area. */}
      <mesh>
        <sphereGeometry args={[0.15, 8, 8]} />
        <meshBasicMaterial
          transparent
          opacity={0}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
};

// =========================================================
// ZONE MARKERS
// =========================================================

const ZoneMarkers = ({
  zone,
  risk,
  worldPoints,
  visibility,
  onSelect,
}: {
  zone: BodyZone;
  risk: ZoneRisk;
  worldPoints: THREE.Vector3[];
  visibility: Map<string, boolean>;
  onSelect: () => void;
}) => {
  const color = SEVERITY_COLORS[risk.severity];

  if (worldPoints.length === 0) {
    return null;
  }

  const pulse = visibility?.get(zone.id) ?? false;

  return (
    <group>
      {worldPoints.map((point, index) => (
        <MarkerPoint
          key={`${zone.id}-marker-${index}`}
          position={point}
          color={color}
          pulse={pulse}
          onSelect={onSelect}
        />
      ))}
    </group>
  );
};

// =========================================================
// MAIN SCENE
// =========================================================

export const Scene = ({
  modelScene,
  projectionRef,
  onToggleZone,
  visibility,
  showNerves,
  showMarkers,
  showTexture = false,
}: SceneProps) => {
  // =======================================================
  // VIEWPORT
  // =======================================================

  const { size } = useThree();

  const aspect =
    size.width > 0 && size.height > 0
      ? size.width / size.height
      : 1;

  const isMobile =
    size.width <= MOBILE_WIDTH_BREAKPOINT;

  // =======================================================
  // STORE
  // =======================================================

  const riskZones = useStore(
    (state) => state.riskZones,
  );

  const resolvedTheme = useStore(
    (state) => state.resolvedTheme,
  );

  // =======================================================
  // MODEL
  // =======================================================

  const clonedScene = useMemo(
    () => modelScene.clone(true),
    [modelScene],
  );

  // =======================================================
  // MODEL SCALING
  // =======================================================

  const { scale, groupY } = useMemo(
    () =>
      calculateModelTransform(
        clonedScene,
        aspect,
        isMobile,
      ),
    [clonedScene, aspect, isMobile],
  );

  // =======================================================
  // ACTIVE ZONES
  // =======================================================

  const activeZoneDefs = useMemo(() => {
    const result: {
      zone: BodyZone;
      risk: ZoneRisk;
    }[] = [];

    riskZones.forEach((risk, zoneId) => {
      const zone = ZONE_MAP[zoneId];

      if (zone) {
        result.push({ zone, risk });
      }
    });

    result.sort(
      (a, b) => b.risk.percentage - a.risk.percentage,
    );

    return result;
  }, [riskZones]);

  // =======================================================
  // POINT SOURCES
  // =======================================================

  const pointSources = useMemo(() => {
    const result: {
      zoneId: string;
      pos: [number, number, number];
      radius: number;
    }[] = [];

    ALL_ZONES.forEach((zone) => {
      zone.points.forEach((point) => {
        result.push({
          zoneId: zone.id,
          pos: point.pos,
          radius: point.radius,
        });
      });
    });

    return result;
  }, []);

  // =======================================================
  // CREATE STYLED AND ORIGINAL GLB MATERIALS
  // =======================================================

  useLayoutEffect(() => {
    const createdMaterials: THREE.Material[] = [];
    const preparedMeshes: THREE.Mesh[] = [];

    clonedScene.traverse((child) => {
      const mesh = child as THREE.Mesh;

      if (!mesh.isMesh) {
        return;
      }

      // Save the real GLB material before replacing it. This also makes
      // the effect safe under React StrictMode's setup/cleanup cycle.
      const originalWasArray = Array.isArray(mesh.material);
      const originalMaterials = originalWasArray
        ? mesh.material as THREE.MeshStandardMaterial[]
        : [mesh.material as THREE.MeshStandardMaterial];

      const pairs = originalMaterials.map((sourceMaterial) =>
        createZoneMaterialPair(pointSources, sourceMaterial),
      );

      mesh.userData.zoneOriginalMaterials = originalMaterials;
      mesh.userData.zoneOriginalMaterialWasArray = originalWasArray;
      mesh.userData.zoneMaterialPairs = pairs;
      mesh.userData.zoneUniforms = pairs[0]?.uniforms;

      // Default appearance remains the existing stylized model.
      mesh.material = originalWasArray
        ? pairs.map((pair) => pair.styled)
        : pairs[0].styled;

      mesh.castShadow = true;
      mesh.receiveShadow = true;

      pairs.forEach((pair) => {
        createdMaterials.push(pair.styled, pair.textured);
      });

      preparedMeshes.push(mesh);
    });

    return () => {
      // Restore the original GLB materials before disposing our clones.
      preparedMeshes.forEach((mesh) => {
        const originals = mesh.userData.zoneOriginalMaterials as
          | THREE.MeshStandardMaterial[]
          | undefined;

        if (originals) {
          mesh.material = mesh.userData.zoneOriginalMaterialWasArray
            ? originals
            : originals[0];
        }

        delete mesh.userData.zoneOriginalMaterials;
        delete mesh.userData.zoneOriginalMaterialWasArray;
        delete mesh.userData.zoneMaterialPairs;
        delete mesh.userData.zoneUniforms;
      });

      // Material.dispose() does not dispose shared GLB textures.
      createdMaterials.forEach((material) => material.dispose());
    };
  }, [clonedScene, pointSources]);

  // =======================================================
  // SELECT ORIGINAL GLB TEXTURE OR STYLED MATERIAL
  // =======================================================

  useLayoutEffect(() => {
    clonedScene.traverse((child) => {
      const mesh = child as THREE.Mesh;

      if (!mesh.isMesh) {
        return;
      }

      const pairs = mesh.userData.zoneMaterialPairs as
        | ZoneMaterialPair[]
        | undefined;

      if (!pairs?.length) {
        return;
      }

      const materials = pairs.map((pair) =>
        showTexture ? pair.textured : pair.styled,
      );

      const wasArray = Boolean(
        mesh.userData.zoneOriginalMaterialWasArray,
      );

      mesh.material = wasArray
        ? materials
        : materials[0];
    });
  }, [clonedScene, showTexture]);

  // =======================================================
  // UPDATE POINT POSITIONS WITHOUT RECREATING MATERIALS
  // =======================================================

  useLayoutEffect(() => {
    updatePointPositions(
      clonedScene,
      pointSources,
      scale,
      groupY,
    );
  }, [clonedScene, pointSources, scale, groupY]);

  // =======================================================
  // UPDATE STYLED MATERIAL FOR LIGHT / DARK THEME
  // =======================================================

  useLayoutEffect(() => {
    const isDark = resolvedTheme === 'dark';

    const baseColor = isDark
      ? MODEL_COLOR_DARK
      : MODEL_COLOR_LIGHT;

    const materialSettings = isDark
      ? MATERIAL_DARK
      : MATERIAL_LIGHT;

    clonedScene.traverse((child) => {
      const mesh = child as THREE.Mesh;

      if (!mesh.isMesh) {
        return;
      }

      const pairs = mesh.userData.zoneMaterialPairs as
        | ZoneMaterialPair[]
        | undefined;

      pairs?.forEach(({ styled }) => {
        styled.color.set(baseColor);
        styled.metalness = materialSettings.metalness;
        styled.roughness = materialSettings.roughness;
        styled.envMapIntensity = materialSettings.envMapIntensity;
        styled.emissive.set('#000000');
        styled.emissiveIntensity = 0;
        styled.toneMapped = true;
      });
    });
  }, [clonedScene, resolvedTheme]);

  // =======================================================
  // UPDATE RISK HIGHLIGHTS IN BOTH MATERIAL VARIANTS
  // =======================================================

  const colorScratch = useMemo(
    () => new THREE.Color(),
    [],
  );

  useLayoutEffect(() => {
    clonedScene.traverse((child) => {
      const mesh = child as THREE.Mesh;

      if (!mesh.isMesh) {
        return;
      }

      const uniforms = mesh.userData.zoneUniforms as
        | ZoneUniforms
        | undefined;

      if (!uniforms) {
        return;
      }

      for (let index = 0; index < pointSources.length; index++) {
        const source = pointSources[index];
        const risk = riskZones.get(source.zoneId);

        uniforms.uPointActive.value[index] = risk ? 1 : 0;

        colorScratch.set(
          risk
            ? SEVERITY_COLORS[risk.severity]
            : '#000000',
        );

        uniforms.uPointColor.value[index].set(
          colorScratch.r,
          colorScratch.g,
          colorScratch.b,
        );
      }
    });
  }, [riskZones, clonedScene, pointSources, colorScratch]);

  // =======================================================
  // WORLD POSITIONS FOR MARKERS AND LABELS
  // =======================================================

  const zoneWorldData = useMemo(() => {
    return activeZoneDefs.map(({ zone, risk }) => {
      const worldPoints = zone.points.map((point) => {
        const [x, y, z] = point.pos;

        return new THREE.Vector3(
          x * scale,
          groupY + y * scale,
          z * scale,
        );
      });

      return {
        zone,
        risk,
        worldPoints,
      };
    });
  }, [activeZoneDefs, scale, groupY]);

  // =======================================================
  // PROJECT 3D POSITIONS INTO SCREEN COORDINATES
  // =======================================================

  const projectedPoint = useMemo(
    () => new THREE.Vector3(),
    [],
  );

  useFrame(({ camera, size: frameSize }) => {
    const width = frameSize.width;
    const height = frameSize.height;

    if (width <= 0 || height <= 0) {
      return;
    }

    const projected: ProjectedZone[] = zoneWorldData.map(
      ({ zone, risk, worldPoints }) => {
        const markers = worldPoints.map((worldPoint) => {
          projectedPoint.copy(worldPoint).project(camera);

          return {
            x: (projectedPoint.x * 0.5 + 0.5) * width,
            y: (-projectedPoint.y * 0.5 + 0.5) * height,
          };
        });

        let center = {
          x: width / 2,
          y: height / 2,
        };

        if (markers.length > 0) {
          const totalX = markers.reduce(
            (sum, marker) => sum + marker.x,
            0,
          );

          const totalY = markers.reduce(
            (sum, marker) => sum + marker.y,
            0,
          );

          center = {
            x: totalX / markers.length,
            y: totalY / markers.length,
          };
        }

        return {
          zoneId: zone.id,
          label: zone.label,
          percentage: risk.percentage,
          severity: risk.severity,
          markers,
          center,
        };
      },
    );

    projectionRef.current = {
      width,
      height,
      zones: projected,
    };
  });

  // =======================================================
  // NERVOUS SYSTEM VISIBILITY
  // =======================================================

  const showNervesCombined =
    showNerves ||
    (visibility?.get('nervous') ?? false);

  // =======================================================
  // RENDER
  // =======================================================

  return (
    <>
      {/* Lighting */}
      <ambientLight intensity={0.5} color="#ffffff" />

      <hemisphereLight
        args={['#fff8ea', '#3a2c1a', 0.7]}
      />

      <directionalLight
        position={[6, 10, 6]}
        intensity={1.25}
        color="#ffffff"
        castShadow
      />

      <directionalLight
        position={[-6, 6, 6]}
        intensity={0.45}
        color="#ffe4b5"
      />

      <directionalLight
        position={[-5, 6, -8]}
        intensity={0.4}
        color="#fff2dd"
      />

      {/* Anatomical model */}
      <group
        position={[0, groupY, 0]}
        scale={scale}
      >
        <primitive object={clonedScene} />
      </group>

      {/* Risk markers */}
      {showMarkers &&
        zoneWorldData.map(({ zone, risk, worldPoints }) => (
          <ZoneMarkers
            key={zone.id}
            zone={zone}
            risk={risk}
            worldPoints={worldPoints}
            visibility={visibility}
            onSelect={() => onToggleZone(zone.id)}
          />
        ))}

      {/* Posterior nervous-system pathways.
          Depth testing keeps them hidden behind the body when
          the user looks at the anterior/front side. */}
      <NerveOverlay
        visible={showNervesCombined}
        scale={scale}
        groupY={groupY}
      />

      {/* Camera controls */}
      <OrbitControls
        makeDefault
        enablePan={false}
        enableZoom={true}
        enableDamping={true}
        dampingFactor={0.08}
        rotateSpeed={isMobile ? 0.75 : 1}
        zoomSpeed={isMobile ? 0.8 : 1}
        minDistance={isMobile ? 3.5 : 3}
        maxDistance={isMobile ? 12 : 10}
        minPolarAngle={Math.PI / 4}
        maxPolarAngle={Math.PI / 1.8}
      />
    </>
  );
};
