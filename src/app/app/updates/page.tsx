
'use client';

import * as React from 'react';
import Image from 'next/image';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Heart, MessageCircle, Send, ThumbsUp, Loader2 } from 'lucide-react';
import AppHeader from '@/components/app-header';
import AppBottomNavigation from '@/components/app-bottom-navigation';
import { useSound } from '@/context/SoundProvider';
import { cn } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';
import { Post } from '@/lib/firebase/posts';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { formatDistanceToNow } from 'date-fns';

type ReactionType = 'likes' | 'hearts' | 'laughs';

// In a real app, reactions would be stored in Firebase as well.
// For this demo, we'll manage them in local state.
type PostWithReactions = Post & {
    reactions: {
        likes: number;
        hearts: number;
        laughs: number;
    };
};

const PostCard = ({ post }: { post: PostWithReactions }) => {
  const { playClickSound } = useSound();
  const [reactions, setReactions] = React.useState(post.reactions);
  const [reacted, setReacted] = React.useState<ReactionType | null>(null);

  const handleReaction = (type: ReactionType) => {
    playClickSound();
    
    setReactions(prev => {
      const newReactions = { ...prev };
      
      if (reacted === type) {
        newReactions[type]--;
        setReacted(null);
        return newReactions;
      }
      
      if (reacted) {
        newReactions[reacted]--;
      }
      
      newReactions[type]++;
      setReacted(type);
      return newReactions;
    });
  };

  return (
    <Card className="w-full max-w-lg mx-auto shadow-lg rounded-2xl overflow-hidden border-none">
      <div className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Avatar>
              <AvatarImage src={post.userAvatar} alt={post.username} />
              <AvatarFallback>{post.username.charAt(0)}</AvatarFallback>
            </Avatar>
            <div>
              <p className="font-bold">{post.username}</p>
              <p className="text-xs text-muted-foreground">{post.location}</p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
             {post.timestamp ? formatDistanceToNow(post.timestamp, { addSuffix: true }) : 'just now'}
          </p>
        </div>
      </div>
      
      <div className="relative aspect-[4/3] w-full">
        <Image
          src={post.imageUrl}
          alt={`Post by ${post.username}`}
          fill
          className="object-cover"
          data-ai-hint={post.imageHint || 'travel post'}
        />
      </div>
      
      <div className="p-4 space-y-3">
         <p className="text-sm">
            {post.caption}
          </p>

        <Separator />
        
        <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
                <Button
                    variant="ghost"
                    size="sm"
                    className={cn("flex items-center gap-1.5 rounded-full px-3", reacted === 'likes' && 'bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400')}
                    onClick={() => handleReaction('likes')}
                >
                    <ThumbsUp className={cn("w-4 h-4", reacted === 'likes' && 'fill-current')} />
                    <span className="text-xs font-medium">{reactions.likes}</span>
                </Button>
                 <Button
                    variant="ghost"
                    size="sm"
                    className={cn("flex items-center gap-1.5 rounded-full px-3", reacted === 'hearts' && 'bg-red-100 dark:bg-red-900/50 text-red-500')}
                    onClick={() => handleReaction('hearts')}
                >
                    <Heart className={cn("w-4 h-4", reacted === 'hearts' && 'fill-current')} />
                    <span className="text-xs font-medium">{reactions.hearts}</span>
                </Button>
                <Button
                    variant="ghost"
                    size="sm"
                    className={cn("flex items-center gap-1.5 rounded-full px-3", reacted === 'laughs' && 'bg-yellow-100 dark:bg-yellow-900/50 text-yellow-500')}
                    onClick={() => handleReaction('laughs')}
                >
                    <span className="text-lg -mt-1">😂</span>
                    <span className="text-xs font-medium">{reactions.laughs}</span>
                </Button>
            </div>
            
            <div className="flex items-center gap-4">
                 <div className="flex items-center gap-1.5 text-muted-foreground">
                    <MessageCircle className="w-4 h-4"/>
                    <span className="text-xs font-medium">{post.comments || 0}</span>
                </div>
                 <Button variant="ghost" size="icon" className="rounded-full">
                    <Send className="w-4 h-4" />
                </Button>
            </div>
        </div>
      </div>
    </Card>
  );
};


export default function UpdatesPage() {
  const [posts, setPosts] = React.useState<PostWithReactions[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);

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
            // Add random initial reactions for demo purposes
            reactions: {
                likes: Math.floor(Math.random() * 200),
                hearts: Math.floor(Math.random() * 100),
                laughs: Math.floor(Math.random() * 20),
            },
          } as PostWithReactions;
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
      return posts.map(post => <PostCard key={post.id} post={post} />)
    }
    return <p className="text-muted-foreground text-center py-8">No updates in the feed yet.</p>
  }
  
  return (
    <div className="flex flex-col min-h-screen bg-muted/40 pb-24">
      <AppHeader />
      <main className="flex-1 p-4 md:p-6">
        <div className="space-y-6">
          {renderPostList()}
        </div>
      </main>
      <AppBottomNavigation />
    </div>
  );
}
