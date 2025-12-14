import { useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

const MEETING_DURATION_MINUTES = 90; // 1 hour 30 minutes

export const useMeetingAutoEnd = () => {
  const { toast } = useToast();

  const checkAndManageMeetings = useCallback(async () => {
    try {
      // Get all meetings that are scheduled for today or are active
      const today = new Date().toISOString().split('T')[0];
      const { data: meetings, error } = await supabase
        .from('meetings')
        .select('id, scheduled_date, scheduled_time, duration_minutes, title, is_active, ended_at')
        .or(`scheduled_date.eq.${today},is_active.eq.true`);

      if (error) {
        console.error('Error fetching meetings:', error);
        return;
      }

      if (!meetings || meetings.length === 0) return;

      const now = new Date();

      for (const meeting of meetings) {
        const meetingStartDateTime = new Date(`${meeting.scheduled_date}T${meeting.scheduled_time}`);
        const duration = meeting.duration_minutes || MEETING_DURATION_MINUTES;
        const meetingEndDateTime = new Date(meetingStartDateTime.getTime() + duration * 60 * 1000);

        // Auto-start: If current time >= start time and meeting hasn't ended yet and not active
        if (!meeting.is_active && !meeting.ended_at && now >= meetingStartDateTime && now < meetingEndDateTime) {
          // Deactivate any other active meetings first
          await supabase
            .from('meetings')
            .update({ is_active: false, ended_at: new Date().toISOString() })
            .eq('is_active', true)
            .neq('id', meeting.id);

          // Start this meeting
          const { error: startError } = await supabase
            .from('meetings')
            .update({ is_active: true })
            .eq('id', meeting.id);

          if (!startError) {
            console.log(`Meeting "${meeting.title}" automatically started`);
            toast({
              title: "Meeting Started",
              description: `"${meeting.title}" has automatically started.`,
            });
          }
        }

        // Auto-end: If current time >= end time and meeting is still active
        if (meeting.is_active && now >= meetingEndDateTime) {
          const { error: endError } = await supabase
            .from('meetings')
            .update({ is_active: false, ended_at: new Date().toISOString() })
            .eq('id', meeting.id);

          if (!endError) {
            console.log(`Meeting "${meeting.title}" automatically ended`);
            toast({
              title: "Meeting Ended",
              description: `"${meeting.title}" has automatically ended.`,
            });
          }
        }
      }
    } catch (err) {
      console.error('Error in meeting management:', err);
    }
  }, [toast]);

  useEffect(() => {
    // Check immediately on mount
    checkAndManageMeetings();

    // Check every 30 seconds
    const interval = setInterval(checkAndManageMeetings, 30000);

    return () => clearInterval(interval);
  }, [checkAndManageMeetings]);

  return { checkAndManageMeetings };
};
