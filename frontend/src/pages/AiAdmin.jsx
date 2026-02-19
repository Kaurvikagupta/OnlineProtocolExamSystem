import React, { useState } from 'react'
import axios from 'axios'

export default function AiAdmin(){
  const [examId, setExamId] = useState('')
  const [texts, setTexts] = useState('')
  const [msg, setMsg] = useState(null)

  async function ingestExam(){
    setMsg('Loading...')
    try{
      const resp = await axios.post(`http://localhost:8080/ai/ingest/exam/${examId}`)
      setMsg(`Ingested ${resp.data.length} records`)
    }catch(e){ setMsg('Error: '+(e.response?.data || e.message)) }
  }

  async function ingestTexts(){
    setMsg('Loading...')
    try{
      const list = texts.split('\n\n').map(s=>s.trim()).filter(Boolean)
      const resp = await axios.post('http://localhost:8080/ai/ingest/texts', list)
      setMsg(`Ingested ${resp.data.length} texts`)
    }catch(e){ setMsg('Error: '+(e.response?.data || e.message)) }
  }

  return (
    <div style={{padding:20}}>
      <h2>AI Admin</h2>
      <div>
        <label>Exam ID: <input value={examId} onChange={e=>setExamId(e.target.value)} /></label>
        <button onClick={ingestExam} style={{marginLeft:8}}>Ingest Exam Questions</button>
      </div>
      <div style={{marginTop:12}}>
        <label>Paste texts (separate with blank line):</label>
        <div>
          <textarea rows={8} cols={80} value={texts} onChange={e=>setTexts(e.target.value)} />
        </div>
        <div style={{marginTop:8}}>
          <button onClick={ingestTexts}>Ingest Texts</button>
        </div>
      </div>
      {msg && <div style={{marginTop:12}}>{msg}</div>}
    </div>
  )
}
