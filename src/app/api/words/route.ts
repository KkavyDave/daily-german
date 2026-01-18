import { NextResponse } from 'next/server';
import postgres from 'postgres';

const sql = postgres(process.env.DATABASE_URL!, { ssl: 'require' });

export async function GET(request: Request) {
  try {
    // Get the level from the URL (e.g., /api/words?level=medical)
    const { searchParams } = new URL(request.url);
    const level = searchParams.get('level') || 'beginner'; // Default to beginner

    // Fetch 5 random words matching that level
    const words = await sql`
      SELECT * FROM words 
      WHERE difficulty_level = ${level} 
      ORDER BY RANDOM() 
      LIMIT 5
    `;
    
    return NextResponse.json(words);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to fetch words' }, { status: 500 });
  }
}