/** Plays a YouTube link or a direct video file URL. */
export default function VideoPlayer({ url, title }: { url: string; title: string }) {
  const yt = url.match(
    /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/,
  );
  if (yt) {
    return (
      <iframe
        className="aspect-video w-full rounded-xl border border-line"
        src={`https://www.youtube-nocookie.com/embed/${yt[1]}`}
        title={title}
        allow="accelerometer; encrypted-media; picture-in-picture"
        allowFullScreen
      />
    );
  }
  return (
    <video
      className="aspect-video w-full rounded-xl border border-line bg-black"
      src={url}
      controls
      playsInline
      preload="metadata"
    />
  );
}
