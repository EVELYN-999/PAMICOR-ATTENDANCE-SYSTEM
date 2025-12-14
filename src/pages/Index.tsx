import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { UserPlus, HelpCircle, Lock, Building2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

interface BranchMeetingCount {
  id: string;
  name: string;
  code: string;
  color_primary: string;
  active_count: number;
}

const Index = () => {
  const [branchCounts, setBranchCounts] = useState<BranchMeetingCount[]>([]);
  const [totalActive, setTotalActive] = useState(0);

  useEffect(() => {
    const fetchActiveMeetings = async () => {
      // Fetch branches with their active meeting counts
      const { data: branches } = await supabase
        .from('branches')
        .select('id, name, code, color_primary');
      
      const { data: activeMeetings } = await supabase
        .from('meetings')
        .select('branch_id')
        .eq('is_active', true);

      if (branches && activeMeetings) {
        const counts = branches.map(branch => ({
          ...branch,
          active_count: activeMeetings.filter(m => m.branch_id === branch.id).length,
        }));
        setBranchCounts(counts);
        setTotalActive(activeMeetings.length);
      }
    };

    fetchActiveMeetings();

    // Subscribe to real-time updates
    const channel = supabase
      .channel('meetings-index')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'meetings' },
        () => fetchActiveMeetings()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const branchesWithMeetings = branchCounts.filter(b => b.active_count > 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex flex-col">
      {/* Header */}
      <header className="p-6 text-center">
        <h1 className="text-3xl md:text-4xl font-bold text-white tracking-tight">
          PAMICOR GHANA LTD
        </h1>
        <p className="text-slate-400 mt-2 text-lg">Digital Attendance System</p>
      </header>

      {/* Active Meetings Banner */}
      {totalActive > 0 && (
        <div className="px-4 mb-4">
          <div className="max-w-md mx-auto bg-emerald-500/20 border border-emerald-500/40 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <Users className="h-5 w-5 text-emerald-400" />
              <span className="text-emerald-400 font-semibold">
                {totalActive} Active Meeting{totalActive > 1 ? 's' : ''} Now
              </span>
            </div>
            <div className="space-y-2">
              {branchesWithMeetings.map((branch) => (
                <div 
                  key={branch.id}
                  className="flex items-center justify-between text-sm"
                >
                  <div className="flex items-center gap-2">
                    <div 
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: branch.color_primary }}
                    />
                    <span className="text-white">{branch.name}</span>
                  </div>
                  <span 
                    className="px-2 py-0.5 rounded-full text-xs font-medium text-white"
                    style={{ backgroundColor: branch.color_primary }}
                  >
                    {branch.active_count} meeting{branch.active_count > 1 ? 's' : ''}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 pb-20">
        <div className="w-full max-w-md space-y-6">
          {/* Add Attendance - Primary CTA */}
          <Link to="/attendance" className="block">
            <Button
              size="lg"
              className="w-full h-32 text-xl font-bold bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white shadow-2xl shadow-emerald-500/30 rounded-2xl transition-all duration-300 hover:scale-[1.02] hover:shadow-emerald-500/40 border-0"
            >
              <div className="flex flex-col items-center gap-3">
                <UserPlus className="h-10 w-10" />
                <span>ADD ATTENDANCE</span>
              </div>
            </Button>
          </Link>

          {/* Help Desk - Secondary */}
          <Link to="/help" className="block">
            <Button
              variant="outline"
              size="lg"
              className="w-full h-20 text-lg font-semibold bg-slate-800/50 border-slate-600 text-slate-200 hover:bg-slate-700/50 hover:text-white rounded-xl transition-all duration-300"
            >
              <div className="flex items-center gap-3">
                <HelpCircle className="h-6 w-6" />
                <span>HELP DESK</span>
              </div>
            </Button>
          </Link>
        </div>
      </main>

      {/* Admin Login - Subtle at bottom */}
      <footer className="p-6 flex justify-center">
        <Link to="/admin/login">
          <Button
            variant="ghost"
            size="sm"
            className="text-slate-500 hover:text-slate-400 text-xs font-normal"
          >
            <Lock className="h-3 w-3 mr-1" />
            Admin Login
          </Button>
        </Link>
      </footer>
    </div>
  );
};

export default Index;
