import { AppProviders } from './providers';
import { AppRoutes } from './routes';
import { Toaster } from '@/components/ui/sonner';
import '../App.css';

function App() {
  return (
    <AppProviders>
      <AppRoutes />
      <Toaster position="top-center" richColors />
    </AppProviders>
  );
}

export default App;
