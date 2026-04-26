import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { LanguageProvider } from "@/i18n";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { NotificationProvider } from "@/contexts/NotificationContext";
import { AdminAuthProvider } from "@/contexts/AdminAuthContext";
import { MainLayout } from "@/components/layout";
import FloatingChatbot from "@/components/chat/FloatingChatbot";

// Admin Components
import AdminLayout from "@/components/admin/AdminLayout";
import AdminLogin from "./pages/admin/AdminLogin";
import AdminSignup from "./pages/admin/AdminSignup";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminCrops from "./pages/admin/AdminCrops";
import AdminMarketPrices from "./pages/admin/AdminMarketPrices";
import AdminChatbot from "./pages/admin/AdminChatbot";
import AdminDiseases from "./pages/admin/AdminDiseases";
import AdminOrders from "./pages/admin/AdminOrders";
import AdminFeedback from "./pages/admin/AdminFeedback";
import AdminNotifications from "./pages/admin/AdminNotifications";
import AdminSettings from "./pages/admin/AdminSettings";

// Public Pages
import LandingPage from "./pages/public/LandingPage";
import AboutPage from "./pages/public/AboutPage";
import PublicServicesPage from "./pages/public/PublicServicesPage";
import ContactPage from "./pages/public/ContactPage";

// Auth Pages
import Login from "./pages/auth/Login";
import Signup from "./pages/auth/Signup";
import PhoneLogin from "./pages/auth/PhoneLogin";
import ForgotPassword from "./pages/auth/ForgotPassword";

// Protected Pages
import Dashboard from "./pages/Dashboard";
import Feed from "./pages/Feed";
import Marketplace from "./pages/Marketplace";
import CreatePost from "./pages/marketplace/CreatePost";
import Chat from "./pages/Chat";
import Services from "./pages/Services";
import LaborModule from "./pages/labor/LaborModule";
import LaborProfile from "./pages/labor/LaborProfile";
import DoctorConsultation from "./pages/services/DoctorConsultation";
import FertilizerShops from "./pages/services/FertilizerShops";
import ShopOwner from "./pages/services/ShopOwner";
import Transport from "./pages/services/Transport";
import TransportBooking from "./pages/services/TransportBooking";
import DiseaseDetection from "./pages/services/DiseaseDetection";
import PricePrediction from "./pages/services/PricePrediction";
import Weather from "./pages/Weather";
import AiAdvisor from "./pages/AiAdvisor";
import Profile from "./pages/Profile";
import UserProfile from "./pages/UserProfile";
import MarketAnalytics from "./pages/MarketAnalytics";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const AuthRedirect: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : <>{children}</>;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <LanguageProvider>
      <AuthProvider>
        <NotificationProvider>
          <AdminAuthProvider>
            <TooltipProvider>
              <Toaster />
              <Sonner />
              <BrowserRouter>
                <Routes>
                  {/* Public Routes */}
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/public-services" element={<PublicServicesPage />} />
                  <Route path="/contact" element={<ContactPage />} />

                  {/* Auth Routes */}
                  <Route path="/login" element={<AuthRedirect><Login /></AuthRedirect>} />
                  <Route path="/signup" element={<AuthRedirect><Signup /></AuthRedirect>} />
                  <Route path="/phone-login" element={<AuthRedirect><PhoneLogin /></AuthRedirect>} />
                  <Route path="/forgot-password" element={<AuthRedirect><ForgotPassword /></AuthRedirect>} />

                  {/* Protected Routes */}
                  <Route element={<MainLayout />}>
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route path="/feed" element={<Feed />} />
                    <Route path="/marketplace" element={<Marketplace />} />
                    <Route path="/marketplace/create" element={<CreatePost />} />
                    <Route path="/market-analytics" element={<MarketAnalytics />} />
                    <Route path="/chat" element={<Chat />} />
                    <Route path="/services" element={<Services />} />
                    <Route path="/services/labor" element={<LaborModule />} />
                    <Route path="/labor/profile" element={<LaborProfile />} />
                    <Route path="/services/doctor" element={<DoctorConsultation />} />
                    <Route path="/services/shops" element={<FertilizerShops />} />
                    <Route path="/services/shop-owner" element={<ShopOwner />} />
                    <Route path="/services/transport" element={<Transport />} />
                    <Route path="/services/transport-booking" element={<TransportBooking />} />
                    <Route path="/services/disease" element={<DiseaseDetection />} />
                    <Route path="/services/price" element={<PricePrediction />} />
                    <Route path="/weather" element={<Weather />} />
                    <Route path="/ai-advisor" element={<AiAdvisor />} />
                    <Route path="/profile" element={<Profile />} />
                    <Route path="/profile/:userId" element={<UserProfile />} />
                  </Route>

                  {/* Admin Routes */}
                  <Route path="/admin/login" element={<AdminLogin />} />
                  <Route path="/admin/signup" element={<AdminSignup />} />
                  <Route element={<AdminLayout />}>
                    <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
                    <Route path="/admin/dashboard" element={<AdminDashboard />} />
                    <Route path="/admin/users" element={<AdminUsers />} />
                    <Route path="/admin/crops" element={<AdminCrops />} />
                    <Route path="/admin/market-prices" element={<AdminMarketPrices />} />
                    <Route path="/admin/chatbot" element={<AdminChatbot />} />
                    <Route path="/admin/diseases" element={<AdminDiseases />} />
                    <Route path="/admin/orders" element={<AdminOrders />} />
                    <Route path="/admin/feedback" element={<AdminFeedback />} />
                    <Route path="/admin/notifications" element={<AdminNotifications />} />
                    <Route path="/admin/settings" element={<AdminSettings />} />
                  </Route>

                  {/* Fallback */}
                  <Route path="*" element={<NotFound />} />
                </Routes>

                {/* Floating AI Chatbot - Available on all pages */}
                <FloatingChatbot />
              </BrowserRouter>
            </TooltipProvider>
          </AdminAuthProvider>
        </NotificationProvider>
      </AuthProvider>
    </LanguageProvider>
  </QueryClientProvider>
);

export default App;
