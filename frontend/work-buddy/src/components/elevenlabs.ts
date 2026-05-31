import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";

const elevenlabs = new ElevenLabsClient({
  apiKey: import.meta.env.VITE_ELEVENLABS_API_KEY,
});

/**
 * Speech-to-Text: send recorded audio blob → get transcribed text
 */
export async function transcribeAudio(audioBlob: Blob): Promise<string> {
  const transcription = await elevenlabs.speechToText.convert({
    file: audioBlob,
    modelId: "scribe_v2",
    tagAudioEvents: true,
    languageCode: "eng",
    diarize: true,
  });

  return transcription.text || "";
}
