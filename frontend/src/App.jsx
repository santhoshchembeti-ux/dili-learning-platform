import { useEffect, useMemo, useRef, useState } from 'react'
import { Brain, LayoutDashboard, BookOpen, Users, ChartNoAxesCombined, Sparkles, Plus, Check, ArrowRight, Target, Clock3, Trophy, Lightbulb, ChevronRight, Menu, X, AudioLines, Image, Type, Zap, CircleHelp, Video, History as HistoryIcon, Play, Search } from 'lucide-react'
import { getPracticeQuestions, learningVideos, questionBank, subjects } from './questionBank'
import { AnswerVisual, QuestionVisual } from './components/QuestionVisual'
import SpeechControls from './components/SpeechControls'
import VoiceLearningHelper from './components/VoiceLearningHelper'
import './learning-features.css'

const API = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
const formats = [{id:'visual',label:'Pictures',icon:Image,desc:'Illustrations and picture choices'},{id:'audio',label:'Listen',icon:AudioLines,desc:'Hear questions and explanations'},{id:'text',label:'Text',icon:Type,desc:'Written question and steps'},{id:'interactive',label:'Step by step',icon:Zap,desc:'Reveal a guided hint at a time'}]
const emptyForm = {name:'',age:10,support_needs:'Not specified',preferred_format:'visual'}
export default function App(){
 const [accessToken,setAccessToken]=useState(()=>sessionStorage.getItem('dili_access_token')||''),[authMode,setAuthMode]=useState('login'),[authForm,setAuthForm]=useState({email:'',password:''}),[authBusy,setAuthBusy]=useState(false),[authError,setAuthError]=useState(''),[account,setAccount]=useState(null)
 const [googleScriptError,setGoogleScriptError]=useState(''),googleButtonRef=useRef(null),googleInitialized=useRef(false)
 const googleClientId=import.meta.env.VITE_GOOGLE_CLIENT_ID||''
 const [students,setStudents]=useState([]),[selected,setSelected]=useState(''),[recommendation,setRecommendation]=useState(null),[notice,setNotice]=useState(''),[form,setForm]=useState(emptyForm),[questionIndex,setQuestionIndex]=useState(0),[choice,setChoice]=useState(''),[format,setFormat]=useState(''),[busy,setBusy]=useState(false),[tab,setTab]=useState('Overview'),[history,setHistory]=useState([]),[showMobile,setShowMobile]=useState(false),[showAnswer,setShowAnswer]=useState(false),[lockedQuestion,setLockedQuestion]=useState(null),[lockedDifficulty,setLockedDifficulty]=useState(null),[profilePreferences,setProfilePreferences]=useState(null),[savingPreferences,setSavingPreferences]=useState(false),[recordId,setRecordId]=useState(null),[feedback,setFeedback]=useState(null),[savingFeedback,setSavingFeedback]=useState(false),[subject,setSubject]=useState(subjects[0]),[historySubject,setHistorySubject]=useState('all'),[hintStep,setHintStep]=useState(0),[learnerSearch,setLearnerSearch]=useState('')
 const answerStartedAt=useRef(null)
 async function api(path,options={}){const headers={...(options.headers||{}),Authorization:`Bearer ${accessToken}`};const response=await fetch(`${API}${path}`,{...options,headers});if(response.status===401&&accessToken){sessionStorage.removeItem('dili_access_token');setAccessToken('');setAccount(null);setSelected('');setStudents([]);setNotice('Your session has expired. Sign in again to continue.')}return response}
 async function authenticate(e){e.preventDefault();setAuthBusy(true);setAuthError('');try{const response=await fetch(`${API}/auth/${authMode==='register'?'register':'login'}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(authForm)});const result=await response.json();if(!response.ok)throw Error(typeof result.detail==='string'?result.detail:'Could not sign in with those details.');sessionStorage.setItem('dili_access_token',result.access_token);setAccount(result.account);setAccessToken(result.access_token);setAuthForm({email:'',password:''})}catch(error){setAuthError(error.message||'Could not reach the DILI API. Check the connection and try again.')}finally{setAuthBusy(false)}}
 useEffect(()=>{
  if(!googleClientId||authMode!=='login')return
  const script=document.getElementById('google-identity-services')
  const renderButton=()=>{
   const identity=window.google?.accounts?.id
   if(!identity||!googleButtonRef.current)return
   if(!googleInitialized.current){
    identity.initialize({client_id:googleClientId,callback:async credentialResponse=>{
     const credential=credentialResponse?.credential
     if(!credential){setAuthError('Google did not return a sign-in credential.');return}
     setAuthBusy(true);setAuthError('')
     try{
      const response=await fetch(`${API}/auth/google`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({credential})})
      const result=await response.json()
      if(!response.ok)throw Error(typeof result.detail==='string'?result.detail:'Could not sign in with Google.')
      sessionStorage.setItem('dili_access_token',result.access_token);setAccount(result.account);setAccessToken(result.access_token);setAuthForm({email:'',password:''})
     }catch(error){setAuthError(error.message||'Could not reach the DILI API. Check the connection and try again.')}
     finally{setAuthBusy(false)}
    }})
    googleInitialized.current=true
   }
   googleButtonRef.current.replaceChildren()
   identity.renderButton(googleButtonRef.current,{theme:'outline',size:'large',text:'continue_with',shape:'rectangular',width:googleButtonRef.current.clientWidth||344})
  }
  const handleScriptError=()=>setGoogleScriptError('Google sign-in could not load. Check your connection and try again.')
  if(window.google?.accounts?.id)renderButton()
  else script?.addEventListener('load',renderButton,{once:true})
  script?.addEventListener('error',handleScriptError,{once:true})
  return()=>{script?.removeEventListener('load',renderButton);script?.removeEventListener('error',handleScriptError);googleButtonRef.current?.replaceChildren()}
 },[authMode,googleClientId])
 function signOut(){sessionStorage.removeItem('dili_access_token');setAccessToken('');setAccount(null);setStudents([]);setSelected('');setRecommendation(null);setHistory([]);setProfilePreferences(null)}
 const active=students.find(s=>String(s.id)===String(selected))
 const currentFormat=format||recommendation?.recommendation||active?.preferred_format||'visual'
 const difficulty=(showAnswer&&lockedDifficulty)||recommendation?.difficulty||'starter'
 const practiceQuestions=useMemo(()=>getPracticeQuestions(subject,difficulty),[subject,difficulty])
 const selectedQuestion=showAnswer&&lockedQuestion?lockedQuestion:practiceQuestions[questionIndex%practiceQuestions.length]
 const readingPreference=profilePreferences?.reading_preference||active?.reading_preference||'comfortable'
 const fontScale=profilePreferences?.font_scale||active?.font_scale||100
 const current={...selectedQuestion,explain:readingPreference==='simpler'?(selectedQuestion.simpleExplain||selectedQuestion.explain):readingPreference==='step_by_step'?selectedQuestion.steps.map((step,index)=>`${index+1}. ${step}`).join('\n'):selectedQuestion.explain}
 async function loadStudents(){if(!accessToken)return;try{const r=await api('/students');if(!r.ok)throw Error(`API returned ${r.status}`);const d=await r.json();setStudents(d);if(!selected&&d.length)setSelected(String(d[0].id));}catch{setStudents([]);setNotice('Could not load your learner profiles. Check the API connection and try again.')}}
 async function loadInsights(id){if(!id||!accessToken){setRecommendation(null);setHistory([]);return}try{const [r,h]=await Promise.all([api(`/students/${id}/recommendation`),api(`/students/${id}/history`)]);if(!r.ok||!h.ok)throw Error('Could not load learner insights');const [insights,records]=await Promise.all([r.json(),h.json()]);setRecommendation(insights);setHistory(records)}catch{setRecommendation(null);setHistory([]);setNotice('Could not load this learner’s insights. Check that the backend is available and try again.')}}
 async function loadProfile(id){if(!id||!accessToken){setProfilePreferences(null);return}try{const r=await api(`/students/${id}/profile`);if(!r.ok)throw Error(`API returned ${r.status}`);setProfilePreferences(await r.json())}catch{setProfilePreferences(null);setNotice('Could not load saved accessibility preferences. Current profile settings are still available.')}}
 useEffect(()=>{if(accessToken)loadStudents();else{setStudents([]);setSelected('')}},[accessToken])
 useEffect(()=>{loadInsights(selected)},[selected,accessToken])
 useEffect(()=>{loadProfile(selected)},[selected,accessToken])
 useEffect(()=>{setQuestionIndex(0);setChoice('');setShowAnswer(false);setLockedQuestion(null);setLockedDifficulty(null);setRecordId(null);setFeedback(null);setFormat('');setHintStep(0)},[selected,subject])
 useEffect(()=>{if(tab==='Practice'&&!showAnswer)answerStartedAt.current=performance.now()},[tab,current.id,selected,showAnswer])
 async function register(e){e.preventDefault();const name=form.name.trim();if(!name){setNotice('Enter a learner name before creating the profile.');return}setBusy(true);try{const r=await api('/students',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...form,name,age:Number(form.age)})});if(!r.ok)throw Error(`API returned ${r.status}`);const s=await r.json();setForm(emptyForm);await loadStudents();setSelected(String(s.id));setTab('Overview');setNotice('Learner profile created. Your learning space is ready.')}catch{setNotice('Could not save the profile. Check the information and your connection, then try again.')}finally{setBusy(false)}}
 async function saveProfilePreferences(e){e.preventDefault();if(!active)return;setSavingPreferences(true);const preferences={reading_preference:profilePreferences?.reading_preference||active.reading_preference||'comfortable',font_scale:Number(profilePreferences?.font_scale||active.font_scale||100)};try{const r=await api(`/students/${selected}/profile`,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(preferences)});if(!r.ok)throw Error(`API returned ${r.status}`);const saved=await r.json();setProfilePreferences(saved);setStudents(list=>list.map(student=>student.id===saved.id?{...student,...saved}:student));setNotice('Accessibility preferences saved for this learner.')}catch{setNotice('Could not save these preferences. Check your connection and try again.')}finally{setSavingPreferences(false)}}
 async function submit(){if(!active||!choice)return;setBusy(true);const answeredQuestion=current,answerDifficulty=difficulty,correct=choice===answeredQuestion.answer;try{const answer={student_id:Number(selected),subject:answeredQuestion.subject,topic:answeredQuestion.topic,correct,attempts:1,explanation_format:currentFormat};if(answerStartedAt.current!==null)answer.response_time=Math.max(0,Math.round((performance.now()-answerStartedAt.current)/1000));const r=await api('/answers',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(answer)});if(!r.ok)throw Error(`API returned ${r.status}`);const saved=await r.json();setRecordId(saved.record_id);setFeedback(null);setLockedQuestion(answeredQuestion);setLockedDifficulty(answerDifficulty);setNotice(correct?'That’s right! Great work.':'Good try. Every attempt helps you learn.');setShowAnswer(true);await loadInsights(selected)}catch{setNotice('Could not save this answer. Check your connection and try again.')}finally{setBusy(false)}}
 async function submitFeedback(value){if(!active||!recordId)return;setSavingFeedback(true);try{const r=await api(`/students/${selected}/answers/${recordId}/feedback`,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({feedback:value})});if(!r.ok)throw Error(`API returned ${r.status}`);setFeedback(value);await loadInsights(selected);setNotice('Thanks. Your feedback will help shape the next suggestion.')}catch{setNotice('Could not save your feedback. Please try again.')}finally{setSavingFeedback(false)}}
 function next(){setQuestionIndex((questionIndex+1)%practiceQuestions.length);setChoice('');setShowAnswer(false);setLockedQuestion(null);setLockedDifficulty(null);setRecordId(null);setFeedback(null);setHintStep(0)}
 const accuracy=recommendation?.accuracy, done=history.length, correct=history.filter(x=>x.correct===1||x.correct===true).length
 const nav=[['Overview',LayoutDashboard],['Practice',BookOpen],['Videos',Video],['History',HistoryIcon],['Learners',Users],['Progress',ChartNoAxesCombined]]
 if(!accessToken)return <AuthPage authMode={authMode} setAuthMode={setAuthMode} authForm={authForm} setAuthForm={setAuthForm} authBusy={authBusy} authError={authError} setAuthError={setAuthError} authenticate={authenticate} googleClientId={googleClientId} googleScriptError={googleScriptError} googleButtonRef={googleButtonRef}/>
 return <div className="app-shell">
  <a className="skip-link" href="#main-content">Skip to content</a><aside className={`sidebar ${showMobile?'sidebar-open':''}`}><div className="brand"><div className="brand-mark"><Brain size={23}/></div><div><b>DILI</b><small>LEARNING INTELLIGENCE</small></div><button className="mobile-close" aria-label="Close navigation" onClick={()=>setShowMobile(false)}><X size={19}/></button></div>
   <div className="workspace-label">WORKSPACE</div><nav aria-label="Main navigation">{nav.map(([n,I])=><button key={n} onClick={()=>{setTab(n);setShowMobile(false)}} className={`nav-link ${tab===n?'nav-active':''}`} aria-current={tab===n?'page':undefined}><I size={18}/>{n}{n==='Learners'&&<span className="nav-count">{students.length}</span>}</button>)}</nav>
   <div className="side-bottom"><div className="help-card"><div className="help-icon"><Lightbulb size={17}/></div><b>Small steps matter.</b><p>Learning grows at a pace that feels right.</p></div><div className="side-foot"><span className="status-dot"/> Learning space ready</div></div>
  </aside>
  <main className="main-area" id="main-content" tabIndex="-1"><header className="topbar"><button className="menu-btn" aria-label="Open navigation" onClick={()=>setShowMobile(true)}><Menu/></button><div className="crumb">Workspace <ChevronRight size={14}/> <b>{tab}</b></div><div className="top-actions"><span className="safe-pill"><span/> Supportive learning</span><div className="avatar" aria-label={active?`Selected learner: ${active.name}`:'No learner selected'}>{active?.name?.[0]?.toUpperCase()||'D'}</div><button className="sign-out-btn" onClick={signOut} aria-label={`Sign out ${account?.email||'of this account'}`}>Sign out</button></div></header>
  <div className="page" style={{zoom:fontScale/100}}>
   <WelcomeHeader tab={tab}/>
   {tab==='Learners'&&<p className="capacity-note">{students.length} learner profiles · No fixed app-level profile cap; actual storage depends on the hosting plan.</p>}
   {notice&&<div className="notice" role="status" aria-live="polite"><span><Check size={16}/></span>{notice}<button aria-label="Dismiss message" onClick={()=>setNotice('')}><X size={15}/></button></div>}
   {tab==='Practice'&&active&&<p className="form-note timing-note">DILI records the time from showing a question to submitting an answer, and uses optional feedback to guide suggestions.</p>}
   {tab==='Learners'&&active&&<Panel title={`Accessibility preferences for ${active.name}`} sub="Choose a reading style and text size for this learning space." icon={Type}><form onSubmit={saveProfilePreferences} className="form-stack preference-form"><Field label="Reading style"><select className="control" value={readingPreference} onChange={e=>setProfilePreferences(previous=>({...previous,reading_preference:e.target.value}))}><option value="comfortable">Comfortable explanation</option><option value="simpler">Simpler wording</option><option value="step_by_step">Numbered steps</option></select></Field><Field label={`Text and content size: ${fontScale}%`}><input className="control" type="range" min="80" max="150" step="5" value={fontScale} aria-valuetext={`${fontScale} percent`} onChange={e=>setProfilePreferences(previous=>({...previous,font_scale:Number(e.target.value)}))}/></Field><button className="primary-btn" disabled={savingPreferences}>{savingPreferences?'Saving…':'Save accessibility preferences'} <Check size={16}/></button></form></Panel>}
   {tab==='Overview'&&<><section className="hero"><div className="hero-copy"><div className="hero-tag"><Sparkles size={14}/> LEARN IN YOUR OWN WAY</div><h2>Curiosity looks<br/>different on everyone.</h2><p>DILI helps make learning feel more personal with flexible explanations, bite-sized practice, and progress insights.</p><button onClick={()=>setTab(active?'Practice':'Learners')} className="hero-btn">{active?'Continue learning':'Create a learner profile'} <ArrowRight size={16}/></button></div><div className="hero-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="art-card art-card-main"><div className="art-brain"><Brain size={43}/></div><b>Learn your way</b><span>One step at a time</span></div><div className="float-note note-one"><span>✦</span> You’ve got this!</div><div className="float-note note-two"><Target size={15}/> Small goals</div><div className="spark spark-a">✳</div><div className="spark spark-b">✦</div></div></section>
   <div className="section-heading"><div><h3>Your learning snapshot</h3><p>A quick look at your workspace.</p></div><button className="text-action" onClick={()=>setTab('Progress')}>View progress <ArrowRight size={15}/></button></div>
   <div className="stat-grid"><Stat icon={Users} label="Learner profiles" value={students.length} tint="lavender"/><Stat icon={BookOpen} label="Questions answered" value={done} tint="peach"/><Stat icon={Trophy} label="Correct answers" value={correct} tint="mint"/><Stat icon={Target} label="Current accuracy" value={accuracy==null?'—':`${accuracy}%`} tint="blue"/></div>
   <div className="content-grid"><Panel title="Pick up where you left off" sub={active?`Learning with ${active.name}`:'Your learning journey starts here.'} icon={BookOpen}>{active?<div className="continue-card"><div className="continue-icon"><BookOpen size={22}/></div><div><b>Practice across subjects</b><span>{questionBank.length} illustrated questions · Four subjects</span></div><button onClick={()=>setTab('Practice')}>Start <ArrowRight size={15}/></button></div>:<Empty text="Create a learner profile to begin a personalized practice session." action="Create profile" onClick={()=>setTab('Learners')}/>}</Panel>
   <Panel title="Learning approach" sub="A few ways DILI supports learners." icon={Sparkles}><div className="approach-list"><Approach icon={Image} title="Flexible formats" desc="Visual, audio, text and interactive options."/><Approach icon={Target} title="Personal pace" desc="Take time to understand each question."/><Approach icon={ChartNoAxesCombined} title="Helpful insights" desc="Recommendations based on practice history."/></div></Panel></div></>}
   {tab==='Learners'&&<div className="content-grid learner-layout">
    <Panel title="Create a learner profile" sub="Set up an individual learning space." icon={Plus}>
     <form onSubmit={register} className="form-stack">
      <Field label="Learner name"><input required maxLength="100" className="control" placeholder="Enter a name" value={form.name} onChange={event=>setForm({...form,name:event.target.value})}/></Field>
      <div className="two-fields">
       <Field label="Age"><input required type="number" min="5" max="25" className="control" value={form.age} onChange={event=>setForm({...form,age:event.target.value})}/></Field>
       <Field label="Learning support preference"><select className="control" value={form.support_needs} onChange={event=>setForm({...form,support_needs:event.target.value})}><option>Not specified</option><option>Visual supports</option><option>Attention supports</option><option>Reading supports</option><option>Multiple supports</option></select></Field>
      </div>
      <Field label="Preferred explanation format"><select className="control" value={form.preferred_format} onChange={event=>setForm({...form,preferred_format:event.target.value})}>{formats.map(formatOption=><option key={formatOption.id} value={formatOption.id}>{formatOption.label}</option>)}</select></Field>
      <button className="primary-btn" disabled={busy}>{busy?'Creating…':'Create learner profile'} <ArrowRight size={16}/></button>
      <p className="form-note"><CircleHelp size={14}/> You can update learning preferences at any time.</p>
     </form>
    </Panel>
    <Panel title={`Your learners (${students.length})`} sub="Search profiles and select a learner. No fixed app-level profile cap." icon={Users}>
     {students.length?<><label className="learner-search"><Search size={16}/><span className="sr-only">Search learner profiles</span><input type="search" className="control" value={learnerSearch} onChange={event=>setLearnerSearch(event.target.value)} placeholder="Search learner profiles"/></label><div className="learner-list">{students.filter(student=>student.name.toLowerCase().includes(learnerSearch.trim().toLowerCase())).map(student=><button key={student.id} className={`learner-row ${String(student.id)===selected?'learner-selected':''}`} onClick={()=>setSelected(String(student.id))}><div className="learner-avatar">{student.name[0]?.toUpperCase()}</div><div className="learner-info"><b>{student.name}</b><span>Age {student.age} · {student.support_needs}</span></div>{String(student.id)===selected?<span className="selected-label"><Check size={13}/> Selected</span>:<ChevronRight size={17}/>}</button>)}</div>{students.filter(student=>student.name.toLowerCase().includes(learnerSearch.trim().toLowerCase())).length===0&&<p className="media-note" role="status">No learner profiles match that search.</p>}</>:<Empty text="No learner profiles yet. Create the first profile to get started."/>}
    </Panel>
   </div>}
   {tab==='Practice'&&<PracticeTab active={active} formats={formats} currentFormat={currentFormat} setFormat={setFormat} subject={subject} setSubject={setSubject} practiceQuestions={practiceQuestions} questionIndex={questionIndex} current={current} difficulty={difficulty} hintStep={hintStep} setHintStep={setHintStep} showAnswer={showAnswer} choice={choice} setChoice={setChoice} busy={busy} submit={submit} next={next} feedback={feedback} recordId={recordId} submitFeedback={submitFeedback} savingFeedback={savingFeedback}/>}
   {tab==='Progress'&&<><div className="stat-grid"><Stat icon={BookOpen} label="Questions attempted" value={done} tint="lavender"/><Stat icon={Trophy} label="Correct answers" value={correct} tint="mint"/><Stat icon={Target} label="Accuracy" value={accuracy==null?'—':`${accuracy}%`} tint="blue"/><Stat icon={Clock3} label="Learning format" value={recommendation?.recommendation||active?.preferred_format||'—'} tint="peach"/></div><div className="content-grid"><Panel title="Learning recommendation" sub="Based on recorded practice activity." icon={Sparkles}>{active?<><div className="recommend-card"><div className="recommend-icon"><Lightbulb size={23}/></div><div><span>RECOMMENDED FORMAT</span><b>{recommendation?.recommendation||active.preferred_format}</b><p>{recommendation?.reason||'Complete a few practice questions to build a useful recommendation.'}</p></div></div><div className="recommend-foot">Recommendations are suggestions, not fixed labels. Learners can choose any format.</div></>:<Empty text="Select a learner to view learning insights." action="Choose learner" onClick={()=>setTab('Learners')}/>}</Panel><Panel title="Recent practice" sub="Your latest recorded answers." icon={ChartNoAxesCombined}>{history.length?<div className="history-list">{history.slice().reverse().slice(0,8).map((h,i)=><div className="history-row" key={h.id||i}><span className={`history-status ${h.correct?'is-correct':'is-wrong'}`}>{h.correct?<Check size={14}/>:<X size={14}/>}</span><div><b>{h.subject||'Mathematics'}</b><span>{h.explanation_format||'Practice'} format</span></div><strong>{h.correct?'Correct':'Try again'}</strong></div>)}</div>:<Empty text="No practice records yet. Complete a question to see your activity here." action="Start practice" onClick={()=>setTab('Practice')}/>}</Panel></div></>}
   {tab==='History'&&<HistoryTab history={history} historySubject={historySubject} setHistorySubject={setHistorySubject} setTab={setTab}/>}
   {tab==='Videos'&&<VideoLibrary/>}
   <footer className="footer"><span>© 2026 DILI · Dynamic Individual Learning Intelligence</span><span>Built for learning, not labeling.</span></footer>
  </div></main></div>
}
function Panel({title,sub,icon:Icon,children}){return <section className="panel"><div className="panel-head"><div className="panel-icon"><Icon size={16}/></div><div><h3>{title}</h3><p>{sub}</p></div></div>{children}</section>}
function Field({label,children}){return <label className="field-label">{label}{children}</label>}
function Stat({icon:Icon,label,value,tint}){return <div className="stat-card"><div className={`stat-icon ${tint}`}><Icon size={19}/></div><div><span>{label}</span><b>{value}</b></div></div>}
function Approach({icon:Icon,title,desc}){return <div className="approach-item"><div><Icon size={17}/></div><section><b>{title}</b><span>{desc}</span></section></div>}
function Empty({text,action,onClick}){return <div className="empty-state"><div className="empty-icon"><BookOpen size={22}/></div><p>{text}</p>{action&&<button onClick={onClick}>{action} <ArrowRight size={14}/></button>}</div>}

function AuthPage({authMode,setAuthMode,authForm,setAuthForm,authBusy,authError,setAuthError,authenticate,googleClientId,googleScriptError,googleButtonRef}){
 return <div className="auth-page"><section className="auth-card" aria-labelledby="auth-title">
  <div className="auth-brand"><div className="brand-mark"><Brain size={23}/></div><div><b>DILI</b><small>LEARNING INTELLIGENCE</small></div></div>
  <h1 id="auth-title">{authMode==='register'?'Create your account':'Welcome back'}</h1>
  <p className="auth-subtitle">Your learner profiles and practice records are private to your account.</p>
  <form className="form-stack" onSubmit={authenticate}>
   <Field label="Email"><input className="control" type="email" autoComplete="email" required maxLength="320" value={authForm.email} onChange={event=>setAuthForm({...authForm,email:event.target.value})}/></Field>
   <Field label="Password"><input className="control" type="password" autoComplete={authMode==='register'?'new-password':'current-password'} required minLength={authMode==='register'?12:1} maxLength="128" value={authForm.password} onChange={event=>setAuthForm({...authForm,password:event.target.value})}/></Field>
   {authMode==='register'&&<p className="form-note">Use at least 12 characters. Passwords are securely hashed.</p>}
   {authError&&<p className="auth-error" role="alert">{authError}</p>}
   <button className="primary-btn" disabled={authBusy}>{authBusy?'Please wait…':authMode==='register'?'Create account':'Sign in'} <ArrowRight size={16}/></button>
  </form>
  {authMode==='login'&&<><div className="auth-divider"><span>or</span></div>{googleClientId?<><div className="google-button-slot" ref={googleButtonRef}/>{googleScriptError&&<p className="auth-error" role="alert">{googleScriptError}</p>}</>:<><button type="button" className="google-fallback" disabled><span aria-hidden="true">G</span> Sign in with Google</button><p className="google-setup-note">Google sign-in is not enabled for this deployment yet. Set `VITE_GOOGLE_CLIENT_ID` in Vercel and `GOOGLE_CLIENT_ID` in Render to the same OAuth Web client ID. Email and password sign-in remain available.</p></>}</>}
  <p className="auth-switch">{authMode==='register'?'Already have an account?':'New to DILI?'} <button type="button" onClick={()=>{setAuthMode(authMode==='register'?'login':'register');setAuthError('')}}>{authMode==='register'?'Sign in':'Create account'}</button></p>
 </section></div>
}

function WelcomeHeader({tab}){
 const headings={
  Overview:['A better way to learn, one step at a time.','A calm, flexible space that adapts activities to each learner’s preferences.'],
  Practice:['Practice makes progress.','Choose a subject and a format that feels comfortable.'],
  Videos:['Watch and learn.','Explore video lessons from an established educational resource.'],
  History:['Your learning history.','Review practice across subjects, formats, and time.'],
  Learners:['Every learner is different.','Create and switch between individual learning profiles.'],
  Progress:['See how learning is growing.','Review learning patterns and flexible next-step suggestions.']
 }
 const [title,description]=headings[tab]||headings.Overview
 return <div className="welcome-row"><div><div className="eyebrow"><Sparkles size={14}/> PERSONALIZED LEARNING SPACE</div><h1>{title}</h1><p>{description}</p></div><div className="date-chip"><span className="date-dot"/> YOUR LEARNING SPACE</div></div>
}

function PracticeTab({active,formats,currentFormat,setFormat,subject,setSubject,practiceQuestions,questionIndex,current,difficulty,hintStep,setHintStep,showAnswer,choice,setChoice,busy,submit,next,feedback,recordId,submitFeedback,savingFeedback}){
 const hints=current.steps.slice(0,-1)
 const speechText=`${current.q} Answer choices: ${current.options.map((option,index)=>`${String.fromCharCode(65+index)}: ${option}`).join('. ')}.`
 return <div className={`practice-layout ${showAnswer?(choice===current.answer?'practice-success':'practice-review'):''}`}>
  <Panel title="Choose a question style" sub="Switch formats at any time." icon={Sparkles}>
   <div className="format-grid">{formats.map(formatOption=><button key={formatOption.id} type="button" onClick={()=>setFormat(formatOption.id)} aria-pressed={currentFormat===formatOption.id} className={`format-card ${currentFormat===formatOption.id?'format-selected':''}`}><div className="format-icon"><formatOption.icon size={20}/></div><b>{formatOption.label}</b><span>{formatOption.desc}</span>{currentFormat===formatOption.id&&<span className="format-check"><Check size={12}/></span>}</button>)}</div>
  </Panel>
  <Panel title={`${subject} practice`} sub={`Question ${questionIndex+1} of ${practiceQuestions.length} · ${current.topic}`} icon={BookOpen}>
   <Field label="Subject"><select className="control subject-select" value={subject} onChange={event=>setSubject(event.target.value)}>{subjects.map(item=><option key={item} value={item}>{item}</option>)}</select></Field>
   <div className="question-progress"><span>YOUR PRACTICE</span><span>{String(questionIndex+1).padStart(2,'0')} / {String(practiceQuestions.length).padStart(2,'0')}</span></div>
   <div className="progress-track"><div style={{width:`${((questionIndex+1)/practiceQuestions.length)*100}%`}}/></div>
   <div className="question-box">
    <div className="question-meta"><span>{current.subject}</span><span>{current.topic}</span><span>{current.level}</span><span>{difficulty.replace('_',' ')}</span></div>
    <h2>{current.q}</h2>
    <p>Take your time. You can listen, look at the picture, or reveal a hint.</p>
   </div>
   {(currentFormat==='visual'||currentFormat==='interactive')&&<QuestionVisual visual={current.visual}/>}
   {currentFormat==='audio'&&<SpeechControls text={speechText} label="Listen to the question and choices"/>}
   {currentFormat==='interactive'&&!showAnswer&&<div className="guided-steps" aria-label="Guided hints">
    <p>Would a small step help?</p>
    {hints.slice(0,hintStep).map((hint,index)=><div className="guided-hint" role="status" aria-live="polite" key={index}><b>Step {index+1}</b><span>{hint}</span></div>)}
    {hintStep<hints.length?<button className="secondary-btn" type="button" onClick={()=>setHintStep(step=>Math.min(step+1,hints.length))}><Play size={15}/> Show a hint</button>:<p className="media-note">You have seen all the hints. Choose an answer when you are ready.</p>}
   </div>}
   {currentFormat==='text'&&<p className="text-support-note">{current.hint}</p>}
   <div className="answer-grid">{current.options.map((option,index)=><button type="button" disabled={showAnswer} aria-pressed={choice===option} onClick={()=>setChoice(option)} className={`answer-option ${choice===option?'answer-selected':''} ${showAnswer&&option===current.answer?'answer-correct':''}`} key={option}>{(currentFormat==='visual'||currentFormat==='interactive')&&<AnswerVisual option={option} question={current} index={index}/>}<span className="answer-letter">{String.fromCharCode(65+index)}</span><span className="answer-label">{option}</span>{showAnswer&&option===current.answer&&<Check size={17}/>}</button>)}</div>
   {showAnswer&&<div className={`explanation ${choice===current.answer?'explain-good':'explain-soft'}`} role="status" aria-live="polite"><b>{choice===current.answer?'Excellent work!':'That’s okay — let’s learn from it.'}</b><p>{current.explain}</p><SpeechControls text={current.explain} label="Read explanation aloud"/></div>}
   <div className="question-actions">{showAnswer?<button type="button" className="primary-btn" onClick={next}>Next question <ArrowRight size={16}/></button>:<button type="button" className="primary-btn" disabled={!active||!choice||busy} onClick={submit}>{busy?'Saving…':'Check answer'} <ArrowRight size={16}/></button>}{!active&&<span className="inline-hint">Select a learner in Learners to save progress.</span>}</div>
   {recordId&&<div className="feedback-prompt" role="group" aria-label="Feedback on the explanation"><p>Was the explanation helpful? Feedback is optional.</p>{feedback?<p aria-live="polite">Feedback saved: {feedback.replace('_',' ')}.</p>:<div className="feedback-actions"><button type="button" className="feedback-btn" disabled={savingFeedback} onClick={()=>submitFeedback('helpful')}>Helpful</button><button type="button" className="feedback-btn" disabled={savingFeedback} onClick={()=>submitFeedback('not_helpful')}>Not helpful</button><button type="button" className="feedback-btn" disabled={savingFeedback} onClick={()=>submitFeedback('neutral')}>Not sure</button></div>}</div>}
  </Panel>
  <VoiceLearningHelper question={current} answerVisible={showAnswer}/>
 </div>
}

function HistoryTab({history,historySubject,setHistorySubject,setTab}){
 const filteredHistory=historySubject==='all'?history:history.filter(record=>record.subject===historySubject)
 return <Panel title="All practice history" sub="Your saved answers for the selected learner." icon={HistoryIcon}>
  <div className="history-toolbar"><Field label="Filter by subject"><select className="control" value={historySubject} onChange={event=>setHistorySubject(event.target.value)}><option value="all">All subjects</option>{subjects.map(subjectName=><option key={subjectName} value={subjectName}>{subjectName}</option>)}</select></Field><span>{filteredHistory.length} {filteredHistory.length===1?'record':'records'}</span></div>
  {filteredHistory.length?<div className="history-list full-history">{filteredHistory.slice().reverse().map((record,index)=><div className="history-row" key={record.id||index}><span className={`history-status ${record.correct?'is-correct':'is-wrong'}`}>{record.correct?<Check size={14}/>:<X size={14}/>}</span><div className="history-details"><b>{record.subject||'Practice'} · {record.topic||'Question'}</b><span>{record.explanation_format||'Practice'} format · {record.response_time==null?'Time not recorded':`${Math.round(record.response_time)} sec`} · {record.created_at?new Date(record.created_at).toLocaleDateString():'Date unavailable'}</span>{record.feedback&&<span>Learner feedback: {record.feedback.replace('_',' ')}</span>}</div><strong>{record.correct?'Correct':'Review'}</strong></div>)}</div>:<Empty text="No matching practice records yet. Answer a question to build a history." action="Start practice" onClick={()=>setTab('Practice')}/>}
 </Panel>
}

function VideoLibrary(){
 return <Panel title="Video lessons by subject" sub="Open a subject collection and choose a lesson that fits." icon={Video}>
  <div className="video-grid">{learningVideos.map(resource=><article className="video-card" key={resource.subject}><div className="video-card-icon"><Play size={19}/></div><div><span className="video-subject">{resource.subject}</span><h3>{resource.title}</h3><p>{resource.description}</p><a href={resource.url} target="_blank" rel="noopener noreferrer">Open lessons <ArrowRight size={14}/></a></div></article>)}</div>
  <p className="media-note">These links open an external educational website. DILI does not embed or track the videos; review the destination and choose an age-appropriate lesson together.</p>
 </Panel>
}
