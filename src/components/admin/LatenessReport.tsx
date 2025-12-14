import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Clock, TrendingUp, AlertTriangle } from "lucide-react";
import { format, startOfMonth, endOfMonth, subMonths } from "date-fns";

interface LatenessData {
  name: string;
  total_meetings: number;
  times_late: number;
  total_minutes_late: number;
  average_minutes_late: number;
}

interface LatenessReportProps {
  selectedBranch?: string | null;
}

const LatenessReport = ({ selectedBranch }: LatenessReportProps) => {
  const [data, setData] = useState<LatenessData[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState<string>(format(new Date(), 'yyyy-MM'));

  const months = Array.from({ length: 6 }, (_, i) => {
    const date = subMonths(new Date(), i);
    return {
      value: format(date, 'yyyy-MM'),
      label: format(date, 'MMMM yyyy'),
    };
  });

  useEffect(() => {
    const fetchLatenessData = async () => {
      setLoading(true);
      try {
        const [year, month] = selectedMonth.split('-').map(Number);
        const start = startOfMonth(new Date(year, month - 1));
        const end = endOfMonth(new Date(year, month - 1));

        let query = supabase
          .from('attendances')
          .select('name, is_late, minutes_late, branch_id')
          .gte('check_in_time', start.toISOString())
          .lte('check_in_time', end.toISOString());

        if (selectedBranch) {
          query = query.eq('branch_id', selectedBranch);
        }

        const { data: attendances, error } = await query;

        if (error) throw error;

        // Aggregate data by person
        const aggregated: Record<string, LatenessData> = {};

        (attendances || []).forEach((attendance) => {
          if (!aggregated[attendance.name]) {
            aggregated[attendance.name] = {
              name: attendance.name,
              total_meetings: 0,
              times_late: 0,
              total_minutes_late: 0,
              average_minutes_late: 0,
            };
          }

          aggregated[attendance.name].total_meetings += 1;
          if (attendance.is_late) {
            aggregated[attendance.name].times_late += 1;
            aggregated[attendance.name].total_minutes_late += attendance.minutes_late || 0;
          }
        });

        // Calculate averages and sort by times late
        const result = Object.values(aggregated)
          .map((person) => ({
            ...person,
            average_minutes_late: person.times_late > 0 
              ? Math.round(person.total_minutes_late / person.times_late) 
              : 0,
          }))
          .sort((a, b) => b.times_late - a.times_late);

        setData(result);
      } catch (error) {
        console.error('Error fetching lateness data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchLatenessData();
  }, [selectedMonth, selectedBranch]);

  const getLatenessLevel = (timesLate: number, totalMeetings: number) => {
    const ratio = timesLate / totalMeetings;
    if (ratio >= 0.5) return { variant: "destructive" as const, text: "High" };
    if (ratio >= 0.25) return { variant: "secondary" as const, text: "Medium" };
    return { variant: "outline" as const, text: "Low" };
  };

  const totalLateInstances = data.reduce((sum, d) => sum + d.times_late, 0);
  const totalMinutesLost = data.reduce((sum, d) => sum + d.total_minutes_late, 0);
  const frequentLateComers = data.filter((d) => d.times_late >= 3).length;

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-destructive/10 rounded-lg">
                <Clock className="h-5 w-5 text-destructive" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Late Instances</p>
                <p className="text-2xl font-bold text-foreground">{totalLateInstances}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-orange-500/10 rounded-lg">
                <TrendingUp className="h-5 w-5 text-orange-500" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Minutes Lost</p>
                <p className="text-2xl font-bold text-foreground">{totalMinutesLost}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-yellow-500/10 rounded-lg">
                <AlertTriangle className="h-5 w-5 text-yellow-500" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Frequent Latecomers</p>
                <p className="text-2xl font-bold text-foreground">{frequentLateComers}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Report */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Lateness Report
              </CardTitle>
              <CardDescription>Track late arrivals per person per month</CardDescription>
            </div>
            <Select value={selectedMonth} onValueChange={setSelectedMonth}>
              <SelectTrigger className="w-full sm:w-[200px] bg-background text-foreground">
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
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : data.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <p>No attendance data for this month.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Meetings Attended</TableHead>
                    <TableHead>Times Late</TableHead>
                    <TableHead>Total Minutes Late</TableHead>
                    <TableHead>Avg. Minutes Late</TableHead>
                    <TableHead>Risk Level</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.map((person, index) => {
                    const level = getLatenessLevel(person.times_late, person.total_meetings);
                    return (
                      <TableRow key={index}>
                        <TableCell className="font-medium">{person.name}</TableCell>
                        <TableCell>{person.total_meetings}</TableCell>
                        <TableCell>
                          <span className={person.times_late > 0 ? "text-destructive font-semibold" : ""}>
                            {person.times_late}
                          </span>
                        </TableCell>
                        <TableCell>{person.total_minutes_late} min</TableCell>
                        <TableCell>{person.average_minutes_late} min</TableCell>
                        <TableCell>
                          <Badge variant={level.variant}>{level.text}</Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default LatenessReport;