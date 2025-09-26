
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
import { addPost, deletePost, Post } from '@/lib/firebase/posts';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { formatDistanceToNow } from 'date-fns';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';


const formSchema = z.object({
  imageUrl: z.string().url({ message: 'Please enter a valid image URL.' }),
  caption: z.string().min(10, { message: 'Caption must be at least 10 characters.' }),
  location: z.string().min(3, { message: 'Location must be at least 3 characters.' }),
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
      location: '',
    },
  });
  
  async function onSubmit(values: FormData) {
    setIsSubmitting(true);
    try {
      const postData = {
          ...values,
          username: 'Rizvan Khalifa',
          userAvatar: 'https://github.com/shadcn.png'
      };
      await addPost(postData);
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
           <FormField
              control={form.control}
              name="location"
              render={({ field }) => (
                  <FormItem>
                  <FormLabel>Location</FormLabel>
                  <FormControl>
                      <Input placeholder="e.g., Dal Lake, Kashmir" {...field} />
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

const PostCard = ({ post }: { post: Post }) => {
    const { toast } = useToast();

    const handleDelete = async () => {
        try {
            await deletePost(post.id);
            toast({
                title: 'Post Deleted',
                description: 'The post has been successfully deleted.',
            });
        } catch (error) {
            toast({
                title: 'Error',
                description: 'Failed to delete post.',
                variant: 'destructive',
            });
        }
    };
    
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
                        <p className="text-xs text-muted-foreground mt-2">
                           Posted {post.timestamp ? formatDistanceToNow(post.timestamp, { addSuffix: true }) : 'just now'}
                        </p>
                    </div>
                </div>
                <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive">
                            <Trash2 className="w-4 h-4" />
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                                This action cannot be undone. This will permanently delete this post.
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
            </CardContent>
        </Card>
    );
};

export default function AdminFeedPage() {
  const [posts, setPosts] = React.useState<Post[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isAddDialogOpen, setIsAddDialogOpen] = React.useState(false);

  React.useEffect(() => {
    setIsLoading(true);
    const postsCollection = collection(db, 'posts');
    const q = query(postsCollection, orderBy('timestamp', 'desc'));

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const allPosts = querySnapshot.docs.map(doc => {
          const data = doc.data();
          return {
            id: doc.id,
            ...data,
            timestamp: data.timestamp?.toDate(),
          } as Post;
      });
      setPosts(allPosts);
      setIsLoading(false);
    }, (error) => {
      console.error("Error fetching posts in real-time: ", error);
      setIsLoading(false);
    });

    return () => unsubscribe();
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
