// src/components/Scene.tsx
import { useMemo, useLayoutEffect, useEffect, useRef, type CSSProperties } from 'react';
import { OrbitControls, ContactShadows, Environment, Html, Line } from '@react-three/drei';
import * as THREE from 'three';
import type { Group } from 'three';
import { useStore } from '../store/useStore';
import {
  ALL_ZONES,
  ZONE_MAP,
  SEVERITY_COLORS,
  SEVERITY_RANK,
  type BodyZone,
  type Severity,
} from '../data/zones';

// Синхронно с camera в App.tsx
const CAMERA_Z = 8;
const CAMERA_FOV = 45;

const SEVERITY_LABELS: Record<Severity, string> = {
  low: 'НИЗКИЙ',
  medium: 'СРЕДНИЙ',
  high: 'ВЫСОКИЙ',
};

// Цвет силуэта под тему
const MODEL_COLOR_LIGHT = '#c8d0d8';
const MODEL_COLOR_DARK = '#3a4550';

// Параметры «блеска» материала под тему: светлая — хром, тёмная — мат
const MATERIAL_LIGHT = { metalness: 0.75, roughness: 0.25, envMapIntensity: 1 };
const MATERIAL_DARK  = { metalness: 0.05, roughness: 0.9,  envMapIntensity: 0.25 };

interface ZoneUniforms {
  uPointPos: { value: THREE.Vector3[] };
  uPointRadius: { value: number[] };
  uPointColor: { value: THREE.Vector3[] };
  uPointActive: { value: number[] };
  uWholeBodyColor: { value: THREE.Vector3 };
  uWholeBodyIntensity: { value: number };
}

const ZoneCallout = ({
  zone,
  severity,
  scale,
  groupY,
  index,
}: {
  zone: BodyZone;
  severity: Severity;
  scale: number;
  groupY: number;
  index: number;
}) => {
  const color = SEVERITY_COLORS[severity];

  const worldPoints = useMemo(() => {
    if (zone.wholeBody) {
      return [new THREE.Vector3(0, groupY + 1.65 * scale, 0)];
    }
    return zone.points.map((pt) => {
      const [x, y, z] = pt.pos;
      return new THREE.Vector3(x * scale, groupY + y * scale, z * scale);
    });
  }, [zone, scale, groupY]);

  // centroid нужен только для позиционирования подписи (labelPos)
  const centroid = useMemo(() => {
    if (worldPoints.length === 0) return new THREE.Vector3();
    const acc = new THREE.Vector3();
    worldPoints.forEach((p) => acc.add(p));
    return acc.multiplyScalar(1 / worldPoints.length);
  }, [worldPoints]);

  if (worldPoints.length === 0) return null;

  const isWhole = !!zone.wholeBody;
  const offsetX = centroid.x >= 0 ? 0.7 : -0.7;
  const offsetY = 0.12 + (index % 4) * 0.14;
  const labelPos = centroid.clone().add(new THREE.Vector3(offsetX, offsetY, 0));

  const labelStyle: CSSProperties = {
    background: 'var(--glass-bg)',
    backdropFilter: 'blur(10px)',
    WebkitBackdropFilter: 'blur(10px)',
    border: `1px solid ${color}`,
    borderLeft: `3px solid ${color}`,
    borderRadius: '6px',
    padding: '4px 8px',
    fontSize: '0.6875rem',
    fontWeight: 600,
    letterSpacing: '0.5px',
    textTransform: 'uppercase',
    whiteSpace: 'nowrap',
    color,
    boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
    pointerEvents: 'none',
    userSelect: 'none',
  };

  return (
    <group>
      {/* === Сферы: по одной группе на каждую точку зоны === */}
      {!isWhole &&
        worldPoints.map((wp, i) => (
          <group key={`sphere-${i}`} position={wp}>
            {/* SOLID */}
            <mesh>
              <sphereGeometry args={[0.045, 16, 16]} />
              <meshBasicMaterial color={color} />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.09, 16, 16]} />
              <meshBasicMaterial
                color={color}
                transparent
                opacity={0.22}
                depthWrite={false}
              />
            </mesh>
            {/* GHOST (сквозь тело) */}
            <mesh>
              <sphereGeometry args={[0.05, 16, 16]} />
              <meshBasicMaterial
                color={color}
                transparent
                opacity={0.45}
                depthFunc={THREE.GreaterDepth}
                depthWrite={false}
              />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.10, 16, 16]} />
              <meshBasicMaterial
                color={color}
                transparent
                opacity={0.22}
                depthFunc={THREE.GreaterDepth}
                depthWrite={false}
              />
            </mesh>
          </group>
        ))}

      {/* === Линии: ОТ КАЖДОЙ сферы к подписи === */}
      {!isWhole &&
        worldPoints.map((wp, i) => (
          <group key={`line-${i}`}>
            {/* SOLID-линия — видна, когда не перекрыта моделью */}
            <Line
              points={[wp, labelPos]}
              color={color}
              lineWidth={1.5}
            />
            {/* GHOST-линия — видна только сквозь тело, тусклая */}
            <Line
              points={[wp, labelPos]}
              color={color}
              lineWidth={1.2}
              transparent
              opacity={0.35}
              depthFunc={THREE.GreaterDepth}
              depthWrite={false}
            />
          </group>
        ))}

      <Html position={labelPos} center style={{ pointerEvents: 'none' }} zIndexRange={[20, 0]}>
        <div style={labelStyle}>
          {zone.label} · {SEVERITY_LABELS[severity]}
        </div>
      </Html>
    </group>
  );
};

/**
 * Принимает уже загруженную сцену пропом (её грузит useModelLoader).
 * Клонирует, чтобы безопасно мутировать материалы, и навешивает шейдер свечения.
 */
export const Scene = ({ modelScene }: { modelScene: Group }) => {
  const riskZones = useStore((s) => s.riskZones);
  const resolvedTheme = useStore((s) => s.resolvedTheme);

  const clonedScene = useMemo(() => modelScene.clone(), [modelScene]);

  // Материалы, созданные в useMemo, — чтобы можно было dispose при смене/размонтировании
  const materialsRef = useRef<THREE.Material[]>([]);

  const allZones = ALL_ZONES;

  const pointSources = useMemo(() => {
    const arr: { zoneId: string; pos: [number, number, number]; radius: number }[] = [];
    allZones.forEach((z) => {
      if (z.wholeBody) return;
      z.points.forEach((pt) => {
        arr.push({ zoneId: z.id, pos: pt.pos, radius: pt.radius });
      });
    });
    return arr;
  }, [allZones]);

  const { scale, groupY, floorY } = useMemo(() => {
    clonedScene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clonedScene);
    const size = new THREE.Vector3();
    box.getSize(size);

    const visibleHeight = 2 * CAMERA_Z * Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV / 2));
    const targetHeight = visibleHeight * 0.9;
    const scale = targetHeight / size.y;
    const floorY = -visibleHeight / 2 + 0.15;
    const groupY = floorY - box.min.y * scale;

    return { scale, groupY, floorY };
  }, [clonedScene]);

  useMemo(() => {
    // Освобождаем материалы прошлой итерации (при смене clonedScene / pointSources)
    materialsRef.current.forEach((m) => m.dispose());
    materialsRef.current = [];

    clonedScene.updateMatrixWorld(true);

    clonedScene.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;

      const inv = mesh.matrixWorld.clone().invert();
      const localPos = pointSources.map((s) => new THREE.Vector3(...s.pos).applyMatrix4(inv));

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
      const uWholeBodyColor: ZoneUniforms['uWholeBodyColor'] = {
        value: new THREE.Vector3(0, 0, 0),
      };
      const uWholeBodyIntensity: ZoneUniforms['uWholeBodyIntensity'] = { value: 0 };

      const zoneUniforms: ZoneUniforms = {
        uPointPos,
        uPointRadius,
        uPointColor,
        uPointActive,
        uWholeBodyColor,
        uWholeBodyIntensity,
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
        shader.uniforms.uWholeBodyColor = uWholeBodyColor;
        shader.uniforms.uWholeBodyIntensity = uWholeBodyIntensity;

        const n = pointSources.length;

        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vLocalPos;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLocalPos = position;');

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
             uniform vec3 uPointPos[${n}];
             uniform float uPointRadius[${n}];
             uniform vec3 uPointColor[${n}];
             uniform float uPointActive[${n}];
             uniform vec3 uWholeBodyColor;
             uniform float uWholeBodyIntensity;`
          )
          .replace(
            '#include <emissivemap_fragment>',
            `#include <emissivemap_fragment>
             vec3 zoneGlow = vec3(0.0);
             ${glowCode}
             zoneGlow += uWholeBodyColor * uWholeBodyIntensity;
             totalEmissiveRadiance += zoneGlow * 1.6;`
          );
      };

      material.customProgramCacheKey = () => `zoneGlowV1-${pointSources.length}`;

      mesh.material = material;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      materialsRef.current.push(material);
    });
  }, [clonedScene, pointSources]);

  // Утилизация материалов при размонтировании Scene
  useEffect(() => {
    return () => {
      materialsRef.current.forEach((m) => m.dispose());
      materialsRef.current = [];
    };
  }, []);

  // Один проход по сцене: цвет и «блеск» силуэта под тему + свечение зон риска.
  // useLayoutEffect — чтобы не было вспышки светлой модели при загрузке в тёмной теме.
  useLayoutEffect(() => {
    const isDark = resolvedTheme === 'dark';
    const baseColor = isDark ? MODEL_COLOR_DARK : MODEL_COLOR_LIGHT;
    const matProps = isDark ? MATERIAL_DARK : MATERIAL_LIGHT;

    clonedScene.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;

      const mat = mesh.material as THREE.MeshStandardMaterial;

      // Силуэт под тему: цвет и «блеск»
      if (mat) {
        mat.color.set(baseColor);
        mat.metalness = matProps.metalness;
        mat.roughness = matProps.roughness;
        mat.envMapIntensity = matProps.envMapIntensity;
        mat.needsUpdate = true;
      }

      // Свечение зон риска
      const u = mat?.userData?.zoneUniforms as ZoneUniforms | undefined;
      if (!u) return;

      u.uPointActive.value = pointSources.map((s) => (riskZones.has(s.zoneId) ? 1 : 0));
      u.uPointColor.value = pointSources.map((s) => {
        const sev = riskZones.get(s.zoneId);
        const hex = sev ? SEVERITY_COLORS[sev] : '#000000';
        const c = new THREE.Color(hex);
        return new THREE.Vector3(c.r, c.g, c.b);
      });

      let maxSev: Severity | null = null;
      riskZones.forEach((severity, zoneId) => {
        const zone = ZONE_MAP[zoneId];
        if (zone?.wholeBody) {
          if (!maxSev || SEVERITY_RANK[severity] > SEVERITY_RANK[maxSev]) {
            maxSev = severity;
          }
        }
      });

      if (maxSev) {
        const c = new THREE.Color(SEVERITY_COLORS[maxSev]);
        u.uWholeBodyColor.value.set(c.r, c.g, c.b);
        u.uWholeBodyIntensity.value = 0.35;
      } else {
        u.uWholeBodyIntensity.value = 0;
      }
    });
  }, [riskZones, resolvedTheme, clonedScene, pointSources]);

  const activeZoneDefs = useMemo(() => {
    const arr: { zone: BodyZone; severity: Severity }[] = [];
    riskZones.forEach((severity, zoneId) => {
      const zone = ZONE_MAP[zoneId];
      if (zone) arr.push({ zone, severity });
    });
    arr.sort((a, b) => SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity]);
    return arr;
  }, [riskZones]);

  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[5, 10, 5]} intensity={1.5} castShadow />
      <directionalLight position={[-5, 5, -5]} intensity={0.8} color="#4a90e2" />

      <Environment preset="studio" />

      <group position={[0, groupY, 0]} scale={scale}>
        <primitive object={clonedScene} />
      </group>

      {activeZoneDefs.map(({ zone, severity }, idx) => (
        <ZoneCallout
          key={zone.id}
          zone={zone}
          severity={severity}
          scale={scale}
          groupY={groupY}
          index={idx}
        />
      ))}

      <ContactShadows
        position={[0, floorY, 0]}
        opacity={0.35}
        scale={10}
        blur={2.5}
        far={4}
        color="#2c3e50"
      />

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