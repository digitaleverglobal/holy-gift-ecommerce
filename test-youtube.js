function getYouTubeVideoId(url) {
  const regex =
    /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
  const match = url.match(regex);
  return match ? match[1] : null;
}

const testUrl = "https://youtu.be/Xi8fJ9poVpo?si=umSRMPO6jxtW6d4S";
const videoId = getYouTubeVideoId(testUrl);
console.log("URL:", testUrl);
console.log("Video ID:", videoId);
console.log(
  "Embed URL:",
  videoId ? `https://www.youtube.com/embed/${videoId}` : "Invalid URL"
);
