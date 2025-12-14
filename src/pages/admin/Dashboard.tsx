import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNavigate } from "react-router-dom";
import { LogOut, Calendar, Users, Clock, FileDown, Plus, Building2, LayoutGrid, BarChart3, Settings } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useMeetingAutoEnd } from "@/hooks/useMeetingAutoEnd";
import MeetingsList from "@/components/admin/MeetingsList";
import AttendanceList from "@/components/admin/AttendanceList";
import LatenessReport from "@/components/admin/LatenessReport";
import CreateMeetingDialog from "@/components/admin/CreateMeetingDialog";
import ExportDialog from "@/components/admin/ExportDialog";
import LiveClock from "@/components/admin/LiveClock";
import AnalyticsDashboard from "@/components/admin/AnalyticsDashboard";
import ManageDepartments from "@/components/admin/ManageDepartments";
import ManagePositions from "@/components/admin/ManagePositions";
import ManageEmployees from "@/components/admin/ManageEmployees";

interface Branch {
  id: string;
  name: string;
  code: string;
  color_primary: string;
  color_secondary: string;
}

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateMeetingOpen, setIsCreateMeetingOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [selectedBranch, setSelectedBranch] = useState<string | null>(null);
  
  // Auto-end meetings based on time
  useMeetingAutoEnd();

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        navigate('/admin/login');
        return;
      }

      // Check admin role
      const { data: roleData } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', session.user.id)
        .eq('role', 'admin')
        .maybeSingle();

      if (!roleData) {
        toast({
          title: "Access Denied",
          description: "You do not have admin privileges.",
          variant: "destructive",
        });
        await supabase.auth.signOut();
        navigate('/admin/login');
        return;
      }

      // Fetch branches
      const { data: branchData } = await supabase
        .from('branches')
        .select('*')
        .order('name');
      
      if (branchData) setBranches(branchData);

      setIsLoading(false);
    };

    checkAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || !session) {
        navigate('/admin/login');
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate, toast]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  const selectedBranchData = branches.find(b => b.id === selectedBranch);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background">
      {/* Header */}
      <header className="sticky top-0 z-50 p-4 border-b border-border bg-background/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-xl md:text-2xl font-bold text-primary">Admin Dashboard</h1>
            <p className="text-sm text-muted-foreground">Pamicor Ghana LTD - Multi-Site Attendance System</p>
          </div>
          <div className="flex items-center gap-2 md:gap-4">
            <LiveClock />
            <Button variant="outline" size="sm" onClick={() => setIsExportOpen(true)}>
              <FileDown className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">Export</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">Logout</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="p-4 md:p-6 max-w-7xl mx-auto">
        {/* Branch Selection */}
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-4">
            <Building2 className="h-5 w-5 text-muted-foreground" />
            <h2 className="text-lg font-semibold text-foreground">Select Site</h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-2 sm:gap-3">
            <button
              onClick={() => setSelectedBranch(null)}
              className={`relative overflow-hidden rounded-xl p-3 sm:p-4 md:p-5 transition-all duration-200 border-2 ${
                selectedBranch === null 
                  ? 'border-primary bg-primary text-primary-foreground shadow-lg scale-[1.02]' 
                  : 'border-border bg-card hover:border-primary/50 hover:shadow-md text-foreground'
              }`}
            >
              <LayoutGrid className="h-5 w-5 sm:h-6 sm:w-6 mb-1 sm:mb-2" />
              <h3 className="font-bold text-sm sm:text-base lg:text-lg">All Sites</h3>
              <p className="text-[10px] sm:text-xs opacity-80">View all</p>
            </button>
            
            {branches.map((branch) => (
              <button
                key={branch.id}
                onClick={() => setSelectedBranch(branch.id)}
                className={`relative overflow-hidden rounded-xl p-3 sm:p-4 md:p-5 transition-all duration-200 text-white ${
                  selectedBranch === branch.id 
                    ? 'shadow-lg scale-[1.02] ring-2 ring-white/50' 
                    : 'hover:shadow-md hover:scale-[1.01]'
                }`}
                style={{
                  background: `linear-gradient(135deg, ${branch.color_primary}, ${branch.color_secondary})`,
                }}
              >
                <Building2 className="h-5 w-5 sm:h-6 sm:w-6 mb-1 sm:mb-2" />
                <h3 className="font-bold text-sm sm:text-base lg:text-lg truncate">{branch.name}</h3>
                <p className="text-[10px] sm:text-xs opacity-80">View site</p>
              </button>
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mb-6 flex flex-wrap gap-3">
          <Button 
            onClick={() => setIsCreateMeetingOpen(true)} 
            className="flex-1 md:flex-none"
            style={selectedBranchData ? {
              background: `linear-gradient(135deg, ${selectedBranchData.color_primary}, ${selectedBranchData.color_secondary})`,
            } : undefined}
          >
            <Plus className="h-4 w-4 mr-2" />
            Schedule New Meeting
          </Button>
          
          {selectedBranchData && (
            <div 
              className="px-4 py-2 rounded-lg text-white font-medium flex items-center gap-2"
              style={{ background: selectedBranchData.color_primary }}
            >
              <Building2 className="h-4 w-4" />
              Viewing: {selectedBranchData.name}
            </div>
          )}
        </div>

        {/* Main Tabs */}
        <Tabs defaultValue="analytics" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5 lg:w-auto lg:inline-grid">
            <TabsTrigger value="analytics" className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              <span className="hidden sm:inline">Analytics</span>
            </TabsTrigger>
            <TabsTrigger value="meetings" className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              <span className="hidden sm:inline">Meetings</span>
            </TabsTrigger>
            <TabsTrigger value="attendance" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              <span className="hidden sm:inline">Attendance</span>
            </TabsTrigger>
            <TabsTrigger value="lateness" className="flex items-center gap-2">
              <Clock className="h-4 w-4" />
              <span className="hidden sm:inline">Lateness</span>
            </TabsTrigger>
            <TabsTrigger value="manage" className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              <span className="hidden sm:inline">Manage</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="analytics">
            <AnalyticsDashboard selectedBranch={selectedBranch} />
          </TabsContent>

          <TabsContent value="meetings">
            <MeetingsList selectedBranch={selectedBranch} />
          </TabsContent>

          <TabsContent value="attendance">
            <AttendanceList selectedBranch={selectedBranch || undefined} />
          </TabsContent>

          <TabsContent value="lateness">
            <LatenessReport selectedBranch={selectedBranch || undefined} />
          </TabsContent>

          <TabsContent value="manage">
            <div className="space-y-6">
              <ManageEmployees />
              <div className="grid gap-6 md:grid-cols-2">
                <ManageDepartments />
                <ManagePositions />
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </main>

      {/* Dialogs */}
      <CreateMeetingDialog 
        open={isCreateMeetingOpen} 
        onOpenChange={setIsCreateMeetingOpen}
        selectedBranch={selectedBranch}
      />
      <ExportDialog 
        open={isExportOpen} 
        onOpenChange={setIsExportOpen} 
      />
    </div>
  );
};

export default AdminDashboard;