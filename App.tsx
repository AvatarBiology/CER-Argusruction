import React, { useState, useEffect } from 'react';
import { ViewState, CerInputData, AnalysisResult, HistoryItem } from './types';
import InputScreen from './components/InputScreen';
import FeedbackScreen from './components/FeedbackScreen';
import HistoryScreen from './components/HistoryScreen';
import HistoryDetailScreen from './components/HistoryDetailScreen';
import { analyzeArgument } from './services/geminiServices';

const STORAGE_KEY = 'cer_history';

const App: React.FC = () => {
  const [view, setView] = useState<ViewState>('INPUT');
  const [inputData, setInputData] = useState<CerInputData>({
    topic: '',
    claim: '',
    evidence: '',
    reasoning: '',
  });
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? (JSON.parse(saved) as HistoryItem[]) : [];
    } catch (e) {
      console.error('Failed to parse history', e);
      return [];
    }
  });
  const [selectedHistoryItem, setSelectedHistoryItem] = useState<HistoryItem | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    } catch (e) {
      console.error('Failed to save history', e);
    }
  }, [history]);

  useEffect(() => {
    if ((view === 'FEEDBACK' && !analysisResult) || (view === 'DETAIL' && !selectedHistoryItem)) {
      setView('INPUT');
    }
  }, [view, analysisResult, selectedHistoryItem]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [view]);

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    setErrorMessage(null);
    try {
      const result = await analyzeArgument(inputData);
      setAnalysisResult(result);

      const newHistoryItem: HistoryItem = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: Date.now(),
        input: { ...inputData },
        result,
      };

      setHistory((prev) => [newHistoryItem, ...prev]);
      setView('FEEDBACK');
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setErrorMessage(message || '分析服務暫時無法使用，請稍後再試。');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleDeleteHistoryItem = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
    if (selectedHistoryItem?.id === id) {
      setSelectedHistoryItem(null);
      setView('HISTORY');
    }
  };

  const handleClearHistory = () => {
    setHistory([]);
    setSelectedHistoryItem(null);
  };

  if (view === 'INPUT') {
    return (
      <InputScreen
        inputData={inputData}
        setInputData={setInputData}
        onAnalyze={handleAnalyze}
        onGoToHistory={() => setView('HISTORY')}
        isAnalyzing={isAnalyzing}
        historyCount={history.length}
        errorMessage={errorMessage}
        onDismissError={() => setErrorMessage(null)}
      />
    );
  }

  if (view === 'FEEDBACK' && analysisResult) {
    return (
      <FeedbackScreen
        result={analysisResult}
        inputData={inputData}
        onRevise={() => setView('INPUT')}
        onGoToHistory={() => setView('HISTORY')}
      />
    );
  }

  if (view === 'HISTORY') {
    return (
      <HistoryScreen
        history={history}
        onSelect={(item) => {
          setSelectedHistoryItem(item);
          setView('DETAIL');
        }}
        onDelete={handleDeleteHistoryItem}
        onClearAll={handleClearHistory}
        onBack={() => setView('INPUT')}
      />
    );
  }

  if (view === 'DETAIL' && selectedHistoryItem) {
    return (
      <HistoryDetailScreen
        item={selectedHistoryItem}
        onBack={() => {
          setSelectedHistoryItem(null);
          setView('HISTORY');
        }}
        onUseAsDraft={(draft) => {
          setInputData({ ...draft });
          setSelectedHistoryItem(null);
          setView('INPUT');
        }}
      />
    );
  }

  return null;
};

export default App;
