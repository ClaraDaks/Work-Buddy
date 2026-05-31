import { useState } from "react";
import OfficeBackground from "./components/OfficeBackground";
import ChatInput from "./components/ChatInput";

export default function App() {
  const [isListening, setIsListening] = useState(false);

  const handleSend = (message: string) => {
    console.log("Sent:", message);
    // TODO: Send to Gemini API
  };

  const handleMicClick = () => {
    setIsListening((prev) => !prev);
    // TODO: Connect ElevenLabs speech-to-text
  };

  return (
    <OfficeBackground>
      <ChatInput
        onSend={handleSend}
        onMicClick={handleMicClick}
        isListening={isListening}
      />
    </OfficeBackground>
  );
}