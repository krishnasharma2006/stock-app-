import React, { useState } from 'react'
import Container from '@mui/material/Container'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import FormControl from '@mui/material/FormControl'
import InputLabel from '@mui/material/InputLabel'
import Select from '@mui/material/Select'
import MenuItem from '@mui/material/MenuItem'
import Alert from '@mui/material/Alert'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useTheme } from '@mui/material/styles'
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth'
import { doc, setDoc, getDoc, serverTimestamp, collection, query, where, getDocs, updateDoc } from 'firebase/firestore'
import { initFirebase, getAuth, getFirestore } from '../../firebaseConfig'
import { useNavigate } from 'react-router-dom'

export default function Register() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [role, setRole] = useState('')
  const [organizationName, setOrganizationName] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))

  initFirebase()

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      if (!role) {
        throw new Error('Please select a role')
      }

      if (role === 'owner' && !organizationName) {
        throw new Error('Organization name is required for owners')
      }

      if (role === 'staff' && !inviteCode) {
        throw new Error('Invite code is required for staff members')
      }

      const auth = getAuth()
      const db = getFirestore()
      
      let user = null
      let isReturningUser = false
      
      // Try to create a new user account
      try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password)
        user = userCredential.user
      } catch (createError) {
        // If email already exists, try to sign in (for previously removed staff)
        if (createError.code === 'auth/email-already-in-use') {
          try {
            const signInCredential = await signInWithEmailAndPassword(auth, email, password)
            user = signInCredential.user
            
            // Check if user profile exists
            const existingProfile = await getDoc(doc(db, 'users', user.uid))
            if (existingProfile.exists()) {
              // Profile exists - this is a real duplicate account
              throw new Error('An account with this email already exists. Please login instead.')
            }
            
            // Profile doesn't exist - this is a previously removed staff member re-registering
            isReturningUser = true
          } catch (signInError) {
            if (signInError.code === 'auth/wrong-password' || signInError.code === 'auth/invalid-credential') {
              throw new Error('This email is already registered. Please login with your existing password or use a different email.')
            }
            throw signInError
          }
        } else {
          throw createError
        }
      }

      // Create user profile document
      const userProfile = {
        uid: user.uid,
        email: user.email,
        firstName,
        lastName,
        role,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        active: true
      }

      if (role === 'owner') {
        // For owners, create organization and add them as owner
        userProfile.organizationName = organizationName
        userProfile.isOrganizationCreator = true
      }

      if (role === 'staff') {
        // For staff, validate invite code and associate with organization
        const inviteQuery = query(
          collection(db, 'invites'),
          where('inviteCode', '==', inviteCode),
          where('status', '==', 'pending')
        )
        
        const inviteSnapshot = await getDocs(inviteQuery)
        if (inviteSnapshot.empty) {
          throw new Error('Invalid or expired invite code')
        }
        
        const inviteDoc = inviteSnapshot.docs[0]
        const inviteData = inviteDoc.data()
        
        // Update user profile with organization info and assigned stores (handle undefined values)
        if (inviteData.organizationName) {
          userProfile.organizationName = inviteData.organizationName
        }
        userProfile.organizationId = inviteData.organizationId || inviteData.createdBy
        userProfile.invitedBy = inviteData.createdBy
        userProfile.assignedStores = inviteData.assignedStores || []
        userProfile.assignedStoreNames = inviteData.assignedStoreNames || []
        
        // Mark invite as used
        await updateDoc(doc(db, 'invites', inviteDoc.id), {
          status: 'accepted',
          usedAt: serverTimestamp(),
          usedBy: user.uid
        })
      }

      await setDoc(doc(db, 'users', user.uid), userProfile)

      // Wait a moment then redirect to dashboard - user is already logged in
      await new Promise(resolve => setTimeout(resolve, 100))
      window.location.replace('/')
      
    } catch (err) {
      setError(err.message)
      setLoading(false)
    }
  }

  return (
    <Container maxWidth="sm">
      <Box sx={{ 
        mt: { xs: 2, sm: 4 }, 
        mb: { xs: 2, sm: 4 },
        px: { xs: 1, sm: 0 }
      }}>
        <Card sx={{ 
          borderRadius: { xs: 2, sm: 3 },
          boxShadow: '0 4px 20px rgba(0,0,0,0.08)'
        }}>
          <CardContent sx={{ p: { xs: 2, sm: 4 } }}>
            <Typography 
              variant={isMobile ? "h5" : "h4"} 
              component="h1" 
              gutterBottom 
              fontWeight="bold"
              textAlign="center"
            >
              Create Account
            </Typography>
            <Typography 
              variant="body2" 
              color="text.secondary" 
              sx={{ mb: 3 }}
              textAlign="center"
            >
              Join as an owner to manage your business or as staff to help run operations
            </Typography>

            <Box component="form" onSubmit={handleSubmit}>
              <Box sx={{ 
                display: 'flex', 
                gap: { xs: 1, sm: 2 }, 
                flexDirection: { xs: 'column', sm: 'row' },
                mb: 2
              }}>
                <TextField 
                  fullWidth 
                  label="First Name" 
                  value={firstName} 
                  onChange={(e) => setFirstName(e.target.value)}
                  required
                  size={isMobile ? "small" : "medium"}
                />
                
                <TextField 
                  fullWidth 
                  label="Last Name" 
                  value={lastName} 
                  onChange={(e) => setLastName(e.target.value)}
                  required
                  size={isMobile ? "small" : "medium"}
                />
              </Box>

              <TextField 
                fullWidth 
                label="Email" 
                type="email"
                value={email} 
                onChange={(e) => setEmail(e.target.value)}
                required
                size={isMobile ? "small" : "medium"}
                sx={{ mb: 2 }}
              />

              <TextField 
                fullWidth 
                label="Password" 
                type="password" 
                value={password} 
                onChange={(e) => setPassword(e.target.value)}
                required
                size={isMobile ? "small" : "medium"}
                sx={{ mb: 2 }}
              />

              <FormControl fullWidth sx={{ mb: 2 }} size={isMobile ? "small" : "medium"}>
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
                  size={isMobile ? "small" : "medium"}
                  sx={{ mb: 2 }}
                  helperText="This will be the name of your business/organization"
                />
              )}

              {role === 'staff' && (
                <TextField 
                  fullWidth 
                  label="Invite Code" 
                  value={inviteCode} 
                  onChange={(e) => setInviteCode(e.target.value)}
                  required
                  size={isMobile ? "small" : "medium"}
                  sx={{ mb: 2 }}
                  helperText="Enter the invite code provided by your business owner"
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
                size={isMobile ? "medium" : "large"}
                disabled={loading}
                sx={{ 
                  mt: 1,
                  py: { xs: 1, sm: 1.5 },
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  fontWeight: 'bold'
                }}
              >
                {loading ? 'Creating Account...' : 'Create Account'}
              </Button>
            </Box>
          </CardContent>
        </Card>
      </Box>
    </Container>
  )
}
