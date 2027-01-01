import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { CartProvider } from './context/CartContext.jsx';
import { Layout } from './components/Layout.jsx';
import { GuestOnly, RequireAuth, RequireVendorShop } from './components/RouteGuards.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';
import { CartPage } from './pages/consumer/CartPage.jsx';
import { HomePage } from './pages/consumer/HomePage.jsx';
import { MyOrdersPage } from './pages/consumer/MyOrdersPage.jsx';
import { VendorMenuPage } from './pages/consumer/VendorMenuPage.jsx';
import { MenuManagerPage } from './pages/vendor/MenuManagerPage.jsx';
import { OrdersBoardPage } from './pages/vendor/OrdersBoardPage.jsx';
import { ShopProfilePage } from './pages/vendor/ShopProfilePage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <Layout>
            <Routes>
              <Route element={<GuestOnly />}>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
              </Route>

              <Route element={<RequireAuth allowedRoles={['consumer']} />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/vendors/:id" element={<VendorMenuPage />} />
                <Route path="/cart" element={<CartPage />} />
                <Route path="/orders" element={<MyOrdersPage />} />
              </Route>

              <Route element={<RequireAuth allowedRoles={['vendor']} />}>
                <Route path="/vendor/profile" element={<ShopProfilePage />} />
                <Route element={<RequireVendorShop />}>
                  <Route path="/vendor/orders" element={<OrdersBoardPage />} />
                  <Route path="/vendor/menu" element={<MenuManagerPage />} />
                </Route>
              </Route>

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Layout>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
