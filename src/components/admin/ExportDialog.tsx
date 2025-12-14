import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Loader2, FileDown, Building2 } from "lucide-react";
import { format, startOfMonth, endOfMonth, subMonths } from "date-fns";
import * as XLSX from "xlsx";

interface Branch {
  id: string;
  name: string;
  code: string;
  color_primary: string;
}

interface ExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const ExportDialog = ({ open, onOpenChange }: ExportDialogProps) => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState<string>(format(new Date(), 'yyyy-MM'));
  const [selectedBranch, setSelectedBranch] = useState<string>("all");
  const [branches, setBranches] = useState<Branch[]>([]);

  useEffect(() => {
    const fetchBranches = async () => {
      const { data } = await supabase.from('branches').select('id, name, code, color_primary').order('name');
      if (data) setBranches(data);
    };
    fetchBranches();
  }, []);

  const months = Array.from({ length: 12 }, (_, i) => {
    const date = subMonths(new Date(), i);
    return {
      value: format(date, 'yyyy-MM'),
      label: format(date, 'MMMM yyyy'),
    };
  });

  const handleExport = async () => {
    setIsLoading(true);

    try {
      const [year, month] = selectedMonth.split('-').map(Number);
      const start = startOfMonth(new Date(year, month - 1));
      const end = endOfMonth(new Date(year, month - 1));

      // Build query for meetings
      let meetingsQuery = supabase
        .from('meetings')
        .select(`*, branch:branches(name)`)
        .gte('scheduled_date', format(start, 'yyyy-MM-dd'))
        .lte('scheduled_date', format(end, 'yyyy-MM-dd'))
        .order('scheduled_date', { ascending: true });

      if (selectedBranch !== 'all') {
        meetingsQuery = meetingsQuery.eq('branch_id', selectedBranch);
      }

      const { data: meetings, error: meetingsError } = await meetingsQuery;
      if (meetingsError) throw meetingsError;

      // Build query for attendances
      let attendancesQuery = supabase
        .from('attendances')
        .select(`
          *,
          department:departments(name),
          position:positions(name),
          meeting:meetings(title, session_type, scheduled_date, scheduled_time, conductor_name, branch_id),
          branch:branches(name)
        `)
        .gte('check_in_time', start.toISOString())
        .lte('check_in_time', end.toISOString())
        .order('check_in_time', { ascending: true });

      if (selectedBranch !== 'all') {
        attendancesQuery = attendancesQuery.eq('branch_id', selectedBranch);
      }

      const { data: attendances, error: attendancesError } = await attendancesQuery;
      if (attendancesError) throw attendancesError;

      // Get branch name for filename
      const branchName = selectedBranch === 'all' 
        ? 'All_Branches' 
        : branches.find(b => b.id === selectedBranch)?.name?.replace(/[&\s]/g, '_') || 'Branch';

      // Create workbook
      const wb = XLSX.utils.book_new();

      // Meetings Summary Sheet
      const meetingsSummary = (meetings || []).map((m: any) => ({
        'Branch': m.branch?.name || 'N/A',
        'Meeting Title': m.title,
        'Category': m.category?.charAt(0).toUpperCase() + m.category?.slice(1) || 'Safety',
        'Session Type': m.session_type.charAt(0).toUpperCase() + m.session_type.slice(1),
        'Date': format(new Date(m.scheduled_date), 'MMM dd, yyyy'),
        'Time': m.scheduled_time,
        'Conductor': m.conductor_name,
        'Conductor Position': m.conductor_position || '-',
        'Topic': m.topic || '-',
        'Status': m.is_active ? 'Active' : 'Completed',
      }));

      if (meetingsSummary.length > 0) {
        const ws1 = XLSX.utils.json_to_sheet(meetingsSummary);
        XLSX.utils.book_append_sheet(wb, ws1, "Meetings");
      }

      // Attendance Details Sheet
      const attendanceDetails = (attendances || []).map((a: any) => ({
        'Branch': a.branch?.name || 'N/A',
        'Name': a.name,
        'Person Type': a.person_type.charAt(0).toUpperCase() + a.person_type.slice(1),
        'Department': a.department?.name || '-',
        'Position': a.position?.name || '-',
        'Meeting': a.meeting?.title || '-',
        'Session Type': a.meeting?.session_type?.charAt(0).toUpperCase() + a.meeting?.session_type?.slice(1) || '-',
        'Meeting Date': a.meeting?.scheduled_date ? format(new Date(a.meeting.scheduled_date), 'MMM dd, yyyy') : '-',
        'Check-in Time': format(new Date(a.check_in_time), 'MMM dd, yyyy HH:mm'),
        'Status': a.is_late ? 'Late' : 'On Time',
        'Minutes Late': a.minutes_late || 0,
        'Conducted By': a.meeting?.conductor_name || '-',
      }));

      if (attendanceDetails.length > 0) {
        const ws2 = XLSX.utils.json_to_sheet(attendanceDetails);
        XLSX.utils.book_append_sheet(wb, ws2, "Attendance");
      }

      // Lateness Summary Sheet
      const latenessMap: Record<string, { name: string; meetings: number; late: number; totalMinutes: number }> = {};
      
      (attendances || []).forEach((a: any) => {
        if (!latenessMap[a.name]) {
          latenessMap[a.name] = { name: a.name, meetings: 0, late: 0, totalMinutes: 0 };
        }
        latenessMap[a.name].meetings += 1;
        if (a.is_late) {
          latenessMap[a.name].late += 1;
          latenessMap[a.name].totalMinutes += a.minutes_late || 0;
        }
      });

      const latenessSummary = Object.values(latenessMap)
        .sort((a, b) => b.late - a.late)
        .map((p) => ({
          'Name': p.name,
          'Meetings Attended': p.meetings,
          'Times Late': p.late,
          'Total Minutes Late': p.totalMinutes,
          'Average Minutes Late': p.late > 0 ? Math.round(p.totalMinutes / p.late) : 0,
          'Punctuality Rate': `${Math.round(((p.meetings - p.late) / p.meetings) * 100)}%`,
        }));

      if (latenessSummary.length > 0) {
        const ws3 = XLSX.utils.json_to_sheet(latenessSummary);
        XLSX.utils.book_append_sheet(wb, ws3, "Lateness Report");
      }

      // Download file
      const fileName = `Pamicor_${branchName}_Attendance_${format(start, 'MMMM_yyyy')}.xlsx`;
      XLSX.writeFile(wb, fileName);

      toast({
        title: "Export Successful",
        description: `File "${fileName}" has been downloaded.`,
      });

      onOpenChange(false);
    } catch (error: any) {
      console.error('Error exporting data:', error);
      toast({
        title: "Export Failed",
        description: "Failed to export data. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const selectedBranchData = branches.find(b => b.id === selectedBranch);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileDown className="h-5 w-5" />
            Export Attendance Data
          </DialogTitle>
          <DialogDescription>
            Export attendance records by branch and month.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="space-y-2">
            <Label className="text-foreground font-medium">Select Branch</Label>
            <Select value={selectedBranch} onValueChange={setSelectedBranch}>
              <SelectTrigger className="bg-background text-foreground">
                <SelectValue placeholder="Select branch" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  <div className="flex items-center gap-2">
                    <Building2 className="w-4 h-4" />
                    All Branches
                  </div>
                </SelectItem>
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
          </div>

          <div className="space-y-2">
            <Label className="text-foreground font-medium">Select Month</Label>
            <Select value={selectedMonth} onValueChange={setSelectedMonth}>
              <SelectTrigger className="bg-background text-foreground">
                <SelectValue placeholder="Select month" />
              </SelectTrigger>
              <SelectContent>
                {months.map((month) => (
                  <SelectItem key={month.value} value={month.value}>
                    {month.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedBranchData && (
            <div 
              className="p-3 rounded-lg text-white font-medium"
              style={{ background: selectedBranchData.color_primary }}
            >
              Exporting: {selectedBranchData.name}
            </div>
          )}

          <div className="bg-muted/50 p-4 rounded-lg space-y-2">
            <p className="text-sm font-medium text-foreground">Export will include:</p>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>• Meetings summary (title, session, time, conductor)</li>
              <li>• Full attendance records with check-in times</li>
              <li>• Lateness report per person</li>
              <li>• Punctuality rates</li>
            </ul>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={handleExport} disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Exporting...
                </>
              ) : (
                <>
                  <FileDown className="mr-2 h-4 w-4" />
                  Export to Excel
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ExportDialog;