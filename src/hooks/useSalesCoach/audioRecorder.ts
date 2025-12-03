export const startMediaRecorder = async (audioChunksRef: React.MutableRefObject<Blob[]>): Promise<MediaRecorder> => {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
  mediaRecorder.ondataavailable = (e) => e.data.size > 0 && audioChunksRef.current.push(e.data);
  mediaRecorder.start(1000);
  return mediaRecorder;
};

