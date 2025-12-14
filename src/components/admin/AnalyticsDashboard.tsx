import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { Users, Clock, Calendar, TrendingUp, Building2, AlertTriangle } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Legend } from "recharts";
import { format, subDays, startOfWeek, endOfWeek } from "date-fns";

interface AnalyticsDashboardProps {
  selectedBranch?: string | null;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

const AnalyticsDashboard = ({ selectedBranch }: AnalyticsDashboardProps) => {
  const [stats, setStats] = useState({
    totalAttendees: 0,
    lateCount: 0,
    onTimeCount: 0,
    avgMinutesLate: 0,
    totalMeetings: 0,
    activeMeetings: 0,
  });
  const [departmentData, setDepartmentData] = useState<{ name: string; count: number }[]>([]);
  const [weeklyData, setWeeklyData] = useState<{ day: string; attendance: number; late: number }[]>([]);
  const [branchData, setBranchData] = useState<{ name: string; count: number }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      setLoading(true);
      try {
        // Fetch attendance stats
        let attendanceQuery = supabase
          .from('attendances')
          .select('is_late, minutes_late, department_id, branch_id, check_in_time');
        
        if (selectedBranch) {
          attendanceQuery = attendanceQuery.eq('branch_id', selectedBranch);
        }

        const { data: attendances } = await attendanceQuery;

        // Fetch meetings stats
        let meetingsQuery = supabase
          .from('meetings')
          .select('id, is_active');
        
        if (selectedBranch) {
          meetingsQuery = meetingsQuery.eq('branch_id', selectedBranch);
        }

        const { data: meetings } = await meetingsQuery;

        // Fetch departments for mapping
        const { data: departments } = await supabase
          .from('departments')
          .select('id, name');

        // Fetch branches for mapping
        const { data: branches } = await supabase
          .from('branches')
          .select('id, name');

        if (attendances) {
          const lateAttendees = attendances.filter(a => a.is_late);
          const totalMinutesLate = lateAttendees.reduce((sum, a) => sum + (a.minutes_late || 0), 0);

          setStats({
            totalAttendees: attendances.length,
            lateCount: lateAttendees.length,
            onTimeCount: attendances.length - lateAttendees.length,
            avgMinutesLate: lateAttendees.length > 0 ? Math.round(totalMinutesLate / lateAttendees.length) : 0,
            totalMeetings: meetings?.length || 0,
            activeMeetings: meetings?.filter(m => m.is_active).length || 0,
          });

          // Department breakdown
          const deptCounts: Record<string, number> = {};
          attendances.forEach(a => {
            const dept = departments?.find(d => d.id === a.department_id);
            const deptName = dept?.name || 'Unknown';
            deptCounts[deptName] = (deptCounts[deptName] || 0) + 1;
          });
          setDepartmentData(
            Object.entries(deptCounts)
              .map(([name, count]) => ({ name, count }))
              .sort((a, b) => b.count - a.count)
              .slice(0, 6)
          );

          // Branch breakdown (only when viewing all)
          if (!selectedBranch && branches) {
            const branchCounts: Record<string, number> = {};
            attendances.forEach(a => {
              const branch = branches.find(b => b.id === a.branch_id);
              const branchName = branch?.name || 'Unknown';
              branchCounts[branchName] = (branchCounts[branchName] || 0) + 1;
            });
            setBranchData(
              Object.entries(branchCounts)
                .map(([name, count]) => ({ name, count }))
                .sort((a, b) => b.count - a.count)
            );
          }

          // Weekly trend (last 7 days)
          const weekData: { day: string; attendance: number; late: number }[] = [];
          for (let i = 6; i >= 0; i--) {
            const date = subDays(new Date(), i);
            const dateStr = format(date, 'yyyy-MM-dd');
            const dayAttendances = attendances.filter(a => 
              a.check_in_time && a.check_in_time.startsWith(dateStr)
            );
            weekData.push({
              day: format(date, 'EEE'),
              attendance: dayAttendances.length,
              late: dayAttendances.filter(a => a.is_late).length,
            });
          }
          setWeeklyData(weekData);
        }
      } catch (error) {
        console.error('Error fetching analytics:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, [selectedBranch]);

  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-6">
              <div className="h-20 bg-muted rounded" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const latePercentage = stats.totalAttendees > 0 
    ? Math.round((stats.lateCount / stats.totalAttendees) * 100) 
    : 0;

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Attendees</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalAttendees}</div>
            <p className="text-xs text-muted-foreground">
              Across all recorded meetings
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">On-Time Rate</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {stats.totalAttendees > 0 ? 100 - latePercentage : 0}%
            </div>
            <p className="text-xs text-muted-foreground">
              {stats.onTimeCount} attendees on time
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Late Arrivals</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{stats.lateCount}</div>
            <p className="text-xs text-muted-foreground">
              Avg {stats.avgMinutesLate} min late
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Meetings</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalMeetings}</div>
            <p className="text-xs text-muted-foreground">
              {stats.activeMeetings} currently active
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Weekly Trend */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Weekly Attendance Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="day" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="attendance" stroke="#0088FE" name="Total" strokeWidth={2} />
                <Line type="monotone" dataKey="late" stroke="#FF8042" name="Late" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Department Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Attendance by Department</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={departmentData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#0088FE" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Branch Distribution (only when viewing all) */}
      {!selectedBranch && branchData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Building2 className="h-4 w-4" />
              Attendance by Branch
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={branchData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="count"
                >
                  {branchData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default AnalyticsDashboard;
