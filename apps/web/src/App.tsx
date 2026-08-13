import { Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { PublicLayout } from './layouts/PublicLayout';
import { DashboardLayout } from './layouts/DashboardLayout';
import { HomePage } from './pages/public/HomePage';
import { HowItWorksPage } from './pages/public/HowItWorksPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { CustomerHomePage } from './pages/customer/CustomerHomePage';
import { CustomerBookPage } from './pages/customer/CustomerBookPage';
import { CustomerVehiclesPage } from './pages/customer/CustomerVehiclesPage';
import { CustomerTripPage } from './pages/customer/CustomerTripPage';
import { CustomerBookingsPage } from './pages/customer/CustomerBookingsPage';
import { CustomerReportsPage } from './pages/customer/CustomerReportsPage';
import { CustomerProfilePage } from './pages/customer/CustomerProfilePage';
import { CustomerSupportPage } from './pages/customer/CustomerSupportPage';

import { DriverHomePage } from './pages/driver/DriverHomePage';
import { DriverAvailabilityPage } from './pages/driver/DriverAvailabilityPage';
import { DriverRequestsPage } from './pages/driver/DriverRequestsPage';
import { DriverTripPage } from './pages/driver/DriverTripPage';
import { DriverVerificationPage } from './pages/driver/DriverVerificationPage';
import { DriverPerformancePage } from './pages/driver/DriverPerformancePage';
import { DriverSupportPage } from './pages/driver/DriverSupportPage';

import { AdminOverviewPage } from './pages/admin/AdminOverviewPage';

export function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* Public routes */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        {/* Protected Customer dashboard */}
        <Route element={<ProtectedRoute allowedRoles={['CUSTOMER']} />}>
          <Route path="/dashboard" element={<DashboardLayout role="customer" />}>
            <Route index element={<CustomerHomePage />} />
            <Route path="book" element={<CustomerBookPage />} />
            <Route path="vehicles" element={<CustomerVehiclesPage />} />
            <Route path="trip" element={<CustomerTripPage />} />
            <Route path="bookings" element={<CustomerBookingsPage />} />
            <Route path="reports" element={<CustomerReportsPage />} />
            <Route path="profile" element={<CustomerProfilePage />} />
            <Route path="support" element={<CustomerSupportPage />} />
          </Route>
        </Route>

        {/* Protected Driver dashboard */}
        <Route element={<ProtectedRoute allowedRoles={['DRIVER']} />}>
          <Route path="/driver" element={<DashboardLayout role="driver" />}>
            <Route index element={<DriverHomePage />} />
            <Route path="availability" element={<DriverAvailabilityPage />} />
            <Route path="requests" element={<DriverRequestsPage />} />
            <Route path="trip" element={<DriverTripPage />} />
            <Route path="verification" element={<DriverVerificationPage />} />
            <Route path="performance" element={<DriverPerformancePage />} />
            <Route path="support" element={<DriverSupportPage />} />
          </Route>
        </Route>

        {/* Protected Admin dashboard */}
        <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
          <Route path="/admin" element={<DashboardLayout role="admin" />}>
            <Route index element={<AdminOverviewPage />} />
            {/* TODO: Phase 15 — add remaining admin routes */}
          </Route>
        </Route>
      </Routes>
    </AuthProvider>
  );
}
