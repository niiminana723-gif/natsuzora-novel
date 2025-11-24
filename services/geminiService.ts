import { GoogleGenAI, Type } from "@google/genai";
import { SongData, LyricLine } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const FIXED_LYRICS_SOURCE = `夏めく日々彩り鮮やかに今も思い出す 
短命な恋 空には蛍 光って消えてった  
重ねた日々がまだ今も愛しくて  
君の香り 夏空に恋 
夕暮れが静かに包んでも 
これからもきっと 
さよならがずっと  
香り 夏空に恋 夜風が優しく包んでも 
これからもきっと 
思い出がずっと 
心を搔き乱す  
浅い呼吸繰り返すたび 
君の香りに包まれたなら 
今よりはきっと 
ありがとうをきっと 
君にさよなら  
遅れた春のような恋でした 
まるで映画のような恋でした 
眩しいほどに焼き付いた
君の笑顔が今も輝いている 
眠りについて朝起きた時に 
君が隣にいてくれた日々が 
今もこの胸を締め付けるけど 
いつかは全部忘れるのかな  
交わした約束が今は哀しくて  
君の香り 夏空に恋 
寂しさがふいに包むけど 
季節が廻り またいつかのようになんて 
君の香り 夏空に恋
儚さもいつかは愛せたら
今よりはきっと
ありがとうをきっと
君にさよなら`;

const SYSTEM_PROMPT = `
You are a creative director for a "Vocaloid" style music video.
Your task is to take the specific lyrics provided by the user and format them for a kinetic typography rhythm game.
Do NOT change the text content.
Your main job is to assign the 'style' and 'position' for each line to maximize emotional impact.
`;

export const generateSongData = async (youtubeUrl: string, mood: string): Promise<SongData> => {
  const model = "gemini-2.5-flash"; 

  const prompt = `
    The user has provided the following specific lyrics.
    Format them into the JSON structure for the game.
    
    LYRICS (Preserve exact Japanese text):
    ${FIXED_LYRICS_SOURCE}
    
    Instructions:
    1. Split the lyrics into individual lines.
    2. Assign 'style': 
      - 'impact' for the chorus or strong emotions (e.g., "君の香り 夏空に恋", "さよなら", "輝いている").
      - 'whisper' for quiet, introspective, or sad lines (e.g., "忘れるのかな", "哀しくて").
      - 'glitch' for pain or confusion.
      - 'normal' for narrative.
    3. Assign 'position': 
      - Use 'vertical-right' or 'vertical-left' occasionally for that Japanese aesthetic.
      - Use 'center' for main impact.
      - Use 'random' or 'bottom' for transient thoughts.
    
    The visual mood is: ${mood}.
    YouTube Context (for vibe only): ${youtubeUrl}
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            artist: { type: Type.STRING },
            lyrics: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  text: { type: Type.STRING },
                  style: { type: Type.STRING, enum: ['normal', 'impact', 'whisper', 'glitch'] },
                  position: { type: Type.STRING, enum: ['center', 'top', 'bottom', 'random', 'vertical-right', 'vertical-left'] },
                  color: { type: Type.STRING, description: "Tailwind color class or hex, e.g. text-cyan-300, #ff00ff" }
                },
                required: ['text', 'style', 'position']
              }
            }
          },
          required: ['title', 'artist', 'lyrics']
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as SongData;
    }
    throw new Error("No response text");
  } catch (error) {
    console.error("Gemini generation error:", error);
    
    // Robust Fallback: Manually parse the lyrics so the app works even offline/error
    const lines = FIXED_LYRICS_SOURCE.split('\n').filter(l => l.trim() !== '');
    const fallbackLyrics: LyricLine[] = lines.map((line, index) => {
       const text = line.trim();
       let style: LyricLine['style'] = 'normal';
       let position: LyricLine['position'] = 'center';
       
       // Simple keyword-based styling for fallback
       if (text.includes('夏空に恋') || text.includes('さよなら')) {
         style = 'impact';
       } else if (text.includes('忘れるのかな') || text.includes('哀しくて') || text.includes('消えてった')) {
         style = 'whisper';
         position = 'bottom';
       } else if (text.includes('掻き乱す')) {
         style = 'glitch';
       } else if (index % 4 === 0) {
         position = 'vertical-right';
       } else if (index % 5 === 0) {
           position = 'random';
       }

       return { text, style, position };
    });

    return {
      title: "夏、残香として",
      artist: "User Lyrics",
      lyrics: fallbackLyrics
    };
  }
};