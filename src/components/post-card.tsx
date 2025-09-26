
'use client';

import * as React from 'react';
import Image from 'next/image';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Heart, MessageCircle, Send, ThumbsUp } from 'lucide-react';
import { useSound } from '@/context/SoundProvider';
import { cn } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';
import { Post } from '@/lib/firebase/posts';
import { formatDistanceToNow } from 'date-fns';
import { Progress } from './ui/progress';

type ReactionType = 'likes' | 'hearts' | 'laughs';

const Poll = ({ post, onVote, isadmin }: { post: Post; onVote?: (postId: string, optionIndex: number, post: Post) => void; isadmin?: boolean }) => {
    if (!post.poll) return null;

    const votedPolls = JSON.parse(typeof window !== 'undefined' ? localStorage.getItem('votedPolls') || '{}' : '{}');
    const hasVoted = !!votedPolls[post.id];
    
    const totalVotes = post.poll.options.reduce((acc, option) => acc + option.votes, 0);

    return (
        <div className="mt-4 space-y-3">
            <p className="font-semibold text-foreground">{post.poll.question}</p>
            <div className="space-y-2">
                {post.poll.options.map((option, index) => {
                    const percentage = totalVotes > 0 ? (option.votes / totalVotes) * 100 : 0;
                    return (
                        <div key={index}>
                           {hasVoted ? (
                                <div className="relative w-full">
                                    <Progress value={percentage} className="h-8" />
                                    <div className="absolute inset-0 flex items-center justify-between px-3 text-sm">
                                        <span className="font-medium text-white mix-blend-difference">{option.text}</span>
                                        <span className="font-bold text-white mix-blend-difference">{percentage.toFixed(0)}%</span>
                                    </div>
                                </div>
                           ) : (
                             <Button 
                                variant="outline" 
                                className="w-full justify-start"
                                onClick={() => onVote && onVote(post.id, index, post)}
                                disabled={isadmin}
                             >
                                {option.text}
                             </Button>
                           )}
                        </div>
                    );
                })}
            </div>
            <p className="text-xs text-muted-foreground">{totalVotes} votes</p>
        </div>
    );
};


export default function PostCard({ post, onVote, isadmin = false }: { post: Post; onVote?: (postId: string, optionIndex: number, post: Post) => void; isadmin?: boolean }) {
  const { playClickSound } = useSound();
  
  // These are now just for local UI feedback and would be stored in Firebase in a real app
  const [reactions, setReactions] = React.useState({
    likes: Math.floor(Math.random() * 200),
    hearts: Math.floor(Math.random() * 100),
    laughs: Math.floor(Math.random() * 20),
  });
  const [reacted, setReacted] = React.useState<ReactionType | null>(null);

  const handleReaction = (type: ReactionType) => {
    if (isadmin) return;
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
      <div className="p-4 space-y-4">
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
          {!isadmin && (
             <p className="text-xs text-muted-foreground">
                {post.timestamp ? formatDistanceToNow(post.timestamp, { addSuffix: true }) : 'just now'}
             </p>
          )}
        </div>
        
         {post.caption && <p className="text-sm">{post.caption}</p>}
      </div>
      
      {post.imageUrl && (
          <div className="relative aspect-[4/3] w-full">
            <Image
              src={post.imageUrl}
              alt={`Post by ${post.username}`}
              fill
              className="object-cover"
              data-ai-hint={post.imageHint || 'travel post'}
            />
          </div>
      )}

      {post.poll && 
        <div className="p-4 pt-0">
            <Poll post={post} onVote={onVote} isadmin={isadmin} />
        </div>
      }
      
      <div className="p-4">
        <Separator />
        <div className="flex justify-between items-center mt-3">
            <div className="flex items-center gap-2">
                <Button
                    variant="ghost"
                    size="sm"
                    className={cn("flex items-center gap-1.5 rounded-full px-3", reacted === 'likes' && 'bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400', isadmin && 'pointer-events-none')}
                    onClick={() => handleReaction('likes')}
                >
                    <ThumbsUp className={cn("w-4 h-4", reacted === 'likes' && 'fill-current')} />
                    <span className="text-xs font-medium">{reactions.likes}</span>
                </Button>
                 <Button
                    variant="ghost"
                    size="sm"
                    className={cn("flex items-center gap-1.5 rounded-full px-3", reacted === 'hearts' && 'bg-red-100 dark:bg-red-900/50 text-red-500', isadmin && 'pointer-events-none')}
                    onClick={() => handleReaction('hearts')}
                >
                    <Heart className={cn("w-4 h-4", reacted === 'hearts' && 'fill-current')} />
                    <span className="text-xs font-medium">{reactions.hearts}</span>
                </Button>
                <Button
                    variant="ghost"
                    size="sm"
                    className={cn("flex items-center gap-1.5 rounded-full px-3", reacted === 'laughs' && 'bg-yellow-100 dark:bg-yellow-900/50 text-yellow-500', isadmin && 'pointer-events-none')}
                    onClick={() => handleReaction('laughs')}
                >
                    <span className="text-lg -mt-1">😂</span>
                    <span className="text-xs font-medium">{reactions.laughs}</span>
                </Button>
            </div>
            
            <div className="flex items-center gap-4">
                 <div className={cn("flex items-center gap-1.5 text-muted-foreground", isadmin && 'pointer-events-none')}>
                    <MessageCircle className="w-4 h-4"/>
                    <span className="text-xs font-medium">{post.comments || 0}</span>
                </div>
                 <Button variant="ghost" size="icon" className={cn("rounded-full", isadmin && 'pointer-events-none')}>
                    <Send className="w-4 h-4" />
                </Button>
            </div>
        </div>
      </div>
    </Card>
  );
};
