
'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Send, Loader2, Copy, MessageSquare, Sparkles } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Customer, addFollowUp } from '@/lib/firebase/crm';
import { formatRelative } from 'date-fns';
import { Timestamp } from 'firebase/firestore';
import { DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { FOLLOWUP_SEQUENCES, FollowUpTemplate } from '@/lib/constants/followup-templates';
import { cn } from '@/lib/utils';

interface FollowUpChatProps {
    customer: Customer;
    onNewNote: () => void;
}

const formatTimestamp = (ts: Timestamp) => {
    if (!ts) return 'just now';
    const date = ts.toDate();
    return formatRelative(date, new Date());
};

export default function FollowUpChat({ customer, onNewNote }: FollowUpChatProps) {
  const { toast } = useToast();
  const [newNote, setNewNote] = React.useState('');
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const scrollAreaRef = React.useRef<HTMLDivElement>(null);

  const sortedFollowUps = React.useMemo(() => {
    if (!customer.followUps) return [];
    return [...customer.followUps].sort((a, b) => a.timestamp.toMillis() - b.timestamp.toMillis());
  }, [customer.followUps]);
  
  React.useEffect(() => {
    if (scrollAreaRef.current) {
        const viewport = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
        if (viewport) {
            viewport.scrollTop = viewport.scrollHeight;
        }
    }
  }, [sortedFollowUps]);

  const handleSend = async () => {
    if (!newNote.trim()) return;
    setIsSubmitting(true);
    try {
      await addFollowUp(customer.id, newNote);
      setNewNote('');
      onNewNote();
       toast({ title: 'Note Added' });
    } catch (error) {
      toast({ title: 'Error', variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleKeyPress = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        handleSend();
    }
  };

  const handleTemplateAction = async (template: FollowUpTemplate, mode: 'whatsapp' | 'copy') => {
    const personalizedMessage = template.message.replace('{name}', customer.name);
    
    if (mode === 'copy') {
        await navigator.clipboard.writeText(personalizedMessage);
        toast({ title: 'Template Copied' });
    } else {
        const whatsappUrl = `https://wa.me/${customer.whatsappNumber}?text=${encodeURIComponent(personalizedMessage)}`;
        window.open(whatsappUrl, '_blank');
        toast({ title: 'Opening WhatsApp' });
    }

    const logNote = `[${template.title}]\n\nSent: ${personalizedMessage}`;
    setIsSubmitting(true);
    try {
        await addFollowUp(customer.id, logNote);
        onNewNote();
    } catch (e) {
        console.error(e);
    } finally {
        setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white overflow-x-hidden">
      {/* PROFESSIONAL SLATE HEADER (COMPACT) */}
      <DialogHeader className="p-4 border-b bg-slate-50/80">
        <DialogTitle className="text-sm font-black text-slate-800 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-emerald-600" />
            Follow-Up Assistant
        </DialogTitle>
        <div className="flex items-center gap-2 !mt-0.5">
            <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded uppercase tracking-widest">{customer.name}</span>
        </div>
      </DialogHeader>

      <ScrollArea className="flex-1 bg-slate-50/20" ref={scrollAreaRef}>
        <div className="p-3 space-y-3 max-w-full">
          {sortedFollowUps.length > 0 ? (
            sortedFollowUps.map((followUp, index) => (
              <div key={index} className="flex flex-col items-start gap-1 w-full max-w-full overflow-hidden">
                <div className={cn(
                    "p-3 rounded-2xl max-w-[95%] border shadow-sm w-fit",
                    followUp.note.includes('[') ? "bg-emerald-50/30 border-emerald-100" : "bg-white border-slate-100"
                )}>
                  <p className="text-[12px] font-medium text-slate-700 whitespace-pre-wrap leading-relaxed break-words">
                    {followUp.note}
                  </p>
                </div>
                <p className="text-[8px] font-black uppercase text-slate-300 ml-2 tracking-widest">
                  {formatTimestamp(followUp.timestamp)}
                </p>
              </div>
            ))
          ) : (
            <div className="text-center py-20 text-slate-400 font-bold text-xs uppercase tracking-widest">No history found</div>
          )}
        </div>
      </ScrollArea>
      
      <div className="p-3 pb-24 border-t bg-white space-y-4 max-w-full overflow-hidden">
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <h4 className="text-[9px] font-black text-slate-400 uppercase tracking-widest pl-1">Templates</h4>
                <div className="h-px flex-1 bg-slate-100 mx-3" />
            </div>
            
            <ScrollArea className="w-full">
                <div className="flex gap-3 pb-3">
                    {FOLLOWUP_SEQUENCES.map((tpl) => (
                        <div key={tpl.id} className="inline-block min-w-[240px] max-w-[240px] bg-slate-50 p-3 rounded-xl border border-slate-100 group/tpl relative overflow-hidden">
                            <div className="flex justify-between items-center mb-2">
                                <span className="text-[8px] font-black text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded uppercase">Step {tpl.id}</span>
                                <div className="flex gap-1">
                                    <Button variant="ghost" size="icon" className="h-7 w-7 bg-white hover:bg-slate-100 rounded-lg shadow-sm" onClick={() => handleTemplateAction(tpl, 'copy')}>
                                        <Copy className="h-3 w-3 text-slate-400" />
                                    </Button>
                                    <Button variant="ghost" size="icon" className="h-7 w-7 bg-emerald-500 text-white hover:bg-emerald-600 rounded-lg shadow-md" onClick={() => handleTemplateAction(tpl, 'whatsapp')}>
                                        <MessageSquare className="h-3 w-3" />
                                    </Button>
                                </div>
                            </div>
                            <h5 className="text-[11px] font-black text-slate-800 mb-1 truncate">{tpl.title}</h5>
                            <p className="text-[10px] text-slate-500 font-medium line-clamp-2 leading-tight italic">
                                "{tpl.message.replace('{name}', customer.name)}"
                            </p>
                        </div>
                    ))}
                </div>
                <ScrollBar orientation="horizontal" className="bg-slate-100 h-1.5" />
            </ScrollArea>
        </div>

        <div className="flex items-center gap-2">
          <Input
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Write a note..."
            className="flex-1 h-10 rounded-xl bg-slate-50 border-none font-bold text-slate-700 text-xs px-4"
            disabled={isSubmitting}
          />
          <Button onClick={handleSend} disabled={isSubmitting || !newNote.trim()} className="h-10 w-10 rounded-xl bg-slate-900 text-white hover:bg-black shadow-lg">
            {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </Button>
        </div>
      </div>
    </div>
  );
}
