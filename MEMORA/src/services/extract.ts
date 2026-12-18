import * as pdfjs from "pdfjs-dist";
import { preflight, pptxSlides } from "../lib/source";
import pdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker;
export type ExtractedDocument = { text:string; pages:number; warnings:string[] };
export async function extractFile(file:File):Promise<ExtractedDocument>{
  const doc=await extractRaw(file);
  if(doc.text.replace(/\[(Page|Slide) \d+\]/g,"").trim().length<30) throw new Error("No readable text was found in this file. If it is a scanned PDF, run OCR first; MEMORA does not perform OCR.");
  return doc;
}
async function extractRaw(file:File):Promise<ExtractedDocument>{
  const ext=file.name.split(".").pop()?.toLowerCase();
  const problem=preflight(file); if(problem) throw new Error(problem);
  if(ext==="txt") return {text:await file.text(),pages:1,warnings:[]};
  if(ext==="pdf"){
    let pdf; try{ pdf=await pdfjs.getDocument({data:await file.arrayBuffer()}).promise; }catch(e:any){ if(e?.name==="PasswordException") throw new Error("This PDF is password-protected. Remove the password and upload it again."); throw new Error("This PDF could not be read. It may be corrupted."); }
    const chunks:string[]=[]; const warnings:string[]=[];
    for(let i=1;i<=pdf.numPages;i++){
      const page=await pdf.getPage(i); const content=await page.getTextContent();
      const text=content.items.map((item:any)=>"str" in item?item.str:"").join(" ").replace(/\s+/g," ").trim();
      if(text.length<20) warnings.push(`Page ${i} contains little extractable text. It may be scanned or image-based.`);
      chunks.push(`\n\n[Page ${i}]\n${text}`);
    }
    return {text:chunks.join(""),pages:pdf.numPages,warnings};
  }
  if(ext==="docx"){
    const mammoth=await import("mammoth");
    let result; try{ result=await mammoth.extractRawText({arrayBuffer:await file.arrayBuffer()}); }catch{ throw new Error("This DOCX could not be read. It may be corrupted or password-protected."); }
    return {text:result.value,pages:1,warnings:result.messages.map(m=>m.message)};
  }
  if(ext==="pptx"){
    const JSZip=(await import("jszip")).default;
    let zip; try{ zip=await JSZip.loadAsync(await file.arrayBuffer()); }catch{ throw new Error("This PPTX could not be read. It may be corrupted or password-protected."); }
    const slides=await pptxSlides(zip);
    return {text:slides.join("\n\n"),pages:slides.length,warnings:slides.length?[]:["No readable slide text found."]};
  }
  throw new Error("Unsupported file. Upload PDF, DOCX, PPTX, or TXT.");
}