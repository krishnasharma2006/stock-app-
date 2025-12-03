import React, { useState } from 'react'
import Container from '@mui/material/Container'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useTheme } from '@mui/material/styles'
import { signInWithEmailAndPassword } from 'firebase/auth'
import { initFirebase, getAuth } from '../../firebaseConfig'
import { useNavigate } from 'react-router-dom'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))

  initFirebase()

  async function handleSubmit(e) {
    e.preventDefault()
    
    if (loading) return // Prevent double submission
    
    setError(null)
    setLoading(true)
    
    try {
      const auth = getAuth()
      const userCredential = await signInWithEmailAndPassword(auth, email, password)
      
      // Ensure we have a user before redirecting
      if (userCredential.user) {
        // Small delay to ensure auth state is updated
        setTimeout(() => {
          navigate('/', { replace: true })
        }, 150)
      }
    } catch (err) {
      console.error('Login error:', err)
      setError(err.message)
      setLoading(false) // Reset loading on error
    }
  }

  return (
    <Container maxWidth="sm">
      <Box sx={{ 
        mt: { xs: 2, sm: 4 }, 
        px: { xs: 1, sm: 0 },
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center'
      }}>
        <Card sx={{ 
          width: '100%', 
          borderRadius: { xs: 2, sm: 3 },
          boxShadow: '0 4px 20px rgba(0,0,0,0.08)'
        }}>
          <CardContent sx={{ p: { xs: 2, sm: 4 } }}>
            <Typography 
              variant={isMobile ? "h5" : "h4"} 
              fontWeight="bold" 
              textAlign="center"
              gutterBottom
            >
              Welcome Back
            </Typography>
            <Typography 
              variant="body2" 
              color="text.secondary" 
              textAlign="center" 
              sx={{ mb: 3 }}
            >
              Sign in to access your stock management dashboard
            </Typography>
            <Box component="form" onSubmit={handleSubmit}>
              <TextField 
                fullWidth 
                label="Email" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                size={isMobile ? "small" : "medium"}
                sx={{ mb: 2 }}
              />
              <TextField 
                fullWidth 
                label="Password" 
                type="password" 
                value={password} 
                onChange={(e) => setPassword(e.target.value)} 
                size={isMobile ? "small" : "medium"}
                sx={{ mb: 2 }}
              />
              {error && (
                <Typography color="error" variant="body2" sx={{ mb: 2 }}>
                  {error}
                </Typography>
              )}
              <Button 
                type="submit" 
                variant="contained" 
                fullWidth
                size={isMobile ? "medium" : "large"}
                disabled={loading}
                sx={{ 
                  mt: 1,
                  py: { xs: 1, sm: 1.5 },
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  fontWeight: 'bold'
                }}
              >
                {loading ? 'Signing In...' : 'Sign In'}
              </Button>
            </Box>
          </CardContent>
        </Card>
      </Box>
    </Container>
  )
}
