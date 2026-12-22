import type { RestRequest } from '@/shared/sheet/requests';
import IdentityBlock from './IdentityBlock';
import VitalsBlock from './VitalsBlock';

export default function HeaderPanel({ onOpenAppearance, restRequest }: {
  onOpenAppearance: () => void; restRequest: RestRequest;
}) {
  return (
    <div className="header-panel">
      <section className="panel header-subpanel header-identity-panel">
        <IdentityBlock onOpenAppearance={onOpenAppearance} />
      </section>
      <section className="panel header-subpanel header-vitals-panel">
        <VitalsBlock restRequest={restRequest} />
      </section>
    </div>
  );
}
