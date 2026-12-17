import { expect, test } from 'bun:test';
import { partnerProfiles } from '../src/lib/partner-profiles';
import type { CoupleSettings } from '../src/lib/couple';

test('profiles without protected settings contain only neutral placeholders', () => {
  const profiles = partnerProfiles();
  expect(profiles.frantisek.fullName).toBe('Partner');
  expect(profiles.michaela.fullName).toBe('Partnerka');
  for (const profile of Object.values(profiles)) {
    expect(profile.nickname).toBe('');
    expect(profile.facebookUrl).toBe('');
    expect(profile.instagramUrl).toBe('');
    expect(profile.avatarUrl).toBe('');
  }
});

test('protected settings preserve both complete personal profiles unchanged', () => {
  const profile = (name: string) => ({ name, fullName: `${name} Test`, nickname: `${name} alias`, facebookUrl: 'https://example.com/social', instagramUrl: 'https://example.com/photos', avatarUrl: 'https://example.com/avatar.png' });
  const settings: CoupleSettings = { id: 'main', start_date: '2026-01-01', partner_a: profile('Alex'), partner_b: profile('Robin') };
  expect(partnerProfiles(settings)).toEqual({ frantisek: settings.partner_a, michaela: settings.partner_b });
});