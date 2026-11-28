import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'

function App() {
  const [status, setStatus] = useState('Connecting to Supabase...')

  useEffect(() => {
    async function testConnection() {
      const { data, error } = await supabase.from('reports').select('*').limit(1)
      if (error) {
        setStatus('Error: ' + error.message)
      } else {
        setStatus('Success! Connected to Supabase.')
      }
    }
    testConnection()
  }, [])

  return (
    <div style={{ padding: '50px', fontFamily: 'sans-serif' }}>
      <h1>Shukta React Setup</h1>
      <p>{status}</p>
    </div>
  )
}

export default App
