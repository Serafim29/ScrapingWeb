import { useEffect, useMemo, useState } from 'react'

function App() {
  const api = 'http://127.0.0.1:8000'
  const [status, setStatus] = useState('Ready')
  const [books, setBooks] = useState([])
  const [filters, setFilters] = useState({
    q: '',
    category: '',
    minPrice: '',
    maxPrice: '',
  })
  const [newBook, setNewBook] = useState({
    title: '',
    price: '',
    category: '',
  })

  const queryString = useMemo(() => {
    const params = new URLSearchParams()
    if (filters.q.trim()) params.set('q', filters.q.trim())
    if (filters.category.trim()) params.set('category', filters.category.trim())
    if (filters.minPrice.trim()) params.set('min_price', filters.minPrice.trim())
    if (filters.maxPrice.trim()) params.set('max_price', filters.maxPrice.trim())
    return params.toString() ? `?${params.toString()}` : ''
  }, [filters])

  const loadBooks = async () => {
    setStatus('Se incarca cartile...')
    const res = await fetch(`${api}/books${queryString}`)
    const data = await res.json()
    setBooks(data)
    setStatus(`${data.length} rezultate`)
  }

  const extractBooks = async () => {
    setStatus('Extragem cartile de pe Librarius...')
    const res = await fetch(`${api}/extract`, { method: 'POST' })
    const data = await res.json()
    setStatus(`Extrase: ${data.scraped_count}, salvate/update: ${data.saved_count}`)
    await loadBooks()
  }

  const addBook = async () => {
    const price = Number(newBook.price)
    if (!newBook.title.trim() || Number.isNaN(price)) {
      setStatus('Completeaza titlu si pret valid.')
      return
    }

    const payload = {
      title: newBook.title.trim(),
      price,
      currency: 'lei',
      source_url: 'manual://created',
      image_url: '',
      publisher: 'manual',
      category: newBook.category.trim(),
      source_code: `manual-${Date.now()}`,
    }

    await fetch(`${api}/books`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    setStatus('Carte adaugata.')
    setNewBook({ title: '', price: '', category: '' })
    await loadBooks()
  }

  const deleteBook = async (id) => {
    await fetch(`${api}/books/${id}`, { method: 'DELETE' })
    setStatus(`Carte ${id} stearsa.`)
    await loadBooks()
  }

  const editBook = async (id) => {
    const newTitle = window.prompt('Titlu nou:')
    if (!newTitle) return
    await fetch(`${api}/books/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: newTitle }),
    })
    setStatus(`Carte ${id} actualizata.`)
    await loadBooks()
  }

  useEffect(() => {
    loadBooks()
  }, [])

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto max-w-7xl px-4 py-8 md:px-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold tracking-tight text-white">
            Scraper Librarius + API CRUD + Baza de date + Frontend
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Extragere, filtrare si gestionare cartilor
          </p>
        </div>

        <section className="mb-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 shadow-lg shadow-slate-950/40">
          <div className="grid grid-cols-1 gap-2 xl:grid-cols-7 md:grid-cols-2">
            <button
              onClick={extractBooks}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              Extrage
            </button>
            <input
              placeholder="Cauta dupa titlu..."
              value={filters.q}
              onChange={(e) => setFilters((prev) => ({ ...prev, q: e.target.value }))}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 outline-none ring-0 focus:border-indigo-500"
            />
            <input
              placeholder="Filtru categorie..."
              value={filters.category}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, category: e.target.value }))
              }
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 outline-none ring-0 focus:border-indigo-500"
            />
            <input
              type="number"
              step="0.01"
              placeholder="Pret minim"
              value={filters.minPrice}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, minPrice: e.target.value }))
              }
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 outline-none ring-0 focus:border-indigo-500"
            />
            <input
              type="number"
              step="0.01"
              placeholder="Pret maxim"
              value={filters.maxPrice}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, maxPrice: e.target.value }))
              }
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 outline-none ring-0 focus:border-indigo-500"
            />
            <button
              className="rounded-lg bg-slate-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-600"
              onClick={loadBooks}
            >
              Filtreaza
            </button>
            <button
              className="rounded-lg bg-slate-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-500"
              onClick={() => {
                setFilters({ q: '', category: '', minPrice: '', maxPrice: '' })
                setTimeout(loadBooks, 0)
              }}
            >
              Reset
            </button>
          </div>
          <div className="mt-3 text-sm text-cyan-300">{status}</div>
        </section>

        <section className="mb-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 shadow-lg shadow-slate-950/40">
          <h3 className="mb-3 text-lg font-semibold text-white">Adauga carte manual</h3>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-4">
            <input
              placeholder="Titlu"
              value={newBook.title}
              onChange={(e) =>
                setNewBook((prev) => ({ ...prev, title: e.target.value }))
              }
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 outline-none ring-0 focus:border-indigo-500"
            />
            <input
              type="number"
              step="0.01"
              placeholder="Pret"
              value={newBook.price}
              onChange={(e) =>
                setNewBook((prev) => ({ ...prev, price: e.target.value }))
              }
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 outline-none ring-0 focus:border-indigo-500"
            />
            <input
              placeholder="Categorie"
              value={newBook.category}
              onChange={(e) =>
                setNewBook((prev) => ({ ...prev, category: e.target.value }))
              }
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 outline-none ring-0 focus:border-indigo-500"
            />
            <button
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
              onClick={addBook}
            >
              Adauga
            </button>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 shadow-lg shadow-slate-950/40">
          <h3 className="mb-3 text-lg font-semibold text-white">Lista carti</h3>
          {!books.length && (
            <p className="rounded-lg border border-dashed border-slate-700 p-4 text-sm text-slate-400">
              Nu exista carti.
            </p>
          )}
          <div className="space-y-3">
            {books.map((b) => (
              <article
                key={b.id}
                className="flex flex-col gap-3 rounded-xl border border-slate-700 bg-slate-950/60 p-3 md:flex-row md:items-center md:justify-between"
              >
                <div className="min-w-0">
                  <div className="truncate text-base font-semibold text-white">{b.title}</div>
                  <div className="mt-1 text-sm text-slate-300">
                    Pret: {b.price} {b.currency} | Categorie: {b.category || '-'}
                  </div>
                  <div className="text-sm text-slate-300">
                    Publisher: {b.publisher || '-'} | Cod: {b.source_code}
                  </div>
                  <a
                    href={b.source_url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-block text-sm font-medium text-indigo-400 hover:text-indigo-300"
                  >
                    Vezi produs
                  </a>
                </div>
                <div className="flex gap-2">
                  <button
                    className="rounded-md bg-amber-500 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-amber-600"
                    onClick={() => editBook(b.id)}
                  >
                    Edit
                  </button>
                  <button
                    className="rounded-md bg-rose-600 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-rose-700"
                    onClick={() => deleteBook(b.id)}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  )
}

export default App
