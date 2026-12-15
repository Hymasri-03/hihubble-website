import { BrowserRouter } from 'react-router-dom';
import { ErrorBoundary } from './ErrorBoundary';
import { ThemeSyncProvider } from './ThemeSyncProvider';
import { AppRouter } from './Router';
import { ToastContainer } from '@/components/ui';

export function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <ThemeSyncProvider>
          <AppRouter />
          <ToastContainer />
        </ThemeSyncProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
