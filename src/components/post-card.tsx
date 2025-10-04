
'use client';

import * as React from 'react';
import Image from 'next/image';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Heart, MessageCircle, Send, ThumbsDown, ThumbsUp, Pin } from 'lucide-react';
import { useSound } from '@/context/SoundProvider';
import { cn, transformGoogleDriveUrl } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';
import { Post } from '@/lib/firebase/posts';
import { formatDistanceToNow } from 'date-fns';
import { Progress } from './ui/progress';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Dialog, DialogContent, DialogTrigger, DialogTitle, DialogDescription } from '@/components/ui/dialog';

export type ReactionType = 'likes' | 'loves' | 'dislikes';

const Poll = ({ post, onVote, isadmin }: { post: Post; onVote?: (postId: string, optionIndex: number, post: Post) => void; isadmin?: boolean }) => {
    if (!post.poll) return null;

    const votedPolls = JSON.parse(typeof window !== 'undefined' ? localStorage.getItem('votedPolls') || '{}' : '{}');
    const hasVoted = !!votedPolls[post.id];
    
    const totalVotes = post.poll.options.reduce((acc, option) => acc + (option.votes || 0), 0);

    return (
        <div className="mt-3 space-y-3">
            <p className="font-semibold text-foreground">{post.poll.question}</p>
            <div className="space-y-2">
                {post.poll.options.map((option, index) => {
                    const percentage = totalVotes > 0 ? ((option.votes || 0) / totalVotes) * 100 : 0;
                    return (
                        <div key={index}>
                           {hasVoted || isadmin ? (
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
            {totalVotes > 0 && <p className="text-xs text-muted-foreground">{totalVotes} {totalVotes === 1 ? 'vote' : 'votes'}</p>}
        </div>
    );
};

const YouTubeEmbed = ({ url }: { url: string }) => {
  const getYouTubeId = (url: string) => {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
  };
  
  const videoId = getYouTubeId(url);

  if (!videoId) return null;

  const embedUrl = `https://www.youtube.com/embed/${videoId}?autoplay=0&controls=1&rel=0&loop=1&playlist=${videoId}`;

  return (
    <div className="relative aspect-[4/3] w-full mt-3 rounded-lg overflow-hidden">
      <iframe
        src={embedUrl}
        frameBorder="0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        className="absolute top-0 left-0 w-full h-full"
        title="YouTube video player"
      ></iframe>
    </div>
  );
};


export default function PostCard({ post, onVote, onReact, isadmin = false }: { post: Post; onVote?: (postId: string, optionIndex: number, post: Post) => void; onReact?: (postId: string, reaction: ReactionType, post: Post) => void; isadmin?: boolean }) {
  const { playClickSound } = useSound();
  const [userReaction, setUserReaction] = React.useState<ReactionType | null>(null);
  const [isExpanded, setIsExpanded] = React.useState(false);
  const [isClamped, setIsClamped] = React.useState(false);
  const captionRef = React.useRef<HTMLParagraphElement>(null);
  
  React.useEffect(() => {
    if (captionRef.current) {
        // Check if the caption is overflowing its container (i.e., clamped)
        if (captionRef.current.scrollHeight > captionRef.current.clientHeight) {
            setIsClamped(true);
        }
    }
  }, [post.caption]);


  React.useEffect(() => {
    if (typeof window !== 'undefined') {
        const reactedPosts = JSON.parse(localStorage.getItem('reactedPosts') || '{}');
        setUserReaction(reactedPosts[post.id] || null);
    }
  }, [post.id]);
  
  const handleReaction = (type: ReactionType) => {
    if (isadmin || !onReact) return;
    playClickSound();
    
    // Update UI immediately for better UX
    setUserReaction(prev => prev === type ? null : type);
    
    onReact(post.id, type, post);
  };

  const finalUserAvatar = post.username === 'Rizvan Khalifa' 
    ? 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgsO6gOjcslFEFtLtTeqcVmqegXU7MBDFUlSVVXjibIvpg6GFIALdU5eTYBnw5jdJuxJAG753iL6cA0ZuaDsRJqN3rQwqEnqUqaSBuDuIkekZNJjJ0h2J5kQiJML8k5aWn4-LZUsXddFJyNiZNNwUv0liu0Ysiwdo4S-RYV7GJ0gtHSE5J0vYofs223NNU/s1434/1000296855.png'
    : post.userAvatar;

  return (
    <Card className="w-full max-w-lg mx-auto shadow-lg rounded-2xl overflow-hidden border-none">
      <div className="p-3 space-y-3">
        <div className="flex items-center justify-between">
           <div className="flex items-center gap-3">
              <Avatar>
                  <AvatarImage src={finalUserAvatar} alt={post.username} />
                  <AvatarFallback>{post.username.charAt(0)}</AvatarFallback>
              </Avatar>
              <div>
                <p className="font-bold">{post.username}</p>
                <p className="text-xs text-muted-foreground">{post.location}</p>
              </div>
            </div>
          <div className="flex items-center gap-2">
            {post.isPinned && !isadmin && <Pin className="w-4 h-4 text-muted-foreground" />}
            {!isadmin && (
              <p className="text-xs text-muted-foreground">
                  {post.timestamp ? formatDistanceToNow(post.timestamp, { addSuffix: true }) : 'just now'}
              </p>
            )}
          </div>
        </div>
        
         {post.caption && (
            <div>
                 <p 
                    ref={captionRef}
                    className={cn("text-sm", !isExpanded && "line-clamp-3")}>
                    {post.caption}
                </p>
                {isClamped && (
                    <button 
                        onClick={() => setIsExpanded(!isExpanded)}
                        className="text-xs text-muted-foreground font-semibold mt-1"
                    >
                        {isExpanded ? 'Read less' : 'Read more...'}
                    </button>
                )}
            </div>
         )}

         {post.youtubeUrl ? (
          <YouTubeEmbed url={post.youtubeUrl} />
         ) : post.imageUrl ? (
            <Dialog>
              <DialogTrigger asChild>
                <div className="relative aspect-[4/3] w-full mt-3 rounded-lg overflow-hidden cursor-pointer">
                    <Image
                    src={transformGoogleDriveUrl(post.imageUrl)}
                    alt={`Post by ${post.username}`}
                    fill
                    className="object-cover"
                    data-ai-hint={post.imageHint || 'travel post'}
                    />
                </div>
              </DialogTrigger>
              <DialogContent className="p-0 max-w-3xl w-full bg-transparent border-none">
                  <DialogTitle className="sr-only">{`Post by ${post.username}`}</DialogTitle>
                  <DialogDescription className="sr-only">{post.caption}</DialogDescription>
                  <Image
                      src={transformGoogleDriveUrl(post.imageUrl)}
                      alt={`Post by ${post.username}`}
                      width={1200}
                      height={800}
                      className="object-contain rounded-lg"
                  />
              </DialogContent>
            </Dialog>
         ) : null}

         {post.poll && <Poll post={post} onVote={onVote} isadmin={isadmin} />}
      </div>
      
      <div className="px-3 pb-3">
        <Separator />
        <TooltipProvider>
        <div className="flex justify-between items-center mt-3">
            <div className="flex items-center gap-2">
                <Button
                    variant="ghost"
                    size="sm"
                    className={cn("flex items-center gap-1.5 rounded-full px-3", userReaction === 'likes' && 'bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400', isadmin && 'pointer-events-none')}
                    onClick={() => handleReaction('likes')}
                >
                    <ThumbsUp className={cn("w-4 h-4", userReaction === 'likes' && 'fill-current')} />
                    <span className="text-xs font-medium">{post.likes}</span>
                </Button>
                 <Button
                    variant="ghost"
                    size="sm"
                    className={cn("flex items-center gap-1.5 rounded-full px-3", userReaction === 'loves' && 'bg-red-100 dark:bg-red-900/50 text-red-500', isadmin && 'pointer-events-none')}
                    onClick={() => handleReaction('loves')}
                >
                    <Heart className={cn("w-4 h-4", userReaction === 'loves' && 'fill-current')} />
                    <span className="text-xs font-medium">{post.loves}</span>
                </Button>
                <Button
                    variant="ghost"
                    size="sm"
                    className={cn("flex items-center gap-1.5 rounded-full px-3", userReaction === 'dislikes' && 'bg-gray-200 dark:bg-gray-700/50 text-gray-600 dark:text-gray-400', isadmin && 'pointer-events-none')}
                    onClick={() => handleReaction('dislikes')}
                >
                    <ThumbsDown className={cn("w-4 h-4", userReaction === 'dislikes' && 'fill-current')} />
                    <span className="text-xs font-medium">{post.dislikes}</span>
                </Button>
            </div>
            
            <div className="flex items-center gap-4">
                 <Tooltip>
                    <TooltipTrigger asChild>
                         <div className={cn("flex items-center gap-1.5 text-muted-foreground", isadmin && 'pointer-events-none')}>
                            <MessageCircle className="w-4 h-4"/>
                            <span className="text-xs font-medium">{post.comments || 0}</span>
                        </div>
                    </TooltipTrigger>
                    <TooltipContent>
                        <p>Coming Soon</p>
                    </TooltipContent>
                </Tooltip>
                 <Tooltip>
                    <TooltipTrigger asChild>
                         <Button variant="ghost" size="icon" className={cn("rounded-full", isadmin && 'pointer-events-none')}>
                            <Send className="w-4 h-4" />
                        </Button>
                    </TooltipTrigger>
                     <TooltipContent>
                        <p>Coming Soon</p>
                    </TooltipContent>
                </Tooltip>
            </div>
        </div>
        </TooltipProvider>
      </div>
    </Card>
  );
};
