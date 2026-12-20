// src/components/Scene.tsx
import { useMemo, useLayoutEffect, useRef } from 'react';
import { Billboard, OrbitControls } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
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
import type { ProjectionData, ProjectedZone } from './LabelsOverlay';

const CAMERA_Z = 8;
const CAMERA_FOV = 45;

const MODEL_COLOR_LIGHT = '#e2d6bc';
const MODEL_COLOR_DARK = '#8f7f63';

const MATERIAL_LIGHT = { metalness: 0.12, roughness: 0.68, envMapIntensity: 0 };
const MATERIAL_DARK  = { metalness: 0.08, roughness: 0.86, envMapIntensity: 0 };

interface ZoneUniforms {
  uPointPos: { value: THREE.Vector3[] };
  uPointRadius: { value: number[] };
  uPointColor: { value: THREE.Vector3[] };
  uPointActive: { value: number[] };
}

const noRaycast = () => {};

const NERVE_COLOR = '#ffb000';

const buildNerveGeometry = (scale: number, groupY: number): THREE.BufferGeometry => {
  const positions: number[] = [];
  const v = (x: number, y: number, z: number) =>
    new THREE.Vector3(x * scale, groupY + y * scale, z * scale);

  const addCurve = (pts: THREE.Vector3[], samples = 8) => {
    if (pts.length < 2) return;
    const curve = new THREE.CatmullRomCurve3(pts);
    const curvePts = curve.getPoints(samples);
    for (let i = 0; i < curvePts.length - 1; i++) {
      positions.push(curvePts[i].x, curvePts[i].y, curvePts[i].z);
      positions.push(curvePts[i + 1].x, curvePts[i + 1].y, curvePts[i + 1].z);
    }
  };

  const brain     = v(0, 1.70, -0.01);
  const brainStem = v(0, 1.56, -0.03);
  const spineTop  = v(0, 1.42, -0.06);
  const spineMid  = v(0, 1.20, -0.06);
  const spineLow  = v(0, 1.00, -0.06);
  const pelvis    = v(0, 0.88, 0.0);

  addCurve([brain, brainStem, spineTop, spineMid, spineLow, pelvis], 16);

  addCurve([spineTop, v(0.06, 1.34, 0.05)], 4);
  addCurve([spineTop, v(-0.08, 1.20, 0.035)], 6);
  addCurve([spineMid, v(0.05, 1.15, 0.03)], 4);
  addCurve([spineLow, v(0.0, 1.04, 0.03)], 4);
  addCurve([spineMid, v(0.08, 1.12, -0.04)], 4);
  addCurve([spineMid, v(-0.08, 1.12, -0.04)], 4);

  const shoulderL = v(0.27, 1.36, -0.04);
  const shoulderR = v(-0.27, 1.36, -0.04);
  const elbowL    = v(0.38, 1.02, 0.02);
  const elbowR    = v(-0.38, 1.02, 0.02);
  const wristL    = v(0.45, 0.94, 0.05);
  const wristR    = v(-0.45, 0.94, 0.05);
  const fingerL   = v(0.51, 0.90, 0.09);
  const fingerR   = v(-0.51, 0.90, 0.09);

  addCurve([spineTop, v(0.14, 1.40, -0.05), shoulderL, elbowL, wristL, fingerL], 22);
  addCurve([spineTop, v(-0.14, 1.40, -0.05), shoulderR, elbowR, wristR, fingerR], 22);

  const hipL   = v(0.10, 0.86, 0.0);
  const hipR   = v(-0.10, 0.86, 0.0);
  const kneeL  = v(0.16, 0.48, 0.0);
  const kneeR  = v(-0.16, 0.48, 0.0);
  const ankleL = v(0.15, 0.14, 0.01);
  const ankleR = v(-0.15, 0.14, 0.01);
  const toeL   = v(0.13, 0.03, 0.10);
  const toeR   = v(-0.13, 0.03, 0.10);

  addCurve([pelvis, hipL, kneeL, ankleL, toeL], 22);
  addCurve([pelvis, hipR, kneeR, ankleR, toeR], 22);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return geo;
};

const NerveOverlay = ({
  visible,
  scale,
  groupY,
}: {
  visible: boolean;
  scale: number;
  groupY: number;
}) => {
  const materialRef = useRef<THREE.LineBasicMaterial>(null);

  useFrame((state) => {
    if (!materialRef.current || !visible) return;
    const t = state.clock.elapsedTime;
    materialRef.current.opacity = 0.55 + 0.2 * Math.sin(t * 2.5);
  });

  const geometry = useMemo(() => buildNerveGeometry(scale, groupY), [scale, groupY]);

  if (!visible) return null;

  return (
    <lineSegments geometry={geometry} raycast={noRaycast}>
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
    if (!pulseRef.current || !pulse) return;
    const t = (state.clock.elapsedTime % 2) / 2;
    pulseRef.current.scale.setScalar(1 + t * 1.6);
    const mat = pulseRef.current.material as THREE.MeshBasicMaterial;
    mat.opacity = Math.max(0, 0.55 * (1 - t));
  });

  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      <mesh raycast={noRaycast}>
        <sphereGeometry args={[0.045, 16, 16]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <mesh raycast={noRaycast}>
        <sphereGeometry args={[0.085, 16, 16]} />
        <meshBasicMaterial color={color} transparent opacity={0.18} depthWrite={false} />
      </mesh>

      {pulse && (
        <Billboard>
          <mesh ref={pulseRef} raycast={noRaycast}>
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
      <mesh>
        <sphereGeometry args={[0.15, 8, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
};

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
  if (worldPoints.length === 0) return null;
  const pulse = visibility?.get(zone.id) ?? false;

  return (
    <group>
      {worldPoints.map((wp, i) => (
        <MarkerPoint
          key={`marker-${i}`}
          position={wp}
          color={color}
          pulse={pulse}
          onSelect={onSelect}
        />
      ))}
    </group>
  );
};

export const Scene = ({
  modelScene,
  projectionRef,
  onToggleZone,
  visibility,
  showNerves,
  showMarkers,
}: {
  modelScene: Group;
  projectionRef: React.MutableRefObject<ProjectionData>;
  onToggleZone: (zoneId: string) => void;
  visibility: Map<string, boolean>;
  showNerves: boolean;
  showMarkers: boolean;
}) => {
  const riskZones = useStore((s) => s.riskZones);
  const resolvedTheme = useStore((s) => s.resolvedTheme);

  const clonedScene = useMemo(() => modelScene.clone(), [modelScene]);
  const materialsRef = useRef<THREE.Material[]>([]);
  const loggedRef = useRef(false);

  useLayoutEffect(() => {
    if (loggedRef.current) return;
    loggedRef.current = true;
    const names: string[] = [];
    clonedScene.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh) {
        const mat = mesh.material as THREE.MeshStandardMaterial;
        names.push(`${mesh.name || '(no name)'} :: ${mat?.name || '(no material)'}`);
      }
    });
    console.log('[Scene] mesh list:', names);
  }, [clonedScene]);

  const activeZoneDefs = useMemo(() => {
    const arr: { zone: BodyZone; risk: ZoneRisk }[] = [];
    riskZones.forEach((risk, zoneId) => {
      const zone = ZONE_MAP[zoneId];
      if (zone) arr.push({ zone, risk });
    });
    arr.sort((a, b) => b.risk.percentage - a.risk.percentage);
    return arr;
  }, [riskZones]);

  const allZones = ALL_ZONES;

  const pointSources = useMemo(() => {
    const arr: { zoneId: string; pos: [number, number, number]; radius: number }[] = [];
    allZones.forEach((z) => {
      z.points.forEach((pt) => {
        arr.push({ zoneId: z.id, pos: pt.pos, radius: pt.radius });
      });
    });
    return arr;
  }, [allZones]);

  const { scale, groupY } = useMemo(() => {
    clonedScene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clonedScene);
    const sizeV = new THREE.Vector3();
    box.getSize(sizeV);

    const visibleHeight = 2 * CAMERA_Z * Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV / 2));
    const targetHeight = visibleHeight * 0.9;
    const scale = targetHeight / sizeV.y;
    const floorY = -visibleHeight / 2 + 0.15;
    const groupY = floorY - box.min.y * scale;

    return { scale, groupY };
  }, [clonedScene]);

  useLayoutEffect(() => {
    clonedScene.updateMatrixWorld(true);

    clonedScene.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;

      mesh.updateWorldMatrix(true, false);
      const inv = mesh.matrixWorld.clone().invert();

      const localPos = pointSources.map((s) => {
        const worldPos = new THREE.Vector3(
          s.pos[0] * scale,
          groupY + s.pos[1] * scale,
          s.pos[2] * scale,
        );
        return worldPos.applyMatrix4(inv);
      });

      const uPointPos: ZoneUniforms['uPointPos'] = { value: localPos };
      const uPointRadius: ZoneUniforms['uPointRadius'] = {
        value: pointSources.map((s) => s.radius),
      };
      const uPointColor: ZoneUniforms['uPointColor'] = {
        value: pointSources.map(() => new THREE.Vector3(0, 0, 0)),
      };
      const uPointActive: ZoneUniforms['uPointActive'] = {
        value: new Array(pointSources.length).fill(0),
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

      material.onBeforeCompile = (shader) => {
        shader.uniforms.uPointPos = uPointPos;
        shader.uniforms.uPointRadius = uPointRadius;
        shader.uniforms.uPointColor = uPointColor;
        shader.uniforms.uPointActive = uPointActive;

        const n = pointSources.length;

        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vLocalPos;\nvarying vec3 vWorldNormal;\nvarying vec3 vViewDir;')
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
             vLocalPos = position;
             vWorldNormal = normalize(mat3(modelMatrix) * normal);
             vec4 worldPos = modelMatrix * vec4(position, 1.0);
             vViewDir = normalize(cameraPosition - worldPos.xyz);`
          );

        let glowCode = '';
        for (let i = 0; i < n; i++) {
          glowCode += `
            {
              float d = distance(vLocalPos, uPointPos[${i}]);
              float w = smoothstep(uPointRadius[${i}], 0.0, d);
              w = w * w;
              zoneGlow += uPointColor[${i}] * (w * uPointActive[${i}]);
            }
          `;
        }

        shader.fragmentShader = shader.fragmentShader
          .replace(
            '#include <common>',
            `#include <common>
             varying vec3 vLocalPos;
             varying vec3 vWorldNormal;
             varying vec3 vViewDir;
             uniform vec3 uPointPos[${n}];
             uniform float uPointRadius[${n}];
             uniform vec3 uPointColor[${n}];
             uniform float uPointActive[${n}];`
          )
          .replace(
            '#include <emissivemap_fragment>',
            `#include <emissivemap_fragment>
             vec3 zoneGlow = vec3(0.0);
             ${glowCode}
             float fresnel = pow(1.0 - max(dot(normalize(vWorldNormal), normalize(vViewDir)), 0.0), 2.0);
             zoneGlow += vec3(1.0, 0.7, 0.25) * fresnel * 0.15;
             totalEmissiveRadiance += zoneGlow * 1.35;`
          );
      };

      material.customProgramCacheKey = () => `zoneGlowV2-${pointSources.length}`;

      mesh.material = material;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      materialsRef.current.push(material);
    });

    return () => {
      materialsRef.current.forEach((m) => m.dispose());
      materialsRef.current = [];
    };
  }, [clonedScene, pointSources, scale, groupY]);

  useLayoutEffect(() => {
    const isDark = resolvedTheme === 'dark';
    const baseColor = isDark ? MODEL_COLOR_DARK : MODEL_COLOR_LIGHT;
    const matProps = isDark ? MATERIAL_DARK : MATERIAL_LIGHT;

    clonedScene.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;

      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (mat) {
        mat.color.set(baseColor);
        mat.metalness = matProps.metalness;
        mat.roughness = matProps.roughness;
        mat.envMapIntensity = matProps.envMapIntensity;
        mat.needsUpdate = true;
      }

      const u = mat?.userData?.zoneUniforms as ZoneUniforms | undefined;
      if (!u) return;

      u.uPointActive.value = pointSources.map((s) => (riskZones.has(s.zoneId) ? 1 : 0));
      u.uPointColor.value = pointSources.map((s) => {
        const risk = riskZones.get(s.zoneId);
        const hex = risk ? SEVERITY_COLORS[risk.severity] : '#000000';
        const c = new THREE.Color(hex);
        return new THREE.Vector3(c.r, c.g, c.b);
      });
    });
  }, [riskZones, resolvedTheme, clonedScene, pointSources]);

  const zoneWorldData = useMemo(() => {
    return activeZoneDefs.map(({ zone, risk }) => {
      const worldPoints = zone.points.map((pt) => {
        const [x, y, z] = pt.pos;
        return new THREE.Vector3(x * scale, groupY + y * scale, z * scale);
      });
      return { zone, risk, worldPoints };
    });
  }, [activeZoneDefs, scale, groupY]);

  useFrame((state) => {
    const { camera, size } = state;
    const width = size.width;
    const height = size.height;
    const projected: ProjectedZone[] = zoneWorldData.map(({ zone, risk, worldPoints }) => {
      const markers = worldPoints.map((wp) => {
        const v = wp.clone().project(camera);
        return {
          x: (v.x * 0.5 + 0.5) * width,
          y: (-v.y * 0.5 + 0.5) * height,
        };
      });
      let center = { x: width / 2, y: height / 2 };
      if (markers.length > 0) {
        const sx = markers.reduce((acc, m) => acc + m.x, 0);
        const sy = markers.reduce((acc, m) => acc + m.y, 0);
        center = { x: sx / markers.length, y: sy / markers.length };
      }
      return {
        zoneId: zone.id,
        label: zone.label,
        percentage: risk.percentage,
        severity: risk.severity,
        markers,
        center,
      };
    });
    projectionRef.current = { width, height, zones: projected };
  });

  const showNervesCombined = showNerves || (visibility?.get('nervous') ?? false);

  return (
    <>
      <ambientLight intensity={0.5} />
      <hemisphereLight args={['#fff8ea', '#3a2c1a', 0.7]} />

      <directionalLight position={[6, 10, 6]} intensity={1.25} castShadow />
      <directionalLight position={[-6, 6, 6]} intensity={0.45} color="#ffe4b5" />
      <directionalLight position={[-5, 6, -8]} intensity={0.4} color="#fff2dd" />

      <group position={[0, groupY, 0]} scale={scale}>
        <primitive object={clonedScene} />
      </group>

      {showMarkers && zoneWorldData.map(({ zone, risk, worldPoints }) => (
        <ZoneMarkers
          key={zone.id}
          zone={zone}
          risk={risk}
          worldPoints={worldPoints}
          visibility={visibility}
          onSelect={() => onToggleZone(zone.id)}
        />
      ))}

      <NerveOverlay visible={showNervesCombined} scale={scale} groupY={groupY} />

      <OrbitControls
        enablePan={false}
        enableZoom={true}
        minDistance={3}
        maxDistance={10}
        minPolarAngle={Math.PI / 4}
        maxPolarAngle={Math.PI / 1.8}
      />
    </>
  );
};