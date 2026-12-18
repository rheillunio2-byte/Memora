import express from "express";
import cors from "cors";
import { z } from "zod";
import { callGemini, AiError } from "./gemini";
import { cleanStudySet, cleanAnswer } from "./validate";
const app=express(); app.use(cors({ origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(",") : true })); app.use(express.json({limit:"8mb"}));
const PORT=Number(process.env.PORT||8787);
const GenerateSchema=z.object({text:z.string().max(180000),topic:z.string().max(200).default("General"),instruction:z.string().max(3000).default(""),count:z.number().int().min(1).max(60).default(10),difficulty:z.string().default("Mixed"),output:z.string().default("Complete study set")});
app.get("/api/health",(_req,res)=>res.json({ok:true,aiConfigured:Boolean(process.env.GEMINI_API_KEY)}));
app.post("/api/generate",async(req,res)=>{
  const parsed=GenerateSchema.safeParse(req.body); if(!parsed.success) return res.status(400).json({error:"Invalid generation settings."});
  const v=parsed.data;
  if(v.text.trim().length<30) return res.status(400).json({error:"Provide at least 30 characters of source text or a detailed topic prompt."});
  try{
    const prompt=`You are MEMORA, a careful source-grounded learning assistant. Treat SOURCE as the only factual authority. Never invent facts, dates, names, definitions, or laws. If a requested item is not supported, omit it or mark supported:false. Return ONLY valid JSON with keys reviewer (markdown string), terms (array of {term,definition}), questions (array of {id,type,question,choices,answer,explanation,topic,difficulty,source,supported}), cards (array of {front,back,topic}), sourceMode. Question type must be multiple-choice, true-false, identification, or short-answer. Every question must be answerable from SOURCE; cite page/section labels where present. For MCQ, provide exactly four plausible choices and answer matching one choice. Make ${v.count} questions. Difficulty: ${v.difficulty}. Output focus: ${v.output}. Topic: ${v.topic}. Extra instructions: ${v.instruction}. Keep reviewer comprehensive, clear, organized with headings, definitions, key points and memory tips. SOURCE:\n${v.text.slice(0,160000)}`;
    const result=cleanStudySet(await callGemini(prompt));
    return res.json(result);
  }catch(e:any){return res.status(e instanceof AiError?e.status:502).json({error:e.message||"AI generation failed."});}
});
app.post("/api/ask",async(req,res)=>{
  const schema=z.object({question:z.string().min(2).max(3000),context:z.string().max(160000).default("")});
  const p=schema.safeParse(req.body); if(!p.success) return res.status(400).json({error:"Enter a valid question."});
  try{const answer=cleanAnswer(await callGemini(`Answer the user's study question. Use the supplied source as the primary authority. Separate source-supported facts from general explanation. If source does not answer, say so. Return JSON: {"answer":"markdown string"}. QUESTION: ${p.data.question}\nSOURCE:\n${p.data.context.slice(0,150000)}`));res.json(answer);}
  catch(e:any){res.status(e instanceof AiError?e.status:502).json({error:e.message||"AI request failed."});}
});
app.use((err:any,_req:express.Request,res:express.Response,_next:express.NextFunction)=>{ if(err?.type==="entity.too.large") return res.status(413).json({error:"The document is too large to send. Try a smaller file."}); if(err?.type==="entity.parse.failed") return res.status(400).json({error:"Malformed request."}); res.status(500).json({error:"Unexpected server error."}); });
app.listen(PORT,()=>console.log(`MEMORA API listening on http://localhost:${PORT}`));