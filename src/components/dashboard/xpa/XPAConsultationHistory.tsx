import { useState, useEffect } from "react";
import { format } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Loader2, FileText, Brain, Pill, ArrowRightLeft, Stethoscope,
  ChevronDown, ChevronUp, Clock,
} from "lucide-react";
import ReactMarkdown from "react-markdown";

interface ConsultationNote {
  id: string;
  note_type: string;
  content: string;
  chief_complaint: string | null;
  language: string | null;
  created_at: string;
  metadata: any;
}

interface XPAConsultationHistoryProps {
  patientId: string;
  patientName: string;
}

const noteTypeConfig: Record<string, { label: string; icon: any; color: string }> = {
  soap_note: { label: "SOAP Note", icon: FileText, color: "text-blue-600" },
  differential_diagnosis: { label: "Differential Dx", icon: Brain, color: "text-purple-600" },
  prescription: { label: "Prescription", icon: Pill, color: "text-green-600" },
  referral: { label: "Referral", icon: ArrowRightLeft, color: "text-orange-600" },
  freeform: { label: "AI Chat", icon: Stethoscope, color: "text-primary" },
};

const XPAConsultationHistory = ({ patientId, patientName }: XPAConsultationHistoryProps) => {
  const [notes, setNotes] = useState<ConsultationNote[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    const fetchHistory = async () => {
      setIsLoading(true);
      const { data, error } = await supabase
        .from("consultation_notes")
        .select("id, note_type, content, chief_complaint, language, created_at, metadata")
        .eq("patient_id", patientId)
        .order("created_at", { ascending: false })
        .limit(50);

      if (!error && data) {
        setNotes(data);
      }
      setIsLoading(false);
    };
    fetchHistory();
  }, [patientId]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-5 h-5 animate-spin text-primary" />
      </div>
    );
  }

  if (notes.length === 0) {
    return (
      <div className="flex flex-col items-center py-8 text-center">
        <Clock className="w-10 h-10 text-muted-foreground/30 mb-3" />
        <p className="text-sm text-muted-foreground">
          No previous consultation notes for {patientName}
        </p>
      </div>
    );
  }

  return (
    <ScrollArea className="h-[500px]">
      <div className="space-y-2 pr-3">
        {notes.map((note) => {
          const config = noteTypeConfig[note.note_type] || noteTypeConfig.freeform;
          const Icon = config.icon;
          const isExpanded = expandedId === note.id;

          return (
            <Card key={note.id} className="cursor-pointer" onClick={() => setExpandedId(isExpanded ? null : note.id)}>
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Icon className={`w-4 h-4 ${config.color}`} />
                    <span className="text-sm font-medium">{config.label}</span>
                    {note.chief_complaint && (
                      <span className="text-xs text-muted-foreground truncate max-w-[200px]">
                        — {note.chief_complaint}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-muted-foreground">
                      {format(new Date(note.created_at), "MMM d, h:mm a")}
                    </span>
                    {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </div>
                </div>
                {isExpanded && (
                  <div className="mt-3 pt-3 border-t prose prose-sm dark:prose-invert max-w-none">
                    <ReactMarkdown>{note.content}</ReactMarkdown>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </ScrollArea>
  );
};

export default XPAConsultationHistory;
