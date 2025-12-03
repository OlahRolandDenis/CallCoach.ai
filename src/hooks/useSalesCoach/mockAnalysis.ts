export const generateMockFeedback = (text: string) => {
  const emotions = ['joy', 'calm', 'nervousness', 'anger', 'neutral'];
  const sentiments = ['positive', 'neutral', 'negative'];
  return {
    emotion: emotions[Math.floor(Math.random() * emotions.length)],
    sentiment: sentiments[Math.floor(Math.random() * sentiments.length)],
    feedback: `Tip: Keep engaging with open questions for better results.`,
  };
};

