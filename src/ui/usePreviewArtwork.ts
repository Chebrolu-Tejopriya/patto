import { useCallback, useEffect, useRef, useState } from 'react';
import { Renderer } from '../engine/renderer';
import { isAnimated } from '../engine/motion';
import { useStore } from '../store';

/** One GPU render feeds all visible mockups. No WebGL context per card. */
export function usePreviewArtwork() {
  const targets = useRef(new Set<HTMLCanvasElement>());
  const observer = useRef<IntersectionObserver | null>(null);
  const invalidate = useRef(() => {});
  const [error, setError] = useState('');
  const register = useCallback((canvas: HTMLCanvasElement | null) => {
    if (!canvas) return;
    targets.current.add(canvas);
    observer.current?.observe(canvas);
    invalidate.current();
    return () => {
      targets.current.delete(canvas);
      observer.current?.unobserve(canvas);
    };
  }, []);

  useEffect(() => {
    const source = document.createElement('canvas');
    let renderer: Renderer | undefined;
    let dirty = true;
    let photoKey: string | null | undefined;
    let elapsed = 0;
    let previous = performance.now();
    let lastDraw = 0;
    let raf = 0;
    const visible = new Set<HTMLCanvasElement>();
    const io = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const canvas = entry.target as HTMLCanvasElement;
        if (entry.isIntersecting) visible.add(canvas);
        else visible.delete(canvas);
      }
      dirty = true;
    });
    observer.current = io;
    targets.current.forEach(canvas => io.observe(canvas));
    const ro = new ResizeObserver(() => { dirty = true; });
    // Gallery columns and detail views can change without a window resize.
    const host = document.querySelector('.layoutPreviews');
    if (host) ro.observe(host);
    invalidate.current = () => { dirty = true; };
    const unsubscribe = useStore.subscribe((state, prev) => {
      if (state.look !== prev.look || state.photo !== prev.photo || state.playing !== prev.playing) dirty = true;
    });
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const { look, photo, playing } = useStore.getState();
      if (playing && !document.hidden) elapsed += Math.min((now - previous) / 1000, .1);
      previous = now;
      if (document.hidden || !visible.size) return;
      const animated = playing && isAnimated(look, !!photo);
      if (!dirty && (!animated || now - lastDraw < 1000 / Math.min(24, look.motion.fps))) return;
      try {
        renderer ??= new Renderer(source, 2, 2);
        const key = photo?.key ?? null;
        if (photoKey !== key) {
          renderer.setPhoto(photo?.bitmap ?? null);
          photoKey = key;
        }
        const scale = 960 / Math.max(look.size.w, look.size.h);
        const w = Math.max(1, Math.round(look.size.w * scale));
        const h = Math.max(1, Math.round(look.size.h * scale));
        if (source.width !== w || source.height !== h) renderer.resize(w, h);
        renderer.render(look, (elapsed / look.motion.loopSeconds) % 1, Math.floor(elapsed * look.motion.fps), undefined, elapsed);
        for (const canvas of visible) {
          if (!targets.current.has(canvas)) { visible.delete(canvas); continue; }
          const rect = canvas.getBoundingClientRect();
          const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
          const copyScale = Math.min(1, Math.max(rect.width / w, rect.height / h) * dpr);
          const cw = Math.max(1, Math.round(w * copyScale));
          const ch = Math.max(1, Math.round(h * copyScale));
          if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
          const context = canvas.getContext('2d');
          canvas.style.imageRendering = look.pattern.type === 'garden' ? 'pixelated' : '';
          if (context) {
            context.imageSmoothingEnabled = look.pattern.type !== 'garden';
            context.drawImage(source, 0, 0, cw, ch);
          }
        }
        dirty = false;
        lastDraw = now;
      } catch (e) {
        setError((e as Error).message);
        cancelAnimationFrame(raf);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      unsubscribe();
      io.disconnect();
      ro.disconnect();
      observer.current = null;
      invalidate.current = () => {};
      renderer?.dispose();
    };
  }, []);
  return { register, error };
}
