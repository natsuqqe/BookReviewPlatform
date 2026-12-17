import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AppProvider } from './AppContext'
import { App } from './App'
import { ApiError } from './api/client'
import './styles/base.css'
import './styles/layout.css'
import './styles/books.css'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (count, error) => count === 0 && error instanceof ApiError && (!error.status || error.status >= 500),
    },
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <QueryClientProvider client={queryClient}>
        <AppProvider><App /></AppProvider>
      </QueryClientProvider>
    </BrowserRouter>
  </StrictMode>,
)
