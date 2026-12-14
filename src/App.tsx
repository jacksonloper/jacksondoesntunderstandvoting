import { useEffect, useState } from 'react'
import './App.css'
import StarPrCase from './cases/StarPrCase'
import YeeCase from './cases/YeeCase'

const cases = [
  {
    id: 'star-pr',
    title: 'STAR-PR in a 2D electorate',
    render: () => <StarPrCase />,
  },
  {
    id: 'yee',
    title: 'Round Robin vs IRV',
    render: () => <YeeCase />,
  },
]

function currentId() {
  const id = window.location.hash.replace('#', '')
  return cases.some((c) => c.id === id) ? id : cases[0].id
}

function App() {
  const [id, setId] = useState(currentId)

  useEffect(() => {
    const onHash = () => setId(currentId())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const active = cases.find((c) => c.id === id) ?? cases[0]

  return (
    <main className="app-shell">
      <header>
        <h1>Voting Case Studies</h1>
        <nav className="case-nav" aria-label="Case studies">
          {cases.map((c) => (
            <a
              key={c.id}
              href={`#${c.id}`}
              aria-current={c.id === active.id ? 'page' : undefined}
            >
              {c.title}
            </a>
          ))}
        </nav>
      </header>
      {active.render()}
    </main>
  )
}

export default App
