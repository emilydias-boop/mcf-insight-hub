import './index.css';
import './styles/tema-mcf.css';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Cliente360 from './pages/Cliente360';
const p = new URLSearchParams(location.search);
document.documentElement.classList.add('tema-mcf', p.get('tema') ?? 'light', 'font-medium');
const Onde = () => { const l = useLocation(); return <div data-testid="rota" style={{ position: 'fixed', bottom: 0, right: 0, fontSize: 10, opacity: 0.5 }}>{l.pathname}{l.search}</div>; };
createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <MemoryRouter initialEntries={[p.get('rota') ?? '/clientes/360']}>
      <main className="p-2 sm:p-4 md:p-5"><Routes><Route path="clientes/360" element={<Cliente360 />} /><Route path="clientes/:contactId/360" element={<Cliente360 />} /><Route path="*" element={<div>outra rota</div>} /></Routes></main><Onde />
    </MemoryRouter>
  </QueryClientProvider>);
