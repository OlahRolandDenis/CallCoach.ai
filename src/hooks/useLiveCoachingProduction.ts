import { useState, useRef, useCallback, useEffect } from 'react';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { createClient, LiveTranscriptionEvents } from '@deepgram/sdk';
import { RecordingState } from '../types';
import { auth, db, storage } from '../firebaseConfig';
import { collection, addDoc, serverTimestamp, doc, getDoc, updateDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

const DEEPGRAM_API_KEY = import.meta.env.VITE_DEEPGRAM_API_KEY;
const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

// Enhanced detection patterns
const PRICE_REGEX = /\b(price|cost|expensive|budget|too much|pricing|afford|how much|cheap|worth it|value|pay|invest|money|costly|expensive)\b/i;
const BUYING_SIGNALS = ['sounds good', 'makes sense', 'interesting', 'tell me more', 'how does it work', 'what\'s next', 'next steps', 'i like it', 'that works', 'perfect', 'great', 'awesome', 'good point', 'exactly', 'yes', 'agree', 'love it', 'fantastic', 'amazing', 'cool'];
const NEGATIVE_WORDS = ['not sure', 'don\'t think', 'concerned', 'problem', 'issue', 'hesitant', 'confused', 'frustrated', 'worried', 'unsure', 'doubt', 'skeptical', 'not convinced', 'but', 'however', 'wait', 'actually', 'to be honest', 'let me think'];
const ENGAGEMENT_SIGNALS = ['really', 'wow', 'interesting', 'cool', 'amazing', 'love it', 'fantastic', 'tell me more', 'that\'s fascinating', 'go on'];
const DISENGAGEMENT_SIGNALS = ['maybe', 'not sure', 'let me think', 'i\'ll get back', 'busy', 'later', 'umm', 'ahh', 'well', 'you know', 'actually', 'to be honest'];
const COMPETITOR_REGEX = /\b(salesforce|hubspot|competitor|alternative|other options|comparing|also looking at|versus|vs|compared to|different from)\b/i;
const AUTHORITY_REGEX = /\b(decision maker|boss|manager|approver|authority|lead|team|board|committee|CEO|CTO|director|head of|vp|vice president)\b/i;
const TIMELINE_REGEX = /\b(by Q\d|next month|this quarter|urgent|asap|soon|deadline|when|timeline|timeframe|schedule|by when|how soon)\b/i;
const TECHNICAL_REGEX = /\b(integrate|API|compatibility|feature|support|system|setup|install|technical|security|implementation|deployment|migration)\b/i;
const OBJECTION_REGEX = /\b(concern|worried|problem|issue|not sure|hesitant|doubt|risk|scared|afraid|nervous|anxious|uncertain)\b/i;

// New: Subtle cue patterns
const HESITATION_PATTERNS = ['um', 'uh', 'er', 'ah', 'well', 'you know', 'like', 'actually', 'basically', 'i mean'];
const EXCITEMENT_PATTERNS = ['wow', 'awesome', 'great', 'perfect', 'excellent', 'fantastic', 'amazing', 'love it'];
const DOUBT_PATTERNS = ['i guess', 'maybe', 'perhaps', 'possibly', 'could be', 'might', 'not certain'];


// Helper pentru a detecta dacă textul este un răspuns scurt de confirmare
const isShortAffirmation = (text: string): boolean => {
  const lowerText = text.toLowerCase().trim();
  const shortAffirmations = [
    'yes', 'yep', 'yeah', 'sure', 'ok', 'okay', 'right',
    'exactly', 'correct', 'absolutely', 'definitely', 'indeed',
    'mhmm', 'uh huh', 'mm hmm', 'i agree', 'true', 'got it',
    'understood', 'makes sense', 'sounds good', 'perfect', 'great'
  ];
  
  return shortAffirmations.some(affirmation => 
    lowerText === affirmation || 
    lowerText.startsWith(affirmation + ' ') || 
    lowerText.endsWith(' ' + affirmation)
  );
};

interface Segment {
  speaker: 'Agent' | 'Customer';
  text: string;
  emotion?: string;
  sentiment?: string;
  timestamp: number;
  coaching?: string;
  trigger?: string;
  engagement?: string;
  start?: number;
  end?: number;
  category?: 'question' | 'statement' | 'story' | 'transition' | 'objection';
  subtleCues?: string[];
}

interface ConversationContext {
  customerEngagement: 'high' | 'medium' | 'low';
  customerMood: 'positive' | 'neutral' | 'negative' | 'hesitant' | 'excited';
  agentPacing: 'too-fast' | 'good' | 'too-slow';
  priceDiscussed: boolean;
  questionAsked: boolean;
  lastCustomerResponse: string;
  conversationPhase: 'opening' | 'discovery' | 'presentation' | 'objection' | 'closing';
  keyFacts: string[];
  customerName?: string;
  customerCompany?: string;
  painPoints: string[];
  goals: string[];
}

interface TriggerState {
  lastSpeaker: 'Agent' | 'Customer' | null;
  lastCustomerSpokeAt: number;
  lastAgentSpokeAt: number;
  lastCustomerAskedQuestionAt: number;
  agentMonologStart: number;
  totalGeminiCalls: number;
  totalCost: number;
  sentimentHistory: number[];
  engagementHistory: string[];
  talkRatio: { agent: number; customer: number };
  questionsAsked: number;
}

interface WingmanState {
  subtleCues: string[];
  conversationContext: string[];
  nextBestAction: string;
  talkRatio: string;
  questionsAsked: number;
  conversationPhase: string;
  agentPacing: string;
}

const COST_LIMITS = {
  maxGeminiCallsPerCall: 50,
  maxCostPerCall: 1.0,
  minCallDurationForAnalysis: 40
};

export const useLiveCoachingProduction = () => {
  const [recordingState, setRecordingState] = useState<RecordingState>(RecordingState.IDLE);
  const [transcript, setTranscript] = useState<Segment[]>([]);
  const [realtimeFeedback, setRealtimeFeedback] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [currentSpeaker, setCurrentSpeaker] = useState<string>('');
  const [isDemoMode] = useState<boolean>(true);
  const [demoAttempts, setDemoAttempts] = useState<number>(3);
  const [recordingTimer, setRecordingTimer] = useState<number>(30);
  const [setupStep, setSetupStep] = useState<'idle' | 'mic' | 'tab' | 'ready'>('idle');
  const [isTabCaptured, setIsTabCaptured] = useState<boolean>(false);
  
  // New Wingman states
  const [subtleCues, setSubtleCues] = useState<string[]>([]);
  const [conversationContext, setConversationContext] = useState<string[]>([]);
  const [nextBestAction, setNextBestAction] = useState<string>('');
  const [talkRatio, setTalkRatio] = useState<string>('50:50');
  const [questionsAsked, setQuestionsAsked] = useState<number>(0);
  const [conversationPhase, setConversationPhase] = useState<string>('opening');
  const [agentPacing, setAgentPacing] = useState<string>('good');

  // ✅ FIX PRINCIPAL: Folosim REF pentru transcript (nu doar state)
  const transcriptRef = useRef<Segment[]>([]);

  const agentDeepgramRef = useRef<any>(null);
  const clientDeepgramRef = useRef<any>(null);
  const geminiModelRef = useRef<any>(null);
  const agentRecorderRef = useRef<MediaRecorder | null>(null);
  const clientRecorderRef = useRef<MediaRecorder | null>(null);
  const agentStreamRef = useRef<MediaStream | null>(null);
  const clientStreamRef = useRef<MediaStream | null>(null);
  const agentChunksRef = useRef<Blob[]>([]);
  const clientChunksRef = useRef<Blob[]>([]);
  const recordingStartTimeRef = useRef<number>(0);
  const conversationContextRef = useRef<string[]>([]);
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const globalStartTimeRef = useRef<number>(0);
  
  const agentTextBufferRef = useRef<string>('');
  const clientTextBufferRef = useRef<string>('');
  
  const lastAgentTextRef = useRef<string>('');
  const lastClientTextRef = useRef<string>('');
  
  const coachingCooldownRef = useRef<{ Agent: number; Customer: number }>({
    Agent: 0,
    Customer: 0
  });

  const contextRef = useRef<ConversationContext>({
    customerEngagement: 'medium',
    customerMood: 'neutral',
    agentPacing: 'good',
    priceDiscussed: false,
    questionAsked: false,
    lastCustomerResponse: '',
    conversationPhase: 'opening',
    keyFacts: [],
    painPoints: [],
    goals: []
  });

  const triggerStateRef = useRef<TriggerState>({
    lastSpeaker: null,
    lastCustomerSpokeAt: 0,
    lastAgentSpokeAt: 0,
    lastCustomerAskedQuestionAt: 0,
    agentMonologStart: 0,
    totalGeminiCalls: 0,
    totalCost: 0,
    sentimentHistory: [],
    engagementHistory: [],
    talkRatio: { agent: 0, customer: 0 },
    questionsAsked: 0
  });

  // New: Wingman state ref
  const wingmanStateRef = useRef<WingmanState>({
    subtleCues: [],
    conversationContext: [],
    nextBestAction: '',
    talkRatio: '50:50',
    questionsAsked: 0,
    conversationPhase: 'opening',
    agentPacing: 'good'
  });

  useEffect(() => {
    try {
      const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
      const model = genAI.getGenerativeModel({ 
        model: 'gemini-2.0-flash-exp'
      });
      geminiModelRef.current = model;
      console.log('✓ Gemini initialized');
    } catch (error) {
      console.error('Gemini init error:', error);
    }
  }, []);

  useEffect(() => {
    const checkDemoAttempts = async () => {
      const user = auth.currentUser;
      if (user) {
        try {
          const userRef = doc(db, "users", user.uid);
          const userDoc = await getDoc(userRef);
          
          if (userDoc.exists()) {
            const userData = userDoc.data();
            const attempts = userData.demoAttempts || 3;
            setDemoAttempts(attempts);
          }
        } catch (error) {
          console.error("Error checking demo attempts:", error);
        }
      }
    };
    checkDemoAttempts();
  }, []);

  const safeParseJSON = (text: string, fallback: any) => {
    try {
      // Try to find JSON in the response
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      return JSON.parse(text);
    } catch {
      console.warn('Invalid JSON, using fallback:', text.substring(0, 100));
      return fallback;
    }
  };

  const canMakeGeminiCall = (): boolean => {
    const state = triggerStateRef.current;
    return state.totalGeminiCalls < COST_LIMITS.maxGeminiCallsPerCall && 
           state.totalCost < COST_LIMITS.maxCostPerCall;
  };

  // NEW: Detect subtle cues in text
  const detectSubtleCues = (text: string, speaker: 'Agent' | 'Customer'): string[] => {
    const lowerText = text.toLowerCase();
    const cues: string[] = [];
    
    // Detect hesitation
    const hesitationCount = HESITATION_PATTERNS.filter(pattern => 
      lowerText.includes(pattern)
    ).length;
    
    if (hesitationCount >= 2) {
      cues.push(`${speaker} shows hesitation (${hesitationCount} hesitation words)`);
    }
    
    // Detect excitement
    if (EXCITEMENT_PATTERNS.some(pattern => lowerText.includes(pattern))) {
      cues.push(`${speaker} sounds excited`);
    }
    
    // Detect doubt
    if (DOUBT_PATTERNS.some(pattern => lowerText.includes(pattern))) {
      cues.push(`${speaker} expresses uncertainty`);
    }
    
    // Detect repetition
    const words = lowerText.split(/\s+/);
    const wordCounts: {[key: string]: number} = {};
    words.forEach(word => {
      if (word.length > 3) {
        wordCounts[word] = (wordCounts[word] || 0) + 1;
      }
    });
    
    const repeatedWords = Object.entries(wordCounts)
      .filter(([_, count]) => count >= 2)
      .map(([word]) => word);
    
    if (repeatedWords.length > 0 && speaker === 'Customer') {
      cues.push(`Customer repeats: ${repeatedWords.slice(0, 2).join(', ')} - important to them`);
    }
    
    // Detect questions
    if (lowerText.includes('?')) {
      if (speaker === 'Customer') {
        cues.push('Customer is asking questions - good engagement');
        triggerStateRef.current.questionsAsked++;
        setQuestionsAsked(triggerStateRef.current.questionsAsked);
      }
    }
    
    // Detect long monolog
    if (speaker === 'Agent') {
      const wordCount = words.length;
      if (wordCount > 40) {
        cues.push('Long monologue - consider pausing for customer response');
      }
    }
    
    return cues;
  };

  // NEW: Extract key facts from conversation
  const extractKeyFacts = (text: string, speaker: 'Agent' | 'Customer') => {
    const lowerText = text.toLowerCase();
    const newFacts: string[] = [];
    
    // Extract names (simple pattern)
    if (speaker === 'Customer') {
      const nameMatch = text.match(/\b(I'm|I am|my name is) ([A-Z][a-z]+)/i);
      if (nameMatch && nameMatch[2]) {
        contextRef.current.customerName = nameMatch[2];
        newFacts.push(`Customer name: ${nameMatch[2]}`);
      }
      
      // Extract company
      const companyMatch = text.match(/\b(I work at|company is|at ([A-Z][a-zA-Z&]+))/i);
      if (companyMatch) {
        contextRef.current.customerCompany = companyMatch[2] || companyMatch[1];
        newFacts.push(`Customer company: ${contextRef.current.customerCompany}`);
      }
    }
    
    // Extract pain points
    const painWords = ['problem', 'issue', 'challenge', 'struggle', 'pain', 'difficult', 'hard', 'frustrated'];
    if (painWords.some(word => lowerText.includes(word)) && speaker === 'Customer') {
      const painSentence = text.split(/[.!?]/)[0];
      if (painSentence.length > 10) {
        contextRef.current.painPoints.push(painSentence);
        newFacts.push(`Pain point: ${painSentence.substring(0, 60)}...`);
      }
    }
    
    // Extract goals/timelines
    if (TIMELINE_REGEX.test(lowerText) && speaker === 'Customer') {
      newFacts.push(`Timeline mentioned: ${text.substring(0, 50)}...`);
    }
    
    // Extract budget/price
    if (PRICE_REGEX.test(lowerText) && speaker === 'Customer') {
      newFacts.push(`Budget/price discussion`);
    }
    
    return newFacts;
  };

  // NEW: Update talk ratio
  const updateTalkRatio = () => {
    const segments = transcriptRef.current;
    const agentSegments = segments.filter(s => s.speaker === 'Agent');
    const customerSegments = segments.filter(s => s.speaker === 'Customer');
    
    const agentWords = agentSegments.reduce((sum, s) => sum + s.text.split(/\s+/).length, 0);
    const customerWords = customerSegments.reduce((sum, s) => sum + s.text.split(/\s+/).length, 0);
    
    const totalWords = agentWords + customerWords;
    if (totalWords > 0) {
      const agentPercent = Math.round((agentWords / totalWords) * 100);
      const customerPercent = 100 - agentPercent;
      const ratio = `${agentPercent}:${customerPercent}`;
      
      triggerStateRef.current.talkRatio = { agent: agentPercent, customer: customerPercent };
      setTalkRatio(ratio);
      
      // Update pacing based on ratio
      if (agentPercent > 70) {
        contextRef.current.agentPacing = 'too-fast';
        setAgentPacing('too-fast');
      } else if (agentPercent < 30) {
        contextRef.current.agentPacing = 'too-slow';
        setAgentPacing('too-slow');
      } else {
        contextRef.current.agentPacing = 'good';
        setAgentPacing('good');
      }
    }
  };

  // NEW: Update conversation phase
  const updateConversationPhase = () => {
    const segments = transcriptRef.current;
    if (segments.length < 3) {
      contextRef.current.conversationPhase = 'opening';
    } else if (segments.length < 8) {
      contextRef.current.conversationPhase = 'discovery';
    } else if (contextRef.current.priceDiscussed) {
      if (contextRef.current.customerMood === 'negative' || contextRef.current.customerMood === 'hesitant') {
        contextRef.current.conversationPhase = 'objection';
      } else {
        contextRef.current.conversationPhase = 'closing';
      }
    } else {
      contextRef.current.conversationPhase = 'presentation';
    }
    
    setConversationPhase(contextRef.current.conversationPhase);
  };

  // NEW: Generate next best action
  const generateNextBestAction = () => {
    const phase = contextRef.current.conversationPhase;
    const mood = contextRef.current.customerMood;
    const engagement = contextRef.current.customerEngagement;
    
    let action = '';
    
    switch (phase) {
      case 'opening':
        action = 'Build rapport - ask about their role or challenges';
        break;
      case 'discovery':
        if (contextRef.current.painPoints.length === 0) {
          action = 'Ask: "What\'s your biggest challenge right now?"';
        } else {
          action = `Dig deeper on: ${contextRef.current.painPoints[0]?.substring(0, 40)}...`;
        }
        break;
      case 'presentation':
        if (!contextRef.current.priceDiscussed) {
          action = 'Connect features to their specific pain points';
        } else {
          action = 'Address any concerns about price or implementation';
        }
        break;
      case 'objection':
        if (mood === 'negative') {
          action = 'Acknowledge concern and ask "What would make you feel more comfortable?"';
        } else {
          action = 'Ask trial close: "If we could solve X, would you move forward?"';
        }
        break;
      case 'closing':
        action = 'Propose clear next steps and timeline';
        break;
      default:
        action = 'Keep the conversation flowing naturally';
    }
    
    // Adjust based on engagement
    if (engagement === 'low') {
      action = 'Ask an engaging question to re-engage customer';
    } else if (engagement === 'high') {
      action = 'Leverage their excitement - suggest a demo or trial';
    }
    
    setNextBestAction(action);
    wingmanStateRef.current.nextBestAction = action;
  };

  const analyzeConversationContext = (text: string, speaker: 'Agent' | 'Customer') => {
    const lowerText = text.toLowerCase();
    const context = contextRef.current;

    if (speaker === 'Customer') {
      const hasEngagement = ENGAGEMENT_SIGNALS.some(signal => lowerText.includes(signal));
      const hasDisengagement = DISENGAGEMENT_SIGNALS.some(signal => lowerText.includes(signal));
      
      if (hasEngagement) {
        context.customerEngagement = 'high';
      } else if (hasDisengagement) {
        context.customerEngagement = 'low';
      }

      const positiveWords = BUYING_SIGNALS.filter(signal => lowerText.includes(signal)).length;
      const negativeWords = NEGATIVE_WORDS.filter(word => lowerText.includes(word)).length;
      
      if (positiveWords > negativeWords) {
        context.customerMood = 'positive';
      } else if (negativeWords > positiveWords) {
        context.customerMood = 'negative';
      } else if (negativeWords > 0) {
        context.customerMood = 'hesitant';
      } else if (EXCITEMENT_PATTERNS.some(pattern => lowerText.includes(pattern))) {
        context.customerMood = 'excited';
      }

      context.lastCustomerResponse = text;

      if (lowerText.includes('?')) {
        context.questionAsked = true;
      }
    }

    if (speaker === 'Agent') {
      if (PRICE_REGEX.test(lowerText)) {
        context.priceDiscussed = true;
      }

      const wordCount = text.split(' ').length;
      const timeSinceLastCustomer = Date.now() - triggerStateRef.current.lastCustomerSpokeAt;
      
      if (wordCount > 30 && timeSinceLastCustomer < 5000) {
        context.agentPacing = 'too-fast';
        setAgentPacing('too-fast');
      } else if (wordCount < 10 && timeSinceLastCustomer > 10000) {
        context.agentPacing = 'too-slow';
        setAgentPacing('too-slow');
      } else {
        context.agentPacing = 'good';
        setAgentPacing('good');
      }
    }

    // Extract key facts
    const newFacts = extractKeyFacts(text, speaker);
    if (newFacts.length > 0) {
      context.keyFacts.push(...newFacts);
      setConversationContext(prev => [...prev, ...newFacts].slice(-6));
      wingmanStateRef.current.conversationContext = [...wingmanStateRef.current.conversationContext, ...newFacts].slice(-6);
    }

    // Detect subtle cues
    const cues = detectSubtleCues(text, speaker);
    if (cues.length > 0) {
      setSubtleCues(prev => [...prev, ...cues].slice(-5));
      wingmanStateRef.current.subtleCues = [...wingmanStateRef.current.subtleCues, ...cues].slice(-5);
    }

    // Update talk ratio and phase
    updateTalkRatio();
    updateConversationPhase();
    generateNextBestAction();
  };

  const analyzeWithGemini = async (
  text: string,
  speaker: 'Agent' | 'Customer',
  trigger?: string | null
) => {
  const now = Date.now();
  
  // Verificăm dacă avem trigger urgent
  const isUrgentTrigger = trigger && (
    COMPETITOR_REGEX.test(text) || 
    PRICE_REGEX.test(text) || 
    OBJECTION_REGEX.test(text)
  );

  const cooldown = isUrgentTrigger ? 500 : 3000;
  if (now - coachingCooldownRef.current[speaker] < cooldown) return;

  const lastText = speaker === 'Agent' ? lastAgentTextRef.current : lastClientTextRef.current;
  
  // ✅ MODIFICARE: Nu mai respinge răspunsurile scurte - doar dacă e exact același text
  if (text === lastText) return;

  // ✅ PENTRU RĂSPUNSURI FOARTE SCURTE: Sari peste AI dar păstrează context
  const isVeryShort = text.split(/\s+/).length <= 2;
  if (isVeryShort) {
    // Update doar ultimul segment cu informații de context
    const lastIndex = transcriptRef.current.length - 1;
    if (lastIndex >= 0) {
      // Găsește ultimul segment pentru acest speaker
      for (let i = lastIndex; i >= 0; i--) {
        if (transcriptRef.current[i].speaker === speaker && 
            transcriptRef.current[i].text === text) {
          
          // Update context pentru răspunsuri scurte pozitive
          if (speaker === 'Customer') {
            if (BUYING_SIGNALS.some(signal => text.toLowerCase().includes(signal))) {
              transcriptRef.current[i] = {
                ...transcriptRef.current[i],
                engagement: 'high'
              };
              
              // Update și în state
              setTranscript(prev => {
                const updated = [...prev];
                if (updated[i]) {
                  updated[i] = transcriptRef.current[i];
                }
                return updated;
              });
            }
          }
          break;
        }
      }
    }
    
    // Update lastText
    if (speaker === 'Agent') {
      lastAgentTextRef.current = text;
    } else {
      lastClientTextRef.current = text;
    }
    
    return; // ✅ NU face AI pentru răspunsuri foarte scurte
  }

  // ✅ ANALIZĂ AI doar pentru segmente mai lungi
  analyzeConversationContext(text, speaker);

  if (speaker === 'Agent') {
    lastAgentTextRef.current = text;
  } else {
    lastClientTextRef.current = text;
  }
  
  coachingCooldownRef.current[speaker] = now;

  // ❌ STERGE această secțiune care creează segmentul (acum se creează în callback-ul Deepgram)
  // const normalizedTime = (now - globalStartTimeRef.current) / 1000;
  // const context = contextRef.current;
  // 
  // // Detect subtle cues for this segment
  // const segmentCues = detectSubtleCues(text, speaker);
  // 
  // const baseSegment: Segment = {
  //   speaker,
  //   text,
  //   timestamp: normalizedTime,
  //   trigger: trigger || undefined,
  //   engagement: context.customerEngagement,
  //   start: normalizedTime,
  //   end: normalizedTime + 2,
  //   subtleCues: segmentCues
  // };
  // 
  // // ✅ SALVARE în ambele locuri (state + ref)
  // transcriptRef.current.push(baseSegment);
  // setTranscript(prev => [...prev, baseSegment]);
  // conversationContextRef.current.push(`[${speaker}] ${text}`);
  // setCurrentSpeaker(speaker);
  // 
  // console.log(`📝 Segment added (with AI): [${speaker}] "${text.substring(0, 50)}..." (Total: ${transcriptRef.current.length})`);

  // ✅ În schimb, găsește segmentul existent și îl actualizează cu AI data
  const context = contextRef.current;
  const lastIndex = transcriptRef.current.length - 1;
  
  if (lastIndex >= 0) {
    // Caută ultimul segment pentru acest speaker cu acest text
    for (let i = lastIndex; i >= 0; i--) {
      if (transcriptRef.current[i].speaker === speaker && 
          transcriptRef.current[i].text.includes(text)) {
        
        console.log(`🤖 Applying AI analysis to existing segment: [${speaker}] "${text.substring(0, 50)}..."`);
        
        // Nu mai e nevoie de segment nou - segmentul a fost deja creat în callback-ul Deepgram
        // Doar adaugă analiza AI la segmentul existent
        
        const shouldAnalyze = 
          speaker === 'Customer' || 
          (speaker === 'Agent' && transcriptRef.current.length % 3 === 0);

        if (!shouldAnalyze || !canMakeGeminiCall()) {
          return;
        }

        try {
          const model = geminiModelRef.current;
          if (!model) return;

          const recentContext = conversationContextRef.current.slice(-8).join('\n');
          
          // Prompt-ul rămâne la fel...
          const prompt = `You are an expert sales coach with 20 years experience. Analyze this live conversation and give ONE specific, tactical tip.

FULL CONVERSATION CONTEXT:
Current speaker: ${speaker}
Just said: "${text}"
${trigger ? `⚡ TRIGGER DETECTED: ${trigger}` : ''}
Customer mood: ${context.customerMood}
Engagement level: ${context.customerEngagement}
Conversation phase: ${context.conversationPhase}
Agent pacing: ${context.agentPacing}
Price discussed: ${context.priceDiscussed ? 'Yes' : 'No'}

CUSTOMER PROFILE:
${context.customerName ? `Name: ${context.customerName}` : 'Name not yet shared'}
${context.customerCompany ? `Company: ${context.customerCompany}` : 'Company not yet shared'}
Pain points identified: ${context.painPoints.length > 0 ? context.painPoints.slice(0, 2).join(', ') : 'None yet'}
Goals/timelines: ${context.goals.length > 0 ? context.goals.join(', ') : 'None yet'}

KEY FACTS FROM CONVERSATION:
${context.keyFacts.slice(-5).join('\n') || 'Early in conversation'}

RECENT DIALOGUE:
${recentContext || "Start of call"}

COACHING RULES:
1. Be SPECIFIC and ACTIONABLE (what to say next)
2. Consider the CONVERSATION PHASE
3. Address the CUSTOMER'S CURRENT MOOD
4. Build on PREVIOUSLY SHARED INFORMATION
5. Don't repeat generic advice

EXAMPLES OF GOOD COACHING:
❌ "Build rapport" → ✅ "Say: 'That's interesting about your role. How does that impact your daily challenges?'"
❌ "Listen more" → ✅ "Pause for 3 seconds after they finish, then ask: 'What part of that is most frustrating for you?'"
❌ "Handle objection" → ✅ "Acknowledge: 'I understand the price concern. If we could show a 3-month ROI, would that help?'"

Respond ONLY with JSON:
{
  "emotion": "confident|nervous|interested|hesitant|calm|excited|confused|frustrated",
  "sentiment": "positive|neutral|negative",
  "coaching": "ONE specific thing to say/do next (10-15 words max)",
  "urgency": "low|medium|high|critical",
  "category": "question|statement|story|transition|objection_handling|rapport_building",
  "reasoning": "Brief explanation of why this works now (15 words max)"
}`;
          
          const result = await model.generateContent([{ text: prompt }]);
          const response = await result.response;
          let analysisText = response.text()
            .replace(/```json\n?/g, '')
            .replace(/```\n?/g, '')
            .trim();

          const parsed = safeParseJSON(analysisText, {
            emotion: 'neutral',
            sentiment: 'neutral',
            coaching: 'Continue listening actively',
            urgency: 'low',
            category: 'statement',
            reasoning: 'Early in conversation'
          });

          triggerStateRef.current.totalGeminiCalls++;
          triggerStateRef.current.totalCost += 0.001;

          const sentimentScore = parsed.sentiment === 'positive' ? 75 : 
                                parsed.sentiment === 'negative' ? 25 : 50;
          triggerStateRef.current.sentimentHistory.push(sentimentScore);
          triggerStateRef.current.engagementHistory.push(context.customerEngagement);

          // ✅ UPDATE segmentul existent cu datele AI
          transcriptRef.current[i] = {
            ...transcriptRef.current[i],
            emotion: parsed.emotion,
            sentiment: parsed.sentiment,
            coaching: parsed.coaching,
            category: parsed.category,
            trigger: trigger || transcriptRef.current[i].trigger // Păstrează trigger-ul vechi dacă există
          };

          // Update și în state
          setTranscript(prev => {
            const updated = [...prev];
            if (updated[i]) {
              updated[i] = transcriptRef.current[i];
            }
            return updated;
          });

          if (parsed.coaching && parsed.coaching !== 'Continue listening actively') {
            // ... restul codului pentru realtimeFeedback rămâne la fel
            const getIcon = () => {
              if (parsed.urgency === 'critical') return '🚨';
              if (parsed.urgency === 'high') return '⚠️';
              if (context.customerMood === 'negative') return '🔄';
              if (context.customerMood === 'positive') return '✅';
              if (parsed.category === 'question') return '❓';
              if (parsed.category === 'objection_handling') return '💡';
              if (context.conversationPhase === 'closing') return '🎯';
              if (PRICE_REGEX.test(text)) return '💰';
              if (COMPETITOR_REGEX.test(text)) return '⚔️';
              return '💬';
            };
            
            const formattedCoaching = `${getIcon()} ${parsed.coaching}`;
            setRealtimeFeedback(prev => [formattedCoaching, ...prev].slice(0, 5));
          }

        } catch (error: any) {
          if (error.message?.includes('429') || error.message?.includes('quota')) {
            console.warn('⚠️ Gemini rate limit reached');
            setRealtimeFeedback(prev => ['⚠️ AI analysis paused (rate limit)', ...prev].slice(0, 5));
          } else {
            console.error('Gemini error:', error);
          }
        }
        
        break; // Ieși din loop după ce ai găsit segmentul
      }
    }
  }
};

  const setupDeepgramStream = async (
    stream: MediaStream,
    speaker: 'Agent' | 'Customer',
    retryCount: number = 0
  ) => {
    try {
      if (!DEEPGRAM_API_KEY || DEEPGRAM_API_KEY.length < 30) {
        console.error(`❌ Invalid Deepgram API key for ${speaker}`);
        setError(`Deepgram API key invalid for ${speaker}`);
        throw new Error('Invalid Deepgram API key');
      }

      console.log(`🔑 Setting up Deepgram for ${speaker}...`);
      
      const deepgram = createClient(DEEPGRAM_API_KEY);

      const connection = deepgram.listen.live({
        model: 'nova-2',
        language: 'en-US',
        smart_format: true,
        interim_results: true,
        endpointing: 300,
        punctuate: true,
        utterance_end_ms: 1000,
        filler_words: true,
        numerals: true
      });

      if (speaker === 'Agent') {
        agentDeepgramRef.current = connection;
      } else {
        clientDeepgramRef.current = connection;
      }

      connection.on(LiveTranscriptionEvents.Transcript, (data: any) => {
  try {
    const isFinal = data.is_final === true;
    const text = data.channel?.alternatives?.[0]?.transcript;
    
    if (text && text.trim().length > 0) {
      console.log(`🎤 ${speaker}: "${text}" (final: ${isFinal})`);
      
      // ✅ MODIFICAȚIE: Folosește buffer doar pentru interim, procesează doar final
      if (speaker === 'Agent') {
        if (isFinal) {
          agentTextBufferRef.current = text.trim();
        } else {
          // Pentru interim, adaugă la buffer dar NU crea segment
          agentTextBufferRef.current = text.trim();
          return; // Nu procesa interim
        }
      } else {
        if (isFinal) {
          clientTextBufferRef.current = text.trim();
        } else {
          clientTextBufferRef.current = text.trim();
          return; // Nu procesa interim
        }
      }
      
      const buffer = speaker === 'Agent' ? agentTextBufferRef.current : clientTextBufferRef.current;
      const processedText = buffer.trim();
      const wordCount = processedText.split(/\s+/).length;
      
      // ✅ MODIFICARE: Adaugă segmentul DOAR pentru final sau pentru răspunsuri scurte de confirmare
      const shouldAddSegment = 
        isFinal || // ✅ Doar final
        (speaker === 'Customer' && wordCount === 1) || // ✅ Customer răspunsuri de 1 cuvânt
        isShortAffirmation(processedText); // ✅ Răspunsuri scurte de confirmare
      
      if (shouldAddSegment && processedText.length > 0) {
        const normalizedTime = (Date.now() - globalStartTimeRef.current) / 1000;
        
        // ✅ Creează segmentul
        const segmentCues = detectSubtleCues(processedText, speaker);
        
        // Extract key facts
        const newFacts = extractKeyFacts(processedText, speaker);
        if (newFacts.length > 0) {
          contextRef.current.keyFacts.push(...newFacts);
          setConversationContext(prev => [...prev, ...newFacts].slice(-6));
          wingmanStateRef.current.conversationContext = [...wingmanStateRef.current.conversationContext, ...newFacts].slice(-6);
        }
        
        const baseSegment: Segment = {
          speaker,
          text: processedText,
          timestamp: normalizedTime,
          engagement: contextRef.current.customerEngagement,
          start: normalizedTime,
          end: normalizedTime + 2,
          subtleCues: segmentCues
        };
        
        // ✅ SALVARE IMEDIATĂ
        transcriptRef.current.push(baseSegment);
        setTranscript(prev => [...prev, baseSegment]);
        conversationContextRef.current.push(`[${speaker}] ${processedText}`);
        setCurrentSpeaker(speaker);
        
        console.log(`📝 Segment added: [${speaker}] "${processedText.substring(0, 50)}..." (Total: ${transcriptRef.current.length})`);
        
        // ✅ Update context
        analyzeConversationContext(processedText, speaker);
        
        // ✅ Reset buffer
        if (speaker === 'Agent') {
          agentTextBufferRef.current = '';
        } else {
          clientTextBufferRef.current = '';
        }
        
        // ✅ DECIDE dacă să apelezi AI
        const shouldAnalyzeWithAI = 
          (speaker === 'Customer' && wordCount >= 4) || 
          (speaker === 'Agent' && wordCount >= 8) || 
          (speaker === 'Customer' && PRICE_REGEX.test(processedText)) || 
          (speaker === 'Customer' && OBJECTION_REGEX.test(processedText)) || 
          (speaker === 'Customer' && COMPETITOR_REGEX.test(processedText)) || 
          (speaker === 'Agent' && transcriptRef.current.length % 3 === 0);
        
        if (shouldAnalyzeWithAI && canMakeGeminiCall()) {
          // Detect triggers pentru AI
          let detectedTrigger: string | null = null;
          
          if (PRICE_REGEX.test(processedText)) {
            detectedTrigger = 'price_discussion';
          } else if (COMPETITOR_REGEX.test(processedText)) {
            detectedTrigger = 'competitor_mention';
          } else if (OBJECTION_REGEX.test(processedText)) {
            detectedTrigger = 'objection';
          } else if (AUTHORITY_REGEX.test(processedText)) {
            detectedTrigger = 'authority_mention';
          } else if (TIMELINE_REGEX.test(processedText)) {
            detectedTrigger = 'timeline_discussion';
          } else if (TECHNICAL_REGEX.test(processedText)) {
            detectedTrigger = 'technical_question';
          }
          
          // ✅ APEL AI
          analyzeWithGemini(processedText, speaker, detectedTrigger);
        }
      }
    }
  } catch (error) {
    console.error(`❌ Error processing ${speaker} transcript:`, error);
  }
});

      connection.on(LiveTranscriptionEvents.Error, (error: any) => {
        console.error(`❌ Deepgram ${speaker} error:`, error);
        
        if (retryCount < 3) {
          const delay = 1000 * (retryCount + 1);
          setTimeout(() => {
            setupDeepgramStream(stream, speaker, retryCount + 1);
          }, delay);
        }
      });

      connection.on(LiveTranscriptionEvents.Open, () => {
        console.log(`✅ Deepgram ${speaker} CONNECTED!`);
        
        if (!stream.active) {
          console.error(`❌ ${speaker} stream not active!`);
          return;
        }
        
        if (speaker === 'Customer' && clientRecorderRef.current?.state === 'recording') return;
        if (speaker === 'Agent' && agentRecorderRef.current?.state === 'recording') return;
        
        const getCompatibleMimeType = () => {
          const types = [
            'audio/webm;codecs=opus',
            'audio/webm',
            'audio/mp4',
            ''
          ];
          
          for (const type of types) {
            if (!type) return undefined;
            if (MediaRecorder.isTypeSupported(type)) {
              return type;
            }
          }
          return undefined;
        };

        const mimeType = getCompatibleMimeType();
        
        const options: MediaRecorderOptions = {
          audioBitsPerSecond: 128000
        };
        
        if (mimeType) {
          options.mimeType = mimeType;
        }
        
        let mediaRecorder: MediaRecorder;
        
        try {
          mediaRecorder = new MediaRecorder(stream, options);
        } catch (recorderError) {
          mediaRecorder = new MediaRecorder(stream);
        }
        
        if (speaker === 'Agent') {
          agentRecorderRef.current = mediaRecorder;
        } else {
          clientRecorderRef.current = mediaRecorder;
        }
        
        mediaRecorder.ondataavailable = (event) => {
          if (event.data.size > 0 && connection.getReadyState() === 1) {
            try {
              connection.send(event.data);
              
              if (speaker === 'Agent') {
                if (agentChunksRef.current.length < 200) {
                  agentChunksRef.current.push(event.data);
                }
              } else {
                if (clientChunksRef.current.length < 200) {
                  clientChunksRef.current.push(event.data);
                }
              }
            } catch (sendError) {
              console.error(`❌ Error sending ${speaker} audio:`, sendError);
            }
          }
        };
        
        mediaRecorder.onerror = (event) => {
          console.error(`❌ MediaRecorder ${speaker} error:`, event);
        };
        
        try {
          mediaRecorder.start(250);
          
          setTimeout(() => {
            if (mediaRecorder.state === 'recording') {
              console.log(`✅ ${speaker} MediaRecorder RECORDING!`);
            }
          }, 500);
          
        } catch (startError) {
          console.error(`💥 Failed to start MediaRecorder for ${speaker}:`, startError);
        }
      });

      connection.on(LiveTranscriptionEvents.Close, () => {
        console.log(`🔒 Deepgram ${speaker} closed`);
        
        if (speaker === 'Agent' && agentRecorderRef.current?.state === 'recording') {
          agentRecorderRef.current.stop();
        }
        if (speaker === 'Customer' && clientRecorderRef.current?.state === 'recording') {
          clientRecorderRef.current.stop();
        }
      });

      return connection;

    } catch (error: any) {
      console.error(`💥 Setup Deepgram ${speaker} crashed:`, error);
      throw error;
    }
  };

  const stopRecording = useCallback(async () => {
  try {
    console.log('🛑 Stopping recording...');
    
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }

    // ✅ FLUSH buffers înainte de stop - IMPROVED
    const flushPromises = [];
    
    if (agentTextBufferRef.current.trim().length > 0) {
      const agentText = agentTextBufferRef.current.trim();
      const agentWordCount = agentText.split(/\s+/).length;
      
      if (agentWordCount >= 1) {
        // Crează segment pentru orice text rămas în buffer
        const normalizedTime = (Date.now() - globalStartTimeRef.current) / 1000;
        
        const baseSegment: Segment = {
          speaker: 'Agent',
          text: agentText,
          timestamp: normalizedTime,
          engagement: contextRef.current.customerEngagement,
          start: normalizedTime,
          end: normalizedTime + 2,
          subtleCues: detectSubtleCues(agentText, 'Agent')
        };
        
        transcriptRef.current.push(baseSegment);
        setTranscript(prev => [...prev, baseSegment]);
        console.log(`📝 Flushed Agent buffer: "${agentText.substring(0, 50)}..."`);
      }
    }
    
    if (clientTextBufferRef.current.trim().length > 0) {
      const clientText = clientTextBufferRef.current.trim();
      const clientWordCount = clientText.split(/\s+/).length;
      
      if (clientWordCount >= 1) {
        // Crează segment pentru orice text rămas în buffer
        const normalizedTime = (Date.now() - globalStartTimeRef.current) / 1000;
        
        const baseSegment: Segment = {
          speaker: 'Customer',
          text: clientText,
          timestamp: normalizedTime,
          engagement: contextRef.current.customerEngagement,
          start: normalizedTime,
          end: normalizedTime + 2,
          subtleCues: detectSubtleCues(clientText, 'Customer')
        };
        
        transcriptRef.current.push(baseSegment);
        setTranscript(prev => [...prev, baseSegment]);
        console.log(`📝 Flushed Customer buffer: "${clientText.substring(0, 50)}..."`);
      }
    }

    agentTextBufferRef.current = '';
    clientTextBufferRef.current = '';

    if (agentDeepgramRef.current) {
      agentDeepgramRef.current.finish();
      agentDeepgramRef.current = null;
    }
    if (clientDeepgramRef.current) {
      clientDeepgramRef.current.finish();
      clientDeepgramRef.current = null;
    }

    if (agentRecorderRef.current && agentRecorderRef.current.state !== 'inactive') {
      agentRecorderRef.current.stop();
    }
    if (clientRecorderRef.current && clientRecorderRef.current.state !== 'inactive') {
      clientRecorderRef.current.stop();
    }

    if (agentStreamRef.current) {
      agentStreamRef.current.getTracks().forEach(track => track.stop());
      agentStreamRef.current = null;
    }
    
    if (clientStreamRef.current) {
      clientStreamRef.current.getTracks().forEach(track => track.stop());
      clientStreamRef.current = null;
    }

    setIsTabCaptured(false);
    setRecordingState(RecordingState.ANALYZING);
    
    // ✅ WAIT pentru ca ultimele segmente să se proceseze
    await new Promise(resolve => setTimeout(resolve, 1000));

    const finalTranscript = transcriptRef.current;
    console.log(`📊 Final transcript: ${finalTranscript.length} segments`);
    console.log('📋 Transcript content:', finalTranscript.map((s, i) => 
      `${i + 1}. [${s.speaker}] ${s.text.substring(0, 60)}...`
    ).join('\n'));

    if (finalTranscript.length === 0) {
      console.warn('⚠️ No transcript segments captured!');
      setError('No speech detected during recording');
      setRecordingState(RecordingState.IDLE);
      return;
    }

    await saveToFirebase(finalTranscript);

  } catch (error) {
    console.error('Stop error:', error);
    setRecordingState(RecordingState.DONE);
  }
}, []);

  const startRecording = useCallback(async () => {
    try {
      if (isDemoMode && demoAttempts <= 0) {
        setError("No demo attempts remaining.");
        return;
      }

      setError(null);
      
      // ✅ RESET complet
      agentChunksRef.current = [];
      clientChunksRef.current = [];
      conversationContextRef.current = [];
      transcriptRef.current = [];
      setTranscript([]);
      setRealtimeFeedback([]);
      setSubtleCues([]);
      setConversationContext([]);
      setNextBestAction('');
      setTalkRatio('50:50');
      setQuestionsAsked(0);
      setConversationPhase('opening');
      setAgentPacing('good');
      
      recordingStartTimeRef.current = Date.now();
      globalStartTimeRef.current = Date.now();
      lastAgentTextRef.current = '';
      lastClientTextRef.current = '';
      agentTextBufferRef.current = '';
      clientTextBufferRef.current = '';
      coachingCooldownRef.current = { Agent: 0, Customer: 0 };
      setIsTabCaptured(false);
      
      contextRef.current = {
        customerEngagement: 'medium',
        customerMood: 'neutral',
        agentPacing: 'good',
        priceDiscussed: false,
        questionAsked: false,
        lastCustomerResponse: '',
        conversationPhase: 'opening',
        keyFacts: [],
        painPoints: [],
        goals: []
      };
      
      triggerStateRef.current = {
        lastSpeaker: null,
        lastCustomerSpokeAt: 0,
        lastAgentSpokeAt: 0,
        lastCustomerAskedQuestionAt: 0,
        agentMonologStart: 0,
        totalGeminiCalls: 0,
        totalCost: 0,
        sentimentHistory: [],
        engagementHistory: [],
        talkRatio: { agent: 0, customer: 0 },
        questionsAsked: 0
      };
      
      wingmanStateRef.current = {
        subtleCues: [],
        conversationContext: [],
        nextBestAction: '',
        talkRatio: '50:50',
        questionsAsked: 0,
        conversationPhase: 'opening',
        agentPacing: 'good'
      };

      setSetupStep('mic');
      console.log('📍 Step 1: Requesting microphone...');
      
      const agentStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 48000,
          channelCount: 1
        }
      });
      
      agentStreamRef.current = agentStream;
      console.log('✅ Agent mic captured');

      setSetupStep('tab');
      console.log('📍 Step 2: Requesting client tab...');
      
      let clientStream: MediaStream | null = null;
      
      try {
        clientStream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
            sampleRate: 48000,
            channelCount: 1
          }
        });
        
        clientStream.getVideoTracks().forEach(track => {
          track.stop();
          clientStream!.removeTrack(track);
        });
        
        const audioTrack = clientStream.getAudioTracks()[0];
        
        if (!audioTrack) {
          throw new Error('❌ No audio track. Check "Share tab audio" checkbox!');
        }
        
        clientStreamRef.current = clientStream;
        setIsTabCaptured(true);
        console.log('✅ Client tab captured');
        
      } catch (err: any) {
        console.warn('⚠️ Client tab failed:', err);
      }

      setSetupStep('ready');
      setRecordingState(RecordingState.RECORDING);

      await setupDeepgramStream(agentStream, 'Agent');
      
      if (clientStream) {
        await setupDeepgramStream(clientStream, 'Customer');
      }

      if (isDemoMode) {
        setRecordingTimer(90);
        recordingTimerRef.current = setInterval(() => {
          setRecordingTimer(prev => {
            if (prev <= 1) {
              if (recordingTimerRef.current) {
                clearInterval(recordingTimerRef.current);
              }
              stopRecording();
              return 0;
            }
            return prev - 1;
          });
        }, 1000);
      }

      console.log("🚀 Recording started with AI Wingman");

    } catch (error: any) {
      console.error('Start error:', error);
      setError(error.message || 'Failed to start');
      setRecordingState(RecordingState.IDLE);
      setSetupStep('idle');
      setIsTabCaptured(false);
      
      if (agentStreamRef.current) {
        agentStreamRef.current.getTracks().forEach(t => t.stop());
        agentStreamRef.current = null;
      }
      if (clientStreamRef.current) {
        clientStreamRef.current.getTracks().forEach(t => t.stop());
        clientStreamRef.current = null;
      }
    }
  }, [isDemoMode, demoAttempts, stopRecording]);

  const saveToFirebase = async (finalTranscript: Segment[]) => {
    try {
      const user = auth.currentUser;
      
      if (!user || !user.uid) {
        throw new Error("User not authenticated");
      }

      console.log('🔐 Uploading as user:', user.uid);
      console.log('📝 Transcript segments to save:', finalTranscript.length);

      await user.getIdToken(true);

      if (isDemoMode) {
        const userRef = doc(db, "users", user.uid);
        const userDoc = await getDoc(userRef);
        
        if (userDoc.exists()) {
          const currentAttempts = userDoc.data().demoAttempts || 3;
          const newAttempts = Math.max(0, currentAttempts - 1);
          await updateDoc(userRef, {
            demoAttempts: newAttempts
          });
          console.log(`📉 Demo attempts: ${currentAttempts} → ${newAttempts}`);
        }
      }

      // ✅ Salvare audio
      const audioBlob = new Blob(agentChunksRef.current, { type: 'audio/webm' });
      const timestamp = Date.now();
      const storageRef = ref(storage, `recordings/${user.uid}/${timestamp}.webm`);
      await uploadBytes(storageRef, audioBlob);
      const audioUrl = await getDownloadURL(storageRef);

      const now = new Date();
      const title = `Sales Call - ${now.toLocaleDateString()}${isDemoMode ? ' (Demo)' : ''}`;
      
      const callDuration = (Date.now() - recordingStartTimeRef.current) / 1000;
      const durationStr = `${Math.floor(callDuration / 60)}:${Math.floor(callDuration % 60).toString().padStart(2, '0')}`;

      // ✅ CALCUL STATISTICI ÎMBUNĂTĂȚITE
      const agentSegments = finalTranscript.filter(s => s.speaker === 'Agent');
      const customerSegments = finalTranscript.filter(s => s.speaker === 'Customer');
      
      console.log('📊 Segments:', {
        total: finalTranscript.length,
        agent: agentSegments.length,
        customer: customerSegments.length
      });
      
      const agentWordCount = agentSegments.reduce((sum, s) => sum + s.text.split(' ').length, 0);
      const customerWordCount = customerSegments.reduce((sum, s) => sum + s.text.split(' ').length, 0);
      
      const totalWords = agentWordCount + customerWordCount;
      const talkToListenRatio = totalWords > 0
        ? `${Math.round((agentWordCount / totalWords) * 100)}:${Math.round((customerWordCount / totalWords) * 100)}`
        : "50:50";

      const sentimentHistory = triggerStateRef.current.sentimentHistory;
      const avgSentiment = sentimentHistory.length > 0 
        ? Math.round(sentimentHistory.reduce((a, b) => a + b, 0) / sentimentHistory.length)
        : 50;

      const engagementHistory = triggerStateRef.current.engagementHistory;
      const highEngagement = engagementHistory.filter(e => e === 'high').length;
      const engagementPercentage = engagementHistory.length > 0
        ? Math.round((highEngagement / engagementHistory.length) * 100)
        : 50;

      const questionCount = triggerStateRef.current.questionsAsked;

      // ✅ STRENGTHS & OPPORTUNITIES ÎMBUNĂTĂȚITE
      const strengths: string[] = [];
      const opportunities: string[] = [];
      
      if (talkToListenRatio.startsWith('4') || talkToListenRatio.startsWith('5')) {
        strengths.push("Excellent talk-to-listen ratio - balanced conversation");
      }
      if (avgSentiment > 60) {
        strengths.push("Maintained positive sentiment throughout the call");
      }
      if (questionCount > 3) {
        strengths.push("Asked good discovery questions to understand needs");
      }
      if (customerSegments.length > agentSegments.length) {
        strengths.push("Customer was highly engaged and talkative");
      }
      if (contextRef.current.keyFacts.length > 2) {
        strengths.push("Captured key customer information effectively");
      }
      
      if (talkToListenRatio.startsWith('7') || talkToListenRatio.startsWith('8') || talkToListenRatio.startsWith('9')) {
        opportunities.push("Talk less and listen more - aim for 60:40 customer:agent ratio");
      }
      if (avgSentiment < 40) {
        opportunities.push("Focus on addressing concerns and building rapport");
      }
      if (questionCount < 2) {
        opportunities.push("Ask more open-ended questions to discover customer needs");
      }
      if (contextRef.current.painPoints.length === 0 && finalTranscript.length > 5) {
        opportunities.push("Dig deeper to uncover customer pain points");
      }

      // ✅ KEYWORDS extraction
      const allText = finalTranscript.map(s => s.text).join(' ').toLowerCase();
      const words = allText.split(/\s+/);
      const stopWords = ['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'is', 'it', 'that', 'this', 'you', 'i', 'we', 'they', 'are', 'was', 'were', 'have', 'has'];
      const wordFreq: { [key: string]: number } = {};
      
      words.forEach(word => {
        const cleaned = word.replace(/[^a-z]/g, '');
        if (cleaned.length > 3 && !stopWords.includes(cleaned)) {
          wordFreq[cleaned] = (wordFreq[cleaned] || 0) + 1;
        }
      });

      const questions = finalTranscript
        .filter(s => s.text.includes('?'))
        .map(s => `[${s.speaker}] ${s.text}`)
        .slice(0, 10);

      // ✅ SENTIMENT GRAPH
      const sentimentData = [];
      
      if (finalTranscript.length > 0) {
        const segmentSize = Math.max(1, Math.floor(finalTranscript.length / 10));
        
        for (let i = 0; i < finalTranscript.length; i += segmentSize) {
          const chunk = finalTranscript.slice(i, Math.min(i + segmentSize, finalTranscript.length));
          const chunkSentiment = chunk.reduce((sum, s) => {
            const score = s.sentiment === 'positive' ? 75 : s.sentiment === 'negative' ? 25 : 50;
            return sum + score;
          }, 0) / chunk.length;
          
          const timeLabel = `${Math.floor((chunk[0].timestamp || 0) / 60)}:${Math.floor((chunk[0].timestamp || 0) % 60).toString().padStart(2, '0')}`;
          sentimentData.push({
            time: timeLabel,
            sentiment: Math.round(chunkSentiment)
          });
        }
      }

      const coachingCards = finalTranscript
        .filter(s => s.coaching)
        .map(s => s.coaching!)
        .slice(0, 5);

      if (coachingCards.length === 0) {
        coachingCards.push("Call completed successfully");
      }

      console.log('💾 Saving to Firebase:', {
        transcriptLength: finalTranscript.length,
        sentimentDataPoints: sentimentData.length,
        keywords: Object.keys(wordFreq).length,
        wingmanData: {
          subtleCues: wingmanStateRef.current.subtleCues.length,
          conversationContext: wingmanStateRef.current.conversationContext.length
        }
      });

      // ✅ SALVARE FIREBASE CU DATELE WINGMAN
    // Înlocuiește secțiunea de salvare Firebase din useLiveCoachingProduction.ts
// (căută linia: // ✅ SALVARE FIREBASE CU DATELE WINGMAN)

// ✅ SALVARE FIREBASE CU DATELE WINGMAN (FIXED)
await addDoc(collection(db, "recordings"), {
    title,
    audioFileUrl: audioUrl,
    transcript: finalTranscript.map(s => `[${s.speaker}] ${s.text}`),
    transcriptSegments: JSON.stringify(finalTranscript),
    coachingCard: coachingCards,
    sentimentGraph: JSON.stringify(sentimentData),
    strengths,
    opportunities,
    keywords: wordFreq,
    questions,
    competitors: [],
    
    // NEW: Wingman data (FIXED - convert undefined to null or empty string)
    wingmanAnalysis: {
        subtleCuesDetected: wingmanStateRef.current.subtleCues,
        conversationContext: wingmanStateRef.current.conversationContext,
        talkRatio: wingmanStateRef.current.talkRatio,
        questionsAsked: wingmanStateRef.current.questionsAsked,
        conversationPhaseProgression: wingmanStateRef.current.conversationPhase,
        agentPacing: wingmanStateRef.current.agentPacing,
        customerProfile: {
            name: contextRef.current.customerName || '', // Convert undefined to empty string
            company: contextRef.current.customerCompany || '', // Convert undefined to empty string
            painPoints: contextRef.current.painPoints,
            goals: contextRef.current.goals
        }
    },
    
    geminiFullAnalysis: `This ${durationStr} sales call showed ${avgSentiment > 60 ? 'positive' : avgSentiment > 40 ? 'neutral' : 'challenging'} customer engagement. 

Key Highlights:
- Talk-to-Listen Ratio: ${talkToListenRatio} (Agent:Customer)
- Average Sentiment: ${avgSentiment}%
- Questions Asked: ${questionCount}
- Customer Engagement: ${contextRef.current.customerEngagement}
- Conversation Phase Reached: ${contextRef.current.conversationPhase}
- Key Facts Captured: ${contextRef.current.keyFacts.length}

Wingman Insights:
${wingmanStateRef.current.subtleCues.length > 0 ? 
    'Subtle Cues Detected:\n' + wingmanStateRef.current.subtleCues.map(cue => `- ${cue}`).join('\n') 
    : '- No subtle cues detected'}

${contextRef.current.painPoints.length > 0 ? 
    'Pain Points Identified:\n' + contextRef.current.painPoints.map(p => `- ${p.substring(0, 80)}...`).join('\n') 
    : '- No specific pain points identified'}

Strengths:
${strengths.length > 0 ? strengths.map(s => `- ${s}`).join('\n') : '- No specific strengths identified'}

Growth Opportunities:
${opportunities.length > 0 ? opportunities.map(o => `- ${o}`).join('\n') : '- No specific opportunities identified'}

The ${agentSegments.length > customerSegments.length ? 'agent dominated the conversation' : customerSegments.length > agentSegments.length ? 'customer was highly engaged' : 'conversation was balanced'} with ${agentSegments.length} agent speaking turns versus ${customerSegments.length} from the customer.`,
    
    recordingStats: {
        talkToListenRatio,
        sentimentScoreAvg: avgSentiment.toString(),
        engagementPercentage: engagementPercentage.toString(),
        questionCount: questionCount.toString(),
        strengthsCount: strengths.length.toString(),
        missedOpportunitiesCount: opportunities.length.toString(),
        subtleCuesCount: wingmanStateRef.current.subtleCues.length.toString(),
        keyFactsCaptured: contextRef.current.keyFacts.length.toString()
    },
    
    userId: user.uid,
    date: serverTimestamp(),
    duration: durationStr,
    isDemo: isDemoMode,
    costTracking: {
        geminiCalls: triggerStateRef.current.totalGeminiCalls,
        estimatedCost: triggerStateRef.current.totalCost
    }
});

console.log('✅ Successfully saved to Firebase with Wingman data!');
setRecordingState(RecordingState.DONE);

    } catch (error: any) {
      console.error('Save error:', error);
      if (error.code === 'storage/unauthorized') {
        setError('Firebase Storage error. Check your rules.');
      } else {
        setError('Failed to save recording. Please try again.');
      }
    }
  };

  const reset = useCallback(() => {
    if (agentDeepgramRef.current) agentDeepgramRef.current.finish();
    if (clientDeepgramRef.current) clientDeepgramRef.current.finish();
    if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
    
    agentTextBufferRef.current = '';
    clientTextBufferRef.current = '';
    
    if (agentStreamRef.current) {
      agentStreamRef.current.getTracks().forEach(t => t.stop());
      agentStreamRef.current = null;
    }
    if (clientStreamRef.current) {
      clientStreamRef.current.getTracks().forEach(t => t.stop());
      clientStreamRef.current = null;
    }
    
    transcriptRef.current = [];
    setRecordingState(RecordingState.IDLE);
    setTranscript([]);
    setRealtimeFeedback([]);
    setSubtleCues([]);
    setConversationContext([]);
    setNextBestAction('');
    setTalkRatio('50:50');
    setQuestionsAsked(0);
    setConversationPhase('opening');
    setAgentPacing('good');
    setError(null);
    setRecordingTimer(90);
    setSetupStep('idle');
    setIsTabCaptured(false);
  }, []);

  return {
    recordingState,
    transcript,
    realtimeFeedback,
    error,
    currentSpeaker,
    combinedSegments: transcript,
    isSDKLoading: false,
    isDemoMode,
    demoAttempts,
    recordingTimer,
    setupStep,
    isTabCaptured,
    
    // New Wingman states
    subtleCues,
    conversationContext,
    nextBestAction,
    talkRatio,
    questionsAsked,
    conversationPhase,
    agentPacing,
    
    startRecording,
    stopRecording,
    reset
  };
};