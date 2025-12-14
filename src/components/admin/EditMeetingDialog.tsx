import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

interface EditMeetingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  meeting: {
    id: string;
    conductor_name: string;
    conductor_position: string | null;
  } | null;
  onSuccess: () => void;
}

const EditMeetingDialog = ({ open, onOpenChange, meeting, onSuccess }: EditMeetingDialogProps) => {
  const { toast } = useToast();
  const [conductorName, setConductorName] = useState("");
  const [conductorPosition, setConductorPosition] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (meeting) {
      setConductorName(meeting.conductor_name);
      setConductorPosition(meeting.conductor_position || "");
    }
  }, [meeting]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!meeting) return;

    setIsSubmitting(true);
    try {
      const { error } = await supabase
        .from('meetings')
        .update({
          conductor_name: conductorName.trim(),
          conductor_position: conductorPosition.trim() || null,
        })
        .eq('id', meeting.id);

      if (error) throw error;

      toast({
        title: "Conductor Updated",
        description: "The meeting conductor has been updated.",
      });

      onOpenChange(false);
      onSuccess();
    } catch (error) {
      console.error('Error updating meeting:', error);
      toast({
        title: "Error",
        description: "Failed to update meeting.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Conductor</DialogTitle>
          <DialogDescription>Update the meeting conductor information</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="conductor_name">Conductor Name *</Label>
            <Input
              id="conductor_name"
              value={conductorName}
              onChange={(e) => setConductorName(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="conductor_position">Conductor Position</Label>
            <Input
              id="conductor_position"
              value={conductorPosition}
              onChange={(e) => setConductorPosition(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting || !conductorName.trim()}>
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Save Changes
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default EditMeetingDialog;