import React from 'react'
import { useParams, Link } from 'react-router-dom'
import Container from '@mui/material/Container'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'

export default function StoreDashboard() {
  const { storeId } = useParams()

  return (
    <Container>
      <Box sx={{ my: 4 }}>
        <Typography variant="h4">Store Dashboard</Typography>
        <Typography sx={{ mb: 2 }}>Store ID: {storeId}</Typography>

        <Box>
          <Button component={Link} to={`/store/${storeId}/inventory`} variant="outlined" sx={{ mr: 2 }}>Inventory</Button>
          <Button component={Link} to={`/store/${storeId}/recipes`} variant="outlined" sx={{ mr: 2 }}>Recipes</Button>
          <Button component={Link} to={`/store/${storeId}/alerts`} variant="outlined">Alerts</Button>
        </Box>
      </Box>
    </Container>
  )
}
