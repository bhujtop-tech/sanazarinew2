
'use client';

import * as React from 'react';
import Image from 'next/image';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Heart, MessageCircle, MoreVertical, Send, ThumbsUp } from 'lucide-react';
import AppHeader from '@/components/app-header';
import AppBottomNavigation from '@/components/app-bottom-navigation';
import { useSound } from '@/context/SoundProvider';
import { cn } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';

const demoPosts = [
  {
    id: 1,
    username: 'Rizvan Khalifa',
    userHandle: 'rizvan_khalifa',
    userAvatar: 'https://github.com/shadcn.png',
    postedAt: '2h ago',
    caption: 'Enjoying the serene beauty of Dal Lake in Kashmir. An unforgettable experience! 🛶 #Kashmir #Travel #IncredibleIndia',
    imageUrl: 'https://images.pexels.com/photos/1630138/pexels-photo-1630138.jpeg',
    imageHint: 'kashmir dal lake',
    reactions: {
      likes: 120,
      hearts: 45,
      laughs: 5,
    },
    comments: 12,
  },
  {
    id: 2,
    username: 'Goa Adventures',
    userHandle: 'goa_diaries',
    userAvatar: 'https://i.pravatar.cc/150?u=goa',
    postedAt: '1d ago',
    caption: 'Sun, sand, and good vibes. Nothing beats a Goa sunset. ☀️🌴 #Goa #BeachLife #Sunset',
    imageUrl: 'https://images.pexels.com/photos/1007427/pexels-photo-1007427.jpeg',
    imageHint: 'goa sunset beach',
    reactions: {
      likes: 256,
      hearts: 88,
      laughs: 12,
    },
    comments: 34,
  },
  {
    id: 3,
    username: 'Himalayan Trekker',
    userHandle: 'himalayan_soul',
    userAvatar: 'https://i.pravatar.cc/150?u=himalayas',
    postedAt: '3d ago',
    caption: 'Conquered another peak in Himachal! The view from the top is always worth the climb. 🏔️ #Himachal #Trekking #Mountains',
    imageUrl: 'https://images.pexels.com/photos/3889856/pexels-photo-3889856.jpeg',
    imageHint: 'himachal mountains trekking',
    reactions: {
      likes: 512,
      hearts: 150,
      laughs: 2,
    },
    comments: 55,
  },
];

type ReactionType = 'likes' | 'hearts' | 'laughs';

const PostCard = ({ post }: { post: (typeof demoPosts)[0] }) => {
  const { playClickSound } = useSound();
  const [reactions, setReactions] = React.useState(post.reactions);
  const [reacted, setReacted] = React.useState<ReactionType | null>(null);

  const handleReaction = (type: ReactionType) => {
    playClickSound();
    
    setReactions(prev => {
      const newReactions = { ...prev };
      
      // If user has already reacted with the same type, un-react
      if (reacted === type) {
        newReactions[type]--;
        setReacted(null);
        return newReactions;
      }
      
      // If user has reacted with a different type, switch reaction
      if (reacted) {
        newReactions[reacted]--;
      }
      
      // Add new reaction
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
              <p className="text-xs text-muted-foreground">@{post.userHandle}</p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">{post.postedAt}</p>
        </div>
      </div>
      
      <div className="relative aspect-[4/3] w-full">
        <Image
          src={post.imageUrl}
          alt={`Post by ${post.username}`}
          fill
          className="object-cover"
          data-ai-hint={post.imageHint}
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
                    <span className="text-xs font-medium">{post.comments}</span>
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
  return (
    <div className="flex flex-col min-h-screen bg-muted/40 pb-24">
      <AppHeader />
      <main className="flex-1 p-4 md:p-6">
        <div className="space-y-6">
          {demoPosts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      </main>
      <AppBottomNavigation />
    </div>
  );
}
