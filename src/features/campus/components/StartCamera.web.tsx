import jsQR from 'jsqr';
import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';

function decode(canvas: HTMLCanvasElement, source: CanvasImageSource, width: number, height: number) {
  if (!width || !height) return;
  const scale = Math.min(1, 800 / Math.max(width, height));
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return jsQR(frame.data, frame.width, frame.height, { inversionAttempts: 'dontInvert' })?.data;
}

export function StartCamera({ onRead }: { onRead: (text: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [cameraError, setCameraError] = useState('');
  const [fileError, setFileError] = useState('');
  useEffect(() => {
    let active = true;
    let feed: MediaStream | undefined;
    let timer: ReturnType<typeof setInterval> | undefined;
    async function start() {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'environment' } });
      if (!active || !video.current) { stream.getTracks().forEach(track => track.stop()); return; }
      feed = stream;
      const player = video.current;
      player.srcObject = feed;
      await player.play();
      if (!active) return;
      const canvas = document.createElement('canvas');
      timer = setInterval(() => {
        if (player.readyState < 2) return;
        const value = decode(canvas, player, player.videoWidth, player.videoHeight);
        if (value) onRead(value);
      }, 240);
    }
    void start().catch(() => {
      if (active) setCameraError('Camera unavailable. Allow camera access in your browser or choose a QR image below.');
    });
    return () => { active = false; clearInterval(timer); feed?.getTracks().forEach(track => track.stop()); };
  }, [onRead]);

  async function readFile(file: File) {
    setFileError('');
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      const value = decode(document.createElement('canvas'), image, image.naturalWidth, image.naturalHeight);
      if (value) onRead(value);
      else setFileError('No QR code found. Choose a clear image of one campus sign.');
    } catch { setFileError('Could not read that image. Try a PNG or JPEG.'); }
    finally { URL.revokeObjectURL(url); }
  }
  return <View className="gap-3">
    {cameraError ? <Text className="font-body text-sm text-slate">{cameraError}</Text>
      : <video ref={video} muted playsInline style={{ width: '100%', height: 220, objectFit: 'contain', background: '#102744' }} />}
    <label style={{ color: '#102744', fontFamily: 'system-ui', fontSize: 15 }}>Choose a QR image
      <input type="file" accept="image/*" style={{ display: 'block', marginTop: 8, maxWidth: '100%' }}
        onChange={event => { const file = event.target.files?.[0]; event.target.value = ''; if (file) void readFile(file); }} />
    </label>
    {!!fileError && <Text accessibilityLiveRegion="polite">{fileError}</Text>}
  </View>;
}
