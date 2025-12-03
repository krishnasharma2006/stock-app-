import React, { useEffect, useState } from 'react'
import Container from '@mui/material/Container'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import List from '@mui/material/List'
import ListItem from '@mui/material/ListItem'
import ListItemText from '@mui/material/ListItemText'
import Divider from '@mui/material/Divider'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import PersonIcon from '@mui/icons-material/Person'
import StoreIcon from '@mui/icons-material/Store'
import AddIcon from '@mui/icons-material/Add'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useTheme } from '@mui/material/styles'
import { useAuth } from '../../auth/AuthProvider'
import { getAuth, updateProfile } from 'firebase/auth'
import { initFirebase, getFirestore } from '../../firebaseConfig'
import { collection, query, where, onSnapshot, addDoc, serverTimestamp, documentId } from 'firebase/firestore'
import { useNavigate } from 'react-router-dom'

export default function Profile() {
  const { user, userProfile, isOwner, isStaff } = useAuth()
  const [displayName, setDisplayName] = useState('')
  const [saving, setSaving] = useState(false)
  const [stores, setStores] = useState([])
  const [newStoreName, setNewStoreName] = useState('')
  const navigate = useNavigate()
  
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))

  useEffect(() => {
    if (user) setDisplayName(user.displayName || '')

    // subscribe to stores based on role
    if (user) {
      initFirebase()
      const db = getFirestore()
      
      let unsub = () => {}
      
      if (isOwner) {
        // Owner sees all their stores
        const q = query(collection(db, 'stores'), where('ownerId', '==', user.uid))
        unsub = onSnapshot(q, (snap) => {
          const items = []
          snap.forEach((d) => items.push({ id: d.id, ...d.data() }))
          setStores(items)
        })
      } else if (isStaff && userProfile?.assignedStores?.length > 0) {
        // Staff sees only assigned stores
        const assignedStores = userProfile.assignedStores.slice(0, 10)
        const q = query(collection(db, 'stores'), where(documentId(), 'in', assignedStores))
        unsub = onSnapshot(q, (snap) => {
          const items = []
          snap.forEach((d) => items.push({ id: d.id, ...d.data() }))
          setStores(items)
        })
      }
      
      return () => unsub()
    }
  }, [user, isOwner, isStaff, userProfile?.assignedStores])

  if (!user) {
    return (
      <Container>
        <Box sx={{ my: 4 }}>
          <Typography variant="h6">Not signed in</Typography>
          <Typography>Please sign in to view your profile.</Typography>
        </Box>
      </Container>
    )
  }

  async function handleSave(e) {
    e.preventDefault()
    setSaving(true)
    try {
      const auth = getAuth()
      if (auth.currentUser) {
        await updateProfile(auth.currentUser, { displayName: displayName || null })
      }
      setSaving(false)
      // auth state change will update context
    } catch (err) {
      console.error('profile update', err)
      setSaving(false)
      alert('Failed to update profile')
    }
  }

  async function handleAddStore(e) {
    e.preventDefault()
    if (!newStoreName) return
    try {
      initFirebase()
      const db = getFirestore()
      const docRef = await addDoc(collection(db, 'stores'), {
        name: newStoreName,
        ownerId: user.uid,
        createdAt: serverTimestamp()
      })
      setNewStoreName('')
      // open the newly created store dashboard
      navigate(`/store/${docRef.id}`)
    } catch (err) {
      console.error('add store', err)
      alert('Failed to create store')
    }
  }

  return (
    <Container maxWidth="lg">
      <Box sx={{ my: { xs: 2, sm: 5 } }}>
        <Box
          sx={{
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            borderRadius: { xs: 2, sm: 3 },
            p: { xs: 2, sm: 4 },
            mb: { xs: 2, sm: 4 },
            color: 'white',
            boxShadow: '0 10px 40px rgba(102, 126, 234, 0.3)'
          }}
        >
          <Typography 
            variant={isMobile ? "h5" : "h3"} 
            component="h1" 
            fontWeight="bold" 
            gutterBottom
          >
            My Profile
          </Typography>
          <Typography variant={isMobile ? "body2" : "subtitle1"} sx={{ opacity: 0.9 }}>
            Manage your account and stores
          </Typography>
        </Box>

        <Card
          sx={{
            mb: { xs: 2, sm: 4 },
            borderRadius: { xs: 2, sm: 3 },
            boxShadow: '0 4px 20px rgba(0,0,0,0.08)'
          }}
        >
          <CardContent sx={{ p: { xs: 2, sm: 4 } }}>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: { xs: 2, sm: 3 }, gap: 1 }}>
              <PersonIcon color="primary" fontSize={isMobile ? "small" : "medium"} />
              <Typography variant={isMobile ? "h6" : "h5"} fontWeight="600">Account Information</Typography>
            </Box>
            <Box component="form" onSubmit={handleSave}>
              <TextField
                label="Display Name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                fullWidth
                size={isMobile ? "small" : "medium"}
                sx={{ mb: 2 }}
              />
              <TextField
                label="Email"
                value={user.email}
                fullWidth
                disabled
                size={isMobile ? "small" : "medium"}
                sx={{ mb: { xs: 2, sm: 3 } }}
              />
              <Button
                type="submit"
                variant="contained"
                disabled={saving}
                fullWidth={isMobile}
                size={isMobile ? "medium" : "large"}
                sx={{
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  px: { xs: 2, sm: 4 },
                  py: { xs: 1, sm: 1.5 },
                  fontWeight: 'bold'
                }}
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </Box>
          </CardContent>
        </Card>

        <Card
          sx={{
            borderRadius: { xs: 2, sm: 3 },
            boxShadow: '0 4px 20px rgba(0,0,0,0.08)'
          }}
        >
          <CardContent sx={{ p: { xs: 2, sm: 4 } }}>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: { xs: 2, sm: 3 }, gap: 1 }}>
              <StoreIcon color="primary" fontSize={isMobile ? "small" : "medium"} />
              <Typography variant={isMobile ? "h6" : "h5"} fontWeight="600">
                {isOwner ? 'Your Stores' : 'Assigned Stores'}
              </Typography>
            </Box>
            
            {/* Only owners can create stores */}
            {isOwner && (
              <Box 
                component="form" 
                onSubmit={handleAddStore} 
                sx={{ 
                  mb: { xs: 2, sm: 3 }, 
                  display: 'flex', 
                  flexDirection: { xs: 'column', sm: 'row' },
                  gap: { xs: 1, sm: 2 } 
                }}
              >
                <TextField
                  placeholder="New store name"
                  value={newStoreName}
                  onChange={(e) => setNewStoreName(e.target.value)}
                  size={isMobile ? "small" : "medium"}
                  sx={{ flex: 1 }}
                />
                <Button
                  type="submit"
                  variant="contained"
                  startIcon={<AddIcon />}
                  fullWidth={isMobile}
                  size={isMobile ? "medium" : "large"}
                  sx={{
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    px: { xs: 2, sm: 3 },
                    fontWeight: 'bold'
                  }}
                >
                  Create Store
                </Button>
              </Box>
            )}

            {stores.length === 0 ? (
              <Box sx={{ p: { xs: 2, sm: 3 }, textAlign: 'center', bgcolor: 'grey.50', borderRadius: 2 }}>
                <Typography color="text.secondary" fontSize={isMobile ? '0.875rem' : '1rem'}>
                  {isOwner 
                    ? 'No stores yet. Create your first store above!' 
                    : 'No stores assigned to you yet. Please contact your manager.'}
                </Typography>
              </Box>
            ) : (
              <List sx={{ bgcolor: 'grey.50', borderRadius: 2 }}>
                {stores.map((s, index) => (
                  <React.Fragment key={s.id}>
                    {index > 0 && <Divider />}
                    <ListItem
                      button
                      onClick={() => navigate(`/store/${s.id}`)}
                      sx={{
                        py: { xs: 1.5, sm: 2 },
                        px: { xs: 1.5, sm: 2 },
                        '&:hover': {
                          bgcolor: 'grey.100'
                        },
                        transition: 'background-color 0.2s'
                      }}
                    >
                      <StoreIcon sx={{ mr: { xs: 1, sm: 2 }, color: 'primary.main' }} fontSize={isMobile ? "small" : "medium"} />
                      <ListItemText
                        primary={
                          <Typography fontWeight="600" variant="body1" fontSize={isMobile ? '0.9rem' : '1rem'}>
                            {s.name}
                          </Typography>
                        }
                        secondary={isMobile ? null : `Store ID: ${s.id}`}
                      />
                      <ChevronRightIcon color="action" fontSize={isMobile ? "small" : "medium"} />
                    </ListItem>
                  </React.Fragment>
                ))}
              </List>
            )}
          </CardContent>
        </Card>
      </Box>
    </Container>
  )
}
