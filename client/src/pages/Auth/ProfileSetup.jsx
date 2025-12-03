import React, { useState, useEffect } from 'react'
import Container from '@mui/material/Container'
import Typography from '@mui/material/Typography'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Box from '@mui/material/Box'
import FormControl from '@mui/material/FormControl'
import InputLabel from '@mui/material/InputLabel'
import Select from '@mui/material/Select'
import MenuItem from '@mui/material/MenuItem'
import Alert from '@mui/material/Alert'
import { doc, setDoc, serverTimestamp } from 'firebase/firestore'
import { initFirebase, getFirestore } from '../../firebaseConfig'
import { useAuth } from '../../auth/AuthProvider'

export default function ProfileSetup() {
  const { user } = useAuth()
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [role, setRole] = useState('')
  const [organizationName, setOrganizationName] = useState('')
  const [error, setError] = useState(null)

  useEffect(() => {
    initFirebase()
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    
    setError(null)

    try {
      if (!role) {
        setError('Please select a role')
        return
      }

      if (role === 'owner' && !organizationName) {
        setError('Organization name is required for owners')
        return
      }

      if (!user) {
        setError('User not authenticated')
        return
      }

      const db = getFirestore()
      
      const userProfile = {
        uid: user.uid,
        email: user.email,
        firstName,
        lastName,
        role,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        active: true,
        migrated: true
      }

      if (role === 'owner') {
        userProfile.organizationName = organizationName
        userProfile.isOrganizationCreator = true
      }
      
      await setDoc(doc(db, 'users', user.uid), userProfile)
      
      // Wait a moment then redirect
      await new Promise(resolve => setTimeout(resolve, 100))
      window.location.replace('/')
      
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <Container maxWidth="sm">
      <Box sx={{ mt: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom fontWeight="bold">
          Complete Your Profile
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
          Please complete your profile to access all features
        </Typography>

        <Box component="form" onSubmit={handleSubmit} sx={{ mt: 2 }}>
          <TextField 
            fullWidth 
            label="First Name" 
            value={firstName} 
            onChange={(e) => setFirstName(e.target.value)}
            required
            sx={{ mb: 2 }}
          />
          
          <TextField 
            fullWidth 
            label="Last Name" 
            value={lastName} 
            onChange={(e) => setLastName(e.target.value)}
            required
            sx={{ mb: 2 }}
          />

          <FormControl fullWidth sx={{ mb: 2 }}>
            <InputLabel>Role</InputLabel>
            <Select
              value={role}
              label="Role"
              onChange={(e) => setRole(e.target.value)}
              required
            >
              <MenuItem value="owner">Business Owner</MenuItem>
              <MenuItem value="staff">Staff Member</MenuItem>
            </Select>
          </FormControl>

          {role === 'owner' && (
            <TextField 
              fullWidth 
              label="Organization/Business Name" 
              value={organizationName} 
              onChange={(e) => setOrganizationName(e.target.value)}
              required
              sx={{ mb: 2 }}
              helperText="This will be the name of your business/organization"
            />
          )}

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <Button 
            type="submit" 
            variant="contained" 
            fullWidth
            size="large"
            sx={{ mt: 2 }}
          >
            Complete Setup
          </Button>
        </Box>
      </Box>
    </Container>
  )
}