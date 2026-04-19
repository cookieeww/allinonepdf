import { createContext, useContext, useMemo, useState } from 'react'

const AppContext = createContext(null)

export function AppProvider({ children }) {
  const [isProcessing, setIsProcessing] = useState(false)

  const value = useMemo(
    () => ({
      isProcessing,
      setIsProcessing,
      toggleProcessing: () => setIsProcessing((current) => !current),
    }),
    [isProcessing],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useAppContext() {
  const context = useContext(AppContext)

  if (!context) {
    throw new Error('useAppContext must be used inside AppProvider')
  }

  return context
}
