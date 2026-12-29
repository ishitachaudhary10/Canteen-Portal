import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { Layout } from './components/Layout.jsx';
import { GuestOnly, RequireAuth } from './components/RouteGuards.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';
import { HomePage } from './pages/consumer/HomePage.jsx';
import { OrdersBoardPage } from './pages/vendor/OrdersBoardPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Layout>
          <Routes>
            <Route element={<GuestOnly />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>

            <Route element={<RequireAuth allowedRoles={['consumer']} />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/orders" element={<HomePage />} />
            </Route>

            <Route element={<RequireAuth allowedRoles={['vendor']} />}>
              <Route path="/vendor/orders" element={<OrdersBoardPage />} />
              <Route path="/vendor/menu" element={<OrdersBoardPage />} />
              <Route path="/vendor/profile" element={<OrdersBoardPage />} />
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Layout>
      </AuthProvider>
    </BrowserRouter>
  );
}
