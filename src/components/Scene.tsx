// src/components/Scene.tsx
import {
  useMemo, useLayoutEffect, useRef, useState, useEffect,
  type CSSProperties, type PointerEvent as ReactPointerEvent,
} from 'react';
import { OrbitControls, ContactShadows, Environment, Html, Line } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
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

// синхронно с camera в MainScreen
const CAMERA_Z = 8;
const CAMERA_FOV = 45;

const SEVERITY_LABELS: Record<Severity, string> = {
  low: 'СЛАБЫЙ',
  medium: 'СРЕДНИЙ',
  high: 'ВЫСОКИЙ',
};

// светлая тема — почти белое тело, чтобы серый/жёлтый/красный маркеры читались
const MODEL_COLOR_LIGHT = '#dde3ea';
// тёмная — тёмно-серое тело
const MODEL_COLOR_DARK = '#3a4550';

// светлая — хром, тёмная — мат
const MATERIAL_LIGHT = { metalness: 0.65, roughness: 0.35, envMapIntensity: 0.9 };
const MATERIAL_DARK  = { metalness: 0.05, roughness: 0.9,  envMapIntensity: 0.25 };

// пороги пересечения подписей в мировых единицах
const LABEL_MIN_VERTICAL = 0.26;
const LABEL_MIN_HORIZONTAL = 1.1;
const LABEL_SHIFT_STEP = 0.22;
const LABEL_SHIFT_ATTEMPTS = 8;

interface ZoneUniforms {
  uPointPos: { value: THREE.Vector3[] };
  uPointRadius: { value: number[] };
  uPointColor: { value: THREE.Vector3[] };
  uPointActive: { value: number[] };
}

interface ZoneLayout {
  zone: BodyZone;
  severity: Severity;
  worldPoints: THREE.Vector3[];
  labelPos: THREE.Vector3;
}

const ZoneCallout = ({
  zone,
  severity,
  worldPoints,
  labelPos,
  showLabel,
  onSelect,
  onDrag,
}: {
  zone: BodyZone;
  severity: Severity;
  worldPoints: THREE.Vector3[];
  labelPos: THREE.Vector3;
  showLabel: boolean;
  onSelect: () => void;
  onDrag: (pos: THREE.Vector3) => void;
}) => {
  const color = SEVERITY_COLORS[severity];
  const { camera, gl } = useThree();
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{
    plane: THREE.Plane;
    startWorld: THREE.Vector3;
    startPos: THREE.Vector3;
  } | null>(null);

  if (worldPoints.length === 0) return null;

  // переводим клиентские координаты в мировые на заданной плоскости
  const getWorldOnPlane = (clientX: number, clientY: number, plane: THREE.Plane) => {
    const rect = gl.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(ndc, camera);
    const hit = new THREE.Vector3();
    const ok = raycaster.ray.intersectPlane(plane, hit);
    return ok ? hit : new THREE.Vector3();
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.preventDefault();

    // плоскость, перпендикулярная взгляду камеры, через текущую подпись
    const camDir = new THREE.Vector3();
    camera.getWorldDirection(camDir);
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(camDir, labelPos);

    const startWorld = getWorldOnPlane(e.clientX, e.clientY, plane);
    dragRef.current = { plane, startWorld, startPos: labelPos.clone() };

    setIsDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // старые браузеры / synthetic pointerId — не критично
    }
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const st = dragRef.current;
    if (!st) return;
    e.stopPropagation();

    const cur = getWorldOnPlane(e.clientX, e.clientY, st.plane);
    const delta = cur.sub(st.startWorld);
    onDrag(st.startPos.clone().add(delta));
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    dragRef.current = null;
    setIsDragging(false);
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }
  };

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
    userSelect: 'none',
    pointerEvents: 'auto',
    cursor: isDragging ? 'grabbing' : 'grab',
    touchAction: 'none',
  };

  return (
    <group>
      {/* маркеры — кликабельные. клик по любому шару переключает видимость подписи зоны */}
      {worldPoints.map((wp, i) => (
        <group
          key={`sphere-${i}`}
          position={wp}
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
          {/* невидимая зона клика — крупнее видимого маркера, чтобы легче попадать пальцем */}
          <mesh>
            <sphereGeometry args={[0.16, 8, 8]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        </group>
      ))}

      {/* линии + подпись — только когда showLabel */}
      {showLabel &&
        worldPoints.map((wp, i) => (
          <group key={`line-${i}`}>
            <Line points={[wp, labelPos]} color={color} lineWidth={1.5} />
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

      {showLabel && (
        <Html
          position={labelPos}
          center
          style={{ pointerEvents: 'auto' }}
          zIndexRange={[100, 0]}
        >
          <div
            style={labelStyle}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
          >
            {zone.label} · {SEVERITY_LABELS[severity]}
          </div>
        </Html>
      )}
    </group>
  );
};

export const Scene = ({ modelScene }: { modelScene: Group }) => {
  const riskZones = useStore((s) => s.riskZones);
  const resolvedTheme = useStore((s) => s.resolvedTheme);

  const clonedScene = useMemo(() => modelScene.clone(), [modelScene]);
  const materialsRef = useRef<THREE.Material[]>([]);

  // userOverrides: zoneId -> хочет ли пользователь видеть подпись (true) или скрыть (false)
  const [userOverrides, setUserOverrides] = useState<Map<string, boolean>>(new Map());

  // пользовательские позиции подписей (после перетаскивания)
  const [userLabelPositions, setUserLabelPositions] = useState<Map<string, THREE.Vector3>>(new Map());

  const activeZoneDefs = useMemo(() => {
    const arr: { zone: BodyZone; severity: Severity }[] = [];
    riskZones.forEach((severity, zoneId) => {
      const zone = ZONE_MAP[zoneId];
      if (zone) arr.push({ zone, severity });
    });
    arr.sort((a, b) => SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity]);
    return arr;
  }, [riskZones]);

  // топ-риск: одна зона с максимальной severity (первая среди максимальных)
  const topRiskId = useMemo(() => {
    if (activeZoneDefs.length === 0) return null;
    const maxSev = activeZoneDefs[0].severity;
    const top = activeZoneDefs.find((z) => z.severity === maxSev);
    return top ? top.zone.id : null;
  }, [activeZoneDefs]);

  // по умолчанию видна только подпись топ-риска
  const alwaysShowIds = useMemo(() => {
    const set = new Set<string>();
    if (topRiskId) set.add(topRiskId);
    return set;
  }, [topRiskId]);

  // эффективное состояние видимости подписи для каждой активной зоны
  const showStateMap = useMemo(() => {
    const map = new Map<string, boolean>();
    riskZones.forEach((_, zoneId) => {
      const defaultState = alwaysShowIds.has(zoneId);
      const override = userOverrides.get(zoneId);
      map.set(zoneId, override !== undefined ? override : defaultState);
    });
    return map;
  }, [riskZones, alwaysShowIds, userOverrides]);

  // при смене рисков чистим override'ы и позиции для неактивных зон
  useEffect(() => {
    setUserOverrides((prev) => {
      let changed = false;
      const next = new Map(prev);
      for (const zoneId of prev.keys()) {
        if (!riskZones.has(zoneId)) {
          next.delete(zoneId);
          changed = true;
        }
      }
      return changed ? next : prev;
    });
    setUserLabelPositions((prev) => {
      let changed = false;
      const next = new Map(prev);
      for (const zoneId of prev.keys()) {
        if (!riskZones.has(zoneId)) {
          next.delete(zoneId);
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [riskZones]);

  // тоггл видимости подписи зоны (клик по маркеру)
  const toggleZone = (zoneId: string) => {
    setUserOverrides((prev) => {
      const next = new Map(prev);
      const defaultState = alwaysShowIds.has(zoneId);
      const override = prev.get(zoneId);
      const current = override !== undefined ? override : defaultState;
      next.set(zoneId, !current);
      return next;
    });
  };

  const handleLabelDrag = (zoneId: string, pos: THREE.Vector3) => {
    setUserLabelPositions((prev) => {
      const next = new Map(prev);
      next.set(zoneId, pos);
      return next;
    });
  };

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

  // создание материалов — побочный эффект (мутация clonedScene + dispose)
  useLayoutEffect(() => {
    clonedScene.updateMatrixWorld(true);

    clonedScene.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;

      // обновляем мировую матрицу с учётом родительского group (scale + groupY)
      mesh.updateWorldMatrix(true, false);
      const inv = mesh.matrixWorld.clone().invert();

      // переводим pos из пространства модели (0..1.8) в мировое,
      // затем в локальное пространство меша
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
             uniform float uPointActive[${n}];`
          )
          .replace(
            '#include <emissivemap_fragment>',
            `#include <emissivemap_fragment>
             vec3 zoneGlow = vec3(0.0);
             ${glowCode}
             totalEmissiveRadiance += zoneGlow * 1.6;`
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

  // тема + свечение активных точечных зон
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
        const sev = riskZones.get(s.zoneId);
        const hex = sev ? SEVERITY_COLORS[sev] : '#000000';
        const c = new THREE.Color(hex);
        return new THREE.Vector3(c.r, c.g, c.b);
      });
    });
  }, [riskZones, resolvedTheme, clonedScene, pointSources]);

  // worldPoints + centroid для всех активных зон (без подписей)
  const zoneLayoutBase = useMemo(() => {
    return activeZoneDefs.map(({ zone, severity }) => {
      const worldPoints = zone.points.map((pt) => {
        const [x, y, z] = pt.pos;
        return new THREE.Vector3(x * scale, groupY + y * scale, z * scale);
      });

      const centroid = new THREE.Vector3();
      if (worldPoints.length > 0) {
        worldPoints.forEach((p) => centroid.add(p));
        centroid.multiplyScalar(1 / worldPoints.length);
      }

      return { zone, severity, worldPoints, centroid };
    });
  }, [activeZoneDefs, scale, groupY]);

  // раскладка подписей: перемещённые пользователем фиксируются, остальные разводятся
  const zoneLayout = useMemo<ZoneLayout[]>(() => {
    const shown: typeof zoneLayoutBase = [];
    const hidden: typeof zoneLayoutBase = [];

    zoneLayoutBase.forEach((item) => {
      if (showStateMap.get(item.zone.id)) shown.push(item);
      else hidden.push(item);
    });

    const placed: THREE.Vector3[] = [];
    const layoutMap = new Map<string, THREE.Vector3>();

    const auto: typeof zoneLayoutBase = [];

    shown.forEach((item) => {
      const userPos = userLabelPositions.get(item.zone.id);
      if (userPos) {
        layoutMap.set(item.zone.id, userPos);
        placed.push(userPos);
      } else {
        auto.push(item);
      }
    });

    auto.sort((a, b) => b.centroid.y - a.centroid.y);

    auto.forEach(({ zone, centroid }) => {
      const offsetX = centroid.x >= 0 ? 0.7 : -0.7;
      const base = centroid.clone().add(new THREE.Vector3(offsetX, 0.12, 0));

      let pos = base.clone();
      let placedOk = false;

      for (let i = 0; i < LABEL_SHIFT_ATTEMPTS; i++) {
        let dy = 0;
        if (i > 0) {
          const k = Math.ceil(i / 2);
          dy = i % 2 === 1 ? -k * LABEL_SHIFT_STEP : k * LABEL_SHIFT_STEP;
        }
        pos = base.clone().add(new THREE.Vector3(0, dy, 0));
        const collides = placed.some(
          (p) =>
            Math.abs(p.x - pos.x) < LABEL_MIN_HORIZONTAL &&
            Math.abs(p.y - pos.y) < LABEL_MIN_VERTICAL
        );
        if (!collides) {
          placedOk = true;
          break;
        }
      }

      if (!placedOk) pos = base.clone();
      placed.push(pos);
      layoutMap.set(zone.id, pos);
    });

    hidden.forEach(({ zone, centroid }) => {
      const userPos = userLabelPositions.get(zone.id);
      if (userPos) {
        layoutMap.set(zone.id, userPos);
        return;
      }
      const offsetX = centroid.x >= 0 ? 0.7 : -0.7;
      const pos = centroid.clone().add(new THREE.Vector3(offsetX, 0.12, 0));
      layoutMap.set(zone.id, pos);
    });

    return zoneLayoutBase.map((item) => ({
      ...item,
      labelPos: layoutMap.get(item.zone.id) ?? item.centroid,
    }));
  }, [zoneLayoutBase, showStateMap, userLabelPositions]);

  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[5, 10, 5]} intensity={1.5} castShadow />
      <directionalLight position={[-5, 5, -5]} intensity={0.8} color="#4a90e2" />

      <Environment preset="studio" />

      <group position={[0, groupY, 0]} scale={scale}>
        <primitive object={clonedScene} />
      </group>

      {zoneLayout.map(({ zone, severity, worldPoints, labelPos }) => {
        const showLabel = showStateMap.get(zone.id) ?? false;
        return (
          <ZoneCallout
            key={zone.id}
            zone={zone}
            severity={severity}
            worldPoints={worldPoints}
            labelPos={labelPos}
            showLabel={showLabel}
            onSelect={() => toggleZone(zone.id)}
            onDrag={(pos) => handleLabelDrag(zone.id, pos)}
          />
        );
      })}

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