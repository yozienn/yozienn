'use strict';
const areas = {
  HR: ['Recruitment pipeline','Employees','Deployments','Leave requests','Employee files','Contracts','Announcements'],
  Operations: ['Attendance','Manpower requests','Schedules','Client sites','Partner requests','Site incidents','Staff evaluations'],
  Finance: ['Payroll','Payslips','Adjustments','Government contributions']
};
const records = {
  Employees:[['Employee','Position'],['Alex Demo','Warehouse associate'],['Mina Sample','Site assistant']],
  Deployments:[['Employee','Assigned site'],['Alex Demo','North warehouse'],['Mina Sample','East depot']],
  'Leave requests':[['Employee','Request','Status'],['Mina Sample','One day of leave','Pending review']],
  'Employee files':[['Employee','File','Status'],['Alex Demo','Onboarding checklist','Complete']],
  Contracts:[['Employee','Contract','Status'],['Mina Sample','Site assignment','Active']],
  Announcements:[['Audience','Announcement'],['All staff','Review the next shift schedule.']],
  'Manpower requests':[['Site','Position','Openings'],['North warehouse','Warehouse associate',2]],
  Schedules:[['Employee','Shift'],['Alex Demo','08:00–17:00'],['Mina Sample','09:00–18:00']],
  'Client sites':[['Site','Assignment'],['North warehouse','Warehouse operations'],['East depot','Site support']],
  'Partner requests':[['Organization','Status'],['Sample Logistics','For review']],
  'Site incidents':[['Site','Report','Status'],['East depot','Loading bay light failure','Under review']],
  'Staff evaluations':[['Employee','Review','Status'],['Alex Demo','Attendance and teamwork','Scheduled']]
};
const employees=['Alex Demo','Mina Sample'];
const rate=[750,700], days=[4,4], contribution=[150,140], adjustment=[0,0], attendance=[false,false];
const applicants=['Sam Example','Lee Sample'];
const dates=['',''];
const pad=n=>String(n).padStart(2,'0');
const now=new Date();
const today=now.getFullYear()+'-'+pad(now.getMonth()+1)+'-'+pad(now.getDate());
dates[1]=today+'T10:00';
let slips=[], role='HR', moduleName=areas.HR[0], message='';
const byId=id=>document.getElementById(id);
function buttons(id, names, current, click){
  byId(id).replaceChildren(...names.map(name=>{
    const b=document.createElement('button'); b.textContent=name; b.setAttribute('aria-pressed',String(name===current)); b.onclick=()=>click(name); return b;
  }));
}
function table(headers,rows){
  const holder=document.createElement('div'); holder.className='scroll';
  const t=document.createElement('table'); holder.append(t);
  [headers,...rows].forEach((row,i)=>{const tr=t.insertRow(); row.forEach(v=>{const cell=document.createElement(i?'td':'th');cell.textContent=v;tr.append(cell);});});
  byId('workspace').append(holder);
}
function add(tag,text){const n=document.createElement(tag);n.textContent=text;byId('workspace').append(n);return n;}
function form(fields,button,submit){
  const f=document.createElement('form');
  for(const [name,control] of fields){const label=document.createElement('label');label.textContent=name;label.append(control);f.append(label);}
  const b=document.createElement('button');b.textContent=button;f.append(b);
  f.onsubmit=e=>{e.preventDefault();submit();render();};byId('workspace').append(f);
}
function pick(names){const select=document.createElement('select');names.forEach((v,i)=>select.add(new Option(v,i)));return select;}
function input(type){const n=document.createElement('input');n.type=type;n.required=true;return n;}
const money=n=>new Intl.NumberFormat('en-PH',{style:'currency',currency:'PHP'}).format(n);
function render(){
  buttons('roles',Object.keys(areas),role,name=>{role=name;moduleName=areas[name][0];message='';render();});
  byId('department').textContent=role;
  buttons('modules',areas[role],moduleName,name=>{moduleName=name;message='';render();});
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
  }else{const [headers,...rows]=records[moduleName];table(headers,rows);}
}
render();
