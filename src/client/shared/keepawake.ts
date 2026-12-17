// Keeps a phone awake (A11): on the first tap, a tiny muted looping video plays; it plays again when the
// page comes back to the front. Rejections are ignored: the page works without it.
import clip from '../../../assets/keepawake.mp4?inline';

export function armKeepAwake(onStart?: () => void): () => void {
  let video: HTMLVideoElement | null = null;
  const play = () => {
    video?.play().catch(() => undefined);
  };
  const start = () => {
    if (video) return;
    video = document.createElement('video');
    video.className = 'keepawake-video';
    video.muted = true;
    video.defaultMuted = true;
    video.loop = true;
    video.playsInline = true;
    video.setAttribute('muted', '');
    video.setAttribute('playsinline', '');
    video.setAttribute('loop', '');
    video.setAttribute('aria-hidden', 'true');
    video.src = clip;
    document.body.appendChild(video);
    play();
    onStart?.();
    document.removeEventListener('click', start);
    document.removeEventListener('touchend', start);
  };
  const visible = () => {
    if (document.visibilityState === 'visible') play();
  };
  document.addEventListener('click', start);
  document.addEventListener('touchend', start);
  document.addEventListener('visibilitychange', visible);
  return () => {
    document.removeEventListener('click', start);
    document.removeEventListener('touchend', start);
    document.removeEventListener('visibilitychange', visible);
    video?.remove();
    video = null;
  };
}
