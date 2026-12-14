import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore } from '../store/useStore';

export const ScanEffect = () => {
  const activeZone = useStore((state) => state.activeZone);
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!groupRef.current) return;
    
    const t = state.clock.getElapsedTime();
    // Движение от ног (0) до макушки (4)
    groupRef.current.position.y = Math.sin(t * 3) * 1.8 + 1.8;
  });

  if (!activeZone) return null;

  return (
    <group ref={groupRef}>
      {/* Плоскость сканера */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[4, 4]} />
        <meshBasicMaterial
          color="#00ffff"
          transparent
          opacity={0.2}
          side={THREE.DoubleSide}
          depthWrite={false} // Важно для прозрачности
        />
      </mesh>
      
      {/* Сетка на плоскости для эффекта "технологичности" */}
      <gridHelper 
        args={[4, 10, '#00ffff', '#00ffff']} 
        rotation={[0, 0, 0]} 
        position={[0, 0.01, 0]} // Чуть выше плоскости, чтобы не было мерцания (z-fighting)
      />
    </group>
  );
};