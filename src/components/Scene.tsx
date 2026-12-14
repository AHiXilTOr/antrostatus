import { useEffect, useMemo, type CSSProperties } from 'react';
import { OrbitControls, ContactShadows, Environment, useGLTF, Html, Line } from '@react-three/drei';
import * as THREE from 'three';
import { useStore } from '../store/useStore';
import { CATEGORIES, ZONE_MAP, type ZoneDef } from '../data/zones';

const MODEL_PATH = '/models/human-skeleton.glb';

// Держим синхронно с camera в App.tsx
const CAMERA_Z = 8;
const CAMERA_FOV = 45;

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
  scale,
  groupY,
  index,
}: {
  zone: ZoneDef;
  scale: number;
  groupY: number;
  index: number;
}) => {
  // Мировые координаты точек (модель -> сцена)
  const worldPoints = useMemo(() => {
    if (zone.wholeBody) {
      return [new THREE.Vector3(0, groupY + 1.65 * scale, 0)];
    }
    return zone.points.map((pt) => {
      const [x, y, z] = pt.pos;
      return new THREE.Vector3(x * scale, groupY + y * scale, z * scale);
    });
  }, [zone, scale, groupY]);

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
    border: `1px solid ${zone.color}`,
    borderLeft: `3px solid ${zone.color}`,
    borderRadius: '6px',
    padding: '4px 8px',
    fontSize: '0.625rem',
    fontWeight: 600,
    letterSpacing: '0.5px',
    textTransform: 'uppercase',
    whiteSpace: 'nowrap',
    color: zone.color,
    boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
    pointerEvents: 'none',
    userSelect: 'none',
  };

  return (
    <group>
      {/* Маркеры в точках (для точечных зон) */}
      {!isWhole &&
        worldPoints.map((wp, i) => (
          <group key={i} position={wp}>
            <mesh>
              <sphereGeometry args={[0.045, 16, 16]} />
              <meshBasicMaterial color={zone.color} />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.09, 16, 16]} />
              <meshBasicMaterial color={zone.color} transparent opacity={0.22} depthWrite={false} />
            </mesh>
          </group>
        ))}

      {/* Линия-выноска */}
      {!isWhole && <Line points={[centroid, labelPos]} color={zone.color} lineWidth={1.5} />}

      {/* Подпись */}
      <Html position={labelPos} center style={{ pointerEvents: 'none' }} zIndexRange={[20, 0]}>
        <div style={labelStyle}>{zone.label}</div>
      </Html>
    </group>
  );
};

export const Scene = () => {
  const { scene } = useGLTF(MODEL_PATH);
  const activeZones = useStore((s) => s.activeZones);

  const clonedScene = useMemo(() => scene.clone(), [scene]);

  const allZones = useMemo(() => CATEGORIES.flatMap((c) => c.zones), []);

  // Плоский список всех точечных источников свечения (по одному на каждую точку зоны)
  const pointSources = useMemo(() => {
    const arr: { zoneId: string; pos: [number, number, number]; radius: number; color: string }[] = [];
    allZones.forEach((z) => {
      if (z.wholeBody) return;
      z.points.forEach((pt) => {
        arr.push({ zoneId: z.id, pos: pt.pos, radius: pt.radius, color: z.color });
      });
    });
    return arr;
  }, [allZones]);

  // Масштаб и позиция: модель стоит на «полу» вьюпорта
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

  // Материалы + внедрение шейдера свечения
  useMemo(() => {
    clonedScene.updateMatrixWorld(true);

    clonedScene.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;

      // Переводим точки зон из пространства модели в локальное пространство геометрии
      const inv = mesh.matrixWorld.clone().invert();
      const localPos = pointSources.map((s) => new THREE.Vector3(...s.pos).applyMatrix4(inv));

      const uPointPos: ZoneUniforms['uPointPos'] = { value: localPos };
      const uPointRadius: ZoneUniforms['uPointRadius'] = {
        value: pointSources.map((s) => s.radius),
      };
      const uPointColor: ZoneUniforms['uPointColor'] = {
        value: pointSources.map((s) => {
          const c = new THREE.Color(s.color);
          return new THREE.Vector3(c.r, c.g, c.b);
        }),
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
        color: '#c8d0d8',
        metalness: 0.75,
        roughness: 0.25,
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

        // Vertex: передаём локальную позицию вершины во фрагмент
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vLocalPos;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLocalPos = position;');

        // Генерируем развёрнутый код по всем точкам (constant index — совместимо с GLSL1/WebGL1)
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

        // Fragment: объявляем uniform-массивы и добавляем свечение в totalEmissiveRadiance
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
    });
  }, [clonedScene, pointSources]);

  // Обновляем активность точек и wholeBody при изменении activeZones
  useEffect(() => {
    const activeSet = new Set(activeZones);

    clonedScene.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;

      const u = (mesh.material as THREE.MeshStandardMaterial)?.userData
        ?.zoneUniforms as ZoneUniforms | undefined;
      if (!u) return;

      // Пересоздаём массив активности (новая ссылка -> Three.js гарантированно загрузит)
      u.uPointActive.value = pointSources.map((s) => (activeSet.has(s.zoneId) ? 1 : 0));

      // wholeBody: усредняем цвет всех активных wholeBody-зон
      let r = 0;
      let g = 0;
      let b = 0;
      let count = 0;
      allZones.forEach((z) => {
        if (z.wholeBody && activeSet.has(z.id)) {
          const c = new THREE.Color(z.color);
          r += c.r;
          g += c.g;
          b += c.b;
          count += 1;
        }
      });

      if (count > 0) {
        u.uWholeBodyColor.value.set(r / count, g / count, b / count);
        u.uWholeBodyIntensity.value = 0.35;
      } else {
        u.uWholeBodyIntensity.value = 0;
      }
    });
  }, [activeZones, clonedScene, pointSources, allZones]);

  const activeZoneDefs = useMemo(
    () => activeZones.map((id) => ZONE_MAP[id]).filter(Boolean) as ZoneDef[],
    [activeZones]
  );

  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[5, 10, 5]} intensity={1.5} castShadow />
      <directionalLight position={[-5, 5, -5]} intensity={0.8} color="#4a90e2" />

      <Environment preset="studio" />

      {/* Модель: статична, стоит на полу */}
      <group position={[0, groupY, 0]} scale={scale}>
        <primitive object={clonedScene} />
      </group>

      {/* Маркеры и выноски для активных зон */}
      {activeZoneDefs.map((zone, idx) => (
        <ZoneCallout key={zone.id} zone={zone} scale={scale} groupY={groupY} index={idx} />
      ))}

      {/* Тень под ногами */}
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

useGLTF.preload(MODEL_PATH);