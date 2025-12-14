import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, Loader2, Users, Search } from "lucide-react";

interface Employee {
  id: string;
  name: string;
  employee_id: string | null;
  branch_id: string;
  department_id: string | null;
  position_id: string | null;
  is_active: boolean;
  created_at: string;
}

interface Branch {
  id: string;
  name: string;
}

interface Department {
  id: string;
  name: string;
}

interface Position {
  id: string;
  name: string;
}

const ManageEmployees = () => {
  const { toast } = useToast();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterBranch, setFilterBranch] = useState<string>("all");

  const [formData, setFormData] = useState({
    name: "",
    employee_id: "",
    branch_id: "",
    department_id: "",
    position_id: "",
    is_active: true,
  });

  const fetchData = async () => {
    setLoading(true);
    const [empRes, branchRes, deptRes, posRes] = await Promise.all([
      supabase.from('employees').select('*').order('name'),
      supabase.from('branches').select('id, name').order('name'),
      supabase.from('departments').select('id, name').order('name'),
      supabase.from('positions').select('id, name').order('name'),
    ]);

    if (empRes.data) setEmployees(empRes.data);
    if (branchRes.data) setBranches(branchRes.data);
    if (deptRes.data) setDepartments(deptRes.data);
    if (posRes.data) setPositions(posRes.data);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleOpenDialog = (employee?: Employee) => {
    if (employee) {
      setEditingEmployee(employee);
      setFormData({
        name: employee.name,
        employee_id: employee.employee_id || "",
        branch_id: employee.branch_id,
        department_id: employee.department_id || "",
        position_id: employee.position_id || "",
        is_active: employee.is_active,
      });
    } else {
      setEditingEmployee(null);
      setFormData({
        name: "",
        employee_id: "",
        branch_id: "",
        department_id: "",
        position_id: "",
        is_active: true,
      });
    }
    setIsDialogOpen(true);
  };

  const handleSave = async () => {
    if (!formData.name.trim() || !formData.branch_id) {
      toast({ title: "Error", description: "Name and branch are required", variant: "destructive" });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: formData.name.trim(),
        employee_id: formData.employee_id.trim() || null,
        branch_id: formData.branch_id,
        department_id: formData.department_id || null,
        position_id: formData.position_id || null,
        is_active: formData.is_active,
      };

      if (editingEmployee) {
        const { error } = await supabase
          .from('employees')
          .update(payload)
          .eq('id', editingEmployee.id);

        if (error) throw error;
        toast({ title: "Success", description: "Employee updated successfully" });
      } else {
        const { error } = await supabase
          .from('employees')
          .insert(payload);

        if (error) throw error;
        toast({ title: "Success", description: "Employee added successfully" });
      }

      setIsDialogOpen(false);
      fetchData();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (employee: Employee) => {
    if (!confirm(`Are you sure you want to delete "${employee.name}"?`)) return;

    try {
      const { error } = await supabase
        .from('employees')
        .delete()
        .eq('id', employee.id);

      if (error) throw error;
      toast({ title: "Success", description: "Employee deleted successfully" });
      fetchData();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const getBranchName = (branchId: string) => branches.find(b => b.id === branchId)?.name || "Unknown";
  const getDeptName = (deptId: string | null) => deptId ? departments.find(d => d.id === deptId)?.name || "-" : "-";
  const getPosName = (posId: string | null) => posId ? positions.find(p => p.id === posId)?.name || "-" : "-";

  const filteredEmployees = employees.filter(emp => {
    const matchesSearch = emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (emp.employee_id?.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesBranch = filterBranch === "all" || emp.branch_id === filterBranch;
    return matchesSearch && matchesBranch;
  });

  return (
    <Card className="col-span-full">
      <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <CardTitle className="flex items-center gap-2">
          <Users className="h-5 w-5" />
          Manage Employees
        </CardTitle>
        <Button onClick={() => handleOpenDialog()} size="sm">
          <Plus className="h-4 w-4 mr-2" />
          Add Employee
        </Button>
      </CardHeader>
      <CardContent>
        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name or ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={filterBranch} onValueChange={setFilterBranch}>
            <SelectTrigger className="w-full sm:w-[180px]">
              <SelectValue placeholder="Filter by branch" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Branches</SelectItem>
              {branches.map((branch) => (
                <SelectItem key={branch.id} value={branch.id}>{branch.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {loading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : filteredEmployees.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">
            {searchTerm || filterBranch !== "all" ? "No employees match your filters" : "No employees found. Add your first employee!"}
          </p>
        ) : (
          <>
            {/* Mobile Card View */}
            <div className="block sm:hidden space-y-3">
              {filteredEmployees.map((emp) => (
                <div key={emp.id} className="border rounded-lg p-3 bg-card">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{emp.name}</p>
                      <p className="text-xs text-muted-foreground">{emp.employee_id || "No ID"}</p>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-xs shrink-0 ${emp.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {emp.is_active ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <div className="mt-2 text-xs text-muted-foreground space-y-1">
                    <p><span className="font-medium">Branch:</span> {getBranchName(emp.branch_id)}</p>
                    <p><span className="font-medium">Dept:</span> {getDeptName(emp.department_id)}</p>
                    <p><span className="font-medium">Position:</span> {getPosName(emp.position_id)}</p>
                  </div>
                  <div className="flex gap-1 mt-2 pt-2 border-t">
                    <Button variant="outline" size="sm" className="flex-1" onClick={() => handleOpenDialog(emp)}>
                      <Pencil className="h-3 w-3 mr-1" />
                      Edit
                    </Button>
                    <Button variant="outline" size="sm" className="text-destructive" onClick={() => handleDelete(emp)}>
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
            
            {/* Desktop Table View */}
            <div className="hidden sm:block overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Employee ID</TableHead>
                    <TableHead>Branch</TableHead>
                    <TableHead className="hidden md:table-cell">Department</TableHead>
                    <TableHead className="hidden md:table-cell">Position</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-[100px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredEmployees.map((emp) => (
                    <TableRow key={emp.id}>
                      <TableCell className="font-medium">{emp.name}</TableCell>
                      <TableCell>{emp.employee_id || "-"}</TableCell>
                      <TableCell>{getBranchName(emp.branch_id)}</TableCell>
                      <TableCell className="hidden md:table-cell">{getDeptName(emp.department_id)}</TableCell>
                      <TableCell className="hidden md:table-cell">{getPosName(emp.position_id)}</TableCell>
                      <TableCell>
                        <span className={`px-2 py-1 rounded-full text-xs ${emp.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                          {emp.is_active ? "Active" : "Inactive"}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon" onClick={() => handleOpenDialog(emp)}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(emp)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
        <p className="text-sm text-muted-foreground mt-4">
          Total: {filteredEmployees.length} employee{filteredEmployees.length !== 1 ? 's' : ''}
        </p>
      </CardContent>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingEmployee ? "Edit Employee" : "Add Employee"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>Full Name *</Label>
              <Input
                placeholder="Enter full name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div>
              <Label>Employee ID / Badge Number</Label>
              <Input
                placeholder="e.g., EMP001"
                value={formData.employee_id}
                onChange={(e) => setFormData({ ...formData, employee_id: e.target.value })}
              />
            </div>
            <div>
              <Label>Branch *</Label>
              <Select value={formData.branch_id} onValueChange={(val) => setFormData({ ...formData, branch_id: val })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select branch" />
                </SelectTrigger>
                <SelectContent>
                  {branches.map((branch) => (
                    <SelectItem key={branch.id} value={branch.id}>{branch.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Department</Label>
              <Select value={formData.department_id} onValueChange={(val) => setFormData({ ...formData, department_id: val })}>
                <SelectTrigger>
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
              <Label>Position</Label>
              <Select value={formData.position_id} onValueChange={(val) => setFormData({ ...formData, position_id: val })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select position" />
                </SelectTrigger>
                <SelectContent>
                  {positions.map((pos) => (
                    <SelectItem key={pos.id} value={pos.id}>{pos.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {editingEmployee ? "Update" : "Add Employee"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
};

export default ManageEmployees;
