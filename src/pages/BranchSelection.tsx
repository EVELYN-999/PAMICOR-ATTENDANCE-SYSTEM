import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Lock, Building2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useBranch, Branch } from "@/contexts/BranchContext";

interface BranchWithCount extends Branch {
  active_count: number;
}

const BranchSelection = () => {
  const [branches, setBranches] = useState<BranchWithCount[]>([]);
  const [loading, setLoading] = useState(true);
  const { setSelectedBranch } = useBranch();
  const navigate = useNavigate();

  const fetchBranchesWithCounts = async () => {
    const [branchRes, meetingRes] = await Promise.all([
      supabase.from('branches').select('*').order('name'),
      supabase.from('meetings').select('branch_id').eq('is_active', true),
    ]);
    
    if (branchRes.data) {
      const branchesWithCounts = branchRes.data.map(branch => ({
        ...branch,
        active_count: meetingRes.data?.filter(m => m.branch_id === branch.id).length || 0,
      }));
      setBranches(branchesWithCounts);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchBranchesWithCounts();

    // Subscribe to real-time updates
    const channel = supabase
      .channel('meetings-branch-selection')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'meetings' },
        () => fetchBranchesWithCounts()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const handleBranchSelect = (branch: BranchWithCount) => {
    setSelectedBranch(branch);
    navigate('/meeting-type');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="animate-pulse text-white text-xl">Loading branches...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex flex-col">
      {/* Header */}
      <header className="p-6 text-center">
        <h1 className="text-3xl md:text-4xl font-bold text-white tracking-tight">
          PAMICOR GHANA LTD
        </h1>
        <p className="text-slate-400 mt-2 text-lg">Digital Attendance System</p>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center px-4 pb-20">
        <div className="w-full max-w-4xl">
          <div className="text-center mb-8">
            <Building2 className="h-12 w-12 text-slate-400 mx-auto mb-3" />
            <h2 className="text-2xl font-semibold text-white mb-2">Select Your Branch</h2>
            <p className="text-slate-400">Choose the site where you're working today</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {branches.map((branch) => (
              <button
                key={branch.id}
                onClick={() => handleBranchSelect(branch)}
                className="group relative overflow-hidden rounded-3xl p-8 md:p-10 min-h-[180px] transition-all duration-300 hover:scale-[1.03] hover:shadow-2xl active:scale-[0.98]"
                style={{
                  background: `linear-gradient(135deg, ${branch.color_primary}, ${branch.color_secondary})`,
                }}
              >
                <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors" />
                
                {/* Active Meeting Badge */}
                {branch.active_count > 0 && (
                  <div className="absolute top-4 right-4 flex items-center gap-1.5 bg-slate-900/60 backdrop-blur-sm px-3 py-1.5 rounded-full">
                    <Users className="h-4 w-4 text-white" />
                    <span className="text-white text-sm font-semibold">
                      {branch.active_count} Active
                    </span>
                  </div>
                )}
                
                <div className="relative z-10 flex flex-col h-full justify-between">
                  <Building2 className="h-12 w-12 text-white/90 mb-4" />
                  <div>
                    <h3 className="text-3xl md:text-4xl font-bold text-white mb-2 drop-shadow-lg">{branch.name}</h3>
                    <p className="text-white/80 text-base font-medium">Tap to select this branch</p>
                  </div>
                </div>
                <div 
                  className="absolute -bottom-10 -right-10 h-32 w-32 rounded-full opacity-20"
                  style={{ background: branch.color_secondary }}
                />
              </button>
            ))}
          </div>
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

export default BranchSelection;
