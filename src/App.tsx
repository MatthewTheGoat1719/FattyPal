import { useCallback, useEffect, useState } from 'react'
import { db, listProducts } from './db'
import type { Product } from './domain/product'
import { ProductFormScreen } from './ui/ProductFormScreen'
import { ProductList } from './ui/ProductList'

type Screen = { name: 'list' } | { name: 'form'; product?: Product }

export function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'list' })
  const [products, setProducts] = useState<Product[]>()
  const [error, setError] = useState('')

  const reload = useCallback(() => {
    listProducts()
      .then(setProducts)
      .catch(() => setError('De opslag op dit toestel kan niet worden gelezen.'))
  }, [])

  useEffect(() => {
    reload()
    // Vraag iOS om de opgeslagen gegevens niet zomaar op te ruimen.
    void navigator.storage?.persist?.()
  }, [reload])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [screen])

  const close = () => {
    reload()
    setScreen({ name: 'list' })
  }

  return (
    <main>
      {error && <p className="errors">{error}</p>}
      {screen.name === 'list' ? (
        <ProductList
          products={products}
          onAdd={() => setScreen({ name: 'form' })}
          onOpen={(product) => setScreen({ name: 'form', product })}
        />
      ) : (
        <ProductFormScreen
          product={screen.product}
          onCancel={close}
          onSave={async (product) => {
            await db.products.put(product)
            close()
          }}
          onDelete={async (id) => {
            await db.products.delete(id)
            close()
          }}
        />
      )}
    </main>
  )
}
