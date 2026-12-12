import { useState } from "react"
import { Clapperboard, Pin, Shuffle, Star } from "lucide-react"
import { connect, id, label, numeric, useRows, type Row } from "../../shared/notion"
import { Choice, Header, Limit, mount, Notice, Peek, pending } from "../../shared/ui"
import { eligible, pair, readRating, shuffle, type Film } from "./program"
import { Artwork } from "./Artwork"
import "./index.css"

const films = connect("films")
function Bill({ rows }: { rows: Row[] }) {
  const [filter, setFilter] = useState("")
  const [keys, choose] = useState<string[]>([])
  const [pin, keep] = useState("")
  const entries = rows.map((row) => ({
    key: id(row),
    name: label(row, "name"),
    rating: readRating(numeric(row, "rating"), label(row, "rating")),
    row,
  }))
  const ratings = [...new Set(entries.map((f) => f.rating).filter((r) => r !== null))].sort(
    (a, b) => b - a,
  )
  const pool = eligible(entries, filter === "" ? null : Number(filter))
  const current = pair(pool, keys)
  const pinned = current.some((f) => f.key === pin) ? pin : ""
  function replace(index: number, film: Film) {
    const next = current.map((f, i) => (i === index ? film.key : f.key))
    choose(next)
    if (current[index].key === pin) keep(film.key)
  }
  return (
    <>
      <Header title="Double Feature" icon={Clapperboard}>
        {ratings.length > 0 && (
          <Choice
            label="Minimum rating"
            value={filter}
            change={(v) => {
              setFilter(v)
              choose([])
              keep("")
            }}
          >
            <option value="">All ratings</option>
            {ratings.map((r) => (
              <option key={r} value={r}>
                {r} and up
              </option>
            ))}
          </Choice>
        )}
      </Header>
      {pool.length < 2 ? (
        <Notice>
          {filter
            ? "Lower the rating to include at least two films."
            : "Add two different film titles to make a double bill."}
        </Notice>
      ) : (
        <>
          <div className="tickets">
            {current.map((film, i) => (
              <article key={film.key}>
                <Artwork title={film.name} other={i === 1 ? current[0].name : undefined} />
                <div className="caption">
                  <div className="bill-title">
                    <Choice
                      label={i ? "Second film" : "First film"}
                      value={film.key}
                      change={(key) =>
                        replace(
                          i,
                          pool.find((f) => f.key === key)!,
                        )
                      }
                    >
                      {pool
                        .filter((f) => f.key !== current[1 - i].key)
                        .map((f) => (
                          <option value={f.key} key={f.key}>
                            {f.name}
                          </option>
                        ))}
                    </Choice>
                    <Peek row={film.row} name={film.name} />
                  </div>
                  <div className="stub">
                    <div className="inline">
                      <Star size={15} fill="currentColor" />
                      {film.rating ?? "Unrated"}
                    </div>
                    <button
                      aria-pressed={film.key === pinned}
                      aria-label={(film.key === pinned ? "Unpin " : "Pin ") + film.name}
                      onClick={() => keep(film.key === pinned ? "" : film.key)}
                    >
                      <Pin size={14} />
                      {film.key === pinned ? "Pinned" : "Pin"}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
          <div className="program">
            <span className="muted">{pool.length} films</span>
            <button
              className="primary"
              disabled={pool.length <= 2}
              onClick={() => choose(shuffle(pool, current, pinned))}
            >
              <Shuffle size={15} />
              {pinned ? "Shuffle partner" : "Shuffle pair"}
            </button>
          </div>
        </>
      )}
    </>
  )
}

function App() {
  const result = useRows(films)
  return (
    pending(result) ?? (
      <>
        <Bill rows={result.items} />
        {result.hasMore && <Limit>Pairing films from 999 entries.</Limit>}
      </>
    )
  )
}
mount(<App />)
