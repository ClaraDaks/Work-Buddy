const API_URL = (import.meta as unknown as { env: Record<string, string> }).env.VITE_API_URL || 'http://localhost:8000';

export async function transcribeAudio(audioBlob: Blob): Promise<string> {
  const formData = new FormData();
  formData.append("audio", audioBlob, "recording.webm");

  console.log(`[WorkBuddy] POST /api/transcribe → audio blob (${audioBlob.size} bytes, ${audioBlob.type})`);

  const res = await fetch(`${API_URL}/api/transcribe`, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    const err = await res.text();
    console.error(`[WorkBuddy] POST /api/transcribe ← ${res.status}`, err);
    throw new Error(`Transcription failed: ${err}`);
  }

  const data = await res.json() as { transcript?: string };
  console.log(`[WorkBuddy] POST /api/transcribe ← ${res.status}`, data);
  return data.transcript || "";
}
