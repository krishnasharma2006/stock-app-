import React, { useEffect, useState } from 'react'
import Container from '@mui/material/Container'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { collection, onSnapshot, addDoc, query, orderBy, serverTimestamp } from 'firebase/firestore'
import { initFirebase, getFirestore } from '../../firebaseConfig'

export default function Locations() {
  const [locations, setLocations] = useState([])
  const [name, setName] = useState('')

  useEffect(() => {
    initFirebase()
    const db = getFirestore()
    const q = query(collection(db, 'locations'), orderBy('createdAt', 'desc'))
    const unsub = onSnapshot(q, (snap) => {
      const items = []
      snap.forEach((doc) => items.push({ id: doc.id, ...doc.data() }))
      setLocations(items)
    })
    return () => unsub()
  }, [])

  async function handleAdd(e) {
    e.preventDefault()
    if (!name) return
    try {
      const db = getFirestore()
      await addDoc(collection(db, 'locations'), { name, createdAt: serverTimestamp() })
      setName('')
    } catch (err) {
      console.error(err)
      alert('Failed to add location')
    }
  }

  return (
    <Container>
      <Box sx={{ my: 4 }}>
        <Typography variant="h5">Locations</Typography>
        <Box component="form" onSubmit={handleAdd} sx={{ mt: 2, mb: 2 }}>
          <TextField value={name} onChange={(e) => setName(e.target.value)} placeholder="New location name" />
          <Button type="submit" variant="contained" sx={{ ml: 2 }}>Add</Button>
        </Box>
        {locations.length === 0 ? (
          <Typography>No locations yet.</Typography>
        ) : (
          <ul>
            {locations.map((l) => (
              <li key={l.id}>{l.name}</li>
            ))}
          </ul>
        )}
      </Box>
    </Container>
  )
}
