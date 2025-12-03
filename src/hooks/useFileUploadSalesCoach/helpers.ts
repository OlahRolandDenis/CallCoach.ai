import type { TranscriptSegment } from './types';

export const formatTime = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

export const formatDuration = (segments: TranscriptSegment[]): string => {
  if (segments.length === 0) return '0:00';
  const last = segments[segments.length - 1];
  return formatTime(last.end);
};

export const generateSentimentGraph = (segments: TranscriptSegment[]) => {
  const points: { time: string; sentiment: number }[] = [];
  let cumulativeSentiment = 0;
  let segmentCount = 0;

  points.push({ time: '0:00', sentiment: 50 });

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const score =
      seg.sentiment === 'positive' ? 80 :
      seg.sentiment === 'neutral' ? 60 :
      seg.sentiment === 'negative' ? 40 : 50;

    cumulativeSentiment += score;
    segmentCount++;

    if (i % 2 === 0 || points.length === 1) {
      const currentAvg = Math.round(cumulativeSentiment / segmentCount);
      const lastPoint = points[points.length - 1];
      if (points.length === 1 || Math.abs(currentAvg - lastPoint.sentiment) > 10) {
        points.push({
          time: formatTime(seg.start),
          sentiment: currentAvg,
        });
      }
    }
  }

  return points;
};

