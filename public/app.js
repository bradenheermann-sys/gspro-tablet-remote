let token=localStorage.getItem('gspro-token'), actions={}, busy=false, repeating=null;
const $=id=>document.getElementById(id);
function message(text){$('message').textContent=text;}
function paired(value){$('pairing').hidden=value;$('controller').hidden=!value;}
async function api(route,data={}){
 const response=await fetch('/api/'+route,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(data),signal:AbortSignal.timeout(6000)});
 const result=await response.json();
 if(response.status===401 && route!=='pair'){token=null;localStorage.removeItem('gspro-token');paired(false);stop();}
 if(!response.ok)throw new Error(result.error);return result;
}
async function fire(id){
 if(busy||!token)return;busy=true;
 try{await api('action',{action:id});message(actions[id].label+' sent');navigator.vibrate?.(15);}
 catch(e){stop();message(e.message);}finally{busy=false;}
}
function stop(){clearInterval(repeating);repeating=null;document.querySelectorAll('.pressed').forEach(b=>b.classList.remove('pressed'));}
function button(id,a){
 const b=document.createElement('button');b.textContent=a.label;b.dataset.action=id;
 if(a.hold){b.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();stop();b.setPointerCapture(e.pointerId);b.classList.add('pressed');fire(id);repeating=setInterval(()=>fire(id),140);});b.addEventListener('pointerup',stop);b.addEventListener('pointercancel',stop);b.addEventListener('lostpointercapture',stop);b.addEventListener('click',e=>{if(e.detail===0)fire(id);});b.addEventListener('contextmenu',e=>e.preventDefault());}
 else b.addEventListener('click',()=>{if(id==='mulligan'&&!confirm('Take a mulligan for the last shot?'))return;fire(id);});
 return b;
}
$('pair-form').addEventListener('submit',async e=>{e.preventDefault();try{const result=await api('pair',{pin:$('code').value});token=result.token;localStorage.setItem('gspro-token',token);$('code').value='';paired(true);message('Connected. Bring GSPro to the foreground on your PC.');ping();}catch(e){message(e.message);}});
$('disconnect').onclick=()=>{stop();token=null;localStorage.removeItem('gspro-token');paired(false);message('Tablet unpaired.');};
$('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{message('Use your browser’s Add to Home Screen option for a full-screen shortcut.');}};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});window.addEventListener('blur',stop);
async function ping(){if(!token)return;try{await api('ping');$('connection').textContent='● Connected to your PC';}catch(e){$('connection').textContent='○ Connection unavailable';message(e.message);}}
async function init(){try{const response=await fetch('/api/actions');actions=await response.json();for(const group of ['Aim','Play','Views']){let container=$('aim');if(group!=='Aim'){const section=document.createElement('section');section.className='group';const h=document.createElement('h3');h.textContent=group;container=document.createElement('div');container.className='buttons';section.append(h,container);$('groups').append(section);}for(const [id,a]of Object.entries(actions))if(a.group===group)container.append(button(id,a));}paired(!!token);await ping();setInterval(ping,10000);}catch(e){message('Cannot reach the PC. Refresh to try again.');}}
init();
