import React from 'react'
import Container from '@mui/material/Container'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import Alert from '@mui/material/Alert'
import AlertTitle from '@mui/material/AlertTitle'
import { useSelectedStore } from '../../SelectedStoreProvider'
import StoreInventory from '../Store/Inventory'

export default function MainInventory() {
  const { selectedStoreId } = useSelectedStore()

  return (
    <Container maxWidth="lg">
      <Box sx={{ my: 5 }}>
        <Box
          sx={{
            background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
            borderRadius: 3,
            p: 4,
            mb: 4,
            color: 'white',
            boxShadow: '0 10px 40px rgba(79, 172, 254, 0.3)'
          }}
        >
          <Typography variant="h3" component="h1" fontWeight="bold" gutterBottom>
            Inventory Management
          </Typography>
          <Typography variant="subtitle1" sx={{ opacity: 0.9 }}>
            Track and manage your store's inventory in real-time
          </Typography>
        </Box>

        {!selectedStoreId ? (
          <Alert severity="info" sx={{ borderRadius: 2 }}>
            <AlertTitle>No Store Selected</AlertTitle>
            Please select a store from the header dropdown to view and manage its inventory.
          </Alert>
        ) : (
          <StoreInventory storeId={selectedStoreId} />
        )}
      </Box>
    </Container>
  )
}
