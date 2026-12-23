import React,{useEffect,useState} from 'react';
import {collection,onSnapshot} from 'firebase/firestore';
import {db,call} from './firebase';
export function useAcademic(){
 const [state,set]=useState({data:[],loading:true,error:''});
 useEffect(()=>onSnapshot(collection(db,'aan_academics'),s=>set({data:s.docs.map(d=>({...d.data(),id:d.id})),loading:false,error:''}),e=>set({data:[],loading:false,error:e.message})),[]);
 return state;
}
export const academicBlank={sessionId:'',departmentId:'',branchId:''};
export function AcademicSelect({catalog,value,onChange,required=true,includeInactive=false,allowAll=false}){
 const available=(type,parent)=>catalog.filter(x=>x.type===type&&(!parent||x.parentId===parent)&&(includeInactive||x.active===true)).sort((a,b)=>a.name.localeCompare(b.name));
 const s=available('session'),d=value.sessionId?available('department',value.sessionId):[],b=value.departmentId?available('branch',value.departmentId):[];
 const choices=[['sessionId','Session',s,false],['departmentId','Department',d,!value.sessionId],['branchId','Branch',b,!value.departmentId]];
 return <>{choices.map(([key,label,options,disabled])=><label className="field" key={key}><span>{label}{required?' *':''}</span><select name={key} required={required} disabled={disabled} value={value[key]||''} onChange={e=>onChange({...value,[key]:e.target.value,...(key==='sessionId'?{departmentId:'',branchId:''}:key==='departmentId'?{branchId:''}:{})})}><option value="">{allowAll?'All '+label.toLowerCase()+'s':'Select '+label.toLowerCase()}</option>{options.map(x=><option key={x.id} value={x.id}>{x.name}{x.active===false?' (inactive)':''}</option>)}</select></label>)}</>;
}
// Separate record views share the existing academic collection and callable functions.
const academicViews=[{type:'session',label:'Sessions',singular:'session',hint:'Manage admission-to-graduation batches.'},{type:'department',label:'Departments',singular:'department',hint:'Manage departments within each academic session.'},{type:'branch',label:'Branches',singular:'branch',hint:'Manage specializations within each department.'}];
const sortAcademic=(a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true,sensitivity:'base'});
export function AcademicAdmin({catalog,run,busy,notify}){
 const [type,setType]=useState('session'),[session,setSession]=useState(''),[department,setDepartment]=useState(''),[name,setName]=useState(''),[editing,setEditing]=useState(null);
 const [filterSession,setFilterSession]=useState(''),[filterDepartment,setFilterDepartment]=useState(''),[filterStatus,setFilterStatus]=useState(''),[search,setSearch]=useState('');
 const formRef=React.useRef(null);
 const view=academicViews.find(x=>x.type===type);
 const byId=new Map(catalog.map(x=>[x.id,x]));
 const sessions=catalog.filter(x=>x.type==='session').sort(sortAcademic);
 const departments=catalog.filter(x=>x.type==='department').sort(sortAcademic);
 const parentDepartments=departments.filter(x=>x.parentId===session);
 const filterDepartments=departments.filter(x=>!filterSession||x.parentId===filterSession);
 const sessionOf=x=>x.type==='session'?x.id:x.type==='department'?x.parentId:byId.get(x.parentId)?.parentId;
 const displayName=id=>byId.get(id)?.name||'—';
 const records=catalog.filter(x=>x.type===type).sort((a,b)=>displayName(sessionOf(a)).localeCompare(displayName(sessionOf(b)),undefined,{numeric:true})||(type==='branch'?displayName(a.parentId).localeCompare(displayName(b.parentId)):0)||sortAcademic(a,b));
 const visible=records.filter(x=>(!filterSession||sessionOf(x)===filterSession)&&(!filterDepartment||x.parentId===filterDepartment)&&(!filterStatus||(filterStatus==='active')===(x.active===true))&&[x.name,displayName(sessionOf(x)),displayName(x.parentId)].join(' ').toLowerCase().includes(search.trim().toLowerCase()));
 function reset(){setEditing(null);setName('')}
 function changeView(next){setType(next);reset();setSession('');setDepartment('');setFilterSession('');setFilterDepartment('');setFilterStatus('');setSearch('')}
 function edit(x){setName(x.name);setEditing(x);setSession(x.type==='session'?'':sessionOf(x)||'');setDepartment(x.type==='branch'?x.parentId:'');formRef.current?.scrollIntoView({block:'start',behavior:'auto'});}
 function save(e){e.preventDefault();const targetType=type;run(async()=>{await call('aanSaveAcademic',{id:editing?.id||'',type:targetType,name,parentId:targetType==='session'?'':targetType==='department'?session:department,active:editing?.active??true});reset();notify('Academic option saved.')})}
 const colCount=type==='session'?4:type==='department'?5:6;
 return <div className="academic-workspace">
   <div className="academic-intro"><p>Manage academic records in order: sessions, then departments, then branches.</p></div>
   <nav className="academic-tabs" aria-label="Academic record types">{academicViews.map(v=><button type="button" key={v.type} className={type===v.type?'selected':''} aria-pressed={type===v.type} disabled={busy} onClick={()=>changeView(v.type)}><span>{v.label}</span><span className="academic-count">{catalog.filter(x=>x.type===v.type).length}</span></button>)}</nav>
   <form ref={formRef} className="panel form academic-editor" onSubmit={save}>
    <div className="academic-panel-head"><div><h2>{editing?'Edit':'Add'} {view.singular}</h2><p className="muted">{view.hint}</p></div></div>
    <div className="academic-editor-grid">
      {type!=='session'&&<label className="field"><span>Session *</span><select required disabled={!!editing||busy} value={session} onChange={e=>{setSession(e.target.value);setDepartment('')}}><option value="">Select session</option>{sessions.map(x=><option key={x.id} value={x.id} disabled={!x.active&&x.id!==session}>{x.name}{!x.active?' (inactive)':''}</option>)}</select></label>}
      {type==='branch'&&<label className="field"><span>Department *</span><select required disabled={!!editing||busy||!session} value={department} onChange={e=>setDepartment(e.target.value)}><option value="">Select department</option>{parentDepartments.map(x=><option key={x.id} value={x.id} disabled={!x.active&&x.id!==department}>{x.name}{!x.active?' (inactive)':''}</option>)}</select></label>}
      <label className="field"><span>{view.singular[0].toUpperCase()+view.singular.slice(1)} name *</span><input required maxLength={100} value={name} disabled={busy} onChange={e=>setName(e.target.value)} placeholder={type==='session'?'e.g. 2022–2026':type==='department'?'e.g. B.Tech':'e.g. Computer Science & Engineering'}/></label>
      <div className="actions academic-save"><button className="btn" disabled={busy||!name.trim()||(type!=='session'&&!session)||(type==='branch'&&!department)}>{editing?'Save changes':'Add '+view.singular}</button>{editing&&<button type="button" disabled={busy} className="outline btn" onClick={reset}>Cancel</button>}</div>
    </div>
    {type==='branch'&&<p className="academic-help">Use a branch such as General when no specialization applies.</p>}
   </form>
   <section className="panel academic-records" aria-label={view.label+' records'}>
     <div className="academic-panel-head"><div><h2>{view.label}</h2><p className="muted">{visible.length} of {records.length} records</p></div></div>
     <div className="academic-filters">
       {type!=='session'&&<label className="field"><span>Session</span><select value={filterSession} onChange={e=>{setFilterSession(e.target.value);setFilterDepartment('')}}><option value="">All sessions</option>{sessions.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>}
       {type==='branch'&&<label className="field"><span>Department</span><select value={filterDepartment} onChange={e=>setFilterDepartment(e.target.value)}><option value="">All departments</option>{filterDepartments.map(x=><option key={x.id} value={x.id}>{x.name}{!filterSession?' · '+displayName(x.parentId):''}</option>)}</select></label>}
       <label className="field"><span>Status</span><select value={filterStatus} onChange={e=>setFilterStatus(e.target.value)}><option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></select></label>
       <label className="field"><span>Search</span><input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder={'Search '+view.label.toLowerCase()+'…'}/></label>
     </div>
     <div className="tablewrap academic-table"><table><thead><tr><th scope="col">#</th><th scope="col">{view.singular[0].toUpperCase()+view.singular.slice(1)} name</th>{type!=='session'&&<th scope="col">Session</th>}{type==='branch'&&<th scope="col">Department</th>}<th scope="col">Status</th><th scope="col">Actions</th></tr></thead><tbody>
       {visible.length?visible.map((x,i)=><tr key={x.id}><td className="academic-index">{i+1}</td><td className="academic-name">{x.name}</td>{type!=='session'&&<td>{displayName(sessionOf(x))}</td>}{type==='branch'&&<td>{displayName(x.parentId)}</td>}<td><span className={'academic-state '+(x.active?'is-active':'is-inactive')}>{x.active?'Active':'Inactive'}</span></td><td><div className="academic-row-actions"><button type="button" disabled={busy} onClick={()=>edit(x)}>Edit</button><button type="button" disabled={busy} onClick={()=>run(async()=>{await call('aanSaveAcademic',{id:x.id,type:x.type,name:x.name,parentId:x.parentId,active:!x.active});notify('Academic option updated.')})}>{x.active?'Deactivate':'Activate'}</button><button type="button" className="danger" disabled={busy} onClick={()=>{if(confirm('Delete this academic option? Records with children or student assignments are protected.'))run(async()=>{await call('aanDeleteAcademic',{id:x.id});if(editing?.id===x.id)reset();notify('Academic option deleted.')})}}>Delete</button></div></td></tr>):<tr><td className="academic-empty" colSpan={colCount}>{records.length?'No matching records. Try changing the filters.':'No '+view.label.toLowerCase()+' created yet.'}</td></tr>}
     </tbody></table></div>
   </section>
 </div>;
}
export function downloadCSV(filename,headers,rows){
 const safe=x=>{let v=Array.isArray(x)?x.join(' | '):String(x??'');if(/^[\s]*[=+\-@\t\r]/.test(v))v="'"+v;return '"'+v.replaceAll('"','""')+'"'};
 const blob=new Blob(['\ufeff'+[headers,...rows].map(r=>r.map(safe).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8;'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export function StudentDirectory({catalog,profiles,users,run,busy,notify}){
 const [filters,setFilters]=useState(academicBlank),[year,setYear]=useState(''),[search,setSearch]=useState(''),[status,setStatus]=useState('');
 const pmap=new Map(profiles.map(p=>[p.id,p])); const umap=new Map(users.map(u=>[u.id,u]));
 const rows=[...new Set([...users.map(u=>u.id),...profiles.map(p=>p.id)])].filter(id=>!['admin','deleted'].includes(umap.get(id)?.role)).map(id=>{const p=pmap.get(id)||{},u=umap.get(id)||{},a=u.registrationAcademic||{};const row={...a,...p,id,email:p.email||u.email||'',status:p.status||'not submitted'}; for(const k of ['session','department','branch'])row[k]=catalog.find(x=>x.id===row[k+'Id'])?.name||row[k]||'';return row;});
 const visible=rows.filter(p=>Object.entries(filters).every(([k,v])=>!v||p[k]===v)&&(!year||p.year===year)&&(!status||p.status===status)&&[p.name,p.email,p.roll,p.session,p.department,p.branch,p.year].join(' ').toLowerCase().includes(search.toLowerCase()));
 const fields=['id','name','email','roll','session','department','branch','year','phone','city','employmentStatus','company','designation','linkedin','status','profileComplete','optIn'];
 return <div className="panel form"><div className="heading"><h2>Student & alumni directory</h2><button className="btn" disabled={!visible.length} onClick={()=>downloadCSV('AAN-students.csv',fields,visible.map(p=>fields.map(k=>p[k])))}>Export filtered CSV (Excel)</button></div><div className="formgrid"><AcademicSelect catalog={catalog} value={filters} onChange={setFilters} required={false} allowAll includeInactive/><label className="field"><span>Passing year</span><select value={year} onChange={e=>setYear(e.target.value)}><option value="">All years</option>{[...new Set(rows.map(p=>p.year).filter(Boolean))].sort().reverse().map(x=><option key={x}>{x}</option>)}</select></label><label className="field"><span>Profile status</span><select value={status} onChange={e=>setStatus(e.target.value)}><option value="">All statuses</option>{['not submitted','pending','approved','rejected'].map(x=><option key={x}>{x}</option>)}</select></label><label className="field"><span>Search</span><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Name, roll, email…"/></label></div><p>{visible.length} of {rows.length} registered records</p><div className="tablewrap"><table><thead><tr><th>Name / email</th><th>Session</th><th>Department / branch</th><th>Year</th><th>Roll</th><th>Profile</th><th>Review</th><th>Action</th></tr></thead><tbody>{visible.map(p=><tr key={p.id}><td>{p.name||'—'}<small>{p.email}</small></td><td>{p.session||'—'}</td><td>{p.department||'—'}<small>{p.branch}</small></td><td>{p.year}</td><td>{p.roll}</td><td>{p.profileComplete?'Complete':'Incomplete'}</td><td>{pmap.has(p.id)?<select aria-label={'Review '+p.email} disabled={busy} value={p.status} onChange={e=>{const value=e.target.value;run(async()=>{await call('aanReviewAlumni',{uid:p.id,status:value});notify('Review updated.')})}}>{['pending','approved','rejected'].map(x=><option key={x}>{x}</option>)}</select>:'Not submitted'}</td><td><button className="danger" disabled={busy} onClick={()=>{if(confirm('Delete this student account and private profile, submissions, requests and feedback? Public posts and email logs are retained.'))run(async()=>{await call('aanDeleteUser',{uid:p.id});notify('User deleted.')})}}>Delete</button></td></tr>)}</tbody></table></div></div>;
}
