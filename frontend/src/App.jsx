import { RouterProvider } from 'react-router-dom';
import { AuthProvider } from './app/AuthProvider';
import { CustomersProvider } from './features/customers/CustomersContext';
import { ApplicationsProvider } from './features/applications/ApplicationsContext';
import { LoansProvider } from './features/loans/LoansContext';
import { router } from './routes/router';

export default function App() {
  return (
    <AuthProvider>
      <CustomersProvider>
        <ApplicationsProvider>
          <LoansProvider>
            <RouterProvider router={router} />
          </LoansProvider>
        </ApplicationsProvider>
      </CustomersProvider>
    </AuthProvider>
  );
}
