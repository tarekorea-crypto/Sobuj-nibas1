import { useEffect, useState } from 'react';
import AdminApp from './AdminApp';
import CustomerApp from './CustomerApp';

export default function App() {
  const [isAdminRoute, setIsAdminRoute] = useState(
    () => window.location.hash === '#admin'
  );

  useEffect(() => {
    const onHashChange = () => {
      setIsAdminRoute(window.location.hash === '#admin');
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  return isAdminRoute ? <AdminApp /> : <CustomerApp />;
}
