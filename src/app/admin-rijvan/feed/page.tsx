
'use client';

import * as React from 'react';
import AdminHeader from '@/components/admin/admin-header';
import AdminBottomNavigation from '@/components/admin/admin-bottom-navigation';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { PlusCircle, Loader2, Trash2, X, Edit, MoreVertical, Pin, PinOff } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { addPost, deletePost, Post, updatePost } from '@/lib/firebase/posts';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { formatDistanceToNow } from 'date-fns';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import PostCard from '@/components/post-card';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { transformGoogleDriveUrl } from '@/lib/utils';


const formSchema = z.object({
  caption: z.string().min(1, { message: 'Caption cannot be empty.' }),
  imageUrl: z.string().url({ message: 'Please enter a valid image URL.' }).optional().or(z.literal('')),
  youtubeUrl: z.string().url({ message: 'Please enter a valid YouTube URL.' }).optional().or(z.literal('')),
  location: z.string().min(3, { message: 'Location must be at least 3 characters.' }),
  poll: z.object({
    question: z.string().optional(),
    options: z.array(z.object({ text: z.string().min(1) })),
  }).optional(),
});

type FormData = z.infer<typeof formSchema>;

const PostForm = ({ onPostAdded, initialData }: { onPostAdded: () => void; initialData?: Post }) => {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const defaultValues = {
      caption: initialData?.caption || '',
      imageUrl: initialData?.imageUrl || '',
      youtubeUrl: initialData?.youtubeUrl || '',
      location: initialData?.location || '',
      poll: {
          question: initialData?.poll?.question || '',
          options: initialData?.poll?.options.map(opt => ({ text: opt.text })) || []
      }
  };

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues,
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "poll.options",
  });
  
  const [showPollFields, setShowPollFields] = React.useState(!!initialData?.poll);

  React.useEffect(() => {
    if (showPollFields && fields.length === 0) {
      append({ text: '' });
      append({ text: '' });
    }
  }, [showPollFields, fields, append]);
  
  async function onSubmit(values: FormData) {
    if (!values.caption && !values.imageUrl && !values.poll?.question && !values.youtubeUrl) {
      toast({
        title: 'Empty Post',
        description: 'Please add a caption, an image, a video or a poll.',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const postData: any = {
          caption: values.caption,
          location: values.location,
          username: 'Rizvan Khalifa',
          userAvatar: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgsO6gOjcslFEFtLtTeqcVmqegXU7MBDFUlSVVXjibIvpg6GFIALdU5eTYBnw5jdJuxJAG753iL6cA0ZuaDsRJqN3rQwqEnqUqaSBuDuIkekZNJjJ0h2J5kQiJML8k5aWn4-LZUsXddFJyNiZNNwUv0liu0Ysiwdo4S-RYV7GJ0gtHSE5J0vYofs223NNU/s1434/1000296855.png'
      };

      if (values.imageUrl) {
        postData.imageUrl = transformGoogleDriveUrl(values.imageUrl);
      }
      
      if (values.youtubeUrl) {
        postData.youtubeUrl = values.youtubeUrl;
      }

      if (values.poll && values.poll.question && values.poll.options && values.poll.options.length > 0 && values.poll.options.some(opt => opt.text)) {
        postData.poll = {
          question: values.poll.question,
          options: values.poll.options.filter(opt => opt.text).map(opt => ({ text: opt.text, votes: (initialData?.poll?.options.find(o => o.text === opt.text)?.votes || 0) }))
        };
      }
      
      if (initialData?.id) {
          await updatePost(initialData.id, postData);
          toast({
            title: 'Post Updated!',
            description: 'The post has been successfully updated.',
          });
      } else {
          await addPost(postData);
          toast({
            title: 'Post Added!',
            description: 'Your new post has been added to the feed.',
          });
      }
      
      onPostAdded();
      form.reset(defaultValues); // Reset with defaults to avoid issues
      setShowPollFields(false);
      remove();
    } catch (error) {
      console.error("Post submission error: ", error);
      toast({
        title: 'Error',
        description: `Failed to ${initialData?.id ? 'update' : 'add'} post. Please try again.`,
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
              name="caption"
              render={({ field }) => (
                  <FormItem>
                  <FormLabel>Caption</FormLabel>
                  <FormControl>
                      <Textarea placeholder="What's on your mind?" {...field} />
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
          <FormField
              control={form.control}
              name="imageUrl"
              render={({ field }) => (
                  <FormItem>
                  <FormLabel>Image URL (Optional)</FormLabel>
                  <FormControl>
                      <Input placeholder="https://example.com/image.jpg" {...field} />
                  </FormControl>
                  <FormMessage />
                  </FormItem>
              )}
          />
          <FormField
              control={form.control}
              name="youtubeUrl"
              render={({ field }) => (
                  <FormItem>
                  <FormLabel>YouTube Video URL (Optional)</FormLabel>
                  <FormControl>
                      <Input placeholder="https://www.youtube.com/watch?v=..." {...field} />
                  </FormControl>
                  <FormMessage />
                  </FormItem>
              )}
          />
          
          {!showPollFields && (
            <Button type="button" variant="outline" onClick={() => setShowPollFields(true)}>
              Add Poll
            </Button>
          )}

          {showPollFields && (
            <div className="space-y-4 rounded-lg border p-4">
                <div className="flex items-center justify-between">
                    <h3 className="text-lg font-medium">Create a Poll</h3>
                    <Button type="button" variant="ghost" size="icon" onClick={() => {
                        setShowPollFields(false);
                        form.setValue('poll.question', '');
                        form.setValue('poll.options', []);
                        remove();
                    }}>
                        <X className="h-4 w-4" />
                    </Button>
                </div>
                
                 <FormField
                    control={form.control}
                    name="poll.question"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Poll Question</FormLabel>
                        <FormControl>
                            <Input placeholder="What do you want to ask?" {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                />
                
                {fields.map((field, index) => (
                   <FormField
                        key={field.id}
                        control={form.control}
                        name={`poll.options.${index}.text`}
                        render={({ field }) => (
                        <FormItem>
                            <FormLabel>Option {index + 1}</FormLabel>
                             <div className="flex items-center gap-2">
                                <FormControl>
                                    <Input placeholder={`Option ${index + 1}`} {...field} />
                                </FormControl>
                                {fields.length > 2 && (
                                    <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)}>
                                        <Trash2 className="h-4 w-4 text-destructive" />
                                    </Button>
                                )}
                            </div>
                            <FormMessage />
                        </FormItem>
                        )}
                    />
                ))}

                {fields.length < 4 && (
                     <Button type="button" variant="secondary" size="sm" onClick={() => append({ text: '' })}>
                        Add Option
                    </Button>
                )}
            </div>
          )}

        <Button type="submit" className="w-full mt-4" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : (initialData ? 'Save Changes' : 'Add Post')}
        </Button>
      </form>
    </Form>
  );
};

const AdminPostCard = ({ post }: { post: Post }) => {
    const { toast } = useToast();
    const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);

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
    
    const handlePinToggle = async () => {
        try {
            const newPinStatus = !post.isPinned;
            await updatePost(post.id, { isPinned: newPinStatus });
            toast({
                title: `Post ${newPinStatus ? 'Pinned' : 'Unpinned'}`,
                description: `The post has been successfully ${newPinStatus ? 'pinned' : 'unpinned'}.`,
            });
        } catch (error) {
             toast({
                title: 'Error',
                description: 'Failed to update pin status.',
                variant: 'destructive',
            });
        }
    };

    return (
        <Card>
            <CardContent className="p-3">
                <div className="flex items-start justify-between">
                    <div className="flex-1">
                        {post.isPinned && <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2 pl-4"><Pin className="w-4 h-4" /> Pinned Post</div>}
                        <PostCard post={post} isadmin/>
                        <p className="text-xs text-muted-foreground mt-2 pl-4">
                           Posted {post.timestamp ? formatDistanceToNow(post.timestamp, { addSuffix: true }) : 'just now'}
                        </p>
                    </div>
                     <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                    <MoreVertical className="h-4 w-4" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                <DropdownMenuItem onSelect={handlePinToggle}>
                                    {post.isPinned ? <PinOff className="mr-2 h-4 w-4" /> : <Pin className="mr-2 h-4 w-4" />}
                                    <span>{post.isPinned ? 'Unpin' : 'Pin'}</span>
                                </DropdownMenuItem>
                                <DialogTrigger asChild>
                                    <DropdownMenuItem>
                                        <Edit className="mr-2 h-4 w-4" />
                                        <span>Edit</span>
                                    </DropdownMenuItem>
                                </DialogTrigger>
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                      <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-red-500">
                                        <Trash2 className="mr-2 h-4 w-4" />
                                        <span>Delete</span>
                                      </DropdownMenuItem>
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
                            </DropdownMenuContent>
                        </DropdownMenu>
                        <DialogContent className="max-w-md w-[90%] max-h-[90vh] overflow-y-auto rounded-2xl p-0">
                           <div className="p-6">
                              <DialogHeader>
                                <DialogTitle>Edit Post</DialogTitle>
                                <DialogDescription>
                                  Update the content of your post.
                                </DialogDescription>
                              </DialogHeader>
                              <PostForm initialData={post} onPostAdded={() => setIsEditDialogOpen(false)} />
                            </div>
                        </DialogContent>
                    </Dialog>
                </div>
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
    // We fetch without sorting here, because we'll sort client-side
    const q = query(postsCollection);

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      let allPosts = querySnapshot.docs.map(doc => {
          const data = doc.data();
          return {
            id: doc.id,
            ...data,
            timestamp: data.timestamp?.toDate(),
          } as Post;
      });

      // Sort posts: pinned first, then by date
      allPosts.sort((a, b) => {
        if (a.isPinned && !b.isPinned) return -1;
        if (!a.isPinned && b.isPinned) return 1;
        return (b.timestamp?.getTime() || 0) - (a.timestamp?.getTime() || 0);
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
      return posts.map(p => <AdminPostCard key={p.id} post={p} />)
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
            <DialogContent className="max-w-md w-[90%] rounded-2xl p-0 max-h-[90vh] overflow-y-auto">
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

    
