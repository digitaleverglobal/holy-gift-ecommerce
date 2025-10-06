// Utility functions for handling video URLs from different platforms

export function getVideoEmbedUrl(url: string): string | null {
  if (!url) return null;

  try {
    const urlObj = new URL(url);

    // YouTube URLs
    if (
      urlObj.hostname === "www.youtube.com" ||
      urlObj.hostname === "youtube.com"
    ) {
      const videoId = urlObj.searchParams.get("v");
      if (videoId) {
        return `https://www.youtube.com/embed/${videoId}`;
      }
    }

    // YouTube short URLs (youtu.be)
    if (urlObj.hostname === "youtu.be") {
      const videoId = urlObj.pathname.slice(1); // Remove the leading slash
      if (videoId) {
        return `https://www.youtube.com/embed/${videoId}`;
      }
    }

    // YouTube embed URLs (already embedded)
    if (
      urlObj.hostname === "www.youtube.com" &&
      urlObj.pathname.startsWith("/embed/")
    ) {
      return url;
    }

    // Vimeo URLs
    if (
      urlObj.hostname === "vimeo.com" ||
      urlObj.hostname === "www.vimeo.com"
    ) {
      const videoId = urlObj.pathname.slice(1);
      if (videoId) {
        return `https://player.vimeo.com/video/${videoId}`;
      }
    }

    // Dailymotion URLs
    if (
      urlObj.hostname === "www.dailymotion.com" ||
      urlObj.hostname === "dailymotion.com"
    ) {
      const match = urlObj.pathname.match(/\/video\/([^_]+)/);
      if (match && match[1]) {
        return `https://www.dailymotion.com/embed/video/${match[1]}`;
      }
    }

    // If it's already an embed URL or unknown format, return as is
    return url;
  } catch (error) {
    console.error("Error processing video URL:", error);
    return null;
  }
}

export function getVideoPlatform(url: string): string {
  if (!url) return "Unknown";

  try {
    const urlObj = new URL(url);

    if (
      urlObj.hostname.includes("youtube.com") ||
      urlObj.hostname === "youtu.be"
    ) {
      return "YouTube";
    }

    if (urlObj.hostname.includes("vimeo.com")) {
      return "Vimeo";
    }

    if (urlObj.hostname.includes("dailymotion.com")) {
      return "Dailymotion";
    }

    return "Other";
  } catch (error) {
    return "Unknown";
  }
}

export function isValidVideoUrl(url: string): boolean {
  if (!url) return true; // Empty URLs are allowed

  try {
    const urlObj = new URL(url);

    // YouTube URLs
    if (
      urlObj.hostname === "www.youtube.com" ||
      urlObj.hostname === "youtube.com"
    ) {
      return (
        urlObj.searchParams.has("v") || urlObj.pathname.startsWith("/embed/")
      );
    }

    // YouTube short URLs
    if (urlObj.hostname === "youtu.be") {
      return urlObj.pathname.length > 1;
    }

    // Vimeo URLs
    if (
      urlObj.hostname === "vimeo.com" ||
      urlObj.hostname === "www.vimeo.com"
    ) {
      return urlObj.pathname.length > 1;
    }

    // Dailymotion URLs
    if (
      urlObj.hostname === "www.dailymotion.com" ||
      urlObj.hostname === "dailymotion.com"
    ) {
      return urlObj.pathname.includes("/video/");
    }

    // Allow other video platforms or direct video file URLs
    return true;
  } catch (error) {
    return false;
  }
}
