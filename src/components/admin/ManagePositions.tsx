import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, Loader2, Briefcase } from "lucide-react";

interface Position {
  id: string;
  name: string;
  created_at: string;
}

const ManagePositions = () => {
  const { toast } = useToast();
  const [positions, setPositions] = useState<Position[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingPos, setEditingPos] = useState<Position | null>(null);
  const [posName, setPosName] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchPositions = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('positions')
      .select('*')
      .order('name');
    
    if (error) {
      toast({ title: "Error", description: "Failed to fetch positions", variant: "destructive" });
    } else {
      setPositions(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchPositions();
  }, []);

  const handleOpenDialog = (pos?: Position) => {
    if (pos) {
      setEditingPos(pos);
      setPosName(pos.name);
    } else {
      setEditingPos(null);
      setPosName("");
    }
    setIsDialogOpen(true);
  };

  const handleSave = async () => {
    if (!posName.trim()) {
      toast({ title: "Error", description: "Position name is required", variant: "destructive" });
      return;
    }

    setSaving(true);
    try {
      if (editingPos) {
        const { error } = await supabase
          .from('positions')
          .update({ name: posName.trim() })
          .eq('id', editingPos.id);

        if (error) throw error;
        toast({ title: "Success", description: "Position updated successfully" });
      } else {
        const { error } = await supabase
          .from('positions')
          .insert({ name: posName.trim() });

        if (error) throw error;
        toast({ title: "Success", description: "Position created successfully" });
      }

      setIsDialogOpen(false);
      fetchPositions();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (pos: Position) => {
    if (!confirm(`Are you sure you want to delete "${pos.name}"?`)) return;

    try {
      const { error } = await supabase
        .from('positions')
        .delete()
        .eq('id', pos.id);

      if (error) throw error;
      toast({ title: "Success", description: "Position deleted successfully" });
      fetchPositions();
    } catch (error: any) {
      toast({ 
        title: "Error", 
        description: "Cannot delete position that has associated records", 
        variant: "destructive" 
      });
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          <Briefcase className="h-5 w-5" />
          Manage Positions
        </CardTitle>
        <Button onClick={() => handleOpenDialog()} size="sm">
          <Plus className="h-4 w-4 mr-2" />
          Add Position
        </Button>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : positions.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">No positions found</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead className="w-[100px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {positions.map((pos) => (
                <TableRow key={pos.id}>
                  <TableCell className="font-medium">{pos.name}</TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button variant="ghost" size="icon" onClick={() => handleOpenDialog(pos)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(pos)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingPos ? "Edit Position" : "Add Position"}</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <Input
              placeholder="Position name"
              value={posName}
              onChange={(e) => setPosName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSave()}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {editingPos ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
};

export default ManagePositions;
