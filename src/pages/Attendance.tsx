import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, CheckCircle, Loader2, AlertCircle, Users, Briefcase, Building2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import SignaturePad from "@/components/SignaturePad";

type PersonType = 'employee' | 'visitor' | 'contractor';

interface Department {
  id: string;
  name: string;
}

interface Position {
  id: string;
  name: string;
}

interface ActiveMeeting {
  id: string;
  title: string;
  session_type: string;
  conductor_name: string;
  conductor_position: string | null;
  scheduled_time: string;
  grace_period_minutes: number;
}

const Attendance = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const signatureRef = useRef<{ clear: () => void; getSignature: () => string | null }>(null);

  const [name, setName] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [positionId, setPositionId] = useState("");
  const [personType, setPersonType] = useState<PersonType>("employee");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const [departments, setDepartments] = useState<Department[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [activeMeeting, setActiveMeeting] = useState<ActiveMeeting | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [deptRes, posRes, meetingRes] = await Promise.all([
          supabase.from('departments').select('*').order('name'),
          supabase.from('positions').select('*').order('name'),
          supabase.from('meetings').select('*').eq('is_active', true).limit(1).maybeSingle()
        ]);

        if (deptRes.data) setDepartments(deptRes.data);
        if (posRes.data) setPositions(posRes.data);
        if (meetingRes.data) setActiveMeeting(meetingRes.data as ActiveMeeting);
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!activeMeeting) {
      toast({
        title: "No Active Meeting",
        description: "There is no active meeting at the moment. Please contact the administrator.",
        variant: "destructive",
      });
      return;
    }

    const signatureData = signatureRef.current?.getSignature();
    if (!signatureData) {
      toast({
        title: "Signature Required",
        description: "Please provide your signature before submitting.",
        variant: "destructive",
      });
      return;
    }

    if (!name.trim() || !departmentId || !positionId) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      // Calculate if late based on grace period
      const now = new Date();
      const scheduledTime = new Date(`${now.toDateString()} ${activeMeeting.scheduled_time}`);
      const graceEndTime = new Date(scheduledTime.getTime() + activeMeeting.grace_period_minutes * 60000);
      const isLate = now > graceEndTime;
      const minutesLate = isLate ? Math.floor((now.getTime() - graceEndTime.getTime()) / 60000) : 0;

      const { error } = await supabase.from('attendances').insert({
        meeting_id: activeMeeting.id,
        name: name.trim(),
        department_id: departmentId,
        position_id: positionId,
        person_type: personType,
        signature_data: signatureData,
        is_late: isLate,
        minutes_late: minutesLate,
      });

      if (error) throw error;

      setIsSuccess(true);
      toast({
        title: "Attendance Recorded",
        description: isLate 
          ? `Thank you ${name}! Note: You arrived ${minutesLate} minutes late.`
          : `Thank you ${name}! Your attendance has been recorded.`,
      });

      // Reset form after 3 seconds
      setTimeout(() => {
        setName("");
        setDepartmentId("");
        setPositionId("");
        setPersonType("employee");
        signatureRef.current?.clear();
        setIsSuccess(false);
      }, 3000);

    } catch (error: any) {
      console.error('Error submitting attendance:', error);
      toast({
        title: "Error",
        description: "Failed to record attendance. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-accent/10 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (isSuccess) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 via-background to-green-100 flex items-center justify-center p-6">
        <Card className="max-w-md w-full text-center p-8 bg-white shadow-2xl border-green-200">
          <div className="flex flex-col items-center gap-4">
            <div className="p-4 bg-green-100 rounded-full animate-scale-in">
              <CheckCircle className="h-16 w-16 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-green-800">Attendance Recorded!</h2>
            <p className="text-muted-foreground">Thank you, {name}</p>
            <p className="text-sm text-muted-foreground">Redirecting...</p>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-accent/10">
      {/* Header */}
      <header className="p-4 border-b border-border/50 bg-background/80 backdrop-blur-sm">
        <div className="max-w-2xl mx-auto flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-xl font-bold text-primary">Add Attendance</h1>
            <p className="text-sm text-muted-foreground">Pamicor Ghana LTD</p>
          </div>
        </div>
      </header>

      <main className="p-4 md:p-6 max-w-2xl mx-auto">
        {/* Active Meeting Info */}
        {activeMeeting ? (
          <Card className="mb-6 bg-gradient-to-r from-primary/10 to-accent/10 border-primary/20">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-primary/20 rounded-lg">
                  <Users className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-foreground">{activeMeeting.title}</h3>
                  <p className="text-sm text-muted-foreground capitalize">
                    {activeMeeting.session_type} Session • {activeMeeting.scheduled_time}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Conducted by: <span className="font-medium">{activeMeeting.conductor_name}</span>
                    {activeMeeting.conductor_position && ` (${activeMeeting.conductor_position})`}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="mb-6 bg-destructive/10 border-destructive/20">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <AlertCircle className="h-5 w-5 text-destructive" />
                <div>
                  <h3 className="font-semibold text-destructive">No Active Meeting</h3>
                  <p className="text-sm text-muted-foreground">Please contact the administrator to start a meeting.</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Attendance Form */}
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>Attendance Form</CardTitle>
            <CardDescription>Please fill in your details and sign below</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Person Type */}
              <div className="space-y-3">
                <Label className="text-sm font-medium">I am a:</Label>
                <RadioGroup 
                  value={personType} 
                  onValueChange={(v) => setPersonType(v as PersonType)}
                  className="flex flex-wrap gap-4"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="employee" id="employee" />
                    <Label htmlFor="employee" className="flex items-center gap-2 cursor-pointer">
                      <Briefcase className="h-4 w-4" />
                      Employee
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="visitor" id="visitor" />
                    <Label htmlFor="visitor" className="flex items-center gap-2 cursor-pointer">
                      <Users className="h-4 w-4" />
                      Visitor
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="contractor" id="contractor" />
                    <Label htmlFor="contractor" className="flex items-center gap-2 cursor-pointer">
                      <Building2 className="h-4 w-4" />
                      Contractor
                    </Label>
                  </div>
                </RadioGroup>
              </div>

              {/* Name */}
              <div className="space-y-2">
                <Label htmlFor="name">Full Name *</Label>
                <Input
                  id="name"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="h-12 text-lg"
                />
              </div>

              {/* Department */}
              <div className="space-y-2">
                <Label>Department *</Label>
                <Select value={departmentId} onValueChange={setDepartmentId} required>
                  <SelectTrigger className="h-12">
                    <SelectValue placeholder="Select your department" />
                  </SelectTrigger>
                  <SelectContent>
                    {departments.map((dept) => (
                      <SelectItem key={dept.id} value={dept.id}>
                        {dept.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Position */}
              <div className="space-y-2">
                <Label>Position *</Label>
                <Select value={positionId} onValueChange={setPositionId} required>
                  <SelectTrigger className="h-12">
                    <SelectValue placeholder="Select your position" />
                  </SelectTrigger>
                  <SelectContent>
                    {positions.map((pos) => (
                      <SelectItem key={pos.id} value={pos.id}>
                        {pos.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Signature */}
              <div className="space-y-2">
                <Label>Signature *</Label>
                <SignaturePad ref={signatureRef} />
              </div>

              {/* Submit Button */}
              <Button 
                type="submit" 
                className="w-full h-14 text-lg font-semibold"
                disabled={isSubmitting || !activeMeeting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Recording...
                  </>
                ) : (
                  "Submit Attendance"
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default Attendance;
