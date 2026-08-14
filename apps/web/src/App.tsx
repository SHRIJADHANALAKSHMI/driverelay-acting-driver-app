import { Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { PublicLayout } from './layouts/PublicLayout';
import { DashboardLayout } from './layouts/DashboardLayout';
import { HomePage } from './pages/public/HomePage';
import { HowItWorksPage } from './pages/public/HowItWorksPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import {
  SafetyPage,
  VehicleDeliveryPage,
  PersonalDriverPage,
  AboutPage,
  BecomeDriverPage,
  ContactPage,
  FaqPage,
  PrivacyPage,
  TermsPage,
  NotFoundPage,
} from './pages/public/StaticPages';
import { CustomerHomePage } from './pages/customer/CustomerHomePage';
import { CustomerBookPage } from './pages/customer/CustomerBookPage';
import { CustomerVehiclesPage } from './pages/customer/CustomerVehiclesPage';
import { CustomerTripPage } from './pages/customer/CustomerTripPage';
import { CustomerBookingsPage } from './pages/customer/CustomerBookingsPage';
import { CustomerReportsPage } from './pages/customer/CustomerReportsPage';
import { CustomerProfilePage } from './pages/customer/CustomerProfilePage';
import { CustomerSupportPage } from './pages/customer/CustomerSupportPage';
import { CustomerNotificationsPage } from './pages/customer/CustomerNotificationsPage';

import { DriverHomePage } from './pages/driver/DriverHomePage';
import { DriverAvailabilityPage } from './pages/driver/DriverAvailabilityPage';
import { DriverRequestsPage } from './pages/driver/DriverRequestsPage';
import { DriverTripPage } from './pages/driver/DriverTripPage';
import { DriverVerificationPage } from './pages/driver/DriverVerificationPage';
import { DriverPerformancePage } from './pages/driver/DriverPerformancePage';
import { DriverSupportPage } from './pages/driver/DriverSupportPage';
import { DriverHistoryPage } from './pages/driver/DriverHistoryPage';
import { DriverEarningsPage } from './pages/driver/DriverEarningsPage';
import { DriverProfilePage } from './pages/driver/DriverProfilePage';
import { DriverNotificationsPage } from './pages/driver/DriverNotificationsPage';
import { DriverReportsPage } from './pages/driver/DriverReportsPage';

import { AdminOverviewPage } from './pages/admin/AdminOverviewPage';
import { AdminLiveTripsPage } from './pages/admin/AdminLiveTripsPage';
import { AdminDispatchPage } from './pages/admin/AdminDispatchPage';
import { AdminDriversPage } from './pages/admin/AdminDriversPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AdminVehiclesPage } from './pages/admin/AdminVehiclesPage';
import { AdminInspectionsPage } from './pages/admin/AdminInspectionsPage';
import { AdminAiFindingsPage } from './pages/admin/AdminAiFindingsPage';
import { AdminReportsPage } from './pages/admin/AdminReportsPage';
import { AdminDisputesPage } from './pages/admin/AdminDisputesPage';
import { AdminAnalyticsPage } from './pages/admin/AdminAnalyticsPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';
import { AdminSupportPage } from './pages/admin/AdminSupportPage';
import { AdminBookingDetailPage } from './pages/admin/AdminBookingDetailPage';

export function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* Public routes */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/safety" element={<SafetyPage />} />
          <Route path="/vehicle-delivery" element={<VehicleDeliveryPage />} />
          <Route path="/personal-driver" element={<PersonalDriverPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/become-a-driver" element={<BecomeDriverPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/faq" element={<FaqPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="*" element={<NotFoundPage />} />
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
            <Route path="reports/:reportId" element={<CustomerReportsPage />} />
            <Route path="profile" element={<CustomerProfilePage />} />
            <Route path="support" element={<CustomerSupportPage />} />
            <Route path="notifications" element={<CustomerNotificationsPage />} />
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
            <Route path="history" element={<DriverHistoryPage />} />
            <Route path="earnings" element={<DriverEarningsPage />} />
            <Route path="profile" element={<DriverProfilePage />} />
            <Route path="notifications" element={<DriverNotificationsPage />} />
            <Route path="reports" element={<DriverReportsPage />} />
          </Route>
        </Route>

        {/* Protected Admin dashboard */}
        <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
          <Route path="/admin" element={<DashboardLayout role="admin" />}>
            <Route index element={<AdminOverviewPage />} />
            <Route path="live-trips" element={<AdminLiveTripsPage />} />
            <Route path="dispatch" element={<AdminDispatchPage />} />
            <Route path="drivers" element={<AdminDriversPage />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route path="vehicles" element={<AdminVehiclesPage />} />
            <Route path="inspections" element={<AdminInspectionsPage />} />
            <Route path="ai-findings" element={<AdminAiFindingsPage />} />
            <Route path="reports" element={<AdminReportsPage />} />
            <Route path="disputes" element={<AdminDisputesPage />} />
            <Route path="analytics" element={<AdminAnalyticsPage />} />
            <Route path="settings" element={<AdminSettingsPage />} />
            <Route path="support" element={<AdminSupportPage />} />
            <Route path="bookings/:id" element={<AdminBookingDetailPage />} />
          </Route>
        </Route>
      </Routes>
    </AuthProvider>
  );
}
