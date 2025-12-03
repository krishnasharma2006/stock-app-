import React, { useEffect, useState } from 'react'
import Container from '@mui/material/Container'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid'
import IconButton from '@mui/material/IconButton'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import TableContainer from '@mui/material/TableContainer'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Chip from '@mui/material/Chip'
import DeleteIcon from '@mui/icons-material/Delete'
import EditIcon from '@mui/icons-material/Edit'
import AddIcon from '@mui/icons-material/Add'
import PersonIcon from '@mui/icons-material/Person'
import PhoneIcon from '@mui/icons-material/Phone'
import EmailIcon from '@mui/icons-material/Email'
import LocationOnIcon from '@mui/icons-material/LocationOn'
import LocalShippingIcon from '@mui/icons-material/LocalShipping'
import ContactsIcon from '@mui/icons-material/Contacts'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useTheme } from '@mui/material/styles'
import { useAuth } from '../../auth/AuthProvider'
import { initFirebase, getFirestore } from '../../firebaseConfig'
import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  serverTimestamp,
  query,
  where
} from 'firebase/firestore'

export default function Contacts() {
  const { user, isOwner } = useAuth()
  const [contacts, setContacts] = useState([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingContact, setEditingContact] = useState(null)
  
  // Form state
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [location, setLocation] = useState('')
  const [supplies, setSupplies] = useState('')
  const [notes, setNotes] = useState('')
  const [pricingTier, setPricingTier] = useState('standard') // 'budget', 'standard', 'premium'
  const [deliverySpeed, setDeliverySpeed] = useState('standard') // 'fast', 'standard', 'slow'

  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))

  useEffect(() => {
    if (!user) return
    
    initFirebase()
    const db = getFirestore()
    
    // Get contacts for this owner
    const contactsQuery = query(
      collection(db, 'contacts'),
      where('ownerId', '==', user.uid)
    )
    
    const unsub = onSnapshot(contactsQuery, (snap) => {
      const arr = []
      snap.forEach((d) => arr.push({ id: d.id, ...d.data() }))
      // Sort by name
      arr.sort((a, b) => (a.name || '').localeCompare(b.name || ''))
      setContacts(arr)
      setLoading(false)
    })
    
    return () => unsub()
  }, [user])

  const resetForm = () => {
    setName('')
    setPhone('')
    setEmail('')
    setLocation('')
    setSupplies('')
    setNotes('')
    setPricingTier('standard')
    setDeliverySpeed('standard')
    setEditingContact(null)
  }

  const openAddDialog = () => {
    resetForm()
    setDialogOpen(true)
  }

  const openEditDialog = (contact) => {
    setEditingContact(contact)
    setName(contact.name || '')
    setPhone(contact.phone || '')
    setEmail(contact.email || '')
    setLocation(contact.location || '')
    setSupplies(contact.supplies || '')
    setNotes(contact.notes || '')
    setPricingTier(contact.pricingTier || 'standard')
    setDeliverySpeed(contact.deliverySpeed || 'standard')
    setDialogOpen(true)
  }

  const closeDialog = () => {
    setDialogOpen(false)
    resetForm()
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!name) return

    try {
      const db = getFirestore()
      
      const contactData = {
        name,
        phone,
        email,
        location,
        supplies,
        notes,
        pricingTier,
        deliverySpeed,
        updatedAt: serverTimestamp()
      }

      if (editingContact) {
        // Update existing contact
        await updateDoc(doc(db, 'contacts', editingContact.id), contactData)
      } else {
        // Add new contact
        await addDoc(collection(db, 'contacts'), {
          ...contactData,
          ownerId: user.uid,
          createdAt: serverTimestamp()
        })
      }

      closeDialog()
    } catch (err) {
      console.error('Error saving contact:', err)
      alert('Failed to save contact')
    }
  }

  const handleDelete = async (contactId) => {
    if (!confirm('Delete this contact?')) return
    
    try {
      const db = getFirestore()
      await deleteDoc(doc(db, 'contacts', contactId))
    } catch (err) {
      console.error('Error deleting contact:', err)
      alert('Failed to delete contact')
    }
  }

  if (!isOwner) {
    return (
      <Container>
        <Box sx={{ my: 4 }}>
          <Typography variant="h4">Supplier Contacts</Typography>
          <Typography sx={{ mt: 2 }}>Only business owners can access supplier contacts.</Typography>
        </Box>
      </Container>
    )
  }

  return (
    <Container maxWidth="lg">
      <Box sx={{ my: { xs: 2, sm: 5 } }}>
        {/* Hero Section */}
        <Box
          sx={{
            background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
            borderRadius: { xs: 2, sm: 3 },
            p: { xs: 2, sm: 4 },
            mb: { xs: 2, sm: 4 },
            color: 'white',
            boxShadow: '0 10px 40px rgba(17, 153, 142, 0.3)'
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
            <ContactsIcon sx={{ fontSize: { xs: 32, sm: 48 } }} />
            <Typography 
              variant={isMobile ? "h5" : "h3"} 
              component="h1" 
              fontWeight="bold"
            >
              Supplier Contacts
            </Typography>
          </Box>
          <Typography variant={isMobile ? "body2" : "subtitle1"} sx={{ opacity: 0.9 }}>
            Manage your supplier information, contact details, and what they supply
          </Typography>
          
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={openAddDialog}
            sx={{
              mt: 2,
              bgcolor: 'rgba(255,255,255,0.2)',
              '&:hover': { bgcolor: 'rgba(255,255,255,0.3)' }
            }}
          >
            Add Supplier
          </Button>
        </Box>

        {/* Contacts List */}
        {loading ? (
          <Typography>Loading contacts...</Typography>
        ) : contacts.length === 0 ? (
          <Card sx={{ borderRadius: { xs: 2, sm: 3 }, p: { xs: 2, sm: 4 }, textAlign: 'center', bgcolor: 'grey.50' }}>
            <ContactsIcon sx={{ fontSize: 64, color: 'grey.400', mb: 2 }} />
            <Typography variant="h6" color="text.secondary" gutterBottom>
              No supplier contacts yet
            </Typography>
            <Typography color="text.secondary" sx={{ mb: 2 }}>
              Add your first supplier to keep track of their contact information and what they supply.
            </Typography>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={openAddDialog}
              sx={{
                background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)'
              }}
            >
              Add First Supplier
            </Button>
          </Card>
        ) : (
          <>
            {/* Card View for Mobile */}
            {isMobile ? (
              <Grid container spacing={2}>
                {contacts.map((contact) => (
                  <Grid item xs={12} key={contact.id}>
                    <Card sx={{ borderRadius: 2, boxShadow: '0 2px 12px rgba(0,0,0,0.08)' }}>
                      <CardContent sx={{ p: 2 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                          <Typography variant="h6" fontWeight="600">
                            {contact.name}
                          </Typography>
                          <Box>
                            <IconButton size="small" onClick={() => openEditDialog(contact)} color="primary">
                              <EditIcon fontSize="small" />
                            </IconButton>
                            <IconButton size="small" onClick={() => handleDelete(contact.id)} color="error">
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Box>
                        </Box>
                        
                        {contact.phone && (
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                            <PhoneIcon fontSize="small" color="action" />
                            <Typography variant="body2">{contact.phone}</Typography>
                          </Box>
                        )}
                        
                        {contact.email && (
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                            <EmailIcon fontSize="small" color="action" />
                            <Typography variant="body2">{contact.email}</Typography>
                          </Box>
                        )}
                        
                        {contact.location && (
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                            <LocationOnIcon fontSize="small" color="action" />
                            <Typography variant="body2">{contact.location}</Typography>
                          </Box>
                        )}
                        
                        {contact.supplies && (
                          <Box sx={{ mt: 1 }}>
                            <Typography variant="caption" color="text.secondary">Supplies:</Typography>
                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.5 }}>
                              {contact.supplies.split(',').map((item, i) => (
                                <Chip 
                                  key={i} 
                                  label={item.trim()} 
                                  size="small" 
                                  variant="outlined"
                                  icon={<LocalShippingIcon />}
                                />
                              ))}
                            </Box>
                          </Box>
                        )}
                        
                        {contact.notes && (
                          <Typography variant="body2" color="text.secondary" sx={{ mt: 1, fontStyle: 'italic' }}>
                            {contact.notes}
                          </Typography>
                        )}
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            ) : (
              /* Table View for Desktop */
              <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)', overflow: 'hidden' }}>
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow sx={{ bgcolor: 'grey.100' }}>
                        <TableCell sx={{ fontWeight: 'bold' }}>Name</TableCell>
                        <TableCell sx={{ fontWeight: 'bold' }}>Phone</TableCell>
                        <TableCell sx={{ fontWeight: 'bold' }}>Email</TableCell>
                        <TableCell sx={{ fontWeight: 'bold' }}>Location</TableCell>
                        <TableCell sx={{ fontWeight: 'bold' }}>Supplies</TableCell>
                        <TableCell sx={{ fontWeight: 'bold' }}>Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {contacts.map((contact) => (
                        <TableRow 
                          key={contact.id}
                          sx={{
                            '&:hover': { bgcolor: 'grey.50' },
                            transition: 'background-color 0.2s'
                          }}
                        >
                          <TableCell>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <PersonIcon color="primary" />
                              <Typography fontWeight="600">{contact.name}</Typography>
                            </Box>
                          </TableCell>
                          <TableCell>
                            {contact.phone && (
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                <PhoneIcon fontSize="small" color="action" />
                                {contact.phone}
                              </Box>
                            )}
                          </TableCell>
                          <TableCell>
                            {contact.email && (
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                <EmailIcon fontSize="small" color="action" />
                                {contact.email}
                              </Box>
                            )}
                          </TableCell>
                          <TableCell>
                            {contact.location && (
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                <LocationOnIcon fontSize="small" color="action" />
                                {contact.location}
                              </Box>
                            )}
                          </TableCell>
                          <TableCell>
                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                              {contact.supplies?.split(',').slice(0, 3).map((item, i) => (
                                <Chip 
                                  key={i} 
                                  label={item.trim()} 
                                  size="small" 
                                  variant="outlined"
                                />
                              ))}
                              {contact.supplies?.split(',').length > 3 && (
                                <Chip 
                                  label={`+${contact.supplies.split(',').length - 3} more`} 
                                  size="small" 
                                  color="primary"
                                />
                              )}
                            </Box>
                          </TableCell>
                          <TableCell>
                            <IconButton onClick={() => openEditDialog(contact)} color="primary" size="small">
                              <EditIcon />
                            </IconButton>
                            <IconButton onClick={() => handleDelete(contact.id)} color="error" size="small">
                              <DeleteIcon />
                            </IconButton>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Card>
            )}
          </>
        )}

        {/* Add/Edit Dialog */}
        <Dialog 
          open={dialogOpen} 
          onClose={closeDialog}
          maxWidth="sm"
          fullWidth
          fullScreen={isMobile}
        >
          <DialogTitle>
            {editingContact ? 'Edit Supplier' : 'Add New Supplier'}
          </DialogTitle>
          <DialogContent>
            <Box component="form" sx={{ mt: 1 }}>
              <TextField
                label="Supplier Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                fullWidth
                required
                sx={{ mb: 2 }}
                placeholder="e.g., ABC Distributors"
              />
              
              <Grid container spacing={2} sx={{ mb: 2 }}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Phone Number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    fullWidth
                    placeholder="+91 98765 43210"
                    InputProps={{
                      startAdornment: <PhoneIcon color="action" sx={{ mr: 1 }} />
                    }}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    fullWidth
                    placeholder="supplier@example.com"
                    InputProps={{
                      startAdornment: <EmailIcon color="action" sx={{ mr: 1 }} />
                    }}
                  />
                </Grid>
              </Grid>
              
              <TextField
                label="Location / Address"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                fullWidth
                sx={{ mb: 2 }}
                placeholder="City, State or full address"
                InputProps={{
                  startAdornment: <LocationOnIcon color="action" sx={{ mr: 1 }} />
                }}
              />
              
              <TextField
                label="What do they supply?"
                value={supplies}
                onChange={(e) => setSupplies(e.target.value)}
                fullWidth
                sx={{ mb: 2 }}
                placeholder="Flour, Sugar, Oil (comma-separated)"
                helperText="Enter items separated by commas"
                InputProps={{
                  startAdornment: <LocalShippingIcon color="action" sx={{ mr: 1 }} />
                }}
              />
              
              {/* AI Procurement Fields */}
              <Grid container spacing={2} sx={{ mb: 2 }}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    select
                    label="Pricing Tier"
                    value={pricingTier}
                    onChange={(e) => setPricingTier(e.target.value)}
                    fullWidth
                    helperText="Used by AI to optimize orders"
                    SelectProps={{ native: true }}
                  >
                    <option value="budget">💰 Budget (Cheapest)</option>
                    <option value="standard">⚖️ Standard</option>
                    <option value="premium">💎 Premium (Expensive)</option>
                  </TextField>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    select
                    label="Delivery Speed"
                    value={deliverySpeed}
                    onChange={(e) => setDeliverySpeed(e.target.value)}
                    fullWidth
                    helperText="Used by AI to optimize orders"
                    SelectProps={{ native: true }}
                  >
                    <option value="fast">🚀 Fast (Same/Next Day)</option>
                    <option value="standard">📦 Standard (2-3 Days)</option>
                    <option value="slow">🐢 Slow (1+ Week)</option>
                  </TextField>
                </Grid>
              </Grid>
              
              <TextField
                label="Notes (Optional)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                fullWidth
                multiline
                rows={2}
                placeholder="Any additional notes about this supplier..."
              />
            </Box>
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            <Button onClick={closeDialog}>Cancel</Button>
            <Button 
              onClick={handleSave}
              variant="contained"
              disabled={!name}
              sx={{
                background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)'
              }}
            >
              {editingContact ? 'Save Changes' : 'Add Supplier'}
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </Container>
  )
}
