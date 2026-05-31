import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Leads from './pages/Leads';
import LeadDetail from './pages/LeadDetail';
import Orders from './pages/Orders';
import OrderDetail from './pages/OrderDetail';
import Hunters from './pages/Hunters';
import HunterDetail from './pages/HunterDetail';
import Products from './pages/Products';
import ProductDetail from './pages/ProductDetail';
import Customers from './pages/Customers';
import CustomerDetail from './pages/CustomerDetail';
import Territories from './pages/Territories';
import AnalyticsPage from './pages/analytics/AnalyticsPage';
import ActivityLog from './pages/ActivityLog';
import Notifications from './pages/Notifications';
import DiscountRules from './pages/DiscountRules'
import FollowUpCalendar from './pages/FollowUpCalendar';
import ManagerProfile from './pages/ManagerProfile';
import { useAuth } from './context/AuthContext';
import TableSorter from './components/common/TableSorter';

function FullScreenLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-app">
      <div className="flex items-center gap-3 text-stone-600 font-sans text-sm">
        <span className="w-5 h-5 border-2 border-stone-300 border-t-gold rounded-full animate-spin" />
        Loading your workspace...
      </div>
    </div>
  );
}

function ProtectedRoutes() {
  const { isAuthenticated, authLoading } = useAuth();

  if (authLoading) {
    return <FullScreenLoader />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

function PublicOnlyRoute() {
  const { isAuthenticated, authLoading } = useAuth();

  if (authLoading) {
    return <FullScreenLoader />;
  }

  return isAuthenticated ? <Navigate to="/" replace /> : <Login />;
}

export default function App() {
  return (
    <>
      <TableSorter />
      <Routes>
        <Route path="/login" element={<PublicOnlyRoute />} />

        <Route element={<ProtectedRoutes />}>
          <Route element={<Layout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/leads" element={<Leads />} />
            <Route path="/leads/:leadId" element={<LeadDetail />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/orders/:soId" element={<OrderDetail />} />
            <Route path="/hunters" element={<Hunters />} />
            <Route path="/hunters/:hunterId" element={<HunterDetail />} />
            <Route path="/products" element={<Products />} />
            <Route path="/products/:productId" element={<ProductDetail />} />
            <Route path="/customers" element={<Customers />} />
            <Route path="/customers/:partyId" element={<CustomerDetail />} />
            <Route path="/territories" element={<Territories />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/activity-log" element={<ActivityLog />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/discount-rules" element={<DiscountRules />} />
            <Route path="/follow-ups" element={<FollowUpCalendar />} />
            <Route path="/profile" element={<ManagerProfile />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
