import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import axios from 'axios'

export default function Leaderboard(){
  const { id } = useParams()
  const [rows, setRows] = useState([])

  useEffect(()=>{
    const url = `http://localhost:8080/exam/${id}/leaderboard?limit=20`
    axios.get(url).then(r=> setRows(r.data)).catch(e=> console.error(e))
  },[id])

  return (
    <div style={{padding:20}}>
      <h2>Leaderboard - Exam {id}</h2>
      <table border={1} cellPadding={8} style={{borderCollapse:'collapse'}}>
        <thead>
          <tr>
            <th>Rank</th>
            <th>Student ID</th>
            <th>Score (%)</th>
            <th>Correct / Total</th>
            <th>Time (s)</th>
            <th>Submitted At</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id}>
              <td>{i+1}</td>
              <td>{r.studentId}</td>
              <td>{r.score}</td>
              <td>{r.correctCount}/{r.totalQuestions}</td>
              <td>{r.timeTakenSeconds}</td>
              <td>{new Date(r.submittedAt).toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
