export type Post = {
  slug: string;
  title: string;
  description: string;
  date: string; // YYYY-MM-DD
  updated?: string;
  cover: string;
  coverAlt: string;
  tags: string[];
  // Body in a small markdown subset: "## " heading, "### " sub heading, "- " list, "> " tip box,
  // blank line between paragraphs, **bold** and [text](/link).
  body: string;
};
