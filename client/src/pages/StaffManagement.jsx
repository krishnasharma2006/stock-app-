import React, { useState, useEffect } from 'react'
import Container from '@mui/material/Container'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Paper from '@mui/material/Paper'
import Chip from '@mui/material/Chip'
import Alert from '@mui/material/Alert'
import IconButton from '@mui/material/IconButton'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import FormGroup from '@mui/material/FormGroup'
import AddIcon from '@mui/icons-material/Add'
import PersonAddIcon from '@mui/icons-material/PersonAdd'
import DeleteIcon from '@mui/icons-material/Delete'
import EditIcon from '@mui/icons-material/Edit'
import ContentCopyIcon from '@mui/icons-material/ContentCopy'
import CheckIcon from '@mui/icons-material/Check'
import StoreIcon from '@mui/icons-material/Store'
import { collection, query, where, onSnapshot, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore'
import { httpsCallable } from 'firebase/functions'
import { initFirebase, getFirestore, getFunctions } from '../firebaseConfig'
import { useAuth } from '../auth/AuthProvider'
import { useSelectedStore } from '../SelectedStoreProvider'

export default function StaffManagement() {
  const { user, userProfile, isOwner } = useAuth()
  const { stores } = useSelectedStore()
  const [staffMembers, setStaffMembers] = useState([])
  const [invites, setInvites] = useState([])
  const [openInviteDialog, setOpenInviteDialog] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState('staff')
  const [selectedStores, setSelectedStores] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(null)
  const [generatedInvite, setGeneratedInvite] = useState(null)
  const [copiedCodes, setCopiedCodes] = useState(new Set())
  const [editStoresDialog, setEditStoresDialog] = useState(null)
  const [editStoresSelection, setEditStoresSelection] = useState([])

  useEffect(() => {
    if (!isOwner || !userProfile?.organizationName) return

    initFirebase()
    const db = getFirestore()

    // Listen to staff members
    const staffQuery = query(
      collection(db, 'users'),
      where('role', '==', 'staff'),
      where('organizationName', '==', userProfile.organizationName)
    )

    const unsubStaff = onSnapshot(staffQuery, (snapshot) => {
      const staff = []
      snapshot.forEach((doc) => {
        staff.push({ id: doc.id, ...doc.data() })
      })
      setStaffMembers(staff)
    })

    // Listen to pending invites
    const invitesQuery = query(
      collection(db, 'invites'),
      where('organizationName', '==', userProfile.organizationName),
      where('status', '==', 'pending')
    )

    const unsubInvites = onSnapshot(invitesQuery, (snapshot) => {
      const inviteList = []
      snapshot.forEach((doc) => {
        inviteList.push({ id: doc.id, ...doc.data() })
      })
      setInvites(inviteList)
    })

    return () => {
      unsubStaff()
      unsubInvites()
    }
  }, [isOwner, userProfile])

  const handleSendInvite = async () => {
    if (!inviteEmail || !inviteEmail.trim()) {
      setError('Please enter a valid email address')
      return
    }

    if (selectedStores.length === 0) {
      setError('Please select at least one store for the staff member')
      return
    }

    setLoading(true)
    setError(null)
    setSuccess(null)

    try {
      initFirebase()
      const db = getFirestore()
      
      // Generate a simple 6-character invite code
      const inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase()
      
      // Get store names for display
      const assignedStoreNames = stores
        .filter(s => selectedStores.includes(s.id))
        .map(s => s.name)
      
      // Create invite document in Firestore
      await addDoc(collection(db, 'invites'), {
        email: inviteEmail.trim().toLowerCase(),
        role: 'staff',
        organizationName: userProfile?.organizationName || 'My Business',
        organizationId: userProfile?.uid,
        inviteCode,
        assignedStores: selectedStores,
        assignedStoreNames: assignedStoreNames,
        status: 'pending',
        createdAt: serverTimestamp(),
        createdBy: userProfile?.uid,
        createdByName: `${userProfile?.firstName || ''} ${userProfile?.lastName || ''}`.trim()
      })

      // Show the code to share
      setGeneratedInvite({
        email: inviteEmail.trim().toLowerCase(),
        code: inviteCode,
        stores: assignedStoreNames
      })

      setSuccess(`Staff invite created! Share the code with ${inviteEmail.trim()}`)
      setInviteEmail('')
      setSelectedStores([])
      
    } catch (err) {
      setError(`Failed to create invite: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  const handleStoreToggle = (storeId) => {
    setSelectedStores(prev => 
      prev.includes(storeId) 
        ? prev.filter(id => id !== storeId)
        : [...prev, storeId]
    )
  }

  const handleEditStoreToggle = (storeId) => {
    setEditStoresSelection(prev => 
      prev.includes(storeId) 
        ? prev.filter(id => id !== storeId)
        : [...prev, storeId]
    )
  }

  const openEditStoresModal = (staff) => {
    setEditStoresDialog(staff)
    setEditStoresSelection(staff.assignedStores || [])
  }

  const handleSaveStoreAssignment = async () => {
    if (!editStoresDialog) return
    
    try {
      const db = getFirestore()
      const assignedStoreNames = stores
        .filter(s => editStoresSelection.includes(s.id))
        .map(s => s.name)
      
      await updateDoc(doc(db, 'users', editStoresDialog.id), {
        assignedStores: editStoresSelection,
        assignedStoreNames: assignedStoreNames,
        updatedAt: serverTimestamp()
      })
      
      setSuccess('Store assignments updated successfully')
      setEditStoresDialog(null)
      setEditStoresSelection([])
    } catch (err) {
      setError(`Failed to update store assignments: ${err.message}`)
    }
  }

  const handleRevokeAccess = async (staffId, staffEmail) => {
    if (!confirm(`Are you sure you want to permanently remove this staff member (${staffEmail})? Their account will be deleted from the system.`)) return
    
    try {
      const db = getFirestore()
      // Delete the user document from Firestore
      await deleteDoc(doc(db, 'users', staffId))
      setSuccess(`Staff member (${staffEmail}) has been permanently removed from the system.`)
    } catch (err) {
      setError(err.message)
    }
  }

  const copyInviteCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code)
      setCopiedCodes(prev => new Set([...prev, code]))
      setTimeout(() => {
        setCopiedCodes(prev => {
          const newSet = new Set(prev)
          newSet.delete(code)
          return newSet
        })
      }, 2000)
    } catch (err) {
      console.error('Failed to copy code:', err)
    }
  }

  const handleCloseInviteDialog = () => {
    setOpenInviteDialog(false)
    setGeneratedInvite(null)
    setInviteEmail('')
    setSelectedStores([])
    setLoading(false)
    setError(null)
    setSuccess(null)
  }

  if (!isOwner) {
    return (
      <Container>
        <Alert severity="error">
          Access denied. Only business owners can access staff management.
        </Alert>
      </Container>
    )
  }

  return (
    <Container maxWidth="lg">
      <Box sx={{ my: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
          <Typography variant="h4" component="h1" fontWeight="bold">
            Staff Management
          </Typography>
          <Button
            variant="contained"
            startIcon={<PersonAddIcon />}
            onClick={() => setOpenInviteDialog(true)}
          >
            Invite Staff
          </Button>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
            {error}
          </Alert>
        )}

        {success && (
          <Alert severity="success" sx={{ mb: 3 }} onClose={() => setSuccess(null)}>
            {success}
          </Alert>
        )}

        {/* Current Staff */}
        <Card sx={{ mb: 4 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Current Staff Members ({staffMembers.length})
            </Typography>
            <TableContainer component={Paper} variant="outlined">
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Name</TableCell>
                    <TableCell>Email</TableCell>
                    <TableCell>Assigned Stores</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Joined</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {staffMembers.map((staff) => (
                    <TableRow key={staff.id}>
                      <TableCell>
                        {staff.firstName} {staff.lastName}
                      </TableCell>
                      <TableCell>{staff.email}</TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                          {staff.assignedStoreNames?.length > 0 ? (
                            staff.assignedStoreNames.map((storeName, idx) => (
                              <Chip 
                                key={idx} 
                                label={storeName} 
                                size="small" 
                                icon={<StoreIcon />}
                                variant="outlined"
                                color="primary"
                              />
                            ))
                          ) : (
                            <Chip label="No stores assigned" size="small" color="warning" variant="outlined" />
                          )}
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Chip 
                          label="Active" 
                          size="small" 
                          color="success"
                        />
                      </TableCell>
                      <TableCell>
                        {staff.createdAt?.toDate()?.toLocaleDateString() || 'N/A'}
                      </TableCell>
                      <TableCell align="right">
                        <IconButton 
                          color="primary" 
                          onClick={() => openEditStoresModal(staff)}
                          title="Edit Store Access"
                        >
                          <EditIcon />
                        </IconButton>
                        <IconButton 
                          color="error" 
                          onClick={() => handleRevokeAccess(staff.id, staff.email)}
                          title="Remove Permanently"
                        >
                          <DeleteIcon />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                  {staffMembers.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} align="center">
                        No staff members yet. Send an invite to get started.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </CardContent>
        </Card>

        {/* Pending Invites */}
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Pending Invites ({invites.length})
            </Typography>
            <TableContainer component={Paper} variant="outlined">
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Email</TableCell>
                    <TableCell>Assigned Stores</TableCell>
                    <TableCell>Invite Code</TableCell>
                    <TableCell>Sent Date</TableCell>
                    <TableCell>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {invites.map((invite) => (
                    <TableRow key={invite.id}>
                      <TableCell>{invite.email}</TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                          {invite.assignedStoreNames?.map((storeName, idx) => (
                            <Chip 
                              key={idx} 
                              label={storeName} 
                              size="small" 
                              icon={<StoreIcon />}
                              variant="outlined"
                              color="primary"
                            />
                          ))}
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Typography variant="body2" fontFamily="monospace">
                            {invite.inviteCode}
                          </Typography>
                          <IconButton
                            size="small"
                            onClick={() => copyInviteCode(invite.inviteCode)}
                            color={copiedCodes.has(invite.inviteCode) ? "success" : "primary"}
                            title="Copy invite code"
                          >
                            {copiedCodes.has(invite.inviteCode) ? <CheckIcon /> : <ContentCopyIcon />}
                          </IconButton>
                        </Box>
                      </TableCell>
                      <TableCell>
                        {invite.createdAt?.toDate()?.toLocaleDateString() || 'N/A'}
                      </TableCell>
                      <TableCell>
                        <Chip label="Pending" size="small" color="warning" />
                      </TableCell>
                    </TableRow>
                  ))}
                  {invites.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} align="center">
                        No pending invites.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </CardContent>
        </Card>

        {/* Invite Dialog */}
        <Dialog open={openInviteDialog} onClose={handleCloseInviteDialog} maxWidth="sm" fullWidth>
          <DialogTitle>
            {generatedInvite ? '✅ Invite Code Created' : 'Register Staff Member'}
          </DialogTitle>
          <DialogContent>
            {!generatedInvite ? (
              <>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Enter the staff member's email and select which stores they can access.
                </Typography>
                <TextField
                  autoFocus
                  margin="dense"
                  label="Staff Email Address"
                  type="email"
                  fullWidth
                  variant="outlined"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  sx={{ mb: 3 }}
                />
                
                <Typography variant="subtitle1" fontWeight="600" sx={{ mb: 1 }}>
                  Assign Store Access
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Select which stores this staff member can access:
                </Typography>
                
                {stores.length === 0 ? (
                  <Alert severity="warning" sx={{ mb: 2 }}>
                    No stores found. Create a store first before inviting staff.
                  </Alert>
                ) : (
                  <Box sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 2, mb: 2 }}>
                    <FormGroup>
                      {stores.map(store => (
                        <FormControlLabel
                          key={store.id}
                          control={
                            <Checkbox
                              checked={selectedStores.includes(store.id)}
                              onChange={() => handleStoreToggle(store.id)}
                            />
                          }
                          label={
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <StoreIcon fontSize="small" color="primary" />
                              {store.name}
                            </Box>
                          }
                        />
                      ))}
                    </FormGroup>
                  </Box>
                )}
                
                {selectedStores.length > 0 && (
                  <Alert severity="info" sx={{ mb: 2 }}>
                    Staff will have access to {selectedStores.length} store(s)
                  </Alert>
                )}
                
                {error && (
                  <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>
                )}
              </>
            ) : (
              <>
                <Alert severity="success" sx={{ mb: 3 }}>
                  Staff invite registered for <strong>{generatedInvite.email}</strong>
                </Alert>
                
                {generatedInvite.stores && generatedInvite.stores.length > 0 && (
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                      Assigned stores:
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                      {generatedInvite.stores.map((storeName, idx) => (
                        <Chip key={idx} label={storeName} icon={<StoreIcon />} color="primary" variant="outlined" />
                      ))}
                    </Box>
                  </Box>
                )}
                
                <Typography variant="body1" sx={{ mb: 2 }}>
                  Share this code with the staff member:
                </Typography>
                
                <Box 
                  sx={{ 
                    p: 3, 
                    bgcolor: 'primary.main', 
                    color: 'white',
                    borderRadius: 2, 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center',
                    gap: 2,
                    mb: 3
                  }}
                >
                  <Typography 
                    variant="h3" 
                    fontFamily="monospace" 
                    fontWeight="bold"
                    sx={{ letterSpacing: 4 }}
                  >
                    {generatedInvite.code}
                  </Typography>
                  <IconButton
                    onClick={() => copyInviteCode(generatedInvite.code)}
                    sx={{ color: 'white' }}
                    size="large"
                  >
                    {copiedCodes.has(generatedInvite.code) ? <CheckIcon /> : <ContentCopyIcon />}
                  </IconButton>
                </Box>

                {copiedCodes.has(generatedInvite.code) && (
                  <Alert severity="success" sx={{ mb: 2 }}>
                    Code copied to clipboard!
                  </Alert>
                )}
                
                <Typography variant="body2" color="text.secondary">
                  The staff member should:
                  <br />1. Go to the registration page
                  <br />2. Select "Staff Member" role
                  <br />3. Enter this code: <strong>{generatedInvite.code}</strong>
                  <br />4. Complete registration with their details
                </Typography>
              </>
            )}
          </DialogContent>
          <DialogActions>
            {!generatedInvite ? (
              <>
                <Button onClick={handleCloseInviteDialog}>Cancel</Button>
                <Button 
                  onClick={handleSendInvite} 
                  variant="contained" 
                  disabled={loading || !inviteEmail || selectedStores.length === 0}
                >
                  {loading ? 'Creating...' : 'Create Invite Code'}
                </Button>
              </>
            ) : (
              <Button onClick={handleCloseInviteDialog} variant="contained">
                Done
              </Button>
            )}
          </DialogActions>
        </Dialog>

        {/* Edit Stores Dialog */}
        <Dialog open={!!editStoresDialog} onClose={() => setEditStoresDialog(null)} maxWidth="sm" fullWidth>
          <DialogTitle>
            Edit Store Access for {editStoresDialog?.firstName} {editStoresDialog?.lastName}
          </DialogTitle>
          <DialogContent>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Select which stores this staff member can access:
            </Typography>
            
            <Box sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 2 }}>
              <FormGroup>
                {stores.map(store => (
                  <FormControlLabel
                    key={store.id}
                    control={
                      <Checkbox
                        checked={editStoresSelection.includes(store.id)}
                        onChange={() => handleEditStoreToggle(store.id)}
                      />
                    }
                    label={
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <StoreIcon fontSize="small" color="primary" />
                        {store.name}
                      </Box>
                    }
                  />
                ))}
              </FormGroup>
            </Box>
            
            {editStoresSelection.length === 0 && (
              <Alert severity="warning" sx={{ mt: 2 }}>
                Staff must have access to at least one store
              </Alert>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setEditStoresDialog(null)}>Cancel</Button>
            <Button 
              onClick={handleSaveStoreAssignment} 
              variant="contained"
              disabled={editStoresSelection.length === 0}
            >
              Save Changes
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </Container>
  )
}