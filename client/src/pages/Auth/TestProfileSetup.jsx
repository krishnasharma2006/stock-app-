import React from 'react'
import Container from '@mui/material/Container'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import { useAuth } from '../../auth/AuthProvider'

export default function TestProfileSetup() {
  const { user, userProfile, loading } = useAuth()

  return (
    <Container maxWidth="sm">
      <Box sx={{ mt: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Profile Setup Debug
        </Typography>
        
        <Typography variant="body1" sx={{ mb: 2 }}>
          Loading: {loading ? 'Yes' : 'No'}
        </Typography>
        
        <Typography variant="body1" sx={{ mb: 2 }}>
          User: {user ? `${user.email} (${user.uid})` : 'No user'}
        </Typography>
        
        <Typography variant="body1" sx={{ mb: 2 }}>
          Profile: {userProfile ? `${userProfile.firstName} ${userProfile.lastName} (${userProfile.role})` : 'No profile'}
        </Typography>
        
        <Typography variant="body1" sx={{ mb: 2 }}>
          Timestamp: {new Date().toLocaleTimeString()}
        </Typography>
      </Box>
    </Container>
  )
}