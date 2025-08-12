import { NextRequest, NextResponse } from 'next/server';
import { explainCode } from '@/lib/gemini';

export async function POST(request: NextRequest) {
  try {
    const { code } = await request.json();

    if (!code) {
      return NextResponse.json({ error: 'Code snippet is required' }, { status: 400 });
    }

    const explanation = await explainCode(code);

    return NextResponse.json({ explanation });
  } catch (error) {
    console.error('Error explaining code:', error);
    return NextResponse.json(
      { error: 'Failed to generate code explanation' },
      { status: 500 }
    );
  }
}
