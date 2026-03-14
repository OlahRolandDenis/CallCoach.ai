import React from 'react';
import { useLiveCoachingProduction } from '../hooks/useLiveCoachingProduction';
import { RecordingState } from '../../types';
import { MicIcon } from './icons';

interface RealtimeCallModalProps {
  onComplete: () => void;
  onCancel: () => void;
}

const RealtimeCallModal: React.FC<RealtimeCallModalProps> = ({ onComplete, onCancel }) => {
    const { 
        recordingState, 
        transcript, 
        realtimeFeedback, 
        error, 
        currentSpeaker,
        combinedSegments,
        demoAttempts,
        isDemoMode,
        recordingTimer,
        setupStep,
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
    } = useLiveCoachingProduction();

    const handleSaveAndFinish = () => {
        onComplete();
        reset();
        onCancel();
    };

    const handleCancel = () => {
        reset();
        onCancel();
    };

    const getEmotionColor = (emotion?: string) => {
        switch(emotion?.toLowerCase()) {
            case 'confident':
            case 'calm':
                return 'bg-green-100 border-green-300 text-green-800';
            case 'nervous':
            case 'hesitant':
                return 'bg-yellow-100 border-yellow-300 text-yellow-800';
            case 'interested':
            case 'excited':
                return 'bg-blue-100 border-blue-300 text-blue-800';
            case 'confused':
            case 'frustrated':
                return 'bg-red-100 border-red-300 text-red-800';
            default:
                return 'bg-gray-50 border-gray-200 text-gray-700';
        }
    };

    const getSentimentIcon = (sentiment?: string) => {
        switch(sentiment?.toLowerCase()) {
            case 'positive':
                return '😊';
            case 'negative':
                return '😟';
            case 'neutral':
            default:
                return '😐';
        }
    };

    const getPhaseColor = (phase: string) => {
        switch(phase?.toLowerCase()) {
            case 'opening':
                return 'bg-blue-100 text-blue-800 border-blue-300';
            case 'discovery':
                return 'bg-green-100 text-green-800 border-green-300';
            case 'presentation':
                return 'bg-purple-100 text-purple-800 border-purple-300';
            case 'objection':
                return 'bg-yellow-100 text-yellow-800 border-yellow-300';
            case 'closing':
                return 'bg-red-100 text-red-800 border-red-300';
            default:
                return 'bg-gray-100 text-gray-800 border-gray-300';
        }
    };

    const renderSetupProgress = () => {
        if (setupStep === 'idle') return null;

        return (
            <div className="mb-4 bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-bold text-blue-900 mb-2">Setting up recording...</h4>
                <div className="space-y-2">
                    <div className={`flex items-center gap-2 ${setupStep === 'mic' ? 'text-blue-600 font-semibold' : setupStep === 'tab' || setupStep === 'ready' ? 'text-green-600' : 'text-gray-400'}`}>
                        <span>{setupStep === 'mic' ? '⏳' : setupStep === 'tab' || setupStep === 'ready' ? '✅' : '⚪'}</span>
                        <span>Step 1: Microphone access</span>
                    </div>
                    <div className={`flex items-center gap-2 ${setupStep === 'tab' ? 'text-blue-600 font-semibold' : setupStep === 'ready' ? 'text-green-600' : 'text-gray-400'}`}>
                        <span>{setupStep === 'tab' ? '⏳' : setupStep === 'ready' ? '✅' : '⚪'}</span>
                        <span>Step 2: Client tab audio (optional but recommended)</span>
                    </div>
                </div>
            </div>
        );
    };

    const renderContent = () => {
        switch (recordingState) {
            case RecordingState.RECORDING:
                return (
                    <>
                        {/* Status Bar */}
                        <div className="mb-6 bg-gradient-to-r from-gray-50 to-gray-100 border border-gray-300 rounded-xl p-4">
                            <div className="flex flex-wrap justify-between items-center gap-4">
                                <div className="flex items-center gap-4">
                                    <div className="flex items-center gap-2">
                                        <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                                        <span className="text-sm font-medium text-gray-700">
                                            Recording
                                        </span>
                                        {isDemoMode && (
                                            <span className="text-sm font-medium text-orange-700">
                                               Auto-stop in: {Math.floor(recordingTimer / 60)}:{String(recordingTimer % 60).padStart(2, '0')}
                                            </span>
                                        )}
                                    </div>
                                    
                                    <div className={`px-3 py-1 rounded-full text-sm font-medium ${getPhaseColor(conversationPhase)}`}>
                                        Phase: {conversationPhase}
                                    </div>
                                    
                                    <div className="px-3 py-1 bg-gray-200 rounded-full text-sm font-medium">
                                        🗣️ {talkRatio}
                                    </div>
                                    
                                    <div className="px-3 py-1 bg-gray-200 rounded-full text-sm font-medium">
                                        ❓ {questionsAsked} questions
                                    </div>
                                </div>
                                
                                <div className="flex items-center gap-2">
                                    <span className="text-sm text-gray-600">Speaking:</span>
                                    <div className="flex items-center gap-2 bg-blue-100 px-3 py-1 rounded-full">
                                        <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                                        <span className="text-sm font-medium text-blue-700">
                                            {currentSpeaker || 'Detecting...'}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                        
                        {/* Next Best Action Banner */}
                        {nextBestAction && (
                            <div className="mb-6 bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-300 rounded-xl p-4 animate-pulse">
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                                        <span className="text-white text-sm">🚀</span>
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-purple-900">Next Best Action</h4>
                                        <p className="text-purple-800">{nextBestAction}</p>
                                    </div>
                                </div>
                            </div>
                        )}
                        
                        {/* Main Panels */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-[500px]">
                            {/* LEFT PANEL - Customer */}
                            <div className="bg-gradient-to-br from-gray-50 to-blue-50 p-4 rounded-xl overflow-y-auto border border-blue-200 shadow-sm">
                                <div className="flex items-center justify-between mb-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full flex items-center justify-center">
                                            <span className="text-white text-lg">👤</span>
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-gray-800 text-lg">Client</h3>
                                            <div className="flex items-center gap-2">
                                                <span className="text-xs text-gray-500">Real-time analysis</span>
                                            </div>
                                        </div>
                                    </div>
                                    
                                    <div className={`px-3 py-1 rounded-full ${agentPacing === 'too-fast' ? 'bg-red-100 text-red-800 border border-red-300' : agentPacing === 'too-slow' ? 'bg-yellow-100 text-yellow-800 border border-yellow-300' : 'bg-green-100 text-green-800 border border-green-300'}`}>
                                        {agentPacing === 'too-fast' ? '⏩ Too fast' : agentPacing === 'too-slow' ? '⏸️ Too slow' : '✅ Good pace'}
                                    </div>
                                </div>
                                
                                {/* Customer Transcript */}
                                <div className="space-y-3 mb-6">
                                    <h4 className="font-semibold text-gray-700 mb-2">Live Conversation</h4>
                                    {combinedSegments
                                        .filter(s => s.speaker === 'Customer')
                                        .slice(-5)
                                        .map((segment, i) => (
                                            <div key={i}>
                                                <div 
                                                    className={`p-3 rounded-lg border-l-4 ${getEmotionColor(segment.emotion)} transition-all hover:shadow-md`}
                                                >
                                                    <div className="flex items-start justify-between mb-1">
                                                        <span className="font-semibold text-sm text-blue-700">
                                                            {segment.speaker}
                                                        </span>
                                                        <div className="flex items-center gap-2">
                                                            {segment.emotion && (
                                                                <span className="text-xs px-2 py-0.5 bg-white/80 rounded-full">
                                                                    {segment.emotion}
                                                                </span>
                                                            )}
                                                            {segment.sentiment && (
                                                                <span className="text-sm">
                                                                    {getSentimentIcon(segment.sentiment)}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <p className="text-sm">{segment.text}</p>
                                                </div>
                                                {segment.coaching && segment.speaker === 'Customer' && (
                                                    <div className="mt-2 text-xs text-purple-700 bg-purple-50/50 p-2 rounded border border-purple-200">
                                                        💡 {segment.coaching}
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                </div>
                                
                                {/* Subtle Cues */}
                                {subtleCues.length > 0 && (
                                    <div className="bg-yellow-50/80 border border-yellow-300 rounded-lg p-3">
                                        <h4 className="font-semibold text-yellow-800 mb-2 flex items-center gap-2">
                                            <span>🔍</span>
                                            <span>Subtle Cues Detected</span>
                                        </h4>
                                        <div className="space-y-1">
                                            {subtleCues.slice(0, 3).map((cue, i) => (
                                                <div key={i} className="text-sm text-yellow-700 flex items-start gap-2">
                                                    <span>•</span>
                                                    <span>{cue}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                                
                                {/* Conversation Memory */}
                                {conversationContext.length > 0 && (
                                    <div className="mt-4 bg-gray-50/80 border border-gray-300 rounded-lg p-3">
                                        <h4 className="font-semibold text-gray-700 mb-2 flex items-center gap-2">
                                            <span>📚</span>
                                            <span>Conversation Context</span>
                                        </h4>
                                        <div className="space-y-1 max-h-24 overflow-y-auto">
                                            {conversationContext.slice(0, 4).map((fact, i) => (
                                                <div key={i} className="text-xs text-gray-600 flex items-start gap-2">
                                                    <span>•</span>
                                                    <span>{fact}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* RIGHT PANEL - Agent & Suggestions */}
                            <div className="bg-gradient-to-br from-gray-50 to-purple-50 p-4 rounded-xl overflow-y-auto border border-purple-200 shadow-sm">
                                <div className="flex items-center gap-3 mb-4">
                                    <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                                        <span className="text-white text-lg">🎯</span>
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-gray-800 text-lg">You</h3>
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs text-gray-500">AI-powered suggestions</span>
                                        </div>
                                    </div>
                                </div>
                                
                                {/* Agent Transcript with Inline Suggestions */}
                                <div className="space-y-3">
                                    <h4 className="font-semibold text-gray-700 mb-2">Your Responses</h4>
                                    {combinedSegments
                                        .filter(s => s.speaker === 'Agent')
                                        .slice(-4)
                                        .map((segment, i) => (
                                            <div key={i}>
                                                <div 
                                                    className={`p-3 rounded-lg border-l-4 ${getEmotionColor(segment.emotion)} transition-all hover:shadow-md`}
                                                >
                                                    <div className="flex items-start justify-between mb-1">
                                                        <span className="font-semibold text-sm text-purple-700">
                                                            {segment.speaker}
                                                        </span>
                                                        <div className="flex items-center gap-2">
                                                            {segment.emotion && (
                                                                <span className="text-xs px-2 py-0.5 bg-white/80 rounded-full">
                                                                    {segment.emotion}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <p className="text-sm">{segment.text}</p>
                                                </div>
                                                {segment.coaching && segment.speaker === 'Agent' && (
                                                    <div className="mt-2 text-xs text-purple-700 bg-purple-50/50 p-2 rounded border border-purple-200">
                                                        💡 {segment.coaching}
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    
                                    {/* Empty state when no agent messages yet */}
                                    {combinedSegments.filter(s => s.speaker === 'Agent').length === 0 && (
                                        <div className="text-center py-8">
                                            <div className="w-12 h-12 mx-auto mb-4 bg-gradient-to-br from-gray-200 to-gray-300 rounded-full flex items-center justify-center">
                                                <span className="text-2xl">💭</span>
                                            </div>
                                            <p className="text-gray-400 text-sm">
                                                Your responses and AI suggestions will appear here
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </>
                );

            case RecordingState.ANALYZING:
                return (
                    <div className="text-center py-12">
                        <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-500 mx-auto mb-4"></div>
                        <h3 className="text-xl font-bold text-gray-800 mb-2">
                            Analyzing Complete Conversation...
                        </h3>
                        <p className="text-gray-600">
                            Generating deep insights and coaching recommendations
                        </p>
                        <div className="mt-6 space-y-2 text-sm text-gray-500">
                            <p>✓ Analyzing conversation patterns</p>
                            <p>✓ Evaluating emotional intelligence</p>
                            <p>✓ Identifying key moments</p>
                            <p>✓ Generating personalized coaching</p>
                        </div>
                    </div>
                );

            case RecordingState.DONE:
                return (
                    <div className="text-center py-12">
                        <div className="text-6xl mb-4">🎉</div>
                        <h3 className="text-2xl font-bold text-gray-800 mb-2">
                            Analysis Complete!
                        </h3>
                        <p className="text-gray-600 mb-6">
                            Your conversation has been analyzed with AI insights
                        </p>
                        <div className="bg-green-50 border border-green-200 rounded-lg p-4 max-w-md mx-auto">
                            <p className="text-sm text-green-800">
                                ✓ Full conversation memory saved<br/>
                                ✓ Key moments identified<br/>
                                ✓ Personalized coaching generated<br/>
                                ✓ Performance metrics calculated
                            </p>
                        </div>
                    </div>
                );

            default:
                return (
                    <div className="text-center py-12">
                        {/* Demo Info */}
                        {isDemoMode && (
                            <div className="bg-gradient-to-r from-orange-50 to-amber-50 border border-orange-200 rounded-xl p-4 mb-6 mx-auto max-w-md">
                                <div className="flex items-center justify-center gap-2 mb-2">
                                    <div className="w-6 h-6 bg-orange-500 rounded-full flex items-center justify-center">
                                        <span className="text-white text-xs font-bold">!</span>
                                    </div>
                                    <h3 className="font-bold text-orange-800">Demo Mode</h3>
                                </div>
                                <p className="text-sm text-orange-700 mb-2">
                                    You have <span className="font-bold">{demoAttempts}/3 attempts</span> remaining
                                </p>
                                <p className="text-xs text-orange-600">
                                    Each recording automatically stops after 90 seconds
                                </p>
                            </div>
                        )}

                        {/* Setup Instructions */}
                        <div className="bg-blue-50 border border-blue-200 rounded-xl p-6 mb-6 mx-auto max-w-2xl text-left">
                            <h3 className="font-bold text-blue-900 mb-4 text-center">📋 Setup Instructions</h3>
                            <div className="space-y-4">
                                <div className="flex gap-4">
                                    <div className="flex-shrink-0 w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center font-bold">
                                        1
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-blue-900">Allow Microphone Access</h4>
                                        <p className="text-sm text-blue-700">Click "Start Recording" and allow microphone access for your voice.</p>
                                    </div>
                                </div>
                                
                                <div className="flex gap-4">
                                    <div className="flex-shrink-0 w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center font-bold">
                                        2
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-blue-900">Share Your Call Tab (Recommended)</h4>
                                        <p className="text-sm text-blue-700 mb-2">Select the tab with your sales call (Zoom, Meet, Teams).</p>
                                        <div className="bg-yellow-50 border border-yellow-300 rounded p-2 text-xs text-yellow-800">
                                            <strong>⚠️ IMPORTANT:</strong> Check "Share tab audio" or "Share system audio" in the popup!
                                        </div>
                                    </div>
                                </div>

                                <div className="flex gap-4">
                                    <div className="flex-shrink-0 w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center font-bold">
                                        3
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-blue-900">Start Your Call</h4>
                                        <p className="text-sm text-blue-700">AI will analyze both you and your customer in real-time with memory and context.</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="w-20 h-20 mx-auto mb-6 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                            <MicIcon className="w-10 h-10 text-white" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-800 mb-2">
                            Ready to Record
                        </h3>
                        <p className="text-gray-600 mb-4">
                            {isDemoMode 
                                ? "Click 'Start Recording' to begin your demo sales call"
                                : "Click 'Start Recording' to begin your sales call"
                            }
                        </p>

                        {/* Setup progress indicator */}
                        {renderSetupProgress()}

                        <div className="bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded-lg p-4 max-w-md mx-auto text-left">
                            <p className="text-sm text-blue-800 font-semibold mb-2">
                                What you'll get with the new AI Wingman:
                            </p>
                            <ul className="text-sm text-blue-700 space-y-1">
                                <li>✓ Conversation memory & context</li>
                                <li>✓ Subtle cue detection (hesitation, excitement)</li>
                                <li>✓ Contextual suggestions (not generic)</li>
                                <li>✓ Next best action recommendations</li>
                                <li>✓ Talk ratio and pacing analysis</li>
                                {isDemoMode && (
                                    <li>✓ 90-second automatic recording limit</li>
                                )}
                            </ul>
                        </div>
                    </div>
                );
        }
    };
    
    const renderButtons = () => {
        switch (recordingState) {
            case RecordingState.IDLE:
                return (
                    <button 
                        onClick={startRecording} 
                        disabled={!!error || (isDemoMode && demoAttempts <= 0)} 
                        className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-bold py-4 px-8 rounded-full flex items-center space-x-3 shadow-lg disabled:bg-gray-400 disabled:cursor-not-allowed transition-all transform hover:scale-105"
                    >
                        <MicIcon className="w-5 h-5" />
                        <span>{isDemoMode && demoAttempts <= 0 ? 'Demo Limit Reached' : 'Start Recording'}</span>
                    </button>
                );

            case RecordingState.RECORDING:
                return (
                    <button 
                        onClick={stopRecording} 
                        className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white font-bold py-4 px-8 rounded-full flex items-center space-x-3 shadow-lg transition-all transform hover:scale-105"
                    >
                        <div className="w-3 h-3 bg-white rounded-sm animate-pulse"></div>
                        <span>Stop Recording</span>
                    </button>
                );

            case RecordingState.DONE:
                return (
                    <button 
                        onClick={handleSaveAndFinish} 
                        className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-bold py-4 px-8 rounded-full shadow-lg transition-all transform hover:scale-105"
                    >
                        View Full Analysis
                    </button>
                );

            default:
                return null;
        }
    };

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={handleCancel}>
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] flex flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
                <div className="flex justify-between items-center p-6 border-b bg-gradient-to-r from-blue-50 to-purple-50">
                    <div>
                        <h2 className="text-2xl font-bold text-gray-800">AI Sales Wingman</h2>
                        <p className="text-sm text-gray-600">
                            {isDemoMode ? 'Demo Mode - 90 second recordings' : 'Real-time conversation intelligence with memory'}
                        </p>
                    </div>
                    <button 
                        onClick={handleCancel} 
                        className="text-gray-400 hover:text-gray-600 text-3xl font-bold transition-colors"
                    >
                        &times;
                    </button>
                </div>
                
                {error && (
                    <div className="bg-red-50 border-l-4 border-red-500 text-red-700 p-4 m-6 rounded" role="alert">
                        <p className="font-bold">Error</p>
                        <p className="text-sm">{error}</p>
                    </div>
                )}

                <div className="overflow-y-auto p-6 flex-grow">
                    {renderContent()}
                </div>

                <div className="flex justify-center p-6 border-t bg-gray-50">
                    {renderButtons()}
                </div>
            </div>
        </div>
    );
};

export default RealtimeCallModal;

 