import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Building2, ChevronDown, ChevronUp } from "lucide-react";
import { format } from "date-fns";

interface Branch {
  id: string;
  name: string;
  code: string;
  color_primary: string;
}

interface Position {
  id: string;
  name: string;
}

interface BranchMeetingData {
  conductorName: string;
  conductorPosition: string;
  sessionType: SessionType;
  category: CategoryType;
  scheduledDate: string;
  scheduledTime: string;
}

interface CreateMeetingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedBranch?: string | null;
}

type SessionType = 'morning' | 'afternoon' | 'evening' | 'executive';
type CategoryType = 'safety' | 'training' | 'executive';

const CreateMeetingDialog = ({ open, onOpenChange, selectedBranch }: CreateMeetingDialogProps) => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [expandedBranches, setExpandedBranches] = useState<Set<string>>(new Set());
  
  const [title, setTitle] = useState("");
  const [sessionType, setSessionType] = useState<SessionType>("morning");
  const [category, setCategory] = useState<CategoryType>("safety");
  const [scheduledDate, setScheduledDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [scheduledTime, setScheduledTime] = useState("09:00");
  const [conductorName, setConductorName] = useState("");
  const [conductorPosition, setConductorPosition] = useState("");
  const [branchId, setBranchId] = useState<string>(selectedBranch || "");
  const [applyToAll, setApplyToAll] = useState(false);
  
  // Per-branch meeting data (includes all customizable fields)
  const [branchMeetingData, setBranchMeetingData] = useState<Record<string, BranchMeetingData>>({});

  useEffect(() => {
    const fetchData = async () => {
      const [branchRes, posRes] = await Promise.all([
        supabase.from('branches').select('id, name, code, color_primary').order('name'),
        supabase.from('positions').select('id, name').order('name'),
      ]);
      
      if (branchRes.data) {
        setBranches(branchRes.data);
        // Initialize branch meeting data with defaults
        const initialData: Record<string, BranchMeetingData> = {};
        branchRes.data.forEach(branch => {
          initialData[branch.id] = { 
            conductorName: "", 
            conductorPosition: "", 
            sessionType: "morning",
            category: "safety",
            scheduledDate: format(new Date(), 'yyyy-MM-dd'),
            scheduledTime: "09:00",
          };
        });
        setBranchMeetingData(initialData);
      }
      
      if (posRes.data) {
        setPositions(posRes.data);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    if (selectedBranch) {
      setBranchId(selectedBranch);
    }
  }, [selectedBranch]);

  const toggleBranchExpansion = (branchId: string) => {
    setExpandedBranches(prev => {
      const newSet = new Set(prev);
      if (newSet.has(branchId)) {
        newSet.delete(branchId);
      } else {
        newSet.add(branchId);
      }
      return newSet;
    });
  };

  const updateBranchData = (branchId: string, field: keyof BranchMeetingData, value: string) => {
    setBranchMeetingData(prev => ({
      ...prev,
      [branchId]: { ...prev[branchId], [field]: value },
    }));
  };

  // Apply same value to all branches for a specific field
  const applyToAllBranches = (field: keyof BranchMeetingData, value: string) => {
    setBranchMeetingData(prev => {
      const updated: Record<string, BranchMeetingData> = {};
      Object.keys(prev).forEach(id => {
        updated[id] = { ...prev[id], [field]: value };
      });
      return updated;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      if (applyToAll) {
        // Validate ALL branches have conductor names
        const missingConductors = branches.filter(branch => !branchMeetingData[branch.id]?.conductorName?.trim());
        if (missingConductors.length > 0) {
          toast({
            title: "Missing Conductor Names",
            description: `Please enter conductor names for: ${missingConductors.map(b => b.name).join(', ')}`,
            variant: "destructive",
          });
          setIsLoading(false);
          return;
        }

        // Create meeting for all branches with individual data
        const inserts = branches.map(branch => {
          const data = branchMeetingData[branch.id];
          return {
            title,
            session_type: data.sessionType,
            category: data.category,
            scheduled_date: data.scheduledDate,
            scheduled_time: data.scheduledTime,
            conductor_name: data.conductorName.trim(),
            conductor_position: data.conductorPosition?.trim() || null,
            is_active: false,
            duration_minutes: 70,
            grace_period_minutes: 40,
            branch_id: branch.id,
          };
        });
        
        const { error } = await supabase.from('meetings').insert(inserts);
        if (error) throw error;

        toast({
          title: "Meetings Scheduled",
          description: `Meeting created for all ${branches.length} branches.`,
        });
      } else {
        // Create meeting for selected branch
        const { error } = await supabase.from('meetings').insert({
          title,
          session_type: sessionType,
          category,
          scheduled_date: scheduledDate,
          scheduled_time: scheduledTime,
          conductor_name: conductorName,
          conductor_position: conductorPosition || null,
          is_active: false,
          duration_minutes: 70,
          grace_period_minutes: 40,
          branch_id: branchId || null,
        });
        if (error) throw error;

        toast({
          title: "Meeting Scheduled",
          description: "The meeting will automatically start at the scheduled time.",
        });
      }

      // Reset form
      setTitle("");
      setSessionType("morning");
      setCategory("safety");
      setScheduledDate(format(new Date(), 'yyyy-MM-dd'));
      setScheduledTime("09:00");
      setConductorName("");
      setConductorPosition("");
      setApplyToAll(false);
      setExpandedBranches(new Set());
      // Reset branch meeting data
      const resetData: Record<string, BranchMeetingData> = {};
      branches.forEach(branch => {
        resetData[branch.id] = { 
          conductorName: "", 
          conductorPosition: "", 
          sessionType: "morning",
          category: "safety",
          scheduledDate: format(new Date(), 'yyyy-MM-dd'),
          scheduledTime: "09:00",
        };
      });
      setBranchMeetingData(resetData);
      
      onOpenChange(false);
    } catch (error: any) {
      console.error('Error creating meeting:', error);
      toast({
        title: "Error",
        description: "Failed to create meeting. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const selectedBranchData = branches.find(b => b.id === branchId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-foreground">
            <Building2 className="h-5 w-5" />
            Schedule New Meeting
          </DialogTitle>
          <DialogDescription>
            Create a meeting for one or all branches with customizable settings per branch.
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Branch Selection */}
          <div className="space-y-3 p-4 bg-muted/50 rounded-lg border">
            <Label className="text-base font-semibold text-foreground">Branch Assignment</Label>
            
            <div className="flex items-center gap-3">
              <Checkbox 
                id="applyToAll" 
                checked={applyToAll} 
                onCheckedChange={(checked) => setApplyToAll(checked as boolean)} 
              />
              <Label htmlFor="applyToAll" className="font-medium text-foreground cursor-pointer">
                Apply to all branches (with individual settings)
              </Label>
            </div>
            
            {!applyToAll && (
              <Select value={branchId} onValueChange={setBranchId}>
                <SelectTrigger className="bg-background text-foreground">
                  <SelectValue placeholder="Select a branch" />
                </SelectTrigger>
                <SelectContent>
                  {branches.map((branch) => (
                    <SelectItem key={branch.id} value={branch.id}>
                      <div className="flex items-center gap-2">
                        <div 
                          className="w-3 h-3 rounded-full" 
                          style={{ background: branch.color_primary }} 
                        />
                        {branch.name}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            {selectedBranchData && !applyToAll && (
              <div 
                className="p-2 rounded text-sm text-white font-medium"
                style={{ background: selectedBranchData.color_primary }}
              >
                Creating for: {selectedBranchData.name}
              </div>
            )}

            {applyToAll && (
              <div className="p-2 rounded bg-primary text-primary-foreground text-sm font-medium">
                Creating for all {branches.length} branches with individual settings
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="title" className="text-foreground font-medium">Meeting Title *</Label>
            <Input
              id="title"
              placeholder="e.g., Weekly Safety Briefing"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="bg-background text-foreground placeholder:text-muted-foreground"
            />
          </div>

          {/* Single branch settings */}
          {!applyToAll && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-foreground font-medium">Category *</Label>
                  <Select value={category} onValueChange={(v) => setCategory(v as CategoryType)}>
                    <SelectTrigger className="bg-background text-foreground">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="safety">Safety Meeting</SelectItem>
                      <SelectItem value="training">Training</SelectItem>
                      <SelectItem value="executive">Executive Meeting</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label className="text-foreground font-medium">Session *</Label>
                  <Select value={sessionType} onValueChange={(v) => setSessionType(v as SessionType)}>
                    <SelectTrigger className="bg-background text-foreground">
                      <SelectValue placeholder="Select session type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="morning">Morning</SelectItem>
                      <SelectItem value="afternoon">Afternoon</SelectItem>
                      <SelectItem value="evening">Evening</SelectItem>
                      <SelectItem value="executive">Executive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="date" className="text-foreground font-medium">Date *</Label>
                  <Input
                    id="date"
                    type="date"
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                    required
                    className="bg-background text-foreground"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="time" className="text-foreground font-medium">Time *</Label>
                  <Input
                    id="time"
                    type="time"
                    value={scheduledTime}
                    onChange={(e) => setScheduledTime(e.target.value)}
                    required
                    className="bg-background text-foreground"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="conductor" className="text-foreground font-medium">Conductor Name *</Label>
                <Input
                  id="conductor"
                  placeholder="e.g., John Mensah"
                  value={conductorName}
                  onChange={(e) => setConductorName(e.target.value)}
                  required
                  className="bg-background text-foreground placeholder:text-muted-foreground"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="conductorPosition" className="text-foreground font-medium">Conductor Position</Label>
                <Select value={conductorPosition} onValueChange={setConductorPosition}>
                  <SelectTrigger className="bg-background text-foreground">
                    <SelectValue placeholder="Select position" />
                  </SelectTrigger>
                  <SelectContent>
                    {positions.map((pos) => (
                      <SelectItem key={pos.id} value={pos.name}>{pos.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </>
          )}

          {/* Multi-branch settings */}
          {applyToAll && (
            <div className="space-y-4">
              <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg">
                <p className="text-sm text-amber-700 dark:text-amber-400 font-medium">
                  ⚠️ Each branch requires its own conductor and can have different sessions, categories, dates, and times
                </p>
              </div>

              {/* Quick apply buttons */}
              <div className="p-3 bg-muted/50 rounded-lg border space-y-3">
                <Label className="text-sm font-medium text-foreground">Quick Apply to All Branches:</Label>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Same Session</Label>
                    <Select onValueChange={(v) => applyToAllBranches('sessionType', v)}>
                      <SelectTrigger className="bg-background text-foreground h-8 text-sm">
                        <SelectValue placeholder="Apply session..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="morning">Morning</SelectItem>
                        <SelectItem value="afternoon">Afternoon</SelectItem>
                        <SelectItem value="evening">Evening</SelectItem>
                        <SelectItem value="executive">Executive</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Same Category</Label>
                    <Select onValueChange={(v) => applyToAllBranches('category', v)}>
                      <SelectTrigger className="bg-background text-foreground h-8 text-sm">
                        <SelectValue placeholder="Apply category..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="safety">Safety Meeting</SelectItem>
                        <SelectItem value="training">Training</SelectItem>
                        <SelectItem value="executive">Executive Meeting</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Same Date</Label>
                    <Input
                      type="date"
                      onChange={(e) => applyToAllBranches('scheduledDate', e.target.value)}
                      className="bg-background text-foreground h-8 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Same Time</Label>
                    <Input
                      type="time"
                      onChange={(e) => applyToAllBranches('scheduledTime', e.target.value)}
                      className="bg-background text-foreground h-8 text-sm"
                    />
                  </div>
                </div>
              </div>

              <Label className="text-foreground font-medium">Individual Branch Settings *</Label>
              <div className="space-y-2">
                {branches.map((branch) => (
                  <div 
                    key={branch.id} 
                    className="border rounded-lg overflow-hidden"
                    style={{ borderColor: `${branch.color_primary}40` }}
                  >
                    <button
                      type="button"
                      onClick={() => toggleBranchExpansion(branch.id)}
                      className="w-full flex items-center justify-between p-3 hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <div 
                          className="w-3 h-3 rounded-full" 
                          style={{ background: branch.color_primary }} 
                        />
                        <span className="font-medium text-foreground">{branch.name}</span>
                        {branchMeetingData[branch.id]?.conductorName && (
                          <span className="text-xs text-muted-foreground ml-2">
                            ({branchMeetingData[branch.id].conductorName})
                          </span>
                        )}
                      </div>
                      {expandedBranches.has(branch.id) ? (
                        <ChevronUp className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-muted-foreground" />
                      )}
                    </button>
                    
                    {expandedBranches.has(branch.id) && (
                      <div className="p-3 pt-0 space-y-3 bg-muted/30">
                        {/* Conductor Info */}
                        <div className="grid grid-cols-2 gap-2">
                          <Input
                            placeholder="Conductor Name *"
                            value={branchMeetingData[branch.id]?.conductorName || ""}
                            onChange={(e) => updateBranchData(branch.id, "conductorName", e.target.value)}
                            className="bg-background text-foreground placeholder:text-muted-foreground"
                          />
                          <Select 
                            value={branchMeetingData[branch.id]?.conductorPosition || ""}
                            onValueChange={(v) => updateBranchData(branch.id, "conductorPosition", v)}
                          >
                            <SelectTrigger className="bg-background text-foreground">
                              <SelectValue placeholder="Position" />
                            </SelectTrigger>
                            <SelectContent>
                              {positions.map((pos) => (
                                <SelectItem key={pos.id} value={pos.name}>{pos.name}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        {/* Session & Category */}
                        <div className="grid grid-cols-2 gap-2">
                          <Select 
                            value={branchMeetingData[branch.id]?.sessionType || "morning"}
                            onValueChange={(v) => updateBranchData(branch.id, "sessionType", v)}
                          >
                            <SelectTrigger className="bg-background text-foreground">
                              <SelectValue placeholder="Session" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="morning">Morning</SelectItem>
                              <SelectItem value="afternoon">Afternoon</SelectItem>
                              <SelectItem value="evening">Evening</SelectItem>
                              <SelectItem value="executive">Executive</SelectItem>
                            </SelectContent>
                          </Select>
                          <Select 
                            value={branchMeetingData[branch.id]?.category || "safety"}
                            onValueChange={(v) => updateBranchData(branch.id, "category", v)}
                          >
                            <SelectTrigger className="bg-background text-foreground">
                              <SelectValue placeholder="Category" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="safety">Safety Meeting</SelectItem>
                              <SelectItem value="training">Training</SelectItem>
                              <SelectItem value="executive">Executive Meeting</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        {/* Date & Time */}
                        <div className="grid grid-cols-2 gap-2">
                          <Input
                            type="date"
                            value={branchMeetingData[branch.id]?.scheduledDate || format(new Date(), 'yyyy-MM-dd')}
                            onChange={(e) => updateBranchData(branch.id, "scheduledDate", e.target.value)}
                            className="bg-background text-foreground"
                          />
                          <Input
                            type="time"
                            value={branchMeetingData[branch.id]?.scheduledTime || "09:00"}
                            onChange={(e) => updateBranchData(branch.id, "scheduledTime", e.target.value)}
                            className="bg-background text-foreground"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-lg bg-muted p-3 text-sm text-foreground">
            <p><strong>Duration:</strong> 1 hour 10 minutes</p>
            <p><strong>Grace Period:</strong> 40 minutes (late after this)</p>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading || (!applyToAll && !branchId)}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                "Create Meeting"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default CreateMeetingDialog;
