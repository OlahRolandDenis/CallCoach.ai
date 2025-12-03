const SCRIPT_ID = 'azure-speech-sdk-script';
const SDK_URL =
  'https://cdn.jsdelivr.net/npm/microsoft-cognitiveservices-speech-sdk@1.36.0/distrib/browser/microsoft.cognitiveservices.speech.sdk.bundle.js';

export const loadAzureSDK = (onLoad: () => void, onError: (err: string) => void) => {
  if ((window as any).SpeechSDK) {
    onLoad();
    return;
  }
  if (document.getElementById(SCRIPT_ID)) {
    const interval = setInterval(() => {
      if ((window as any).SpeechSDK) {
        onLoad();
        clearInterval(interval);
      }
    }, 100);
    return () => clearInterval(interval);
  }
  const script = document.createElement('script');
  script.id = SCRIPT_ID;
  script.src = SDK_URL;
  script.async = true;
  script.onload = onLoad;
  script.onerror = () => onError('Azure Speech SDK failed to load.');
  document.body.appendChild(script);
};

