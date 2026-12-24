import type { Post } from './types';
import { kashmirGroupTourPost } from './post-kashmir-group-tour';
import { kashmirWinterPost } from './post-kashmir-winter';
import { packingPost } from './post-packing';
import { placesPost } from './post-places';
import { firstTimePost } from './post-first-time';

export type { Post };

// Newest first. To add a post: make a post-*.ts file like the others and put it in this list.
export const POSTS: Post[] = [kashmirGroupTourPost, kashmirWinterPost, placesPost, packingPost, firstTimePost];

export const getPost = (slug: string) => POSTS.find((p) => p.slug === slug);

export const wordCount = (p: Post) => p.body.split(/\s+/).filter(Boolean).length;
export const readMinutes = (p: Post) => Math.max(1, Math.round(wordCount(p) / 200));
