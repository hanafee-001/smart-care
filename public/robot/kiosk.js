(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const root=$('kiosk'), dialog=$('dialog'), input=$('question'), send=$('send'), mic=$('mic'), speak=$('speak'), auto=$('auto-speak'), status=$('voice-status');
  const greeting='สวัสดีครับ ยินดีต้อนรับสู่ Smart Care Robot สอบถามข้อมูลวิทยาลัยได้เลยครับ';
  const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  const synth=window.speechSynthesis;
  let pending=null, recognition=null, last='', idle=null, generation=0, context=null;
  function bubble(text,kind='robot') { const p=document.createElement('p');p.className='bubble '+kind;p.textContent=text;dialog.append(p);dialog.scrollTop=dialog.scrollHeight;return p; }
  function stopVoice(){ if(synth)synth.cancel(); if(recognition){const r=recognition;recognition=null;try{r.abort();}catch(_){} } }
  function busy(value){send.disabled=value;mic.disabled=value||!Recognition;document.querySelectorAll('[data-question]').forEach(b=>b.disabled=value);}
  function reset(){generation++;context=null;if(pending)pending.abort();pending=null;stopVoice();last='';speak.disabled=true;auto.checked=false;$('mic-consent').checked=false;input.value='';dialog.replaceChildren();bubble(greeting);$('handoff').hidden=true;busy(false);status.textContent=Recognition?'ใช้เสียงเมื่อกดปุ่มเท่านั้น':'เบราว์เซอร์นี้ไม่รองรับการรับเสียง กรุณาพิมพ์คำถาม';touch();}
  function touch(){clearTimeout(idle);idle=setTimeout(reset,120000);}
  function say(){if(!synth||!last)return;stopVoice();const u=new SpeechSynthesisUtterance(last);u.lang='th-TH';const voice=synth.getVoices().find(v=>v.lang.toLowerCase().startsWith('th')&&v.localService);if(voice)u.voice=voice;else {status.textContent='ไม่พบเสียงภาษาไทยแบบออฟไลน์ กรุณาตรวจสอบเสียงในระบบปฏิบัติการ';return;}u.onerror=()=>{status.textContent='ไม่สามารถอ่านคำตอบได้';};synth.speak(u);touch();}
  async function ask(q){q=q.trim();if(!q||q.length>500||pending)return;stopVoice();const turn=generation;const controller=new AbortController();pending=controller;busy(true);last='';speak.disabled=true;$('handoff').hidden=true;input.value='';bubble(q,'visitor');const waiting=bubble('กำลังค้นหาข้อมูล…');touch();const timeout=setTimeout(()=>controller.abort(),25000);
    try{const res=await fetch(root.dataset.ask,{method:'POST',credentials:'same-origin',headers:{'Accept':'application/json','Content-Type':'application/json','X-CSRF-TOKEN':document.querySelector('meta[name="csrf-token"]').content},body:JSON.stringify({question:q,context}),signal:controller.signal});if(turn!==generation)return;
      if(!res.ok){waiting.textContent=res.status===429?'เรียกใช้งานถี่เกินไป กรุณาลองใหม่ภายหลัง':res.status===419?'เซสชันหมดอายุ กรุณารีเฟรชหน้าจอ':'ไม่สามารถค้นข้อมูลได้ กรุณาลองอีกครั้ง';return;}
      const data=await res.json();if(turn!==generation)return;context=['department','program','subject','knowledge'].includes(data.context)?data.context:null;last=typeof data.answer==='string'?data.answer:'ไม่พบคำตอบ';waiting.textContent=last;
      if(data.mode==='private_handoff'){context=null;$('handoff').hidden=false;last='กรุณาใช้บริการส่วนตัวบนโทรศัพท์ของคุณ';}
      if(Array.isArray(data.sources)&&data.sources.length){const p=document.createElement('p');p.className='sources';p.textContent='แหล่งข้อมูล: '+[...new Set(data.sources.map(s=>s.title))].join(' · ');dialog.append(p);}
      speak.disabled=!synth;dialog.scrollTop=dialog.scrollHeight;if(auto.checked)say();
    }catch(e){if(turn===generation)waiting.textContent='การเชื่อมต่อขัดข้องหรือหมดเวลา กรุณาลองใหม่';}finally{clearTimeout(timeout);if(turn===generation){pending=null;busy(false);touch();}}
  }
  $('ask-form').addEventListener('submit',e=>{e.preventDefault();ask(input.value);});document.querySelectorAll('[data-question]').forEach(b=>b.addEventListener('click',()=>ask(b.dataset.question)));
  $('reset').addEventListener('click',reset);$('stop').addEventListener('click',stopVoice);speak.addEventListener('click',say);
  $('fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch(_){status.textContent='ไม่สามารถเปิดเต็มหน้าจอได้';}});
  mic.addEventListener('click',()=>{if(!Recognition||pending)return;if(!$('mic-consent').checked){status.textContent='กรุณาอ่านและเลือกยินยอมใช้บริการรู้จำเสียงก่อน';$('mic-consent').focus();return;}stopVoice();const r=new Recognition();recognition=r;r.lang='th-TH';r.continuous=false;r.interimResults=false;r.onstart=()=>{status.textContent='กำลังฟังคำถาม…';touch();};r.onresult=e=>{if(recognition!==r)return;input.value=Array.from(e.results).map(x=>x[0].transcript).join(' ').slice(0,500);status.textContent='ตรวจสอบข้อความก่อนกดส่ง';touch();};r.onerror=()=>{if(recognition===r)status.textContent='รับเสียงไม่สำเร็จ กรุณาตรวจไมโครโฟนหรือพิมพ์คำถาม';};r.onend=()=>{if(recognition===r)recognition=null;};try{r.start();}catch(_){recognition=null;status.textContent='ไม่สามารถเปิดไมโครโฟนได้';}});
  ['pointerdown','keydown','input'].forEach(ev=>root.addEventListener(ev,touch));window.addEventListener('pagehide',()=>{generation++;if(pending)pending.abort();stopVoice();});
  reset();
})();
