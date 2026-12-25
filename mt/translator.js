// Static, same-origin assets only. No user text leaves this worker.
importScripts('assets.js');
const total = Object.values(filesByPart).flat().reduce((s, f) => s + f.size, 0);
let loaded = 0;
async function readPart(name) {
  const buffers = await Promise.all(filesByPart[name].map(async ({file,size}) => {
    const response = await fetch(file, {cache:'force-cache',mode:'same-origin'});
    if (!response.ok) throw Error('Could not load translation data');
    const blob = await response.blob();
    if (blob.size !== size) throw Error('Unexpected translation file length');
    loaded += size;
    postMessage({progress: Math.floor(100 * loaded / total)});
    const stream = blob.stream().pipeThrough(new DecompressionStream('gzip'));
    return new Response(stream).arrayBuffer();
  }));
  const data = await new Blob(buffers).arrayBuffer();
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256',data));
  if (Array.from(hash, b => b.toString(16).padStart(2,'0')).join('') !== hashes[name])
    throw Error('Translation file integrity check failed');
  return data;
}
async function initialize() {
  const [wasm, params, lexicon, src, tgt] = await Promise.all(
    ['bergamot','model','lex','srcvocab','trgvocab'].map(readPart)
  );
  const B = await new Promise((resolve,reject) => {
    self.Module = {
      wasmBinary: new Uint8Array(wasm),
      onRuntimeInitialized: () => resolve(self.Module),
      onAbort: () => reject(Error('Translation engine unavailable'))
    };
    importScripts('bergamot.js');
  });
  const aligned = (data,alignment) => {
    const mem = new B.AlignedMemory(data.byteLength,alignment);
    mem.getByteArrayView().set(new Uint8Array(data));
    return mem;
  };
  const vocabs = new B.AlignedMemoryList();
  vocabs.push_back(aligned(src,64));
  vocabs.push_back(aligned(tgt,64));
  const service = new B.BlockingService({cacheSize:0});
  const config = ['beam-size: 1','normalize: 1.0','word-penalty: 0',
    'max-length-break: 128','mini-batch-words: 512','workspace: 64',
    'max-length-factor: 2.5','skip-cost: true','gemm-precision: int8shiftAll'].join('\n');
  const model = new B.TranslationModel(config,aligned(params,256),aligned(lexicon,64),vocabs,null);
  function translate(sentences) {
    if (!sentences.length) return [];
    const inputs = new B.VectorString(), options = new B.VectorResponseOptions();
    let output;
    try {
      for (const sentence of sentences) {
        inputs.push_back(sentence);
        options.push_back({qualityScores:false,alignment:false,html:false});
      }
      output = service.translate(model,inputs,options);
      return sentences.map((_,i) => {
        const response = output.get(i);
        try { return response.getTranslatedText().trim() || '…'; }
        finally { response.delete(); }
      });
    } finally { output?.delete(); inputs.delete(); options.delete(); }
  }
  // Keep the original poem breaks and line breaks. Avoid blending repeated lines.
  function English(text) {
    const segments = text.split(/([~\n]+)/);
    const units = new Map();
    const parts = segments.map(piece => {
      if (/^[~\n]+$/.test(piece)) return piece;
      const lines = piece.trim().match(/[^。！？]*[。！？]+|[^。！？]+$/gu) || [];
      return lines.map(line => {
        const s = line.trim();
        if (/\p{Script=Han}/u.test(s) && !units.has(s)) units.set(s,units.size);
        return s;
      });
    });
    const translated = translate([...units.keys()]);
    return parts.map(part => typeof part==='string' ? part :
      part.map(s => units.has(s) ? translated[units.get(s)] : s).join(' ')
    ).join('').replace(/~/g,' ~ ').replace(/ *\n */g,'\n').trim();
  }
  self.onmessage = ({data:{id,index,opening,continuation}}) => {
    try {
      // Keep input separate even when the prompt ends mid-sentence.
      const english = {opening:English(opening), continuation:English(continuation)};
      postMessage({id,index,english});
    }
    catch { postMessage({error:true}); }
  };
  postMessage({ready:true});
}
initialize().catch(()=>postMessage({error:true}));
