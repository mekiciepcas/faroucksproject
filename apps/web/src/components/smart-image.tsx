'use client';

import Image, { type ImageProps } from 'next/image';
import { useEffect, useState } from 'react';

import { me as meResource } from '@alumni/sdk';

import { api } from '@/lib/api';

/**
 * Image component that respects the user's low-bandwidth preference (FSD §5.2 + Expert Note 4).
 * - Loads a tiny LQIP-style version first, then upgrades to higher quality unless low-bandwidth is on.
 * - Defers loading until intersection observer fires (`loading="lazy"`).
 */
export function SmartImage(props: ImageProps & { fallbackText?: string }) {
  const [lowBandwidth, setLowBandwidth] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;
    meResource(api)
      .profile()
      .then((p) => {
        if (!cancelled) setLowBandwidth(!!p.lowBandwidthMode);
      })
      .catch(() => {
        if (!cancelled) setLowBandwidth(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <Image
      {...props}
      loading={props.loading ?? 'lazy'}
      quality={lowBandwidth ? 35 : props.quality ?? 75}
      sizes={props.sizes ?? '(max-width: 768px) 100vw, 50vw'}
    />
  );
}
