import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import readingTime from 'reading-time';
import { WritingPost, WritingPostMetadata } from '@/types/writing';

const postsDirectory = path.join(process.cwd(), 'content/writing');

export function getAllPosts(): WritingPostMetadata[] {
  // Ensure directory exists
  if (!fs.existsSync(postsDirectory)) {
    return [];
  }

  const fileNames = fs.readdirSync(postsDirectory);
  const allPostsData = fileNames
    .filter(fileName => fileName.endsWith('.mdx') && !fileName.startsWith('_'))
    .map((fileName) => {
      const slug = fileName.replace(/\.mdx$/, '');
      const fullPath = path.join(postsDirectory, fileName);
      const fileContents = fs.readFileSync(fullPath, 'utf8');
      const { data, content } = matter(fileContents);
      const stats = readingTime(content);

      return {
        slug,
        title: data.title || '',
        date: data.date || '',
        excerpt: data.excerpt || '',
        tags: data.tags || [],
        featured: data.featured || false,
        readTime: Math.ceil(stats.minutes),
        hidden: data.hidden || false,
      } as WritingPostMetadata;
    })
    .filter(post => !post.hidden);

  // Sort posts by date (newest first)
  return allPostsData.sort((a, b) => {
    if (a.date < b.date) {
      return 1;
    } else {
      return -1;
    }
  });
}

export function getPostBySlug(slug: string): WritingPost | null {
  if (slug.startsWith('_') && process.env.NODE_ENV === 'production') return null;
  try {
    const fullPath = path.join(postsDirectory, `${slug}.mdx`);
    const fileContents = fs.readFileSync(fullPath, 'utf8');
    const { data, content } = matter(fileContents);
    const stats = readingTime(content);

    return {
      slug,
      title: data.title || '',
      date: data.date || '',
      excerpt: data.excerpt || '',
      tags: data.tags || [],
      featured: data.featured || false,
      readTime: Math.ceil(stats.minutes),
      content,
    };
  } catch (error) {
    console.error(`Error reading post ${slug}:`, error);
    return null;
  }
}

export function getAllPostSlugs(): string[] {
  if (!fs.existsSync(postsDirectory)) {
    return [];
  }

  // Drafts (`_name.mdx`) are only built in dev, at /writing/_name
  const includeDrafts = process.env.NODE_ENV !== 'production';
  const fileNames = fs.readdirSync(postsDirectory);
  return fileNames
    .filter(fileName => fileName.endsWith('.mdx') && (includeDrafts || !fileName.startsWith('_')))
    .map(fileName => fileName.replace(/\.mdx$/, ''));
}

// Next static export needs at least one parameter even when every post is a draft.
// The reserved slug resolves to notFound() and never exposes a draft.
export function writingParams() {
  const slugs = getAllPostSlugs();
  return (slugs.length ? slugs : ['__empty']).map(slug => ({ slug }));
}
