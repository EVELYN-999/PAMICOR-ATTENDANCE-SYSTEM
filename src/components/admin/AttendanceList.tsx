import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Users, Clock, Building2, Briefcase, MapPin } from "lucide-react";
import { format } from "date-fns";

interface Branch {
  id: string;
  name: string;
  color_primary: string;
}

interface Attendance {
  id: string;
  name: string;
  person_type: string;
  check_in_time: string;
  is_late: boolean;
  minutes_late: number;
  signature_data: string;
  branch_id: string | null;
  latitude: number | null;
  longitude: number | null;
  location_accuracy: number | null;
  location_address: string | null;
  department: { name: string };
  position: { name: string };
  meeting: { title: string; session_type: string };
  branch?: { name: string; color_primary: string };
}

interface Meeting {
  id: string;
  title: string;
  scheduled_date: string;
  session_type: string;
}

interface AttendanceListProps {
  selectedBranch?: string | null;
}

const AttendanceList = ({ selectedBranch }: AttendanceListProps) => {
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [selectedMeeting, setSelectedMeeting] = useState<string>("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMeetings = async () => {
      let query = supabase
        .from('meetings')
        .select('id, title, scheduled_date, session_type')
        .order('scheduled_date', { ascending: false });
      
      if (selectedBranch) {
        query = query.eq('branch_id', selectedBranch);
      }

      const { data } = await query;
      if (data) setMeetings(data);
    };

    fetchMeetings();
  }, [selectedBranch]);

  useEffect(() => {
    const fetchAttendances = async () => {
      setLoading(true);
      try {
        let query = supabase
          .from('attendances')
          .select(`
            *,
            department:departments(name),
            position:positions(name),
            meeting:meetings(title, session_type),
            branch:branches(name, color_primary)
          `)
          .order('check_in_time', { ascending: false });

        if (selectedMeeting !== "all") {
          query = query.eq('meeting_id', selectedMeeting);
        }
        
        if (selectedBranch) {
          query = query.eq('branch_id', selectedBranch);
        }

        const { data, error } = await query;

        if (error) throw error;
        setAttendances(data || []);
      } catch (error) {
        console.error('Error fetching attendances:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchAttendances();
  }, [selectedMeeting, selectedBranch]);

  const getPersonTypeBadge = (type: string) => {
    switch (type) {
      case 'employee':
        return <Badge variant="default" className="flex items-center gap-1"><Briefcase className="h-3 w-3" />Employee</Badge>;
      case 'visitor':
        return <Badge variant="secondary" className="flex items-center gap-1"><Users className="h-3 w-3" />Visitor</Badge>;
      case 'contractor':
        return <Badge variant="outline" className="flex items-center gap-1"><Building2 className="h-3 w-3" />Contractor</Badge>;
      default:
        return <Badge>{type}</Badge>;
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Attendance Records
          </CardTitle>
          <Select value={selectedMeeting} onValueChange={setSelectedMeeting}>
            <SelectTrigger className="w-full sm:w-[250px] bg-background text-foreground">
              <SelectValue placeholder="Filter by meeting" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Meetings</SelectItem>
              {meetings.map((meeting) => (
                <SelectItem key={meeting.id} value={meeting.id}>
                  {meeting.title} - {format(new Date(meeting.scheduled_date), 'MMM dd')}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : attendances.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <p>No attendance records found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  {!selectedBranch && <TableHead>Branch</TableHead>}
                  <TableHead>Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Position</TableHead>
                  <TableHead>Meeting</TableHead>
                  <TableHead>Check-in Time</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Signature</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {attendances.map((attendance) => (
                  <TableRow key={attendance.id}>
                    {!selectedBranch && (
                      <TableCell>
                        {attendance.branch ? (
                          <div className="flex items-center gap-2">
                            <div 
                              className="w-3 h-3 rounded-full shrink-0" 
                              style={{ background: attendance.branch.color_primary }} 
                            />
                            <span className="text-sm">{attendance.branch.name}</span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-sm">-</span>
                        )}
                      </TableCell>
                    )}
                    <TableCell className="font-medium">{attendance.name}</TableCell>
                    <TableCell>{getPersonTypeBadge(attendance.person_type)}</TableCell>
                    <TableCell>{attendance.department?.name}</TableCell>
                    <TableCell>{attendance.position?.name}</TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{attendance.meeting?.title}</p>
                        <p className="text-xs text-muted-foreground capitalize">{attendance.meeting?.session_type}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      {format(new Date(attendance.check_in_time), 'MMM dd, yyyy HH:mm')}
                    </TableCell>
                    <TableCell>
                      {attendance.location_address ? (
                        <div className="flex flex-col gap-1">
                          <span className="text-xs text-foreground max-w-[150px] truncate" title={attendance.location_address}>
                            {attendance.location_address}
                          </span>
                          {attendance.latitude && attendance.longitude && (
                            <a
                              href={`https://www.google.com/maps?q=${attendance.latitude},${attendance.longitude}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-1 text-blue-600 hover:text-blue-800 text-xs"
                            >
                              <MapPin className="h-3 w-3" />
                              View Map
                            </a>
                          )}
                        </div>
                      ) : attendance.latitude && attendance.longitude ? (
                        <a
                          href={`https://www.google.com/maps?q=${attendance.latitude},${attendance.longitude}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 text-blue-600 hover:text-blue-800 text-xs"
                        >
                          <MapPin className="h-3 w-3" />
                          View Map
                        </a>
                      ) : (
                        <span className="text-muted-foreground text-xs">N/A</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {attendance.is_late ? (
                        <Badge variant="destructive" className="flex items-center gap-1 w-fit">
                          <Clock className="h-3 w-3" />
                          {attendance.minutes_late} min late
                        </Badge>
                      ) : (
                        <Badge variant="default" className="bg-green-600">On Time</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <img 
                        src={attendance.signature_data} 
                        alt="Signature" 
                        className="h-10 w-20 object-contain border rounded bg-white"
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default AttendanceList;