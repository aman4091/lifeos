import db from './db';

const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY;
const YOUTUBE_SEARCH_URL = 'https://www.googleapis.com/youtube/v3/search';

interface YouTubeVideo {
  video_id: string;
  title: string;
  thumbnail: string;
  channel: string;
}

// Search queries for different categories
const SEARCH_QUERIES: Record<string, string[]> = {
  motivation: [
    'motivational speech',
    'motivation video',
    'inspirational speech',
    'best motivation',
    'powerful motivation',
    'morning motivation',
    'success motivation',
  ],
  discipline: [
    'discipline motivation',
    'self discipline speech',
    'david goggins motivation',
    'jocko willink motivation',
    'wake up early motivation',
    'stop being lazy',
    'no excuses motivation',
  ],
  fitness: [
    'gym motivation',
    'workout motivation',
    'bodybuilding motivation',
    'fitness motivation',
    'beast mode workout',
    'training motivation',
  ],
  success: [
    'success speech',
    'entrepreneur motivation',
    'business motivation',
    'millionaire mindset',
    'alex hormozi motivation',
    'how to succeed',
  ],
  hindi: [
    'motivational speech hindi',
    'sandeep maheshwari motivation',
    'hindi motivation',
    'success speech hindi',
  ],
};

// Get watched video IDs
function getWatchedVideoIds(): string[] {
  const rows = db.prepare('SELECT video_id FROM watched_videos').all() as { video_id: string }[];
  return rows.map(r => r.video_id);
}

// Mark video as watched
export function markVideoWatched(videoId: string, title: string, category: string) {
  try {
    db.prepare('INSERT OR IGNORE INTO watched_videos (video_id, title, category) VALUES (?, ?, ?)')
      .run(videoId, title, category);
    return true;
  } catch (e) {
    return false;
  }
}

// Get watched count
export function getWatchedCount(): number {
  const result = db.prepare('SELECT COUNT(*) as count FROM watched_videos').get() as { count: number };
  return result.count;
}

// Clear watched history
export function clearWatchedHistory() {
  db.prepare('DELETE FROM watched_videos').run();
}

// Fetch videos from YouTube API
export async function fetchYouTubeVideos(category: string = 'motivation', maxResults: number = 20): Promise<YouTubeVideo[]> {
  if (!YOUTUBE_API_KEY) {
    console.error('YouTube API key not configured');
    return [];
  }

  const watchedIds = getWatchedVideoIds();
  const queries = SEARCH_QUERIES[category] || SEARCH_QUERIES.motivation;

  // Pick a random query from the category
  const query = queries[Math.floor(Math.random() * queries.length)];

  try {
    const params = new URLSearchParams({
      part: 'snippet',
      q: query,
      type: 'video',
      maxResults: String(maxResults + watchedIds.length), // Fetch extra to filter out watched
      order: 'relevance',
      videoDuration: 'medium', // 4-20 minutes
      key: YOUTUBE_API_KEY,
    });

    const response = await fetch(`${YOUTUBE_SEARCH_URL}?${params}`);

    if (!response.ok) {
      console.error('YouTube API error:', response.status);
      return [];
    }

    const data = await response.json();

    if (!data.items) {
      return [];
    }

    // Filter out watched videos and map to our format
    const videos: YouTubeVideo[] = data.items
      .filter((item: any) => !watchedIds.includes(item.id.videoId))
      .slice(0, maxResults)
      .map((item: any) => ({
        video_id: item.id.videoId,
        title: item.snippet.title,
        thumbnail: item.snippet.thumbnails.medium?.url || item.snippet.thumbnails.default?.url,
        channel: item.snippet.channelTitle,
      }));

    return videos;
  } catch (error) {
    console.error('Error fetching YouTube videos:', error);
    return [];
  }
}

// Get next unwatched video
export async function getNextVideo(category: string = 'motivation'): Promise<YouTubeVideo | null> {
  const videos = await fetchYouTubeVideos(category, 5);
  return videos.length > 0 ? videos[0] : null;
}

// Get multiple videos for a category
export async function getVideosForCategory(category: string, count: number = 10): Promise<YouTubeVideo[]> {
  return await fetchYouTubeVideos(category, count);
}

// Get videos from all categories
export async function getAllCategoryVideos(): Promise<Record<string, YouTubeVideo[]>> {
  const categories = Object.keys(SEARCH_QUERIES);
  const result: Record<string, YouTubeVideo[]> = {};

  for (const category of categories) {
    result[category] = await fetchYouTubeVideos(category, 5);
  }

  return result;
}
