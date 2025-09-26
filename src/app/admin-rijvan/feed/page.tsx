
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
import { PlusCircle, Loader2, Image as ImageIcon, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import Image from 'next/image';

const formSchema = z.object({
  imageUrl: z.string().url({ message: 'Please enter a valid image URL.' }),
  caption: z.string().min(10, { message: 'Caption must be at least 10 characters.' }),
});

type FormData = z.infer<typeof formSchema>;

const PostForm = ({ onPostAdded }: { onPostAdded: () => void }) => {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      imageUrl: '',
      caption: '',
    },
  });
  
  async function onSubmit(values: FormData) {
    setIsSubmitting(true);
    // In a real app, you would save this to Firebase Firestore
    console.log('New Post Data:', values);
    try {
      // await addPostToFirebase(values); // This function would need to be created
      await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate API call
      toast({
        title: 'Post Added!',
        description: 'Your new post has been added to the feed.',
      });
      onPostAdded();
      form.reset();
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to add post. Please try again.',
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
              name="imageUrl"
              render={({ field }) => (
                  <FormItem>
                  <FormLabel>Image URL</FormLabel>
                  <FormControl>
                      <Input placeholder="https://example.com/image.jpg" {...field} />
                  </FormControl>
                  <FormMessage />
                  </FormItem>
              )}
          />
          <FormField
              control={form.control}
              name="caption"
              render={({ field }) => (
                  <FormItem>
                  <FormLabel>Caption</FormLabel>
                  <FormControl>
                      <Textarea placeholder="Write a caption for your post..." {...field} />
                  </FormControl>
                  <FormMessage />
                  </FormItem>
              )}
          />
        <Button type="submit" className="w-full mt-4" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Add Post'}
        </Button>
      </form>
    </Form>
  );
};

const PostCard = ({ post }: { post: any }) => {
    return (
        <Card>
            <CardContent className="p-4 flex items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                    <Image 
                        src={post.imageUrl} 
                        alt="Post image" 
                        width={80} 
                        height={80} 
                        className="rounded-lg object-cover w-20 h-20" 
                    />
                    <div>
                        <p className="text-sm text-muted-foreground line-clamp-3">{post.caption}</p>
                    </div>
                </div>
                <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive">
                    <Trash2 className="w-4 h-4" />
                </Button>
            </CardContent>
        </Card>
    );
};

export default function AdminFeedPage() {
  const [posts, setPosts] = React.useState<any[]>([]); // This would come from Firebase
  const [isLoading, setIsLoading] = React.useState(true);
  const [isAddDialogOpen, setIsAddDialogOpen] = React.useState(false);

  React.useEffect(() => {
    // In a real app, you would fetch posts from Firebase here
    // For now, we just simulate loading
    setTimeout(() => {
        setIsLoading(false);
    }, 1000);
  }, []);

  const renderPostList = () => {
    if (isLoading) {
      return (
        <div className="flex justify-center items-center py-8">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      );
    }
    if (posts.length > 0) {
      return posts.map(p => <PostCard key={p.id} post={p} />)
    }
    return <p className="text-muted-foreground text-center py-8">No posts in the feed yet.</p>
  };

  return (
    <div className="flex flex-col min-h-screen bg-muted/40 pb-24">
      <AdminHeader />
      <main className="flex-1 p-4 md:p-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Manage Feed</h1>
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <PlusCircle className="mr-2 h-4 w-4" />
                Add New Post
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md w-[90%] rounded-2xl p-0">
               <div className="p-6">
                  <DialogHeader>
                    <DialogTitle>Add a New Post to the Feed</DialogTitle>
                    <DialogDescription>
                      This post will be visible to all app users immediately.
                    </DialogDescription>
                  </DialogHeader>
                  <PostForm onPostAdded={() => setIsAddDialogOpen(false)} />
                </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="space-y-4">
            {renderPostList()}
        </div>

      </main>
      <AdminBottomNavigation />
    </div>
  );
}
