import { useEffect, useRef } from 'react';
import lottie from 'lottie-web';

interface LottiePlayerProps {
  src: string;
  size?: number;
  loop?: boolean;
}

export function LottiePlayer({ src, size = 72, loop = true }: LottiePlayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const anim = lottie.loadAnimation({
      container: el,
      renderer: 'svg',
      loop,
      autoplay: true,
      path: src,
    });

    return () => {
      anim.destroy();
    };
  }, [src, loop]);

  return (
    <div
      ref={containerRef}
      style={{ width: size, height: size, margin: '0 auto' }}
      aria-hidden="true"
    />
  );
}
