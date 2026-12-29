import {
  useMemo,
  useLayoutEffect,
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
}

// =========================================================
// CONSTANTS
// =========================================================

const noRaycast = () => {};

const NERVE_COLOR = '#ffb000';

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
    Math.tan(
      THREE.MathUtils.degToRad(CAMERA_FOV / 2),
    );

  const visibleWidth =
    visibleHeight * Math.max(aspect, 0.1);

  const portrait =
    aspect < PORTRAIT_ASPECT_BREAKPOINT;

  const targetHeight =
    visibleHeight *
    (
      isMobile && portrait
        ? MODEL_FILL_HEIGHT_MOBILE
        : MODEL_FILL_HEIGHT_DESKTOP
    );

  const targetWidth =
    visibleWidth * MODEL_FILL_WIDTH;

  const heightScale = targetHeight / safeHeight;
  const widthScale = targetWidth / safeWidth;

  const scale = Math.min(
    heightScale,
    widthScale,
  );

  const floorOffset =
    visibleHeight *
    (
      isMobile && portrait
        ? 0.14
        : 0.08
    );

  const floorY =
    -visibleHeight / 2 + floorOffset;

  const groupY =
    floorY - box.min.y * scale;

  return {
    scale,
    groupY,
  };
};

// =========================================================
// NERVOUS SYSTEM GEOMETRY
// =========================================================

const buildNerveGeometry = (
  scale: number,
  groupY: number,
): THREE.BufferGeometry => {
  const positions: number[] = [];

  const v = (
    x: number,
    y: number,
    z: number,
  ) =>
    new THREE.Vector3(
      x * scale,
      groupY + y * scale,
      z * scale,
    );

  const addCurve = (
    points: THREE.Vector3[],
    samples = 8,
  ) => {
    if (points.length < 2) {
      return;
    }

    const curve = new THREE.CatmullRomCurve3(points);

    const curvePoints = curve.getPoints(samples);

    for (
      let i = 0;
      i < curvePoints.length - 1;
      i++
    ) {
      positions.push(
        curvePoints[i].x,
        curvePoints[i].y,
        curvePoints[i].z,
      );

      positions.push(
        curvePoints[i + 1].x,
        curvePoints[i + 1].y,
        curvePoints[i + 1].z,
      );
    }
  };

  const brain = v(0, 1.70, -0.01);
  const brainStem = v(0, 1.56, -0.03);

  const spineTop = v(0, 1.42, -0.06);
  const spineMid = v(0, 1.20, -0.06);
  const spineLow = v(0, 1.00, -0.06);

  const pelvis = v(0, 0.88, 0.0);

  // Central nervous system.

  addCurve(
    [
      brain,
      brainStem,
      spineTop,
      spineMid,
      spineLow,
      pelvis,
    ],
    16,
  );

  addCurve(
    [
      spineTop,
      v(0.06, 1.34, 0.05),
    ],
    4,
  );

  addCurve(
    [
      spineTop,
      v(-0.08, 1.20, 0.035),
    ],
    6,
  );

  addCurve(
    [
      spineMid,
      v(0.05, 1.15, 0.03),
    ],
    4,
  );

  addCurve(
    [
      spineLow,
      v(0.0, 1.04, 0.03),
    ],
    4,
  );

  addCurve(
    [
      spineMid,
      v(0.08, 1.12, -0.04),
    ],
    4,
  );

  addCurve(
    [
      spineMid,
      v(-0.08, 1.12, -0.04),
    ],
    4,
  );

  // Arms.

  const shoulderL = v(0.27, 1.36, -0.04);
  const shoulderR = v(-0.27, 1.36, -0.04);

  const elbowL = v(0.38, 1.02, 0.02);
  const elbowR = v(-0.38, 1.02, 0.02);

  const wristL = v(0.45, 0.94, 0.05);
  const wristR = v(-0.45, 0.94, 0.05);

  const fingerL = v(0.51, 0.90, 0.09);
  const fingerR = v(-0.51, 0.90, 0.09);

  addCurve(
    [
      spineTop,
      v(0.14, 1.40, -0.05),
      shoulderL,
      elbowL,
      wristL,
      fingerL,
    ],
    22,
  );

  addCurve(
    [
      spineTop,
      v(-0.14, 1.40, -0.05),
      shoulderR,
      elbowR,
      wristR,
      fingerR,
    ],
    22,
  );

  // Legs.

  const hipL = v(0.10, 0.86, 0.0);
  const hipR = v(-0.10, 0.86, 0.0);

  const kneeL = v(0.16, 0.48, 0.0);
  const kneeR = v(-0.16, 0.48, 0.0);

  const ankleL = v(0.15, 0.14, 0.01);
  const ankleR = v(-0.15, 0.14, 0.01);

  const toeL = v(0.13, 0.03, 0.10);
  const toeR = v(-0.13, 0.03, 0.10);

  addCurve(
    [
      pelvis,
      hipL,
      kneeL,
      ankleL,
      toeL,
    ],
    22,
  );

  addCurve(
    [
      pelvis,
      hipR,
      kneeR,
      ankleR,
      toeR,
    ],
    22,
  );

  const geometry = new THREE.BufferGeometry();

  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3),
  );

  return geometry;
};

// =========================================================
// UPDATE ZONE POINT POSITIONS
// =========================================================

// ВАЖНО:
// Сама формула преобразования координат сохранена.
// Она используется одновременно для цветной подсветки
// и внешних маркеров.
//
// Не меняем координаты из zones.ts и не перемещаем точки.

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
  clonedScene.updateMatrixWorld(true);

  const worldPosition = new THREE.Vector3();
  const inverseMatrix = new THREE.Matrix4();

  clonedScene.traverse((child) => {
    const mesh = child as THREE.Mesh;

    if (!mesh.isMesh) {
      return;
    }

    mesh.updateWorldMatrix(true, false);

    inverseMatrix.copy(mesh.matrixWorld).invert();

    const material =
      mesh.material as THREE.MeshStandardMaterial;

    const uniforms = material?.userData?.zoneUniforms as
      | ZoneUniforms
      | undefined;

    if (!uniforms) {
      return;
    }

    for (
      let index = 0;
      index < pointSources.length;
      index++
    ) {
      const source = pointSources[index];

      worldPosition.set(
        source.pos[0] * scale,
        groupY + source.pos[1] * scale,
        source.pos[2] * scale,
      );

      worldPosition.applyMatrix4(inverseMatrix);

      uniforms.uPointPos.value[index].copy(
        worldPosition,
      );
    }
  });
};

// =========================================================
// CREATE ZONE MATERIAL
// =========================================================

const createZoneMaterial = (
  pointSources: {
    zoneId: string;
    pos: [number, number, number];
    radius: number;
  }[],
): THREE.MeshStandardMaterial => {
  const pointCount = pointSources.length;

  // Uniform-массивы создаются один раз
  // и переиспользуются при изменении состояния.

  const uPointPos: ZoneUniforms['uPointPos'] = {
    value: pointSources.map(
      () => new THREE.Vector3(),
    ),
  };

  const uPointRadius: ZoneUniforms['uPointRadius'] = {
    value: pointSources.map(
      (source) => source.radius,
    ),
  };

  const uPointColor: ZoneUniforms['uPointColor'] = {
    value: pointSources.map(
      () => new THREE.Vector3(0, 0, 0),
    ),
  };

  const uPointActive: ZoneUniforms['uPointActive'] = {
    value: new Array(pointCount).fill(0),
  };

  const zoneUniforms: ZoneUniforms = {
    uPointPos,
    uPointRadius,
    uPointColor,
    uPointActive,
  };

  const material = new THREE.MeshStandardMaterial({
    color: MODEL_COLOR_LIGHT,
    metalness: MATERIAL_LIGHT.metalness,
    roughness: MATERIAL_LIGHT.roughness,
    envMapIntensity: MATERIAL_LIGHT.envMapIntensity,
    emissive: new THREE.Color('#000000'),
    emissiveIntensity: 0,
  });

  material.userData.zoneUniforms = zoneUniforms;

  // =======================================================
  // SHADER INJECTION
  // =======================================================

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uPointPos = uPointPos;
    shader.uniforms.uPointRadius = uPointRadius;
    shader.uniforms.uPointColor = uPointColor;
    shader.uniforms.uPointActive = uPointActive;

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

    for (
      let index = 0;
      index < pointCount;
      index++
    ) {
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

    shader.fragmentShader =
      shader.fragmentShader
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

  material.customProgramCacheKey = () =>
    `zoneGlowV2-${pointCount}`;

  return material;
};

// =========================================================
// NERVOUS SYSTEM OVERLAY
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
  const materialRef =
    useRef<THREE.LineBasicMaterial>(null);

  const geometry = useMemo(
    () => buildNerveGeometry(scale, groupY),
    [scale, groupY],
  );

  useFrame((state) => {
    if (!materialRef.current || !visible) {
      return;
    }

    const time = state.clock.elapsedTime;

    materialRef.current.opacity =
      0.55 + 0.2 * Math.sin(time * 2.5);
  });

  if (!visible) {
    return null;
  }

  return (
    <lineSegments
      geometry={geometry}
      raycast={noRaycast}
    >
      <lineBasicMaterial
        ref={materialRef}
        color={NERVE_COLOR}
        transparent
        opacity={0.7}
        depthTest={false}
        depthWrite={false}
        linewidth={1}
      />
    </lineSegments>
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
  const color =
    SEVERITY_COLORS[risk.severity];

  if (worldPoints.length === 0) {
    return null;
  }

  const pulse =
    visibility?.get(zone.id) ?? false;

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
    [
      clonedScene,
      aspect,
      isMobile,
    ],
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
        result.push({
          zone,
          risk,
        });
      }
    });

    result.sort(
      (a, b) =>
        b.risk.percentage - a.risk.percentage,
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
  // CREATE MATERIALS AND SHADERS
  // =======================================================

  // Этот эффект больше не зависит от scale и groupY.
  // Материалы и шейдеры создаются один раз на экземпляр модели.

  useLayoutEffect(() => {
    const createdMaterials: THREE.Material[] = [];

    clonedScene.traverse((child) => {
      const mesh = child as THREE.Mesh;

      if (!mesh.isMesh) {
        return;
      }

      const material =
        createZoneMaterial(pointSources);

      mesh.material = material;

      mesh.castShadow = true;
      mesh.receiveShadow = true;

      createdMaterials.push(material);
    });

    return () => {
      createdMaterials.forEach((material) => {
        material.dispose();
      });
    };
  }, [
    clonedScene,
    pointSources,
  ]);

  // =======================================================
  // UPDATE POINT POSITIONS
  // =======================================================

  // При изменении ориентации или масштаба обновляем
  // координаты в uniform-массивах существующих материалов.
  //
  // Новые материалы и шейдеры не создаются.

  useLayoutEffect(() => {
    updatePointPositions(
      clonedScene,
      pointSources,
      scale,
      groupY,
    );
  }, [
    clonedScene,
    pointSources,
    scale,
    groupY,
  ]);

  // =======================================================
  // UPDATE THEME
  // =======================================================

  useLayoutEffect(() => {
    const isDark =
      resolvedTheme === 'dark';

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

      const material =
        mesh.material as THREE.MeshStandardMaterial;

      if (!material) {
        return;
      }

      material.color.set(baseColor);

      material.metalness =
        materialSettings.metalness;

      material.roughness =
        materialSettings.roughness;

      material.envMapIntensity =
        materialSettings.envMapIntensity;

      // needsUpdate не нужен: цвет, metalness и roughness
      // обновляются без повторной компиляции шейдера.
    });
  }, [
    clonedScene,
    resolvedTheme,
  ]);

  // =======================================================
  // UPDATE ACTIVE ZONE UNIFORMS
  // =======================================================

  useLayoutEffect(() => {
    const colorScratch = new THREE.Color();

    clonedScene.traverse((child) => {
      const mesh = child as THREE.Mesh;

      if (!mesh.isMesh) {
        return;
      }

      const material =
        mesh.material as THREE.MeshStandardMaterial;

      const uniforms =
        material?.userData?.zoneUniforms as
          | ZoneUniforms
          | undefined;

      if (!uniforms) {
        return;
      }

      for (
        let index = 0;
        index < pointSources.length;
        index++
      ) {
        const source = pointSources[index];

        const risk = riskZones.get(source.zoneId);

        uniforms.uPointActive.value[index] =
          risk ? 1 : 0;

        const hex = risk
          ? SEVERITY_COLORS[risk.severity]
          : '#000000';

        colorScratch.set(hex);

        // Переиспользуем существующий Vector3.
        // Не создаём новые массивы и объекты на каждое обновление.

        uniforms.uPointColor.value[index].set(
          colorScratch.r,
          colorScratch.g,
          colorScratch.b,
        );
      }
    });
  }, [
    riskZones,
    clonedScene,
    pointSources,
  ]);

  // =======================================================
  // WORLD POSITIONS
  // =======================================================

  const zoneWorldData = useMemo(() => {
    return activeZoneDefs.map(
      ({ zone, risk }) => {
        const worldPoints = zone.points.map(
          (point) => {
            const [x, y, z] = point.pos;

            // Та же формула преобразования координат,
            // что использовалась до оптимизации.

            return new THREE.Vector3(
              x * scale,
              groupY + y * scale,
              z * scale,
            );
          },
        );

        return {
          zone,
          risk,
          worldPoints,
        };
      },
    );
  }, [
    activeZoneDefs,
    scale,
    groupY,
  ]);

  // =======================================================
  // PROJECT 3D POSITIONS INTO SCREEN COORDINATES
  // =======================================================

  useFrame((state) => {
    const { camera, size } = state;

    const width = size.width;
    const height = size.height;

    if (width <= 0 || height <= 0) {
      return;
    }

    const projected: ProjectedZone[] =
      zoneWorldData.map(
        ({ zone, risk, worldPoints }) => {
          const markers = worldPoints.map(
            (worldPoint) => {
              const projectedPoint =
                worldPoint.clone().project(camera);

              return {
                x:
                  (projectedPoint.x * 0.5 + 0.5)
                  * width,

                y:
                  (-projectedPoint.y * 0.5 + 0.5)
                  * height,
              };
            },
          );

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

      <ambientLight intensity={0.5} />

      <hemisphereLight
        args={[
          '#fff8ea',
          '#3a2c1a',
          0.7,
        ]}
      />

      <directionalLight
        position={[6, 10, 6]}
        intensity={1.25}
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
        zoneWorldData.map(
          ({ zone, risk, worldPoints }) => (
            <ZoneMarkers
              key={zone.id}
              zone={zone}
              risk={risk}
              worldPoints={worldPoints}
              visibility={visibility}
              onSelect={() =>
                onToggleZone(zone.id)
              }
            />
          ),
        )}

      {/* Nervous system */}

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