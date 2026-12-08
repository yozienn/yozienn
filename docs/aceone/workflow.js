(()=>{
'use strict';
const employees=['Alex Demo','Mina Sample'];
const rate=[750,700], days=[4,4], contribution=[150,140], adjustment=[0,0], attendance=[false,false];
const applicants=['Sam Example','Lee Sample'];
const dates=['',''];
const pad=n=>String(n).padStart(2,'0');
const now=new Date();
const today=now.getFullYear()+'-'+pad(now.getMonth()+1)+'-'+pad(now.getDate());
dates[1]=today+'T10:00';
let slips=[], moduleName=document.getElementById('workspace').dataset.module, message='';
try {
 const saved=JSON.parse(sessionStorage.getItem('aceone-practice') || '{}');
 for(const [key,target] of Object.entries({dates,attendance,adjustment})){
   if(Array.isArray(saved[key]) && saved[key].length===2) target.splice(0,2,...saved[key]);
 }
 if(Array.isArray(saved.slips)) slips=saved.slips;
} catch {}
function save(){
 try {sessionStorage.setItem('aceone-practice',JSON.stringify({dates,attendance,adjustment,slips}));} catch {}
}
const byId=id=>document.getElementById(id);
function table(headers,rows){
  const holder=document.createElement('div'); holder.className='scroll';
  const t=document.createElement('table'); t.className='table'; holder.append(t);
  [headers,...rows].forEach((row,i)=>{const tr=t.insertRow(); row.forEach(v=>{const cell=document.createElement(i?'td':'th');cell.textContent=v;tr.append(cell);});});
  byId('workspace').append(holder);
}
function add(tag,text){const n=document.createElement(tag);n.textContent=text;byId('workspace').append(n);return n;}
function form(fields,button,submit){
  const f=document.createElement('form'); f.style.cssText='display:flex;align-items:end;gap:12px;flex-wrap:wrap;margin:12px 0';
  for(const [name,control] of fields){const label=document.createElement('label');label.textContent=name;control.className='input';label.append(control);f.append(label);}
  const b=document.createElement('button');b.className='btn btn-primary';b.textContent=button;f.append(b);
  f.onsubmit=e=>{e.preventDefault();submit();save();render();};byId('workspace').append(f);
}
function pick(names){const select=document.createElement('select');names.forEach((v,i)=>select.add(new Option(v,i)));return select;}
function input(type){const n=document.createElement('input');n.type=type;n.required=true;return n;}
const money=n=>new Intl.NumberFormat('en-PH',{style:'currency',currency:'PHP'}).format(n);
function render(){
  byId('workspace').replaceChildren();add('h2',moduleName);
  if(message){const n=add('p',message);n.className='notice';n.setAttribute('role','status');}
  const person=pick(employees);
  if(moduleName==='Recruitment pipeline'){
    add('p','Choose an applicant and set an interview time. Today’s meetings appear together below.');
    const candidate=pick(applicants), when=input('datetime-local');when.value=today+'T14:00';
    form([['Applicant',candidate],['Interview date and time',when]],'Save interview',()=>{dates[+candidate.value]=when.value;message='Interview scheduled.';});
    table(['Applicant','Stage','Interview'],applicants.map((a,i)=>[a,dates[i]?'Interview scheduled':'Application received',dates[i].replace('T',' ')||'Unscheduled']));
    add('h3','Today’s interviews');
    const meetings=applicants.map((a,i)=>[a,dates[i]]).filter(row=>row[1].startsWith(today)).sort((a,b)=>a[1].localeCompare(b[1]));
    if(meetings.length)table(['Applicant','Time'],meetings.map(([a,d])=>[a,d.slice(11)]));else add('p','No interviews scheduled today.');
  }else if(moduleName==='Attendance'){
    add('p','Record one completed shift to include it in this sample pay period.');
    form([['Employee',person]],'Record shift',()=>{const i=+person.value;if(attendance[i]){message='This shift has already been recorded.';return;}attendance[i]=true;slips=[];message='Shift recorded. Payroll now includes this day.';});
    table(['Employee','Today','Paid days this period'],employees.map((v,i)=>[v,attendance[i]?'Recorded':'Pending',days[i]+Number(attendance[i])]));
  }else if(moduleName==='Adjustments'){
    const val=input('number'); val.value='0';val.step='0.01';val.min='-500';val.max='500';
    add('p','Set a sample pay correction between −₱500 and ₱500 for this period.');
    form([['Employee',person],['Adjustment (PHP)',val]],'Save adjustment',()=>{adjustment[+person.value]=Number(val.value);slips=[];message='Adjustment saved. Generate payslips to apply it.';});
    table(['Employee','Correction'],employees.map((e,i)=>[e,money(adjustment[i])]));
  }else if(moduleName==='Government contributions'){
    add('p','Fixed illustrative employee deductions for this demo period. Actual statutory rates depend on the applicable contribution rules.');
    table(['Employee','Sample contribution'],employees.map((e,i)=>[e,money(contribution[i])]));
  }else if(moduleName==='Payroll'){
    add('p','Calculate both employees together. Sample net pay equals paid days × daily rate, plus adjustments, less the sample contribution.');
    table(['Employee','Paid days','Daily rate','Adjustment','Contribution'],employees.map((e,i)=>[e,days[i]+Number(attendance[i]),money(rate[i]),money(adjustment[i]),money(contribution[i])]));
    form([],'Generate payslips',()=>{slips=employees.map((e,i)=>{const gross=(days[i]+Number(attendance[i]))*rate[i];return [e,money(gross),money(adjustment[i]),money(contribution[i]),money(gross+adjustment[i]-contribution[i])];});moduleName='Payslips';message='Two payslips generated.';});
  }else if(moduleName==='Payslips'){
    if(slips.length)table(['Employee','Basic pay','Adjustment','Contribution','Net pay'],slips);else add('p','Open Payroll and select Generate payslips to see the current results.');
  }
}
render();

})();
