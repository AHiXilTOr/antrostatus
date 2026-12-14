// src/hooks/useModelLoader.ts
import { useEffect, useRef } from 'react';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { Group } from 'three';
import { useStore } from '../store/useStore';

export const MODEL_PATH = '/models/human-skeleton.glb';

/**
 * Загружает GLB с байтовым прогрессом и кладёт сцену в стор.
 * - Следит за modelAttempt: при инкременте делает перезагрузку с ?r=N.
 * - Скорость сглаживается через EMA, чтобы UI не дёргался.
 * - Не пишет в стор после размонтирования (cancelled).
 */
export const useModelLoader = () => {
  const attempt = useStore((s) => s.modelAttempt);
  const setModelScene = useStore((s) => s.setModelScene);
  const setModelLoading = useStore((s) => s.setModelLoading);
  const setModelProgress = useStore((s) => s.setModelProgress);
  const setModelError = useStore((s) => s.setModelError);

  const speedEmaRef = useRef(0);
  const lastSampleRef = useRef({ loaded: 0, time: 0 });

  useEffect(() => {
    let cancelled = false;

    // Сброс состояния перед новой попыткой
    speedEmaRef.current = 0;
    lastSampleRef.current = { loaded: 0, time: performance.now() };
    setModelScene(null);
    setModelError(null);
    setModelProgress(0, 0, 0);
    setModelLoading(true);

    // ?r=N — обход HTTP-кэша при ретрае. При attempt=0 — чистый путь,
    // браузер сам делает ETag-ревалидацию (Vercel отдаёт 304 на F5).
    const url = attempt > 0 ? `${MODEL_PATH}?r=${attempt}` : MODEL_PATH;

    const loader = new GLTFLoader();

    loader.load(
      url,
      (gltf) => {
        if (cancelled) return;
        setModelScene(gltf.scene as Group);
        setModelLoading(false);
      },
      (event: ProgressEvent<EventTarget>) => {
        if (cancelled) return;

        const loaded = event.loaded;
        const total = event.lengthComputable ? event.total : 0;

        // Мгновенная скорость = Δбайт / Δвремя (байт/с), сглаживаем EMA
        const now = performance.now();
        const last = lastSampleRef.current;
        const dt = now - last.time;
        const dl = loaded - last.loaded;

        if (dt > 100 && dl >= 0) {
          const instant = (dl / dt) * 1000;
          speedEmaRef.current =
            speedEmaRef.current === 0
              ? instant
              : speedEmaRef.current * 0.7 + instant * 0.3;
          lastSampleRef.current = { loaded, time: now };
        }

        setModelProgress(loaded, total, speedEmaRef.current);
      },
      (err) => {
        if (cancelled) return;
        const message =
          err instanceof Error
            ? err.message
            : typeof err === 'string'
              ? err
              : 'Не удалось загрузить модель';
        setModelError(message);
        setModelLoading(false);
      },
    );

    return () => {
      cancelled = true;
    };
  }, [attempt, setModelScene, setModelLoading, setModelProgress, setModelError]);
};