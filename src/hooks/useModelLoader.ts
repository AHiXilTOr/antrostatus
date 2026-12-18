// src/hooks/useModelLoader.ts
import { useEffect, useRef } from 'react';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { Group } from 'three';
import { useStore } from '../store/useStore';

export const MODEL_PATH = '/models/human-skeleton.glb';

export const useModelLoader = () => {
  const screen = useStore((s) => s.screen);
  const attempt = useStore((s) => s.modelAttempt);
  const setModelScene = useStore((s) => s.setModelScene);
  const setModelLoading = useStore((s) => s.setModelLoading);
  const setModelProgress = useStore((s) => s.setModelProgress);
  const setModelError = useStore((s) => s.setModelError);

  const speedEmaRef = useRef(0);
  const lastSampleRef = useRef({ loaded: 0, time: 0 });
  // какой attempt уже отработан — чтобы не перезагружать при возврате с questions на main
  const loadedAttemptRef = useRef(-1);

  useEffect(() => {
    // грузим только на главном экране; на вопросах — ничего
    if (screen !== 'main') return;
    // на этот attempt уже пытались (успех или ошибка) — не дублируем
    if (loadedAttemptRef.current === attempt) return;

    let cancelled = false;

    speedEmaRef.current = 0;
    lastSampleRef.current = { loaded: 0, time: performance.now() };
    setModelScene(null);
    setModelError(null);
    setModelProgress(0, 0, 0);
    setModelLoading(true);

    // ?r=N — обход HTTP-кэша при ретрае. attempt=0 — чистый путь.
    const url = attempt > 0 ? `${MODEL_PATH}?r=${attempt}` : MODEL_PATH;

    (async () => {
      // HEAD-префлайт: браузер не всегда отдаёт event.total (кэш, сжатие, старые WebView).
      let preflightTotal = 0;
      try {
        const head = await fetch(url, { method: 'HEAD', cache: 'no-store' });
        const len = head.headers.get('content-length');
        if (len) {
          const parsed = parseInt(len, 10);
          if (Number.isFinite(parsed) && parsed > 0) preflightTotal = parsed;
        }
      } catch {
        // HEAD не критичен — падаем на event.total
      }

      if (cancelled) return;

      const loader = new GLTFLoader();

      loader.load(
        url,
        (gltf) => {
          if (cancelled) return;
          loadedAttemptRef.current = attempt;
          setModelScene(gltf.scene as Group);
          setModelLoading(false);
        },
        (event: ProgressEvent<EventTarget>) => {
          if (cancelled) return;

          const loaded = event.loaded;
          // event.total > preflightTotal > 0 (indeterminate)
          const total =
            event.lengthComputable && event.total > 0
              ? event.total
              : preflightTotal;

          // EMA по скорости — иначе UI дёргается на каждом чанке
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
          loadedAttemptRef.current = attempt;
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
    })();

    return () => {
      cancelled = true;
    };
  }, [screen, attempt, setModelScene, setModelLoading, setModelProgress, setModelError]);
};