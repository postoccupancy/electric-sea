const allowed = new Set(['temperature','humidity','pressure','rms','bass','mid','high','centroid','light','distance']);
const nodes = new Set(['indoor-sky','electric-sky']);
function scalar(s) {
 if (!s || s.type !== 'osc' || typeof s.device !== 'string') return null;
 const [prefix,node,param,...rest] = s.device.split('/');
 if(prefix !== 'osc' || !nodes.has(node) || !allowed.has(param) || rest.length || !Number.isFinite(s.value)) return null;
 return {type:'osc',device:s.device,value:s.value,...(Number.isFinite(s.min)?{min:s.min}:{}),...(Number.isFinite(s.max)?{max:s.max}:{})};
}
function filter(m) {
 if (!m || typeof m !== 'object') return null;
 if(m.type==='sample_batch' && Array.isArray(m.streams)) {
 const streams=m.streams.filter(s=>s && nodes.has(s.name)&&allowed.has(s.param)&&Array.isArray(s.samples)).map(s=>({name:s.name,param:s.param,device:'osc/'+s.name+'/'+s.param,unit:typeof s.unit==='string'?s.unit.slice(0,32):'',samples:s.samples.filter(a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite))})).filter(s=>s.samples.length);
 return streams.length?{type:'sample_batch',streams,...(Number.isFinite(m.packetSequence)?{packetSequence:m.packetSequence}:{}),...(Number.isFinite(m.sendTimeUs)?{sendTimeUs:m.sendTimeUs}:{})}:null;
 }
 if(m.type==='signal_batch' && Array.isArray(m.signals)){const signals=m.signals.map(scalar).filter(Boolean);return signals.length?{type:'signal_batch',signals}:null;}
 return scalar(m);
}
module.exports={filter};
