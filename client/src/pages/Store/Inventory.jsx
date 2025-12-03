import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import Container from '@mui/material/Container'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import TableContainer from '@mui/material/TableContainer'
import IconButton from '@mui/material/IconButton'
import EditIcon from '@mui/icons-material/Edit'
import DeleteIcon from '@mui/icons-material/Delete'
import SaveIcon from '@mui/icons-material/Save'
import CancelIcon from '@mui/icons-material/Close'
import AddIcon from '@mui/icons-material/Add'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Chip from '@mui/material/Chip'
import Tooltip from '@mui/material/Tooltip'
import WarningAmberIcon from '@mui/icons-material/WarningAmber'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useTheme } from '@mui/material/styles'
import { initFirebase, getFirestore } from '../../firebaseConfig'
import {
  collection,
  doc,
  addDoc,
  onSnapshot,
  updateDoc,
  deleteDoc,
  serverTimestamp
} from 'firebase/firestore'

export default function StoreInventory({ storeId: propStoreId }) {
  const params = useParams()
  const storeId = propStoreId || params.storeId
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))

  // Currency state - persisted in localStorage
  const [currency, setCurrency] = useState(() => {
    try {
      return localStorage.getItem('inventoryCurrency') || 'INR'
    } catch (e) {
      return 'INR'
    }
  })

  // new item form
  const [name, setName] = useState('')
  const [qty, setQty] = useState('')
  const [unit, setUnit] = useState('pcs')
  const [cost, setCost] = useState('')
  const [expiryDate, setExpiryDate] = useState('')

  // editing
  const [editingId, setEditingId] = useState(null)
  const [editingValues, setEditingValues] = useState({})

  // Save currency preference
  useEffect(() => {
    try {
      localStorage.setItem('inventoryCurrency', currency)
    } catch (e) {}
  }, [currency])

  // Check if an item is expired or expiring soon
  const getExpiryStatus = (expiry) => {
    if (!expiry) return null
    const expiryDate = new Date(expiry)
    const today = new Date()
    const daysUntilExpiry = Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24))
    
    if (daysUntilExpiry < 0) return 'expired'
    if (daysUntilExpiry <= 2) return 'expiring-soon'
    return 'ok'
  }

  // Format currency
  const formatCurrency = (amount) => {
    if (currency === 'INR') {
      return `₹${Number(amount || 0).toFixed(2)}`
    }
    return `$${Number(amount || 0).toFixed(2)}`
  }

  useEffect(() => {
    if (!storeId) return
    initFirebase()
    const db = getFirestore()
    const itemsCol = collection(doc(collection(db, 'stores'), storeId), 'items')
    const unsub = onSnapshot(itemsCol, (snap) => {
      const arr = []
      snap.forEach((d) => arr.push({ id: d.id, ...d.data() }))
      setItems(arr)
      setLoading(false)
    })
    return () => unsub()
  }, [storeId])

  async function handleAdd(e) {
    e.preventDefault()
    if (!name) return
    try {
      const db = getFirestore()
      const itemsCol = collection(doc(collection(db, 'stores'), storeId), 'items')
      const newItem = {
        name,
        quantity: Number(qty) || 0,
        unit,
        cost: Number(cost) || 0,
        currency,
        createdAt: serverTimestamp()
      }
      
      // Only add expiry if provided
      if (expiryDate) {
        newItem.expiryDate = expiryDate
      }
      
      await addDoc(itemsCol, newItem)
      setName('')
      setQty('')
      setUnit('pcs')
      setCost('')
      setExpiryDate('')
    } catch (err) {
      console.error('add item', err)
      alert('Failed to add item')
    }
  }

  function startEdit(item) {
    setEditingId(item.id)
    setEditingValues({ 
      name: item.name || '', 
      quantity: item.quantity || 0, 
      unit: item.unit || '', 
      cost: item.cost || 0,
      expiryDate: item.expiryDate || ''
    })
  }

  function cancelEdit() {
    setEditingId(null)
    setEditingValues({})
  }

  async function saveEdit(id) {
    try {
      const db = getFirestore()
      const itemRef = doc(doc(collection(db, 'stores'), storeId), 'items', id)
      const updateData = {
        name: editingValues.name,
        quantity: Number(editingValues.quantity) || 0,
        unit: editingValues.unit,
        cost: Number(editingValues.cost) || 0,
        currency,
        updatedAt: serverTimestamp()
      }
      
      // Handle expiry date - remove if empty, update if provided
      if (editingValues.expiryDate) {
        updateData.expiryDate = editingValues.expiryDate
      } else {
        updateData.expiryDate = null
      }
      
      await updateDoc(itemRef, updateData)
      cancelEdit()
    } catch (err) {
      console.error('save edit', err)
      alert('Failed to save')
    }
  }

  async function handleDelete(id) {
    if (!confirm('Delete this item?')) return
    try {
      const db = getFirestore()
      const itemRef = doc(doc(collection(db, 'stores'), storeId), 'items', id)
      await deleteDoc(itemRef)
    } catch (err) {
      console.error('delete', err)
      alert('Failed to delete')
    }
  }

  return (
    <Box>
      <Card
        sx={{
          mb: { xs: 2, sm: 4 },
          borderRadius: { xs: 2, sm: 3 },
          boxShadow: '0 4px 20px rgba(0,0,0,0.08)'
        }}
      >
        <CardContent sx={{ p: { xs: 2, sm: 3, md: 4 } }}>
          <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, justifyContent: 'space-between', alignItems: { xs: 'flex-start', sm: 'center' }, mb: 3, gap: 2 }}>
            <Typography variant="h5" fontWeight="600" sx={{ fontSize: { xs: '1.1rem', sm: '1.25rem' } }}>
              Add New Item
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography variant="body2" color="text.secondary" sx={{ display: { xs: 'none', sm: 'block' } }}>
                Currency:
              </Typography>
              <ToggleButtonGroup
                value={currency}
                exclusive
                onChange={(e, newCurrency) => newCurrency && setCurrency(newCurrency)}
                size="small"
              >
                <ToggleButton value="INR" sx={{ px: { xs: 1, sm: 2 }, fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                  ₹ INR
                </ToggleButton>
                <ToggleButton value="USD" sx={{ px: { xs: 1, sm: 2 }, fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                  $ USD
                </ToggleButton>
              </ToggleButtonGroup>
            </Box>
          </Box>
          <Box
            component="form"
            onSubmit={handleAdd}
            sx={{ display: 'flex', gap: { xs: 1, sm: 2 }, alignItems: 'flex-start', flexWrap: 'wrap', mt: 2 }}
          >
            <TextField
              label="Item Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              size={isMobile ? "small" : "medium"}
              sx={{ flex: '1 1 200px', minWidth: { xs: '100%', sm: 'auto' } }}
            />
            <TextField
              label="Quantity"
              type="number"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              size={isMobile ? "small" : "medium"}
              sx={{ width: { xs: 'calc(50% - 4px)', sm: 100 } }}
              inputProps={{ min: 0 }}
            />
            <TextField
              label="Unit"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              size={isMobile ? "small" : "medium"}
              sx={{ width: { xs: 'calc(50% - 4px)', sm: 100 } }}
            />
            <TextField
              label={`Cost (${currency === 'INR' ? '₹' : '$'})`}
              type="number"
              value={cost}
              onChange={(e) => setCost(e.target.value)}
              size={isMobile ? "small" : "medium"}
              sx={{ width: { xs: 'calc(50% - 4px)', sm: 110 } }}
              inputProps={{ min: 0, step: 0.01 }}
            />
            <TextField
              label="Expiry (Optional)"
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              size={isMobile ? "small" : "medium"}
              sx={{ width: { xs: 'calc(50% - 4px)', sm: 160 } }}
              InputLabelProps={{ shrink: true }}
            />
            <Button
              type="submit"
              variant="contained"
              startIcon={<AddIcon />}
              size={isMobile ? "small" : "medium"}
              sx={{
                background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                px: { xs: 2, sm: 3 },
                py: { xs: 1, sm: 1.5 },
                fontWeight: 'bold',
                width: { xs: '100%', sm: 'auto' },
                mt: { xs: 1, sm: 0 }
              }}
            >
              Add
            </Button>
          </Box>
        </CardContent>
      </Card>

      <Typography 
        variant={isMobile ? "h6" : "h5"} 
        fontWeight="600" 
        gutterBottom 
        sx={{ mb: 2 }}
      >
        Current Inventory
      </Typography>

      {loading ? (
        <Typography>Loading inventory...</Typography>
      ) : items.length === 0 ? (
        <Card sx={{ borderRadius: 3, p: 3, textAlign: 'center', bgcolor: 'grey.50' }}>
          <Typography color="text.secondary">No items yet. Add your first item above!</Typography>
        </Card>
      ) : (
        <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)', overflow: 'hidden' }}>
          <TableContainer sx={{ maxWidth: '100%', overflowX: 'auto' }}>
            <Table sx={{ minWidth: isMobile ? 600 : 'auto' }}>
              <TableHead>
                <TableRow sx={{ bgcolor: 'grey.100' }}>
                  <TableCell sx={{ fontWeight: 'bold', fontSize: isMobile ? '0.8rem' : '0.875rem' }}>Name</TableCell>
                  <TableCell sx={{ fontWeight: 'bold', fontSize: isMobile ? '0.8rem' : '0.875rem' }}>Qty</TableCell>
                  <TableCell sx={{ fontWeight: 'bold', fontSize: isMobile ? '0.8rem' : '0.875rem' }}>Unit</TableCell>
                  <TableCell sx={{ fontWeight: 'bold', fontSize: isMobile ? '0.8rem' : '0.875rem' }}>Cost</TableCell>
                  <TableCell sx={{ fontWeight: 'bold', fontSize: isMobile ? '0.8rem' : '0.875rem' }}>Expiry</TableCell>
                  <TableCell sx={{ fontWeight: 'bold', fontSize: isMobile ? '0.8rem' : '0.875rem' }}>Actions</TableCell>
                </TableRow>
              </TableHead>
            <TableBody>
              {items.map((it) => {
                const expiryStatus = getExpiryStatus(it.expiryDate)
                return (
                <TableRow
                  key={it.id}
                  sx={{
                    '&:hover': { bgcolor: 'grey.50' },
                    transition: 'background-color 0.2s',
                    bgcolor: expiryStatus === 'expired' ? 'error.lighter' : 
                             expiryStatus === 'expiring-soon' ? 'warning.lighter' : 'inherit'
                  }}
                >
                  <TableCell>
                    {editingId === it.id ? (
                      <TextField
                        value={editingValues.name}
                        onChange={(e) => setEditingValues({ ...editingValues, name: e.target.value })}
                        size="small"
                        fullWidth
                      />
                    ) : (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography fontWeight="600">{it.name}</Typography>
                        {expiryStatus === 'expired' && (
                          <Tooltip title="This item has expired!">
                            <WarningAmberIcon color="error" fontSize="small" />
                          </Tooltip>
                        )}
                        {expiryStatus === 'expiring-soon' && (
                          <Tooltip title="This item is expiring soon!">
                            <WarningAmberIcon color="warning" fontSize="small" />
                          </Tooltip>
                        )}
                      </Box>
                    )}
                  </TableCell>
                  <TableCell>
                    {editingId === it.id ? (
                      <TextField
                        value={editingValues.quantity}
                        onChange={(e) => setEditingValues({ ...editingValues, quantity: e.target.value })}
                        sx={{ width: 80 }}
                        size="small"
                        type="number"
                      />
                    ) : (
                      it.quantity
                    )}
                  </TableCell>
                  <TableCell>
                    {editingId === it.id ? (
                      <TextField
                        value={editingValues.unit}
                        onChange={(e) => setEditingValues({ ...editingValues, unit: e.target.value })}
                        sx={{ width: 80 }}
                        size="small"
                      />
                    ) : (
                      it.unit
                    )}
                  </TableCell>
                  <TableCell>
                    {editingId === it.id ? (
                      <TextField
                        value={editingValues.cost}
                        onChange={(e) => setEditingValues({ ...editingValues, cost: e.target.value })}
                        sx={{ width: 100 }}
                        size="small"
                        type="number"
                      />
                    ) : (
                      formatCurrency(it.cost)
                    )}
                  </TableCell>
                  <TableCell>
                    {editingId === it.id ? (
                      <TextField
                        type="date"
                        value={editingValues.expiryDate || ''}
                        onChange={(e) => setEditingValues({ ...editingValues, expiryDate: e.target.value })}
                        sx={{ width: 150 }}
                        size="small"
                        InputLabelProps={{ shrink: true }}
                      />
                    ) : (
                      it.expiryDate ? (
                        <Chip
                          label={new Date(it.expiryDate).toLocaleDateString()}
                          size="small"
                          color={
                            expiryStatus === 'expired' ? 'error' : 
                            expiryStatus === 'expiring-soon' ? 'warning' : 'default'
                          }
                          variant={expiryStatus === 'ok' ? 'outlined' : 'filled'}
                        />
                      ) : (
                        <Typography variant="body2" color="text.secondary">—</Typography>
                      )
                    )}
                  </TableCell>
                  <TableCell>
                    {editingId === it.id ? (
                      <>
                        <IconButton onClick={() => saveEdit(it.id)} color="primary" size="small">
                          <SaveIcon />
                        </IconButton>
                        <IconButton onClick={cancelEdit} size="small">
                          <CancelIcon />
                        </IconButton>
                      </>
                    ) : (
                      <>
                        <IconButton onClick={() => startEdit(it)} color="primary" size="small">
                          <EditIcon />
                        </IconButton>
                        <IconButton onClick={() => handleDelete(it.id)} color="error" size="small">
                          <DeleteIcon />
                        </IconButton>
                      </>
                    )}
                  </TableCell>
                </TableRow>
              )})}
            </TableBody>
          </Table>
          </TableContainer>
        </Card>
      )}
    </Box>
  )
}
