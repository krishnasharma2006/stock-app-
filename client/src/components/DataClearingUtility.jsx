import React, { useState } from 'react'
import { getAuth, signOut } from 'firebase/auth'
import { initFirebase } from '../firebaseConfig'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Typography from '@mui/material/Typography'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import DeleteIcon from '@mui/icons-material/Delete'
import WarningIcon from '@mui/icons-material/Warning'

export function DataClearingUtility() {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  const clearAllData = async () => {
    setLoading(true)
    try {
      initFirebase()
      const auth = getAuth()
      
      // Sign out current user
      await signOut(auth)
      
      // Clear all browser storage
      localStorage.clear()
      sessionStorage.clear()
      
      // Clear IndexedDB (Firebase offline storage)
      if ('indexedDB' in window) {
        const databases = await indexedDB.databases()
        await Promise.all(
          databases.map(db => {
            if (db.name && db.name.includes('firebase')) {
              return new Promise((resolve, reject) => {
                const deleteReq = indexedDB.deleteDatabase(db.name)
                deleteReq.onsuccess = () => resolve()
                deleteReq.onerror = () => reject(deleteReq.error)
              })
            }
          })
        )
      }

      // Clear service worker cache if available
      if ('caches' in window) {
        const cacheNames = await caches.keys()
        await Promise.all(
          cacheNames.map(cacheName => caches.delete(cacheName))
        )
      }

      setSuccess(true)
      
      // Reload the page after a short delay to ensure complete cleanup
      setTimeout(() => {
        window.location.reload()
      }, 2000)
      
    } catch (error) {
      console.error('Error clearing data:', error)
      // Even if there's an error, try to reload to clear what we can
      setTimeout(() => {
        window.location.reload()
      }, 1000)
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Button
        variant="outlined"
        color="error"
        startIcon={<DeleteIcon />}
        onClick={() => setOpen(true)}
        sx={{ mb: 2 }}
      >
        Clear All User Data
      </Button>

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <WarningIcon color="warning" />
          Clear All User Data
        </DialogTitle>
        <DialogContent>
          {success ? (
            <Alert severity="success" sx={{ mb: 2 }}>
              ✅ All user data has been cleared successfully! The page will reload shortly.
            </Alert>
          ) : (
            <Box>
              <Alert severity="warning" sx={{ mb: 2 }}>
                <Typography variant="body2" fontWeight="bold">
                  ⚠️ This action cannot be undone!
                </Typography>
              </Alert>
              
              <Typography variant="body1" gutterBottom>
                This will completely remove:
              </Typography>
              
              <Box component="ul" sx={{ pl: 2, mb: 2 }}>
                <li>Current logged-in user session</li>
                <li>All cached user profile data</li>
                <li>Browser localStorage and sessionStorage</li>
                <li>Firebase offline data cache</li>
                <li>Any stored authentication tokens</li>
              </Box>
              
              <Typography variant="body2" color="text.secondary">
                You will be returned to the login page after clearing the data.
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          {!success && (
            <>
              <Button onClick={() => setOpen(false)} disabled={loading}>
                Cancel
              </Button>
              <Button 
                onClick={clearAllData} 
                color="error" 
                variant="contained"
                disabled={loading}
              >
                {loading ? 'Clearing...' : 'Clear All Data'}
              </Button>
            </>
          )}
        </DialogActions>
      </Dialog>
    </>
  )
}

export default DataClearingUtility