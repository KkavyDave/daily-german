import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  // 1. Get the data
  const { targetWord, spokenText } = await request.json();

  console.log(`📝 Grading (Free Mode): "${spokenText}" vs "${targetWord}"`);

  if (!spokenText) {
    return NextResponse.json({ score: "Bad" });
  }

  // 2. Normalize text (lowercase, remove punctuation)
  const cleanTarget = targetWord.toLowerCase().trim();
  const cleanSpoken = spokenText.toLowerCase().trim().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g,"");

  // 3. Simple Grading Logic (No AI required!)
  let score = "Bad";

  // Exact match
  if (cleanSpoken === cleanTarget) {
    score = "Good";
  } 
  // Contains the word (e.g. "I said Haus" vs "Haus")
  else if (cleanSpoken.includes(cleanTarget)) {
    score = "Good";
  }
  // Close match (simple partial check)
  else if (cleanTarget.includes(cleanSpoken) && cleanSpoken.length > 3) {
    score = "Average";
  }
  
  // Return the result just like OpenAI would have
  return NextResponse.json({ score });
}