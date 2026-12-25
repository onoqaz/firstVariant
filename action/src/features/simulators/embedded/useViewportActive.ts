import { useEffect, useRef, useState } from 'react';

export function useViewportActive(rootMargin = '200px') {
  const ref = useRef<HTMLDivElement | null>(null);
  const hasIO = typeof IntersectionObserver !== 'undefined';
  const [hasEntered, setHasEntered] = useState(!hasIO);
  const [inView, setInView] = useState(!hasIO);

  useEffect(() => {
    if (!hasIO || !ref.current) return;
    const node = ref.current;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setInView(entry.isIntersecting);
        if (entry.isIntersecting) setHasEntered(true);
      },
      { rootMargin }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasIO, rootMargin]);

  return { ref, hasEntered, inView };
}
