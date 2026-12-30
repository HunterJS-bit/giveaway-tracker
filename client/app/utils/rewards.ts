export interface RewardRef {
  id?: string;
  slug: string;
  name: string;
}

export const rewardPath = (slug: string) => `/nagrade/${encodeURIComponent(slug)}`;

export const rewardLabel = (reward: string | RewardRef) => {
  if (typeof reward === 'string') return reward;
  return reward?.name || reward?.slug || 'Nagrada';
};
