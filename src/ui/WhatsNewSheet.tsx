import { formatDayMonth } from '../lib/dates'
import { shortVersion, type Release } from '../version'
import { Sheet } from './Sheet'

/** «Что нового»: показывается один раз после обновления и по кнопке в настройках. */
export function WhatsNewSheet({ releases, onClose }: { releases: Release[]; onClose: () => void }) {
  const single = releases.length === 1 ? releases[0] : null
  const title = single ? `Что нового в ${shortVersion(single.version)}` : 'Что нового'

  const footer = (
    <button type="button" className="btn primary big grow" onClick={onClose}>
      Понятно
    </button>
  )

  return (
    <Sheet title={title} onClose={onClose} footer={footer}>
      {releases.map((release) => (
        <section key={release.version} className="release">
          {!single && (
            <h3>
              {shortVersion(release.version)} · {formatDayMonth(release.date)}
            </h3>
          )}
          <ul>
            {release.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      ))}
    </Sheet>
  )
}
