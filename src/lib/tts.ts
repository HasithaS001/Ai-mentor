import { TextToSpeechClient } from '@google-cloud/text-to-speech';

// This is a client-side implementation for browser environments
// For production, you would need to handle this on the server side
// with proper authentication

export async function textToSpeech(text: string): Promise<ArrayBuffer> {
  try {
    // In a real production environment, this would be handled by a server endpoint
    // that has proper authentication with Google Cloud
    const response = await fetch('/api/text-to-speech', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text }),
    });

    if (!response.ok) {
      throw new Error('Failed to convert text to speech');
    }

    return await response.arrayBuffer();
  } catch (error) {
    console.error('Error in text-to-speech:', error);
    throw error;
  }
}
