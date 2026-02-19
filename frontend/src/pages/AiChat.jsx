import React, { useState } from 'react'
import axios from 'axios'

export default function AiChat(){
  const [query, setQuery] = useState('')
  const [topK, setTopK] = useState(3)
  const [answer, setAnswer] = useState(null)
  const [loading, setLoading] = useState(false)

  async function submit(){
    setLoading(true)
    try{
      const resp = await axios.post('http://localhost:8080/ai/query', { query, topK })
      setAnswer(resp.data)
    }catch(e){
      setAnswer({ answer: 'Error: '+(e.response?.data || e.message), sources: [] })
    }finally{ setLoading(false) }
  }

  return (
    <div style={{padding:20}}>
      <h2>AI Chat</h2>
      <div>
        <textarea value={query} onChange={e=>setQuery(e.target.value)} rows={6} cols={80} placeholder="Ask a question about exams/questions..."></textarea>
      </div>
      <div style={{marginTop:8}}>
        <label>Top K: <input type="number" value={topK} onChange={e=>setTopK(Number(e.target.value))} style={{width:60}}/></label>
        <button onClick={submit} disabled={loading || !query} style={{marginLeft:8}}>{loading? 'Thinking...':'Ask'}</button>
      </div>
      {answer && (
        <div style={{marginTop:16,whiteSpace:'pre-wrap'}}>
          <h3>Answer</h3>
          <div>{answer.answer}</div>
          <h4>Sources</h4>
          <ul>{(answer.sources||[]).map(s=> <li key={s}>{s}</li>)}</ul>
        </div>
      )}
    </div>
  )
}
