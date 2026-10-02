
'use client';

import * as React from 'react';
import { Loader2 } from 'lucide-react';
import AppHeader from '@/components/app-header';
import AppBottomNavigation from '@/components/app-bottom-navigation';
import { Post, updatePost } from '@/lib/firebase/posts';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import PostCard, { ReactionType } from '@/components/post-card';


export default function UpdatesPage() {
  const [posts, setPosts] = React.useState<Post[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);

  // When the user visits the updates page, set the last visited time.
  React.useEffect(() => {
    localStorage.setItem('lastUpdatesView', new Date().toISOString());
  }, []);

  React.useEffect(() => {
    setIsLoading(true);
    const postsCollection = collection(db, 'posts');
    // We fetch without sorting by a single field because we'll sort client-side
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

  const handleVote = async (postId: string, pollOptionIndex: number, currentPost: Post) => {
    if (!currentPost.poll) return;

    // Check if user has already voted on this poll
    const votedPolls = JSON.parse(localStorage.getItem('votedPolls') || '{}');
    if (votedPolls[postId]) {
      // User has already voted, do nothing
      return;
    }

    const newOptions = currentPost.poll.options.map((option, index) => {
        if (index === pollOptionIndex) {
            return { ...option, votes: (option.votes || 0) + 1 };
        }
        return option;
    });

    const updatedPoll = { ...currentPost.poll, options: newOptions };

    try {
        await updatePost(postId, { poll: updatedPoll });
        
        // Mark this poll as voted in local storage
        votedPolls[postId] = true;
        localStorage.setItem('votedPolls', JSON.stringify(votedPolls));
    } catch (error) {
        console.error("Error updating poll:", error);
    }
  };

  const handleReaction = async (postId: string, reactionType: ReactionType, currentPost: Post) => {
    const reactedPosts = JSON.parse(localStorage.getItem('reactedPosts') || '{}');
    const userPreviousReaction = reactedPosts[postId] as ReactionType | undefined;

    const updates: Partial<Post> = {};

    // If user is clicking the same reaction again, undo it
    if (userPreviousReaction === reactionType) {
        updates[reactionType] = Math.max(0, (currentPost[reactionType] || 0) - 1);
        delete reactedPosts[postId];
    } else {
        // If user is changing reaction
        if (userPreviousReaction) {
            updates[userPreviousReaction] = Math.max(0, (currentPost[userPreviousReaction] || 0) - 1);
        }
        updates[reactionType] = (currentPost[reactionType] || 0) + 1;
        reactedPosts[postId] = reactionType;
    }

    try {
        await updatePost(postId, updates);
        localStorage.setItem('reactedPosts', JSON.stringify(reactedPosts));
    } catch (error) {
        console.error("Error updating reaction:", error);
    }
  };

  const renderPostList = () => {
    if (isLoading) {
      return (
        <div className="flex justify-center items-center py-8">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      );
    }
    if (posts.length > 0) {
      return posts.map(post => <PostCard key={post.id} post={post} onVote={handleVote} onReact={handleReaction} />)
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
