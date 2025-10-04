
'use client';

import * as React from 'react';
import AdminHeader from '@/components/admin/admin-header';
import AdminBottomNavigation from '@/components/admin/admin-bottom-navigation';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { PlusCircle, Loader2, Bell, Trash2, Edit } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { AppNotification, addNotification, deleteNotification, updateNotification } from '@/lib/firebase/notifications';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { formatDistanceToNow } from 'date-fns';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';


const formSchema = z.object({
  title: z.string().min(5, { message: 'Title must be at least 5 characters.' }),
  description: z.string().min(10, { message: 'Description must be at least 10 characters.' }),
});

type FormData = z.infer<typeof formSchema>;

const NotificationForm = ({ onSave, initialData }: { onSave: () => void; initialData?: AppNotification }) => {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: initialData?.title || '',
      description: initialData?.description || '',
    },
  });
  
  async function onSubmit(values: FormData) {
    setIsSubmitting(true);
    try {
      if (initialData?.id) {
          await updateNotification(initialData.id, values);
           toast({
                title: 'Notification Updated!',
                description: 'The notification has been successfully updated.',
           });
      } else {
          await addNotification(values);
          toast({
            title: 'Notification Sent!',
            description: 'Your notification has been sent to all users.',
          });
      }
      onSave();
      form.reset();
    } catch (error) {
      toast({
        title: 'Error',
        description: `Failed to ${initialData?.id ? 'update' : 'send'} notification. Please try again.`,
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
     <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 py-4">
          <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                  <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                      <Input placeholder="e.g., New Package Alert!" {...field} />
                  </FormControl>
                  <FormMessage />
                  </FormItem>
              )}
          />
          <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                  <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                      <Textarea placeholder="Describe the notification..." {...field} />
                  </FormControl>
                  <FormMessage />
                  </FormItem>
              )}
          />
        <Button type="submit" className="w-full mt-4" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : (initialData ? 'Save Changes' : 'Send Notification')}
        </Button>
      </form>
    </Form>
  );
};


const NotificationCard = ({ notification }: { notification: AppNotification }) => {
    const { toast } = useToast();
    const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);

    const handleDelete = async () => {
        try {
            await deleteNotification(notification.id);
            toast({
                title: 'Notification Deleted',
                description: 'The notification has been successfully deleted.',
            });
        } catch (error) {
            toast({
                title: 'Error',
                description: 'Failed to delete notification.',
                variant: 'destructive',
            });
        }
    };
    
    return (
        <Card>
            <CardContent className="p-3 flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 flex-1">
                    <div className="mt-1 bg-primary/10 text-primary p-2 rounded-lg">
                        <Bell className="w-4 h-4" />
                    </div>
                    <div className="flex-1">
                        <p className="font-bold text-sm">{notification.title}</p>
                        <p className="text-xs text-muted-foreground">{notification.description}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                           Sent {notification.timestamp ? formatDistanceToNow(notification.timestamp, { addSuffix: true }) : 'just now'}
                        </p>
                    </div>
                </div>
                 <div className="flex items-center -mr-2">
                    <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
                        <DialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-primary h-8 w-8">
                                <Edit className="w-4 h-4" />
                            </Button>
                        </DialogTrigger>
                         <DialogContent className="max-w-md w-[90%] rounded-2xl p-0">
                           <div className="p-6">
                              <DialogHeader>
                                <DialogTitle>Edit Notification</DialogTitle>
                                <DialogDescription>
                                  Update the details for this notification.
                                </DialogDescription>
                              </DialogHeader>
                              <NotificationForm initialData={notification} onSave={() => setIsEditDialogOpen(false)} />
                            </div>
                        </DialogContent>
                    </Dialog>
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive h-8 w-8">
                                <Trash2 className="w-4 h-4" />
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    This action cannot be undone. This will permanently delete the notification "{notification.title}".
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">
                                    Delete
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                 </div>
            </CardContent>
        </Card>
    );
};


export default function AdminNotificationsPage() {
  const [notifications, setNotifications] = React.useState<AppNotification[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isAddDialogOpen, setIsAddDialogOpen] = React.useState(false);

  React.useEffect(() => {
    setIsLoading(true);
    const notificationsCollection = collection(db, 'notifications');
    const q = query(notificationsCollection, orderBy('timestamp', 'desc'));

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const allNotifications = querySnapshot.docs.map(doc => {
          const data = doc.data();
          return {
            id: doc.id,
            ...data,
            timestamp: data.timestamp?.toDate(), // Convert Firestore Timestamp to JS Date
          } as AppNotification;
      });
      setNotifications(allNotifications);
      setIsLoading(false);
    }, (error) => {
      console.error("Error fetching notifications in real-time: ", error);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const renderNotificationList = () => {
    if (isLoading) {
      return (
        <div className="flex justify-center items-center py-8">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      );
    }
    if (notifications.length > 0) {
      return notifications.map(n => <NotificationCard key={n.id} notification={n} />)
    }
    return <p className="text-muted-foreground text-center py-8">No notifications sent yet.</p>
  };

  return (
    <div className="flex flex-col min-h-screen bg-muted/40 pb-24">
      <AdminHeader />
      <main className="flex-1 p-4 md:p-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Manage Notifications</h1>
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <PlusCircle className="mr-2 h-4 w-4" />
                Send Notification
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md w-[90%] rounded-2xl p-0">
               <div className="p-6">
                  <DialogHeader>
                    <DialogTitle>Send a New Notification</DialogTitle>
                    <DialogDescription>
                      This will be sent to all app users immediately.
                    </DialogDescription>
                  </DialogHeader>
                  <NotificationForm onSave={() => setIsAddDialogOpen(false)} />
                </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="space-y-4">
            {renderNotificationList()}
        </div>

      </main>
      <AdminBottomNavigation />
    </div>
  );
}
