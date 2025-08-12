import { NextRequest, NextResponse } from 'next/server';
import { TextToSpeechClient } from '@google-cloud/text-to-speech';
import { v4 as uuidv4 } from 'uuid';

// This is a server-side implementation
export async function POST(request: NextRequest) {
  try {
    const { text } = await request.json();

    if (!text) {
      return NextResponse.json({ error: 'Text is required' }, { status: 400 });
    }

    // In a production environment, you would use proper authentication
    // For now, we'll use a simplified approach for demonstration
    // In production, you would use environment variables and secure credential management
    
    // Create a client with credentials
    const client = new TextToSpeechClient();

    // Construct the request
    const req = {
      input: { text },
      voice: {
        languageCode: 'en-US',
        ssmlGender: 'NEUTRAL' as const,
        name: 'en-US-Neural2-F',
      },
      audioConfig: { audioEncoding: 'MP3' as const },
    };

    // Perform the text-to-speech request
    const [response] = await client.synthesizeSpeech(req);
    const audioContent = response.audioContent;

    if (!audioContent) {
      throw new Error('No audio content returned from Google TTS');
    }

    // Generate a unique ID for this audio file
    const audioId = uuidv4();
    
    // Return the audio content
    return new NextResponse(audioContent, {
      headers: {
        'Content-Type': 'audio/mpeg',
        'Content-Disposition': `attachment; filename="speech-${audioId}.mp3"`,
      },
    });
  } catch (error) {
    console.error('Error in text-to-speech API:', error);
    return NextResponse.json(
      { error: 'Failed to convert text to speech' },
      { status: 500 }
    );
  }
}
