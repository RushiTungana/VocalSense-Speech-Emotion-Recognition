const API_BASE = (window.SER_API_BASE || '').replace(/\/$/, '');
const fileInput = document.getElementById('audioFile');
const dropzone = document.getElementById('dropzone');
const selectedFile = document.getElementById('selectedFile');
const analyzeButton = document.getElementById('analyzeButton');
const errorBox = document.getElementById('errorBox');
const audioPreview = document.getElementById('audioPreview');
const waveCanvas = document.getElementById('audioWave');
let currentFile = null, recordStream = null, recordContext = null, recordProcessor = null, recordSource = null, pcmChunks = [], recordStartedAt = 0, recordClock = null;
const emotionMeta = {
  angry: ['A','Angry'], anger: ['A','Angry'], disgust: ['D','Disgust'], fear: ['F','Fear'], happy: ['H','Happy'], sad: ['S','Sad'], neutral: ['N','Neutral']
};
document.getElementById('year').textContent = new Date().getFullYear();
function showError(message){ errorBox.textContent = message; errorBox.hidden = false; }
function clearError(){ errorBox.hidden = true; errorBox.textContent = ''; }
function drawIdleWave(){
  if(!waveCanvas) return; const ctx=waveCanvas.getContext('2d'),w=waveCanvas.width=waveCanvas.clientWidth*devicePixelRatio,h=waveCanvas.height=84*devicePixelRatio;
  ctx.clearRect(0,0,w,h);ctx.strokeStyle='#6c6d60';ctx.lineWidth=devicePixelRatio;ctx.beginPath();ctx.moveTo(0,h/2);ctx.lineTo(w,h/2);ctx.stroke();
  ctx.fillStyle='#b46a4d';for(let x=8*devicePixelRatio;x<w;x+=7*devicePixelRatio){const v=2+Math.abs(Math.sin(x*.019))*5;ctx.fillRect(x,h/2-v*devicePixelRatio,2*devicePixelRatio,v*2*devicePixelRatio);}
}
function drawWaveFromBuffer(buffer){
  if(!waveCanvas)return;const ctx=waveCanvas.getContext('2d'),w=waveCanvas.width=waveCanvas.clientWidth*devicePixelRatio,h=84*devicePixelRatio;ctx.clearRect(0,0,w,h);
  const data=buffer.getChannelData(0),step=Math.max(1,Math.floor(data.length/w)),amp=h*.43;ctx.fillStyle='#b46a4d';
  for(let x=0;x<w;x++){let min=1,max=-1;for(let j=0;j<step;j++){const v=data[x*step+j]||0;if(v<min)min=v;if(v>max)max=v;}const y=(max-min)*amp;ctx.fillRect(x,h/2-y/2,Math.max(1,devicePixelRatio),Math.max(1,y));}
}
async function visualizeFile(file){
  drawIdleWave();try{const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return;const ctx=new Ctx();const buffer=await ctx.decodeAudioData(await file.arrayBuffer());drawWaveFromBuffer(buffer);await ctx.close();}catch{ /* waveform remains decorative when browser cannot decode this codec */ }
}
function setFile(file){
  clearError();if(!file)return;
  if(!file.type.startsWith('audio/')&&!/\.(wav|mp3|ogg|m4a|flac)$/i.test(file.name)){showError('Please choose a supported audio file (WAV, MP3, OGG, M4A or FLAC).');return;}
  if(file.size>15*1024*1024){showError('The selected file is larger than 15 MB. Please choose a smaller recording.');return;}
  currentFile=file;document.getElementById('fileName').textContent=file.name;document.getElementById('fileSize').textContent=`${(file.size/1024/1024).toFixed(2)} MB · ${(file.size/1024).toFixed(0)} KB`;
  selectedFile.hidden=false;audioPreview.src=URL.createObjectURL(file);audioPreview.hidden=false;dropzone.hidden=true;analyzeButton.disabled=false;visualizeFile(file);
}
fileInput.addEventListener('change',e=>setFile(e.target.files[0]));
['dragenter','dragover'].forEach(n=>dropzone.addEventListener(n,e=>{e.preventDefault();dropzone.classList.add('dragover')}));
['dragleave','drop'].forEach(n=>dropzone.addEventListener(n,e=>{e.preventDefault();dropzone.classList.remove('dragover')}));
dropzone.addEventListener('drop',e=>setFile(e.dataTransfer.files[0]));
function resetFile(){currentFile=null;fileInput.value='';selectedFile.hidden=true;dropzone.hidden=false;audioPreview.hidden=true;audioPreview.removeAttribute('src');analyzeButton.disabled=true;clearError();drawIdleWave();}
document.getElementById('removeFile').addEventListener('click',resetFile);
document.getElementById('clearRecording').addEventListener('click',()=>{resetFile();document.getElementById('clearRecording').hidden=true;});
function setBusy(busy){analyzeButton.disabled=busy||!currentFile;document.getElementById('loadingState').hidden=!busy;if(busy){document.getElementById('resultEmpty').hidden=true;document.getElementById('resultContent').hidden=true;}analyzeButton.innerHTML=busy?'Analyzing signal…':'Analyze emotion <span>↗</span>';}
function renderResult(data){
  const emotion=String(data.emotion||data.predicted_emotion||data.label||'').toLowerCase();if(!emotionMeta[emotion])throw new Error('The inference service returned an unknown emotion label.');
  const [mark,label]=emotionMeta[emotion];document.getElementById('resultEmoji').textContent=mark;document.getElementById('predictedEmotion').textContent=label;
  let confidence=Number(data.confidence??data.probability??0);if(confidence>1)confidence/=100;document.getElementById('confidenceText').textContent=`Leading class probability · ${(confidence*100).toFixed(1)}%`;
  const scores=data.probabilities||data.scores||{};const entries=Array.isArray(scores)?scores.map(x=>[x.emotion||x.label,Number(x.probability??x.score)]):Object.entries(scores).map(([k,v])=>[k,Number(v)]);
  const list=document.getElementById('confidenceList');list.replaceChildren();entries.sort((a,b)=>b[1]-a[1]).forEach(([name,value])=>{const key=String(name).toLowerCase(),title=emotionMeta[key]?.[1]||String(name);const normalized=value>1?value/100:value,pct=Math.max(0,Math.min(100,normalized*100));const row=document.createElement('div');row.className='confidence-row';const labelEl=document.createElement('span');labelEl.textContent=title;const track=document.createElement('div');track.className='confidence-track';const fill=document.createElement('div');fill.className='confidence-fill';fill.style.width=`${pct}%`;track.append(fill);const valueEl=document.createElement('span');valueEl.className='confidence-value';valueEl.textContent=`${pct.toFixed(1)}%`;row.append(labelEl,track,valueEl);list.append(row);});
  document.getElementById('durationText').textContent=data.processing_time_ms?`${data.processing_time_ms} ms`:'';document.getElementById('resultEmpty').hidden=true;document.getElementById('loadingState').hidden=true;document.getElementById('resultContent').hidden=false;
}
async function checkHealth(){const status=document.getElementById('serviceStatus');try{const r=await fetch(`${API_BASE}/api/health`,{headers:{Accept:'application/json'}});if(!r.ok)throw new Error();const d=await r.json();status.className='service-status '+(d.status==='UP'?'online':'offline');status.lastElementChild.textContent=d.model_loaded?'API + model ready':'API online · model not loaded';}catch{status.className='service-status offline';status.lastElementChild.textContent='Inference service not connected';}}
function encodeWav(chunks, sampleRate){
  const length=chunks.reduce((sum,chunk)=>sum+chunk.length,0),samples=new Float32Array(length);let offset=0;for(const chunk of chunks){samples.set(chunk,offset);offset+=chunk.length;}
  const buffer=new ArrayBuffer(44+samples.length*2),view=new DataView(buffer);const write=(pos,str)=>{for(let i=0;i<str.length;i++)view.setUint8(pos+i,str.charCodeAt(i));};
  write(0,'RIFF');view.setUint32(4,36+samples.length*2,true);write(8,'WAVE');write(12,'fmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);view.setUint32(24,sampleRate,true);view.setUint32(28,sampleRate*2,true);view.setUint16(32,2,true);view.setUint16(34,16,true);write(36,'data');view.setUint32(40,samples.length*2,true);
  let pos=44;for(let i=0;i<samples.length;i++){const sample=Math.max(-1,Math.min(1,samples[i]));view.setInt16(pos,sample<0?sample*0x8000:sample*0x7fff,true);pos+=2;}return new Blob([view],{type:'audio/wav'});
}
async function startRecording(){
  clearError();if(!navigator.mediaDevices?.getUserMedia){showError('Microphone recording is not available in this browser. Try Chrome or upload an audio file instead.');return;}
  try{
    recordStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});const AudioCtx=window.AudioContext||window.webkitAudioContext;recordContext=new AudioCtx();recordSource=recordContext.createMediaStreamSource(recordStream);recordProcessor=recordContext.createScriptProcessor(4096,1,1);pcmChunks=[];
    recordProcessor.onaudioprocess=e=>pcmChunks.push(new Float32Array(e.inputBuffer.getChannelData(0)));recordSource.connect(recordProcessor);recordProcessor.connect(recordContext.destination);recordStartedAt=Date.now();const btn=document.getElementById('recordButton');btn.classList.add('recording');btn.innerHTML='<span class="record-dot"></span> Stop recording';
    recordClock=setInterval(()=>{const s=Math.floor((Date.now()-recordStartedAt)/1000);document.getElementById('recordTimer').textContent=`00:${String(s).padStart(2,'0')}`;if(s>=15)stopRecording();},250);
  }catch(err){showError(err.name==='NotAllowedError'?'Microphone permission was denied. Allow microphone access or upload a file.':'Could not access the microphone. Please upload an audio file instead.');}
}
async function stopRecording(){
  if(!recordStream)return;clearInterval(recordClock);const sampleRate=recordContext.sampleRate;recordProcessor?.disconnect();recordSource?.disconnect();recordStream.getTracks().forEach(t=>t.stop());await recordContext.close();const blob=encodeWav(pcmChunks,sampleRate);recordStream=null;recordContext=null;recordProcessor=null;recordSource=null;pcmChunks=[];
  const file=new File([blob],`voice-recording-${Date.now()}.wav`,{type:'audio/wav'});setFile(file);document.getElementById('clearRecording').hidden=false;document.getElementById('recordButton').classList.remove('recording');document.getElementById('recordButton').innerHTML='<span class="record-dot"></span> Record again';document.getElementById('recordTimer').textContent='Recording ready';
}
document.getElementById('recordButton').addEventListener('click',()=>{if(recordStream)stopRecording();else startRecording();});
analyzeButton.addEventListener('click',async()=>{if(!currentFile)return;clearError();setBusy(true);try{const form=new FormData();form.append('file',currentFile);const response=await fetch(`${API_BASE}/api/predict`,{method:'POST',body:form});const raw=await response.text();let data={};try{data=raw?JSON.parse(raw):{};}catch{throw new Error(`The API returned a non-JSON response (HTTP ${response.status}). Check that the Java API is running at the configured URL.`);}if(!response.ok)throw new Error(data.message||data.error||`Analysis failed (HTTP ${response.status}).`);renderResult(data);}catch(err){document.getElementById('resultEmpty').hidden=false;showError(err.message||'Unable to analyze this audio. Check the backend and trained model.');}finally{setBusy(false);}});
window.addEventListener('resize',drawIdleWave);drawIdleWave();checkHealth();setInterval(checkHealth,30000);
