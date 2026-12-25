import { BrowserRouter } from 'react-router-dom';
import { AppRoutes } from './app/routes';
import { ProgressProvider } from './store/useProgressStore';

export { AppRoutes };

export function App() {
  return (
    <ProgressProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </ProgressProvider>
  );
}

export default App;
