import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { BranchProvider } from "@/contexts/BranchContext";
import BranchSelection from "./pages/BranchSelection";
import MeetingTypeSelection from "./pages/MeetingTypeSelection";
import SafetyAttendance from "./pages/attendance/SafetyAttendance";
import TrainingAttendance from "./pages/attendance/TrainingAttendance";
import ExecutiveAttendance from "./pages/attendance/ExecutiveAttendance";
import Help from "./pages/Help";
import AdminLogin from "./pages/admin/Login";
import AdminDashboard from "./pages/admin/Dashboard";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <BranchProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<BranchSelection />} />
            <Route path="/meeting-type" element={<MeetingTypeSelection />} />
            <Route path="/attendance/safety" element={<SafetyAttendance />} />
            <Route path="/attendance/training" element={<TrainingAttendance />} />
            <Route path="/attendance/executive" element={<ExecutiveAttendance />} />
            <Route path="/help" element={<Help />} />
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </BranchProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
