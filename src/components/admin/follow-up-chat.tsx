
'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Send, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Customer, FollowUp, addFollowUp } from '@/lib/firebase/crm';
import { format, formatRelative } from 'date-fns';
import { Timestamp } from 'firebase/firestore';
import { DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface FollowUpChatProps {
    customer: Customer;
    onNewNote: () => void;
}

const formatTimestamp = (ts: Timestamp) => {
    const date = ts.toDate();
    // 'p' for time, 'P' for date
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
  
  // Scroll to bottom when component loads or notes change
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
       toast({
        title: 'Note Added',
        description: 'Your follow-up note has been saved.',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to add note.',
        variant: 'destructive',
      });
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

  return (
    <div className="flex flex-col h-full bg-background">
      <DialogHeader className="p-4 border-b">
        <DialogTitle className="text-lg font-bold">Follow-Up with {customer.name}</DialogTitle>
        <p className="text-sm text-muted-foreground !mt-1">{sortedFollowUps.length} notes</p>
      </DialogHeader>

      <ScrollArea className="flex-1" ref={scrollAreaRef}>
        <div className="p-4 space-y-4">
          {sortedFollowUps.length > 0 ? (
            sortedFollowUps.map((followUp, index) => (
              <div key={index} className="flex flex-col items-start gap-1">
                <div className="bg-muted p-3 rounded-lg max-w-[80%]">
                  <p className="text-sm whitespace-pre-wrap">{followUp.note}</p>
                </div>
                <p className="text-xs text-muted-foreground self-start ml-2">
                  {formatTimestamp(followUp.timestamp)}
                </p>
              </div>
            ))
          ) : (
            <p className="text-center text-muted-foreground py-8">No follow-up notes yet.</p>
          )}
        </div>
      </ScrollArea>
      
      <div className="p-4 border-t bg-background">
        <div className="flex items-center gap-2">
          <Input
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Type a new follow-up note..."
            disabled={isSubmitting}
          />
          <Button onClick={handleSend} disabled={isSubmitting || !newNote.trim()}>
            {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            <span className="sr-only">Send</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
