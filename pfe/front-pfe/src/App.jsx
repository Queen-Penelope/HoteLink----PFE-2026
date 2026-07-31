import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";

// Context & Guards
import { AuthProvider } from "./context/AuthContext";
import { TutorialProvider } from "./context/TutorialContext";
import RoleGuard from "./guards/RoleGuard";
import TutorialOverlay from "./components/TutorialOverlay";

// Auth Kit Pages
import LoginPage from "./auth-kit/LoginPage";
import SignupPage from "./auth-kit/SignupPage";
import ProfilePage from "./auth-kit/ProfilePage";
import ChangePassword from "./auth-kit/ChangePassword";
import ForgotPassword from "./auth-kit/ForgetPwd";
import ResetPassword from "./auth-kit/ResetPassword";
import Home from "./pages/Home";
import CheckEmail from "./auth-kit/CheckEmail";
import DashboardAdmin from "./pages/DashboardAdmin";
import HotelsPage from "./hotels/Hotels";
import AddHotel from "./hotels/AddHotel";
import UpdateHotel from "./hotels/UpdateHotel";
import HotelDetails from "./hotels/HotelDetails";
import ArchiveAdmin from "./pages/archive/ArchiveAdmin";
import AddRooms from "./hotels/rooms/AddRooms";
import Rooms from "./hotels/rooms/Rooms";
import RoomDetails from "./hotels/rooms/RoomDetails";
import UpdateRoom from "./hotels/rooms/UpdateRoom";
import SuppliersList from "./forunisseurs/SuppliersList";
import SupplierDetails from "./forunisseurs/espace/SupplierDetails";
import AgencesList from "./agences/AgencesList";
import AgencyDetails from "./agences/details/AgencyDetails";
import UsersList from "./pages/UsersList";
import HotelUserDetails from "./pages/user/HotelUserDetails";
import EditProfilePage from "./auth-kit/EditProfilePage";
import ReservationHistory from "./auth-kit/ReservationHistory";
import MakeReservation from "./pages/user/MakeReservation";
import PaymentSuccess from "./components/PaymentSuccess";
import SupportChatbot from "./pages/Supportchatbot";
import FloatingChatbot from "./components/Floatingchatbot";
import ReservationsTrend from "./pages/admin/Reservationstrend";
import Revenue from "./pages/admin/Revenue";
import DashboardAgence from "./pages/DashboardAgence";
import SupportAgency from "./pages/SupportAgency";
import HotelsAgency from "./hotels/agence/HotelsAgency";
import HotelsListAgence from './hotels/agence/HotelsListAgence';
import AddHotelAgency from "./hotels/agence/AddHotelAgency";
import ReservationAdmin from "./pages/ReservationAdmin";
import UpdateRoomAgence from "./hotels/agence/rooms/UpdateRoomAgence";
import RoomDetailsAgence from "./hotels/agence/rooms/RoomDetailsAgence";
import UpdateHotelAgence from "./hotels/agence/UpdateHotelAgence";
import RoomsAgence from "./hotels/agence/rooms/RoomsAgence";
import AddRoomsAgence from "./hotels/agence/rooms/AddRoomsAgence";
import ReservationAgence from "./pages/ReservationAgence";
import AgencyContract from "./pages/AgencyContract";
import ContractPage from "./auth-kit/ContractPage";
import ArchiveAgence from "./pages/archive/ArchiveAgence";
import ReportsAgence from "./pages/RapportAgence";
import ReportsAdmin from "./pages/RapportAdmin";
import SupplierHotelRooms from "./forunisseurs/espace/Supplierhotelrooms";
import SupplierUnavailable from "./forunisseurs/espace/Supplierunavailable";
import SupplierHotelDetails from "./forunisseurs/SupplierHotelDetails";

function App() {
  return (
    <AuthProvider>
      <Router>
        <TutorialProvider>
          <Toaster />
          <TutorialOverlay />
          <FloatingChatbot>
            <SupportChatbot />
          </FloatingChatbot>

          <Routes>
            {/* Public */}
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<SignupPage />} />
            <Route path="/forget-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/check-email" element={<CheckEmail />} />
            <Route path="/signup/contract" element={<ContractPage />} />
            <Route path="/hotels/supplier/:supplierId" element={<SupplierHotelDetails />} />
            <Route path="/supplier-unavailable/:supplierName" element={<SupplierUnavailable />} />

            {/* Protected Profile (Everyone logged in) */}
            <Route element={<RoleGuard allowedRoles={["ADMIN", "AGENCY", "USER"]} />}>
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/change-password" element={<ChangePassword />} />
              <Route path="/profile/edit" element={<EditProfilePage />} />
              <Route path="reservations-historique" element={<ReservationHistory />} />
              <Route path="/book/:roomId" element={<MakeReservation />} />
              <Route path="/success" element={<PaymentSuccess />} />
            </Route>

            {/* Admin Routes */}
            <Route element={<RoleGuard allowedRoles={["ADMIN"]} />}>
              <Route path="/admin/dashboard" element={<DashboardAdmin />} />
              <Route path="/admin/reservations-trend" element={<ReservationsTrend />} />
              <Route path="/admin/revenue" element={<Revenue />} />
              <Route path="/admin/reservations" element={<ReservationAdmin />} />
              <Route path="/admin/my-hotels" element={<HotelsPage />} />
              <Route path="/admin/archive" element={<ArchiveAdmin />} />
              <Route path="/admin/suppliers" element={<SuppliersList />} />
              <Route path="/admin/suppliers/:id" element={<SupplierDetails />} />
              <Route path="/admin/agencies" element={<AgencesList />} />
              <Route path="/admin/agencies/details/:id" element={<AgencyDetails />} />
              <Route path="/admin/add" element={<AddHotel />} />
              <Route path="/admin/users" element={<UsersList />} />
              <Route path="/admin/reports" element={<ReportsAdmin />} />
              <Route path="/admin/suppliers/:supplierId/hotels/:hotelId" element={<SupplierHotelRooms />} />
            </Route>

            {/* Agency Routes */}
            <Route element={<RoleGuard allowedRoles={["AGENCY"]} />}>
              <Route path="/agency/dashboard" element={<DashboardAgence />} />
              <Route path="/agency/hotels" element={<HotelsListAgence />} />
              <Route path="/agency/hotels/add" element={<AddHotelAgency />} />
              <Route path="/agency/hotels/:id" element={<HotelsAgency />} />
              <Route path="/agency/hotels/:id/update" element={<UpdateHotelAgence />} />
              <Route path="/agency/reservations" element={<ReservationAgence />} />
              <Route path="/agency/contract" element={<AgencyContract />} />
              <Route path="/agency/archive" element={<ArchiveAgence />} />
              <Route path="/agency/reports" element={<ReportsAgence />} />
              <Route path="/agency/hotels/:id/rooms" element={<RoomsAgence />} />
              <Route path="/agency/hotels/:id/add-rooms" element={<AddRoomsAgence />} />
              <Route path="/agency/hotels/:id/rooms/:roomId" element={<RoomDetailsAgence />} />
              <Route path="/agency/hotels/:hotelId/rooms/edit/:roomId" element={<UpdateRoomAgence />} />
              <Route path="/agency/support" element={<SupportAgency />} />
            </Route>

            {/* Shared/Legacy Routes */}
            <Route path="/hotels/:id" element={<HotelDetails />} />
            <Route path="/hotels/:id/reserver" element={<SupplierUnavailable />} />
            <Route path="/hotels/:id/add-rooms" element={<AddRooms />} />
            <Route path="/hotels/:id/rooms/" element={<Rooms />} />
            <Route path="/hotels/:id/rooms/:roomId" element={<RoomDetails />} />
            <Route path="/hotels/:hotelId/rooms/edit/:roomId" element={<UpdateRoom />} />
            <Route path="/update-hotel/:id" element={<UpdateHotel />} />
            <Route path="/hotels/users/:id" element={<HotelUserDetails />} />
          </Routes>
        </TutorialProvider>
      </Router>
    </AuthProvider>
  );
}

export default App;