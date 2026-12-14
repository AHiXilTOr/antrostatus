import React, { useRef, useState } from 'react';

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
  
  // Храним начальные координаты курсора и панели
  const dragRef = useRef<{ startX: number; startY: number; panelX: number; panelY: number } | null>(null);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Игнорируем клик, если он пришелся на кнопку или интерактивный элемент
    if ((e.target as HTMLElement).closest('button')) return;

    setIsDragging(true);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      panelX: position.x,
      panelY: position.y,
    };
    // Захватываем указатель, чтобы не потерять его при быстром движении
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragRef.current) return;

    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;

    setPosition({
      x: dragRef.current.panelX + dx,
      y: dragRef.current.panelY + dy,
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    setIsDragging(false);
    dragRef.current = null;
    (e.target as HTMLElement).releasePointerCapture(e.pointerId);
  };

  return (
    <div
      className={className}
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
        cursor: isDragging ? 'grabbing' : 'grab',
        touchAction: 'none', // Отключаем скролл на мобильных при перетаскивании
        zIndex: isDragging ? 50 : 10, // Поднимаем панель наверх при перетаскивании
        transition: isDragging ? 'none' : 'transform 0.1s ease-out', // Плавность при отпускании
        userSelect: 'none', // Запрещаем выделение текста при перетаскивании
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