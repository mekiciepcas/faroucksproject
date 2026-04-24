import { useQuery } from '@tanstack/react-query';

import { me as meResource } from '@alumni/sdk';

import { api } from '@/lib/api';

/**
 * Returns the user's low-bandwidth preference (FSD §5.2 + Expert Note 4).
 * Components should reduce image quality, virtualize lists and avoid auto-playing media when true.
 */
export function useLowBandwidth() {
  const { data } = useQuery({
    queryKey: ['my-profile-lb'],
    queryFn: () => meResource(api).profile(),
    staleTime: 5 * 60_000,
  });
  return !!data?.lowBandwidthMode;
}
