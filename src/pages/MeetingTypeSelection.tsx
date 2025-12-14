import { useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Shield, GraduationCap, Briefcase, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBranch } from "@/contexts/BranchContext";
import { useEffect } from "react";

const MeetingTypeSelection = () => {
  const { selectedBranch, clearBranch } = useBranch();
  const navigate = useNavigate();

  useEffect(() => {
    if (!selectedBranch) {
      navigate('/');
    }
  }, [selectedBranch, navigate]);

  if (!selectedBranch) return null;

  const meetingTypes = [
    {
      id: 'safety',
      name: 'Safety Meeting',
      description: 'Daily safety briefings and toolbox talks',
      icon: Shield,
      path: '/attendance/safety',
    },
    {
      id: 'training',
      name: 'Training Session',
      description: 'Educational and skill development programs',
      icon: GraduationCap,
      path: '/attendance/training',
    },
    {
      id: 'executive',
      name: 'Executive Meeting',
      description: 'Management and leadership gatherings',
      icon: Briefcase,
      path: '/attendance/executive',
    },
  ];

  return (
    <div 
      className="min-h-screen flex flex-col"
      style={{
        background: `linear-gradient(135deg, ${selectedBranch.color_primary}20, ${selectedBranch.color_secondary}15, white)`,
      }}
    >
      {/* Header */}
      <header className="p-6">
        <div className="flex items-center justify-between max-w-4xl mx-auto">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              clearBranch();
              navigate('/');
            }}
            className="text-slate-700 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Change Branch
          </Button>
          <div 
            className="px-4 py-2 rounded-full text-white font-semibold text-sm"
            style={{ background: `linear-gradient(135deg, ${selectedBranch.color_primary}, ${selectedBranch.color_secondary})` }}
          >
            {selectedBranch.name}
          </div>
        </div>
        <div className="text-center mt-6">
          <h1 className="text-3xl md:text-4xl font-bold text-slate-900 tracking-tight">
            PAMICOR GHANA LTD
          </h1>
          <p className="text-slate-600 mt-2 text-lg">{selectedBranch.name} - Attendance System</p>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 pb-20">
        <div className="w-full max-w-2xl">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-semibold text-slate-900 mb-2">Select Meeting Type</h2>
            <p className="text-slate-600">What type of meeting are you attending?</p>
          </div>

          <div className="space-y-4">
            {meetingTypes.map((type) => {
              const Icon = type.icon;
              return (
                <button
                  key={type.id}
                  onClick={() => navigate(type.path)}
                  className="w-full group relative overflow-hidden rounded-2xl p-6 transition-all duration-300 hover:scale-[1.02] text-left bg-white/60 backdrop-blur-sm"
                  style={{
                    borderColor: selectedBranch.color_primary,
                    borderWidth: '1px',
                  }}
                >
                  <div className="flex items-center gap-4">
                    <div 
                      className="h-14 w-14 rounded-xl flex items-center justify-center"
                      style={{ background: `linear-gradient(135deg, ${selectedBranch.color_primary}, ${selectedBranch.color_secondary})` }}
                    >
                      <Icon className="h-7 w-7 text-white" />
                    </div>
                    <div className="flex-1">
                      <h3 
                        className="text-xl font-bold mb-1"
                        style={{ color: selectedBranch.color_primary }}
                      >
                        {type.name}
                      </h3>
                      <p className="text-slate-600 text-sm">{type.description}</p>
                    </div>
                    <div 
                      className="h-10 w-10 rounded-full flex items-center justify-center opacity-50 group-hover:opacity-100 transition-opacity"
                      style={{ background: selectedBranch.color_primary }}
                    >
                      <ArrowLeft className="h-5 w-5 text-white rotate-180" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </main>

      {/* Admin Login - Subtle at bottom */}
      <footer className="p-6 flex justify-center">
        <Link to="/admin/login">
          <Button
            variant="ghost"
            size="sm"
            className="text-slate-500 hover:text-slate-700 text-xs font-normal"
          >
            <Lock className="h-3 w-3 mr-1" />
            Admin Login
          </Button>
        </Link>
      </footer>
    </div>
  );
};

export default MeetingTypeSelection;
