// The suggested length of a fake wake: the bar fills once, from when the step opens. It blocks nothing.
import { t } from '../../shared/i18n.ts';

export function PauseBar({ ms }: { ms: number }) {
  return (
    <div className="pause" data-pause-ms={ms}>
      <span className="pause__track">
        <i style={{ animationDuration: `${ms}ms` }} />
      </span>
      <p className="hint">{t('god.night.pause')}</p>
    </div>
  );
}
