import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';

export function Layout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-6 text-sm text-slate-500 sm:px-6">
          Pay at venue · All times in IST (Asia/Kolkata)
        </div>
      </footer>
    </div>
  );
}

export function PageContainer({ children, narrow = false }: { children: React.ReactNode; narrow?: boolean }) {
  return <div className={`mx-auto px-4 py-6 sm:px-6 sm:py-8 ${narrow ? 'max-w-md' : 'max-w-7xl'}`}>{children}</div>;
}
