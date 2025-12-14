import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { StopCircle, Trash2, Loader2, Users, Pencil, Building2 } from "lucide-react";
import { format } from "date-fns";
import EditMeetingDialog from "./EditMeetingDialog";

interface Branch {
  id: string;
  name: string;
  code: string;
  color_primary: string;
}

interface Meeting {
  id: string;
  title: string;
  session_type: string;
  category: string;
  scheduled_date: string;
  scheduled_time: string;
  conductor_name: string;
  conductor_position: string | null;
  is_active: boolean;
  created_at: string;
  grace_period_minutes: number;
  duration_minutes: number;
  ended_at: string | null;
  branch_id: string | null;
  attendance_count?: number;
  branch?: Branch;
}

interface MeetingsListProps {
  selectedBranch?: string | null;
}

const MeetingsList = ({ selectedBranch }: MeetingsListProps) => {
  const { toast } = useToast();
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [editingMeeting, setEditingMeeting] = useState<Meeting | null>(null);

  const fetchMeetings = async () => {
    try {
      let query = supabase
        .from('meetings')
        .select(`
          *,
          branch:branches(id, name, code, color_primary)
        `)
        .order('scheduled_date', { ascending: false });

      if (selectedBranch) {
        query = query.eq('branch_id', selectedBranch);
      }

      const { data, error } = await query;

      if (error) throw error;

      // Get attendance counts for each meeting
      const meetingsWithCounts = await Promise.all(
        (data || []).map(async (meeting) => {
          const { count } = await supabase
            .from('attendances')
            .select('*', { count: 'exact', head: true })
            .eq('meeting_id', meeting.id);
          return { ...meeting, attendance_count: count || 0 };
        })
      );

      setMeetings(meetingsWithCounts);
    } catch (error) {
      console.error('Error fetching meetings:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMeetings();
  }, [selectedBranch]);

  const endMeetingManually = async (meetingId: string) => {
    setActionLoading(meetingId);
    try {
      const { error } = await supabase
        .from('meetings')
        .update({ is_active: false, ended_at: new Date().toISOString() })
        .eq('id', meetingId);

      if (error) throw error;

      toast({
        title: "Meeting Ended",
        description: "The meeting has been ended and saved.",
      });

      fetchMeetings();
    } catch (error) {
      console.error('Error ending meeting:', error);
      toast({
        title: "Error",
        description: "Failed to end meeting.",
        variant: "destructive",
      });
    } finally {
      setActionLoading(null);
    }
  };

  const getEndTime = (meeting: Meeting) => {
    const startTime = new Date(`${meeting.scheduled_date}T${meeting.scheduled_time}`);
    const endTime = new Date(startTime.getTime() + (meeting.duration_minutes || 90) * 60 * 1000);
    return format(endTime, 'HH:mm');
  };

  const getMeetingStatus = (meeting: Meeting) => {
    if (meeting.ended_at) return 'ended';
    if (meeting.is_active) return 'active';
    return 'scheduled';
  };

  const deleteMeeting = async (meetingId: string) => {
    if (!confirm('Are you sure you want to delete this meeting? All attendance records will be lost.')) {
      return;
    }

    setActionLoading(meetingId);
    try {
      const { error } = await supabase
        .from('meetings')
        .delete()
        .eq('id', meetingId);

      if (error) throw error;

      toast({
        title: "Meeting Deleted",
        description: "The meeting has been removed.",
      });

      fetchMeetings();
    } catch (error) {
      console.error('Error deleting meeting:', error);
      toast({
        title: "Error",
        description: "Failed to delete meeting.",
        variant: "destructive",
      });
    } finally {
      setActionLoading(null);
    }
  };

  const getCategoryBadgeVariant = (category: string): "default" | "secondary" | "destructive" | "outline" => {
    switch (category) {
      case 'safety': return 'default';
      case 'training': return 'secondary';
      case 'executive': return 'destructive';
      default: return 'default';
    }
  };

  const getSessionBadgeVariant = (): "default" | "secondary" | "destructive" | "outline" => {
    return 'outline';
  };

  // Set up real-time subscription for meetings
  useEffect(() => {
    const channel = supabase
      .channel('meetings-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'meetings'
        },
        () => {
          fetchMeetings();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedBranch]);

  if (loading) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground" />
          <p className="mt-2 text-muted-foreground">Loading meetings...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="h-5 w-5" />
          {selectedBranch ? 'Branch Meetings' : 'All Meetings'}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {meetings.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <p>No meetings scheduled yet.</p>
            <p className="text-sm">Click "Schedule New Meeting" to create one.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  {!selectedBranch && <TableHead>Branch</TableHead>}
                  <TableHead>Title</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Session</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead>Conductor</TableHead>
                  <TableHead>Attendees</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {meetings.map((meeting) => {
                  const status = getMeetingStatus(meeting);
                  return (
                    <TableRow key={meeting.id}>
                      {!selectedBranch && (
                        <TableCell>
                          {meeting.branch ? (
                            <div className="flex items-center gap-2">
                              <div 
                                className="w-3 h-3 rounded-full shrink-0" 
                                style={{ background: meeting.branch.color_primary }} 
                              />
                              <span className="text-sm font-medium">{meeting.branch.name}</span>
                            </div>
                          ) : (
                            <span className="text-muted-foreground text-sm">All Sites</span>
                          )}
                        </TableCell>
                      )}
                      <TableCell className="font-medium">{meeting.title}</TableCell>
                      <TableCell>
                        <Badge variant={getCategoryBadgeVariant(meeting.category)}>
                          {meeting.category}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={getSessionBadgeVariant()}>
                          {meeting.session_type}
                        </Badge>
                      </TableCell>
                      <TableCell>{format(new Date(meeting.scheduled_date), 'MMM dd, yyyy')}</TableCell>
                      <TableCell>
                        <span className="text-sm">{meeting.scheduled_time} - {getEndTime(meeting)}</span>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium text-sm">{meeting.conductor_name}</p>
                          {meeting.conductor_position && (
                            <p className="text-xs text-muted-foreground">{meeting.conductor_position}</p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{meeting.attendance_count}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={status === 'active' ? "default" : status === 'ended' ? "secondary" : "outline"}>
                          {status === 'active' ? "Active" : status === 'ended' ? "Ended" : "Scheduled"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setEditingMeeting(meeting)}
                            title="Edit"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          {status === 'active' && (
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => endMeetingManually(meeting.id)}
                              disabled={actionLoading === meeting.id}
                            >
                              {actionLoading === meeting.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <StopCircle className="h-4 w-4" />
                              )}
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => deleteMeeting(meeting.id)}
                            disabled={actionLoading === meeting.id}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>

      <EditMeetingDialog
        open={!!editingMeeting}
        onOpenChange={(open) => !open && setEditingMeeting(null)}
        meeting={editingMeeting}
        onSuccess={fetchMeetings}
      />
    </Card>
  );
};

export default MeetingsList;