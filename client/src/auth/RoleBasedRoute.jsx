import React from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from './AuthProvider'
import Container from '@mui/material/Container'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Alert from '@mui/material/Alert'
import CircularProgress from '@mui/material/CircularProgress'

export function RoleBasedRoute({ 
  children, 
  allowedRoles = [], 
  requireOwner = false, 
  requireStaff = false,
  fallbackPath = '/unauthorized'
}) {
  const { user, userProfile, isOwner, isStaff, loading } = useAuth()

  // Show loading while checking auth
  if (loading) {
    return (
      <Container>
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
          <CircularProgress />
        </Box>
      </Container>
    )
  }

  // Redirect if not authenticated
  if (!user) {
    return <Navigate to="/auth/login" replace />
  }

  // Redirect if user profile doesn't exist
  if (!userProfile) {
    return <Navigate to="/auth/profile-setup" replace />
  }

  // Check role-based permissions
  const hasAccess = () => {
    if (requireOwner && !isOwner) return false
    if (requireStaff && !isStaff) return false
    if (allowedRoles.length > 0 && !allowedRoles.includes(userProfile.role)) return false
    return true
  }

  if (!hasAccess()) {
    return <Navigate to={fallbackPath} replace />
  }

  return children
}

export function UnauthorizedPage() {
  const { userProfile } = useAuth()

  return (
    <Container maxWidth="sm">
      <Box sx={{ mt: 8, textAlign: 'center' }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Access Denied
        </Typography>
        <Alert severity="warning" sx={{ mt: 3 }}>
          <Typography variant="body1">
            You don't have permission to access this page. 
            {userProfile?.role === 'staff' && ' Contact your business owner for access.'}
          </Typography>
        </Alert>
      </Box>
    </Container>
  )
}