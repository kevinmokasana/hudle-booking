import { Link, Route, Routes } from 'react-router-dom';
import { Layout, PageContainer } from './components/Layout';
import { EmptyState } from './components/States';
import Home from './pages/Home';
import MyBookings from './pages/MyBookings';
import SignIn from './pages/SignIn';
import SignUp from './pages/SignUp';
import VenueDetail from './pages/VenueDetail';
import Venues from './pages/Venues';
import AdminBookings from './pages/admin/AdminBookings';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminLayout from './pages/admin/AdminLayout';
import AdminSlots from './pages/admin/AdminSlots';
import AdminVenues from './pages/admin/AdminVenues';
import { AdminRoute, ProtectedRoute } from './routes/ProtectedRoute';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="venues" element={<Venues />} />
        <Route path="venues/:id" element={<VenueDetail />} />
        <Route path="signin" element={<SignIn />} />
        <Route path="signup" element={<SignUp />} />
        <Route
          path="bookings"
          element={
            <ProtectedRoute>
              <MyBookings />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin"
          element={
            <AdminRoute>
              <AdminLayout />
            </AdminRoute>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="venues" element={<AdminVenues />} />
          <Route path="venues/:id/slots" element={<AdminSlots />} />
          <Route path="bookings" element={<AdminBookings />} />
        </Route>
        <Route
          path="*"
          element={
            <PageContainer>
              <EmptyState icon="🧭" title="Page not found">
                <Link to="/" className="font-semibold text-brand-700 hover:underline">Go home</Link>
              </EmptyState>
            </PageContainer>
          }
        />
      </Route>
    </Routes>
  );
}
