import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Header from './Header';
import Sidebar from './Sidebar';
import Footer from './Footer';

/** App shell shared by every page: drawer, header, routed page content and footer. */
export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  // On navigation: close the mobile drawer and scroll back to the top.
  useEffect(() => {
    setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname]);

  return (
    <>
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <Header onOpenSidebar={() => setSidebarOpen(true)} sidebarOpen={sidebarOpen} />

      <div className="main-wrapper">
        <main className="container" id="main">
          <Outlet />
        </main>
        <Footer />
      </div>
    </>
  );
}
