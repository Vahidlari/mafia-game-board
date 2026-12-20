// Browserless checks of the client's own tables: art lookup and the copied role order.
import { resolveArt } from '../../src/client/shared/art.ts';
import { ROLE_ORDER, ROLE_SIDE } from '../../src/client/shared/roles.ts';
import { FIXED_ROLE_ORDER, ROLES } from '../../src/engine/roles.ts';
import { expect, test } from './fixtures.ts';

test('[UX11] art lookup: a role missing from the manifest gives the fallback; an entry gives its file @S10', () => {
  const manifest = { roles: { doctor: 'emblems/doctor.svg', mayor: 'mayor.svg', seller: 'emblems/lost.svg' } };
  const files = { 'emblems/doctor.svg': '/a/doctor.svg', 'emblems/mayor.svg': '/a/mayor.svg' };
  expect(resolveArt(manifest, files, 'roles', 'doctor')).toBe('/a/doctor.svg');
  expect(resolveArt(manifest, files, 'roles', 'mayor')).toBe('/a/mayor.svg');
  expect(resolveArt(manifest, files, 'roles', 'seller')).toBeNull();
  expect(resolveArt(manifest, files, 'roles', 'joker')).toBeNull();
  expect(resolveArt(null, files, 'roles', 'doctor')).toBeNull();
});

test("[F1] the client's role order and sides match the engine @S10", () => {
  expect([...ROLE_ORDER]).toEqual([...FIXED_ROLE_ORDER]);
  expect(ROLE_SIDE).toEqual(Object.fromEntries(FIXED_ROLE_ORDER.map((id) => [id, ROLES[id].side])));
});
