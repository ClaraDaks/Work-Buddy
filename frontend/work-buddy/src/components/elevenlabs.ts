const API_KEY = (import.meta as unknown as { env: Record<string, string> }).env.VITE_ELEVENLABS_API_KEY;

export async function transcribeAudio(audioBlob: Blob): Promise<string> {
  console.log(`[WorkBuddy] Transcribing audio (${audioBlob.size} bytes, ${audioBlob.type})`);

  const formData = new FormData();
  formData.append("file", audioBlob, "recording.webm");
  formData.append("model_id", "scribe_v2");
  formData.append("language_code", "eng");

  const res = await fetch("https://api.elevenlabs.io/v1/speech-to-text", {
    method: "POST",
    headers: { "xi-api-key": API_KEY },
    body: formData,
  });

  if (!res.ok) {
    const err = await res.text();
    console.error(`[WorkBuddy] ElevenLabs STT failed (${res.status}):`, err);
    throw new Error(`Transcription failed: ${err}`);
  }

  const data = await res.json();
  console.log(`[WorkBuddy] Transcription result:`, data.text);
  return data.text || "";
}