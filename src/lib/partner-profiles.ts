import type { CoupleSettings, PartnerId, PartnerInfo } from './couple';

// Public fallbacks contain no private profile data. Real profiles come from
// couple_settings, whose access is restricted to authenticated couple members.
export function partnerProfiles(settings?: CoupleSettings): Record<PartnerId, PartnerInfo> {
  const fallback = (label: string): PartnerInfo => ({
    name: label,
    fullName: label,
    nickname: '',
    facebookUrl: '',
    instagramUrl: '',
    avatarUrl: '',
  });
  return {
    frantisek: { ...fallback('Partner'), ...(settings?.partner_a ?? {}) },
    michaela: { ...fallback('Partnerka'), ...(settings?.partner_b ?? {}) },
  };
}