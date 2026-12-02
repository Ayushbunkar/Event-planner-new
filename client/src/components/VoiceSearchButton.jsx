import React, { useState } from "react";
import { Mic, MicOff } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { toast } from "react-hot-toast";

const VoiceSearchButton = ({ onTranscript }) => {
  const { lang } = useLanguage();
  const [listening, setListening] = useState(false);

  const handleVoice = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      return toast.error("Voice search is not supported in this browser. Try Chrome or Edge.");
    }

    const recognition = new SpeechRecognition();
    recognition.lang = lang === "hi" ? "hi-IN" : "en-IN";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    setListening(true);
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      if (transcript) {
        onTranscript(transcript);
        toast.success(`Heard: "${transcript}"`);
      }
      setListening(false);
    };
    recognition.onerror = () => {
      setListening(false);
      toast.error("Could not capture voice. Please try again.");
    };
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  return (
    <button
      type="button"
      onClick={handleVoice}
      title={lang === "hi" ? "बोलकर खोजें" : "Voice Search (EN / हिंदी)"}
      className={`p-2 rounded-lg transition shrink-0 ${
        listening
          ? "bg-red-600 text-white animate-pulse"
          : "bg-orange-50 text-orange-600 hover:bg-orange-100"
      }`}
    >
      {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
    </button>
  );
};

export default VoiceSearchButton;
