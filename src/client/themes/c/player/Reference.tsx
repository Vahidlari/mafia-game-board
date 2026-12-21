// The guide is theme B's page, reused as it is (S15 decision 3): public rule text with no theme motif.
import { Reference as BReference } from '../../b/player/Reference.tsx';
import type { RoleId } from '../../../shared/roles.ts';

export function Reference({ role, onBack }: { role: RoleId | undefined; onBack(): void }) {
  return (
    <div data-layout="c" data-reused="b">
      <BReference role={role} onBack={onBack} />
    </div>
  );
}
