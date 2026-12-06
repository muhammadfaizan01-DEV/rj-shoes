import { Outlet } from 'react-router-dom';
import { Header } from './Header';
import { Footer } from './Footer';
import { MobileBottomNav } from './MobileBottomNav';
import { WhatsAppFloat } from './WhatsAppFloat';
import { CartDrawer } from './CartDrawer';
import { QuickAddModal } from './QuickAddModal';

export function StorefrontLayout() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <MobileBottomNav />
      <WhatsAppFloat />
      <CartDrawer />
      <QuickAddModal />
    </div>
  );
}
