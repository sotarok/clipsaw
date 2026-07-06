"use client";

import { useEffect, useState, useRef } from "react";
import { invoke, convertFileSrc } from "@/lib/tauri";
import { Play, Pause, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { WaveformCanvas } from "@/components/waveform-canvas";
import type { WaveformPeak, WaveformResponse, Timeline, SourceFile } from "@/types";

interface MediaPreviewProps {
  mediaType: "video" | "audio";
  mediaPath: string;
  duration: number;
  currentTime: number;
  isPlaying: boolean;
  volume: number;
  timelines?: Timeline[];
  sourceFiles?: SourceFile[];
  onBindMedia: (el: HTMLVideoElement | HTMLAudioElement | null) => void;
  onTogglePlay: () => void;
  onSeek: (time: number) => void;
  onVolumeChange: (v: number) => void;
}

export function MediaPreview({
  mediaType,
  mediaPath,
  duration,
  currentTime,
  isPlaying,
  volume,
  timelines = [],
  sourceFiles = [],
  onBindMedia,
  onTogglePlay,
  onSeek,
  onVolumeChange,
}: MediaPreviewProps) {
  const [peaks, setPeaks] = useState<WaveformPeak[]>([]);
  const [playablePath, setPlayablePath] = useState<string>("");
  const [muted, setMuted] = useState(false);
  const prevVolumeRef = useRef(volume);

  useEffect(() => {
    if (volume > 0) prevVolumeRef.current = volume;
  }, [volume]);

  // Fetch waveform data via Tauri command
  useEffect(() => {
    if (!mediaPath) return;
    invoke<WaveformResponse>("generate_waveform", {
      filePath: mediaPath,
      width: 2000,
    })
      .then((data) => setPeaks(data.peaks || []))
      .catch((err) => {
        console.error("[waveform] failed:", err, "mediaPath:", mediaPath);
        setPeaks([]);
      });
  }, [mediaPath]);

  // Resolve a playable path. For HEVC mp4 tagged as `hev1`, the backend
  // remuxes to `hvc1` (no re-encode) and returns the cached path; otherwise
  // returns the original path unchanged.
  useEffect(() => {
    if (!mediaPath) {
      setPlayablePath("");
      return;
    }
    let cancelled = false;
    invoke<string>("ensure_preview_path", { filePath: mediaPath })
      .then((p) => {
        if (!cancelled) setPlayablePath(p);
      })
      .catch((err) => {
        console.error("[preview] ensure_preview_path failed:", err);
        if (!cancelled) setPlayablePath(mediaPath);
      });
    return () => {
      cancelled = true;
    };
  }, [mediaPath]);

  const toggleMute = () => {
    if (muted) {
      onVolumeChange(prevVolumeRef.current || 1);
      setMuted(false);
    } else {
      onVolumeChange(0);
      setMuted(true);
    }
  };

  const mediaUrl = playablePath ? convertFileSrc(playablePath) : "";
  useEffect(() => {
    if (mediaUrl) {
      console.log("[media] path:", mediaPath, "→ playable:", playablePath, "→ url:", mediaUrl);
    }
  }, [mediaUrl, mediaPath, playablePath]);

  return (
    <div className="space-y-2">
      {mediaType === "video" ? (
        <div className="relative bg-black rounded-lg overflow-hidden aspect-video">
          <video
            ref={onBindMedia}
            src={mediaUrl}
            className="w-full h-full"
            playsInline
          />
        </div>
      ) : (
        <div className="rounded-lg overflow-hidden bg-card border border-border">
          <WaveformCanvas
            peaks={peaks}
            duration={duration}
            currentTime={currentTime}
            timelines={timelines}
            sourceFiles={sourceFiles}
            onSeek={onSeek}
            onTogglePlay={onTogglePlay}
            height={200}
          />
        </div>
      )}

      {/* Audio element (hidden for audio-only) */}
      {mediaType === "audio" && (
        <audio ref={onBindMedia} src={mediaUrl} preload="metadata" />
      )}

      {/* Waveform for video (small, below video) */}
      {mediaType === "video" && peaks.length > 0 && (
        <div className="rounded-md overflow-hidden bg-card border border-border">
          <WaveformCanvas
            peaks={peaks}
            duration={duration}
            currentTime={currentTime}
            timelines={timelines}
            sourceFiles={sourceFiles}
            onSeek={onSeek}
            onTogglePlay={onTogglePlay}
            height={48}
          />
        </div>
      )}

      {/* Play controls */}
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={onTogglePlay}
        >
          {isPlaying ? (
            <Pause className="h-4 w-4" />
          ) : (
            <Play className="h-4 w-4" />
          )}
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={toggleMute}
        >
          {muted || volume === 0 ? (
            <VolumeX className="h-4 w-4" />
          ) : (
            <Volume2 className="h-4 w-4" />
          )}
        </Button>

        <Slider
          className="w-24"
          value={[muted ? 0 : volume]}
          max={1}
          step={0.05}
          onValueChange={([v]) => {
            onVolumeChange(v);
            if (v > 0) setMuted(false);
          }}
        />
      </div>
    </div>
  );
}
