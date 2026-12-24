import { useEffect, type RefObject } from 'react';

const MAX_ZOOM = 4;
/** One notch of a usual mouse wheel is 100: about a fifth larger. */
const ZOOM_SPEED = 0.0018;

/**
 * Ctrl + wheel, or two fingers on a touchpad, makes the content of a scrolled box larger, as in a PDF viewer. The
 * point under the cursor stays where it is.
 */
export function useWheelZoom(box: RefObject<HTMLElement | null>, content: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const scrolled = box.current;
    let zoom = 1;

    const onWheel = (event: WheelEvent) => {
      if (!scrolled || !content.current || !(event.ctrlKey || event.metaKey)) {
        return;
      }
      // Otherwise the browser enlarges the whole page.
      event.preventDefault();

      const next = Math.min(MAX_ZOOM, Math.max(1, zoom * Math.exp(-event.deltaY * ZOOM_SPEED)));
      const { left, top } = scrolled.getBoundingClientRect();
      const x = event.clientX - left;
      const y = event.clientY - top;
      const contentX = (scrolled.scrollLeft + x) / zoom;
      const contentY = (scrolled.scrollTop + y) / zoom;

      content.current.style.width = `${next * 100}%`;
      scrolled.scrollLeft = contentX * next - x;
      scrolled.scrollTop = contentY * next - y;
      zoom = next;
    };

    // React listens to the wheel passively, and a passive listener cannot stop the zoom of the page.
    scrolled?.addEventListener('wheel', onWheel, { passive: false });
    return () => scrolled?.removeEventListener('wheel', onWheel);
  }, [box, content]);
}
