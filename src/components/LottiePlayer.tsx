import { useEffect, useRef } from 'react';
import lottie from 'lottie-web';

interface LottiePlayerProps {
  src: string;
  size?: number;
  loop?: boolean;
}

export function LottiePlayer({ src, size = 72, loop = true }: LottiePlayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isHeavyLoading = src.includes('loading.json');

  useEffect(() => {
    if (isHeavyLoading) return;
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
  }, [src, loop, isHeavyLoading]);

  if (isHeavyLoading) {
    return <div className="olm-spinner" aria-label="Đang tải..." />;
  }

  return (
    <div
      ref={containerRef}
      style={{ width: size, height: size, margin: '0 auto' }}
      aria-hidden="true"
    />
  );
}
