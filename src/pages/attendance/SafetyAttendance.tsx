import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, CheckCircle, AlertCircle, Clock, MapPin, Loader2, Plus, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useBranch } from "@/contexts/BranchContext";
import SignaturePad, { SignaturePadRef } from "@/components/SignaturePad";
import { useGeolocation } from "@/hooks/useGeolocation";
import { useReverseGeocode } from "@/hooks/useReverseGeocode";

interface Meeting {
  id: string;
  title: string;
  session_type: string;
  scheduled_date: string;
  scheduled_time: string;
  conductor_name: string;
  grace_period_minutes: number;
}

interface Conductor {
  id: string;
  name: string;
  position: string | null;
}

interface Department {
  id: string;
  name: string;
}

interface Position {
  id: string;
  name: string;
}

const SafetyAttendance = () => {
  const { selectedBranch } = useBranch();
  const navigate = useNavigate();
  const { toast } = useToast();
  const signaturePadRef = useRef<SignaturePadRef>(null);
  const { location, getLocation } = useGeolocation();
  const { getAddress } = useReverseGeocode();

  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [conductors, setConductors] = useState<Conductor[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [creatingMeeting, setCreatingMeeting] = useState(false);
  const [showNewConductor, setShowNewConductor] = useState(false);
  const [gettingLocation, setGettingLocation] = useState(false);

  const [newMeetingData, setNewMeetingData] = useState({
    title: "Daily Safety Meeting",
    conductorId: "",
    newConductorName: "",
    newConductorPosition: "",
    sessionType: "morning" as "morning" | "afternoon" | "evening",
  });

  const [formData, setFormData] = useState({
    name: "",
    departmentId: "",
    positionId: "",
    personType: "employee" as "employee" | "visitor" | "contractor",
  });

  useEffect(() => {
    if (!selectedBranch) {
      navigate('/');
      return;
    }
    fetchData();
  }, [selectedBranch]);

  const fetchData = async () => {
    // Fetch active safety meeting for this branch
    const { data: meetingData } = await supabase
      .from('meetings')
      .select('*')
      .eq('is_active', true)
      .eq('branch_id', selectedBranch?.id)
      .eq('category', 'safety')
      .maybeSingle();

    if (meetingData) {
      setMeeting(meetingData);
    }

    // Fetch conductors for this branch
    const { data: conductorData } = await supabase
      .from('conductors')
      .select('*')
      .eq('branch_id', selectedBranch?.id)
      .order('name');

    if (conductorData) setConductors(conductorData);

    // Fetch departments and positions
    const [deptRes, posRes] = await Promise.all([
      supabase.from('departments').select('*').order('name'),
      supabase.from('positions').select('*').order('name'),
    ]);

    if (deptRes.data) setDepartments(deptRes.data);
    if (posRes.data) setPositions(posRes.data);
    setLoading(false);
  };

  const handleCreateMeeting = async () => {
    const conductorName = showNewConductor 
      ? newMeetingData.newConductorName 
      : conductors.find(c => c.id === newMeetingData.conductorId)?.name;

    if (!newMeetingData.title || !conductorName) {
      toast({
        title: "Missing Information",
        description: "Please enter meeting title and select/add a conductor.",
        variant: "destructive",
      });
      return;
    }

    setCreatingMeeting(true);

    // If new conductor, add to database
    if (showNewConductor && newMeetingData.newConductorName) {
      await supabase.from('conductors').insert({
        branch_id: selectedBranch?.id,
        name: newMeetingData.newConductorName,
        position: newMeetingData.newConductorPosition || null,
      });
    }

    // Create the meeting
    const now = new Date();
    const { data, error } = await supabase.from('meetings').insert({
      branch_id: selectedBranch?.id,
      title: newMeetingData.title,
      category: 'safety' as const,
      conductor_name: conductorName,
      conductor_position: showNewConductor ? newMeetingData.newConductorPosition : conductors.find(c => c.id === newMeetingData.conductorId)?.position,
      session_type: newMeetingData.sessionType as "morning" | "afternoon" | "evening",
      scheduled_date: now.toISOString().split('T')[0],
      scheduled_time: now.toTimeString().slice(0, 5),
      is_active: true,
      duration_minutes: 70,
      grace_period_minutes: 40,
    }).select().single();

    setCreatingMeeting(false);

    if (error) {
      toast({
        title: "Failed to create meeting",
        description: error.message,
        variant: "destructive",
      });
    } else {
      setMeeting(data);
      toast({
        title: "Safety Meeting Created!",
        description: "You can now submit your attendance.",
      });
    }
  };

  const calculateLateness = () => {
    if (!meeting) return { isLate: false, minutesLate: 0 };

    const now = new Date();
    const [hours, minutes] = meeting.scheduled_time.split(':').map(Number);
    const meetingStart = new Date(meeting.scheduled_date);
    meetingStart.setHours(hours, minutes, 0, 0);

    const graceEnd = new Date(meetingStart.getTime() + meeting.grace_period_minutes * 60000);
    const isLate = now > graceEnd;
    const minutesLate = isLate ? Math.floor((now.getTime() - graceEnd.getTime()) / 60000) : 0;

    return { isLate, minutesLate };
  };

  const handleSubmit = async () => {
    const signature = signaturePadRef.current?.getSignature();
    
    if (!meeting || !formData.name || !formData.departmentId || !formData.positionId || !signature) {
      toast({
        title: "Missing Information",
        description: "Please fill in all fields and provide your signature.",
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);
    setGettingLocation(true);
    
    // Get GPS location
    const locationData = await getLocation();
    setGettingLocation(false);

    // Get address from coordinates
    let locationAddress: string | null = null;
    if (locationData?.latitude && locationData?.longitude) {
      locationAddress = await getAddress(locationData.latitude, locationData.longitude);
    }

    const { isLate, minutesLate } = calculateLateness();

    const { error } = await supabase.from('attendances').insert({
      meeting_id: meeting.id,
      branch_id: selectedBranch?.id,
      name: formData.name.trim(),
      department_id: formData.departmentId,
      position_id: formData.positionId,
      person_type: formData.personType,
      signature_data: signature,
      is_late: isLate,
      minutes_late: minutesLate,
      latitude: locationData?.latitude || null,
      longitude: locationData?.longitude || null,
      location_accuracy: locationData?.accuracy || null,
      location_address: locationAddress,
    });

    setSubmitting(false);

    if (error) {
      toast({
        title: "Submission Failed",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Attendance Recorded!",
        description: isLate 
          ? `You are ${minutesLate} minutes late.`
          : "You're on time! Thank you.",
      });
      navigate('/meeting-type');
    }
  };

  if (!selectedBranch) return null;

  if (loading) {
    return (
      <div 
        className="min-h-screen flex items-center justify-center"
        style={{
          background: `linear-gradient(135deg, ${selectedBranch.color_primary}20, ${selectedBranch.color_secondary}15, white)`,
        }}
      >
        <div className="animate-pulse text-slate-700 text-xl">Loading...</div>
      </div>
    );
  }

  // Only allow RO250&500 branch to create meetings if none exists
  const canCreateMeeting = selectedBranch.code === 'RO250_500';
  
  if (!meeting && !canCreateMeeting) {
    return (
      <div 
        className="min-h-screen flex flex-col items-center justify-center p-4"
        style={{
          background: `linear-gradient(135deg, ${selectedBranch.color_primary}20, ${selectedBranch.color_secondary}15, white)`,
        }}
      >
        <AlertCircle className="h-16 w-16 text-amber-500 mb-4" />
        <h2 className="text-xl font-bold text-slate-900 mb-2">No Active Meeting</h2>
        <p className="text-slate-600 text-center mb-4">There is no active safety meeting for your branch. Please wait for an admin to schedule one.</p>
        <Button
          variant="outline"
          onClick={() => navigate('/meeting-type')}
          className="text-slate-700"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Go Back
        </Button>
      </div>
    );
  }

  if (!meeting) {
    return (
      <div 
        className="min-h-screen flex flex-col"
        style={{
          background: `linear-gradient(135deg, ${selectedBranch.color_primary}20, ${selectedBranch.color_secondary}15, white)`,
        }}
      >
        <header className="p-4 border-b border-slate-200">
          <div className="flex items-center justify-between max-w-2xl mx-auto">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/meeting-type')}
              className="text-slate-700 hover:text-slate-900"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
            <div 
              className="px-3 py-1.5 rounded-full text-white font-medium text-sm"
              style={{ background: `linear-gradient(135deg, ${selectedBranch.color_primary}, ${selectedBranch.color_secondary})` }}
            >
              {selectedBranch.name}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 max-w-2xl mx-auto w-full">
          <div className="text-center mb-8">
            <Shield className="h-12 w-12 mx-auto mb-3" style={{ color: selectedBranch.color_primary }} />
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Start Safety Meeting</h2>
            <p className="text-slate-600">Enter the meeting details to begin</p>
          </div>

          <div className="space-y-5">
            <div>
              <Label className="text-slate-900 font-semibold text-base">Meeting Title *</Label>
              <Input
                value={newMeetingData.title}
                onChange={(e) => setNewMeetingData({ ...newMeetingData, title: e.target.value })}
                placeholder="e.g., Daily Safety Meeting"
                className="mt-1.5 bg-white/90 border-slate-300 text-slate-900 placeholder:text-slate-500"
              />
            </div>

            <div>
              <Label className="text-slate-900 font-semibold text-base">Session Time *</Label>
              <Select
                value={newMeetingData.sessionType}
                onValueChange={(value: "morning" | "afternoon" | "evening") => setNewMeetingData({ ...newMeetingData, sessionType: value })}
              >
                <SelectTrigger className="mt-1.5 bg-white/90 border-slate-300 text-slate-900">
                  <SelectValue placeholder="Select session time" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="morning">Morning</SelectItem>
                  <SelectItem value="afternoon">Afternoon</SelectItem>
                  <SelectItem value="evening">Evening</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {!showNewConductor ? (
              <div>
                <Label className="text-slate-900 font-semibold text-base">Select Conductor *</Label>
                <Select
                  value={newMeetingData.conductorId}
                  onValueChange={(value) => setNewMeetingData({ ...newMeetingData, conductorId: value })}
                >
                  <SelectTrigger className="mt-1.5 bg-white/90 border-slate-300 text-slate-900">
                    <SelectValue placeholder="Choose conductor" />
                  </SelectTrigger>
                  <SelectContent>
                    {conductors.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name} {c.position && `(${c.position})`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowNewConductor(true)}
                  className="mt-2 text-slate-600"
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add New Conductor
                </Button>
              </div>
            ) : (
              <div className="space-y-4 p-4 rounded-lg bg-white/80 border border-slate-300">
                <div className="flex items-center justify-between">
                  <Label className="text-slate-700">New Conductor</Label>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowNewConductor(false)}
                    className="text-slate-600"
                  >
                    Select Existing
                  </Button>
                </div>
                <Input
                  value={newMeetingData.newConductorName}
                  onChange={(e) => setNewMeetingData({ ...newMeetingData, newConductorName: e.target.value })}
                  placeholder="Conductor's full name"
                  className="bg-white/90 border-slate-300 text-slate-900 placeholder:text-slate-500"
                />
                <Input
                  value={newMeetingData.newConductorPosition}
                  onChange={(e) => setNewMeetingData({ ...newMeetingData, newConductorPosition: e.target.value })}
                  placeholder="Position (optional)"
                  className="bg-white/90 border-slate-300 text-slate-900 placeholder:text-slate-500"
                />
              </div>
            )}

            <Button
              onClick={handleCreateMeeting}
              disabled={creatingMeeting}
              className="w-full h-14 text-lg font-bold rounded-xl text-white"
              style={{ 
                background: `linear-gradient(135deg, ${selectedBranch.color_primary}, ${selectedBranch.color_secondary})`,
              }}
            >
              {creatingMeeting ? "Creating..." : "Start Safety Meeting"}
            </Button>
          </div>
        </main>
      </div>
    );
  }

  const { isLate } = calculateLateness();

  return (
    <div 
      className="min-h-screen flex flex-col"
      style={{
        background: `linear-gradient(135deg, ${selectedBranch.color_primary}20, ${selectedBranch.color_secondary}15, white)`,
      }}
    >
      {/* Header */}
      <header className="p-4 border-b border-slate-200">
        <div className="flex items-center justify-between max-w-2xl mx-auto">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/meeting-type')}
            className="text-slate-700 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div 
            className="px-3 py-1.5 rounded-full text-white font-medium text-sm"
            style={{ background: `linear-gradient(135deg, ${selectedBranch.color_primary}, ${selectedBranch.color_secondary})` }}
          >
            {selectedBranch.name}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-4 max-w-2xl mx-auto w-full">
        {/* Meeting Info Card */}
        <div 
          className="rounded-xl p-4 mb-6 bg-white/70 backdrop-blur-sm"
          style={{ 
            borderColor: selectedBranch.color_primary,
            borderWidth: '1px',
          }}
        >
          <div className="flex items-center gap-3 mb-2">
            <Clock className="h-5 w-5" style={{ color: selectedBranch.color_primary }} />
            <span className="text-slate-900 font-semibold">{meeting.title}</span>
          </div>
          <p className="text-slate-600 text-sm">Conducted by: {meeting.conductor_name}</p>
          <p className="text-slate-500 text-sm">Session: {meeting.session_type}</p>
          {isLate && (
            <div className="mt-2 flex items-center gap-2 text-amber-600">
              <AlertCircle className="h-4 w-4" />
              <span className="text-sm font-medium">Grace period has ended - You will be marked as late</span>
            </div>
          )}
        </div>

        {/* GPS Status */}
        <div className="mb-4 flex items-center gap-2 text-sm">
          <MapPin className="h-4 w-4 text-slate-500" />
          {location.error ? (
            <span className="text-amber-600">{location.error}</span>
          ) : location.latitude ? (
            <span className="text-emerald-600">Location captured</span>
          ) : (
            <span className="text-slate-500">Location will be captured on submit</span>
          )}
        </div>

        {/* Form */}
        <div className="space-y-5">
          <div>
            <Label className="text-slate-900 font-semibold text-base">Full Name *</Label>
            <Input
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Enter your full name"
              className="mt-1.5 bg-white/90 border-slate-300 text-slate-900 placeholder:text-slate-500"
            />
          </div>

          <div>
            <Label className="text-slate-900 font-semibold text-base">Person Type *</Label>
            <RadioGroup
              value={formData.personType}
              onValueChange={(value: "employee" | "visitor" | "contractor") => setFormData({ ...formData, personType: value })}
              className="flex flex-wrap gap-4 mt-1.5"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="employee" id="employee" className="border-slate-400" />
                <Label htmlFor="employee" className="text-slate-900">Employee</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="visitor" id="visitor" className="border-slate-400" />
                <Label htmlFor="visitor" className="text-slate-900">Visitor</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="contractor" id="contractor" className="border-slate-400" />
                <Label htmlFor="contractor" className="text-slate-900">Contractor</Label>
              </div>
            </RadioGroup>
          </div>

          <div>
            <Label className="text-slate-900 font-semibold text-base">Department *</Label>
            <Select
              value={formData.departmentId}
              onValueChange={(value) => setFormData({ ...formData, departmentId: value })}
            >
              <SelectTrigger className="mt-1.5 bg-white/90 border-slate-300 text-slate-900">
                <SelectValue placeholder="Select department" />
              </SelectTrigger>
              <SelectContent>
                {departments.map((dept) => (
                  <SelectItem key={dept.id} value={dept.id}>{dept.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-slate-900 font-semibold text-base">Position *</Label>
            <Select
              value={formData.positionId}
              onValueChange={(value) => setFormData({ ...formData, positionId: value })}
            >
              <SelectTrigger className="mt-1.5 bg-white/90 border-slate-300 text-slate-900">
                <SelectValue placeholder="Select position" />
              </SelectTrigger>
              <SelectContent>
                {positions.map((pos) => (
                  <SelectItem key={pos.id} value={pos.id}>{pos.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-slate-900 font-semibold text-base">Signature *</Label>
            <div className="mt-1.5">
              <SignaturePad ref={signaturePadRef} />
            </div>
          </div>

          <Button
            onClick={handleSubmit}
            disabled={submitting}
            className="w-full h-14 text-lg font-bold rounded-xl text-white"
            style={{ 
              background: `linear-gradient(135deg, ${selectedBranch.color_primary}, ${selectedBranch.color_secondary})`,
            }}
          >
            {submitting ? (
              <>
                <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                {gettingLocation ? "Getting Location..." : "Submitting..."}
              </>
            ) : (
              <>
                <CheckCircle className="h-5 w-5 mr-2" />
                Submit Attendance
              </>
            )}
          </Button>
        </div>
      </main>
    </div>
  );
};

export default SafetyAttendance;
