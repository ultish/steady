import { useContext } from 'react'
import { StoreContext, type Store } from './context.ts'

export function useStore(): Store {
  const store = useContext(StoreContext)
  if (!store) throw new Error('Store missing')
  return store
}
