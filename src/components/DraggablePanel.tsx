// src/components/DraggablePanel.tsx
import React, { useCallback, useEffect, useRef, useState } from 'react';

interface DraggablePanelProps {
  children: React.ReactNode;
  initialPosition: { x: number; y: number };
  className?: string;
}

export const DraggablePanel: React.FC<DraggablePanelProps> = ({
  children,
  initialPosition,
  className = '',
}) => {
  const [position, setPosition] = useState(initialPosition);
  const [isDragging, setIsDragging] = useState(false);

  const panelRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ startX: number; startY: number; panelX: number; panelY: number } | null>(null);

  // clamp позиции в пределах вьюпорта с учётом размеров панели
  const clamp = useCallback((x: number, y: number) => {
    const el = panelRef.current;
    if (!el) return { x, y };
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const maxX = Math.max(0, window.innerWidth - w);
    const maxY = Math.max(0, window.innerHeight - h);
    return {
      x: Math.min(Math.max(0, x), maxX),
      y: Math.min(Math.max(0, y), maxY),
    };
  }, []);

  // после ресайза окна панель может оказаться за пределами вьюпорта — возвращаем
  useEffect(() => {
    const handleResize = () => {
      setPosition((prev) => clamp(prev.x, prev.y));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [clamp]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // не начинаем drag, если клик пришёлся на кнопку внутри панели
    if ((e.target as HTMLElement).closest('button')) return;

    setIsDragging(true);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      panelX: position.x,
      panelY: position.y,
    };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragRef.current) return;

    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;

    setPosition(clamp(dragRef.current.panelX + dx, dragRef.current.panelY + dy));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    setIsDragging(false);
    dragRef.current = null;
    (e.target as HTMLElement).releasePointerCapture(e.pointerId);
  };

  return (
    <div
      ref={panelRef}
      className={className}
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
        cursor: isDragging ? 'grabbing' : 'grab',
        touchAction: 'none',       // чтобы тач не скроллил страницу во время drag
        zIndex: isDragging ? 50 : 10,
        transition: isDragging ? 'none' : 'transform 0.1s ease-out',
        userSelect: 'none',
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {children}
    </div>
  );
};