const API_KEY = import.meta.env.VITE_ELEVENLABS_API_KEY;

export async function transcribeAudio(audioBlob: Blob): Promise<string> {
  const formData = new FormData();
  formData.append("file", audioBlob, "recording.webm");
  formData.append("model_id", "scribe_v2");
  formData.append("tag_audio_events", "true");
  formData.append("language_code", "eng");
  formData.append("diarize", "true");

  const res = await fetch("https://api.elevenlabs.io/v1/speech-to-text", {
    method: "POST",
    headers: { "xi-api-key": API_KEY },
    body: formData,
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`ElevenLabs STT failed: ${err}`);
  }

  const data = await res.json();
  return data.text || "";
}