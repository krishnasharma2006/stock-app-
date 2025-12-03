import React from 'react'
import AppBar from '@mui/material/AppBar'
import Toolbar from '@mui/material/Toolbar'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Avatar from '@mui/material/Avatar'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import ListItemText from '@mui/material/ListItemText'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Box from '@mui/material/Box'
import Drawer from '@mui/material/Drawer'
import List from '@mui/material/List'
import ListItem from '@mui/material/ListItem'
import ListItemIcon from '@mui/material/ListItemIcon'
import MenuIcon from '@mui/icons-material/Menu'
import DashboardIcon from '@mui/icons-material/Dashboard'
import InventoryIcon from '@mui/icons-material/Inventory'
import MenuBookIcon from '@mui/icons-material/MenuBook'
import PeopleIcon from '@mui/icons-material/People'
import ContactsIcon from '@mui/icons-material/Contacts'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useTheme } from '@mui/material/styles'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { useSelectedStore } from '../SelectedStoreProvider'
import FormControl from '@mui/material/FormControl'
import InputLabel from '@mui/material/InputLabel'
import Select from '@mui/material/Select'
import { getAuth } from '../firebaseConfig'

export default function Header() {
  const { user, userProfile, isOwner, isStaff } = useAuth()
  const navigate = useNavigate()
  const [anchorEl, setAnchorEl] = React.useState(null)
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false)
  
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('md'))

  function handleMenuOpen(e) {
    setAnchorEl(e.currentTarget)
  }
  function handleMenuClose() {
    setAnchorEl(null)
  }

  async function handleLogout() {
    try {
      const auth = getAuth()
      await auth.signOut()
      handleMenuClose()
      setMobileMenuOpen(false)
      navigate('/auth')
    } catch (e) {
      console.error('logout failed', e)
    }
  }

  const displayName = userProfile?.firstName 
    ? `${userProfile.firstName} ${userProfile.lastName}`
    : user?.displayName || user?.email?.split('@')[0]
  
  const { selectedStoreId, setSelectedStoreId, stores } = useSelectedStore()

  function handleStoreChange(e) {
    setSelectedStoreId(e.target.value || null)
  }

  const navItems = [
    { label: 'Dashboard', path: '/', icon: <DashboardIcon /> },
    { label: 'Inventory', path: '/inventory', icon: <InventoryIcon /> },
    { label: 'Recipes', path: '/recipes', icon: <MenuBookIcon /> },
    ...(isOwner ? [
      { label: 'Contacts', path: '/contacts', icon: <ContactsIcon /> },
      { label: 'Staff', path: '/staff-management', icon: <PeopleIcon /> }
    ] : [])
  ]

  const mobileDrawer = (
    <Box sx={{ width: 280, pt: 2 }}>
      <Box sx={{ px: 2, pb: 2, borderBottom: '1px solid #eee' }}>
        <Typography variant="h6" fontWeight="bold">📦 Stock App</Typography>
        {userProfile && (
          <Chip 
            label={userProfile.role} 
            size="small" 
            color={isOwner ? "primary" : "secondary"}
            sx={{ mt: 1 }}
          />
        )}
      </Box>
      
      {/* Store selector in drawer for mobile */}
      {user && (isOwner || (isStaff && stores.length > 0)) && (
        <Box sx={{ p: 2, borderBottom: '1px solid #eee' }}>
          <FormControl fullWidth size="small">
            <InputLabel>Store</InputLabel>
            <Select
              value={selectedStoreId || ''}
              onChange={handleStoreChange}
              label="Store"
            >
              {isOwner && <MenuItem value="">-- Select Store --</MenuItem>}
              {stores.map((s) => (
                <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>
      )}
      
      <List>
        {navItems.map((item) => (
          <ListItem 
            button 
            key={item.path}
            component={RouterLink}
            to={item.path}
            onClick={() => setMobileMenuOpen(false)}
            sx={{ py: 1.5 }}
          >
            <ListItemIcon>{item.icon}</ListItemIcon>
            <ListItemText primary={item.label} />
          </ListItem>
        ))}
      </List>
      
      <Divider />
      
      <List>
        <ListItem 
          button 
          component={RouterLink}
          to="/profile"
          onClick={() => setMobileMenuOpen(false)}
        >
          <ListItemIcon>
            <Avatar sx={{ width: 32, height: 32 }}>
              {(displayName || '').charAt(0).toUpperCase()}
            </Avatar>
          </ListItemIcon>
          <ListItemText 
            primary={displayName}
            secondary={user?.email}
          />
        </ListItem>
        <ListItem button onClick={handleLogout} sx={{ color: 'error.main' }}>
          <ListItemText primary="Logout" />
        </ListItem>
      </List>
    </Box>
  )

  return (
    <AppBar
      position="static"
      elevation={0}
      sx={{
        background: isOwner 
          ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
          : 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
        boxShadow: '0 4px 20px rgba(102, 126, 234, 0.3)'
      }}
    >
      <Toolbar sx={{ py: 1, minHeight: { xs: 56, sm: 64 } }}>
        {/* Mobile menu button */}
        {isMobile && user && (
          <IconButton
            color="inherit"
            edge="start"
            onClick={() => setMobileMenuOpen(true)}
            sx={{ mr: 1 }}
          >
            <MenuIcon />
          </IconButton>
        )}
        
        <Typography
          variant="h5"
          component="div"
          sx={{
            flexGrow: 1,
            fontWeight: 'bold',
            letterSpacing: 1,
            fontSize: { xs: '1.1rem', sm: '1.5rem' }
          }}
        >
          📦 {isMobile ? 'Stock' : 'Stock App'}
        </Typography>
        
        {/* Desktop navigation */}
        {user && !isMobile && (
          <>
            <Button
              color="inherit"
              component={RouterLink}
              to="/"
              sx={{ mx: 0.5, fontWeight: 500, '&:hover': { bgcolor: 'rgba(255,255,255,0.1)' } }}
            >
              Dashboard
            </Button>
            <Button
              color="inherit"
              component={RouterLink}
              to="/inventory"
              sx={{ mx: 0.5, fontWeight: 500, '&:hover': { bgcolor: 'rgba(255,255,255,0.1)' } }}
            >
              Inventory
            </Button>
            <Button
              color="inherit"
              component={RouterLink}
              to="/recipes"
              sx={{ mx: 0.5, fontWeight: 500, '&:hover': { bgcolor: 'rgba(255,255,255,0.1)' } }}
            >
              Recipes
            </Button>
            {userProfile && isOwner && (
              <>
                <Button
                  color="inherit"
                  component={RouterLink}
                  to="/contacts"
                  sx={{ mx: 0.5, fontWeight: 500, '&:hover': { bgcolor: 'rgba(255,255,255,0.1)' } }}
                >
                  Contacts
                </Button>
                <Button
                  color="inherit"
                  component={RouterLink}
                  to="/staff-management"
                  sx={{ mx: 0.5, fontWeight: 500, '&:hover': { bgcolor: 'rgba(255,255,255,0.1)' } }}
                >
                  Staff
                </Button>
              </>
            )}
          </>
        )}
        
        {/* Desktop store selector */}
        {user && !isMobile && (isOwner || (isStaff && stores.length > 0)) && (
          <FormControl
            variant="standard"
            sx={{
              ml: 2,
              minWidth: 180,
              '& .MuiInput-underline:before': { borderBottomColor: 'rgba(255,255,255,0.5)' },
              '& .MuiInput-underline:hover:before': { borderBottomColor: 'rgba(255,255,255,0.8)' },
              '& .MuiInput-underline:after': { borderBottomColor: 'white' }
            }}
          >
            <InputLabel id="store-select-label" sx={{ color: 'rgba(255,255,255,0.8)' }}>
              Store
            </InputLabel>
            <Select
              labelId="store-select-label"
              value={selectedStoreId || ''}
              onChange={handleStoreChange}
              label="Store"
              sx={{ color: 'white' }}
            >
              {isOwner && <MenuItem value="">-- Select Store --</MenuItem>}
              {stores.map((s) => (
                <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>
              ))}
            </Select>
          </FormControl>
        )}
        
        {/* Show message for staff with no assigned stores - desktop only */}
        {user && !isMobile && isStaff && stores.length === 0 && (
          <Chip 
            label="No stores assigned"
            sx={{ 
              ml: 2, 
              bgcolor: 'rgba(255,255,255,0.2)', 
              color: 'white',
              fontWeight: 500
            }}
          />
        )}
        
        {/* User avatar - desktop */}
        {user && !isMobile ? (
          <>
            <IconButton
              color="inherit"
              onClick={handleMenuOpen}
              sx={{
                ml: 2,
                '&:hover': { bgcolor: 'rgba(255,255,255,0.1)' }
              }}
            >
              <Avatar
                sx={{
                  width: 36,
                  height: 36,
                  bgcolor: 'rgba(255,255,255,0.2)',
                  fontWeight: 'bold'
                }}
              >
                {(displayName || '').charAt(0).toUpperCase()}
              </Avatar>
            </IconButton>
            <Menu
              anchorEl={anchorEl}
              open={Boolean(anchorEl)}
              onClose={handleMenuClose}
              PaperProps={{
                sx: {
                  borderRadius: 2,
                  mt: 1,
                  minWidth: 220
                }
              }}
            >
              <MenuItem component={RouterLink} to="/profile" onClick={handleMenuClose}>
                <ListItemText 
                  primary={displayName} 
                  secondary={user.email}
                />
                {userProfile?.role && (
                  <Chip 
                    label={userProfile.role} 
                    size="small" 
                    color={isOwner ? "primary" : "secondary"}
                    sx={{ ml: 1 }}
                  />
                )}
              </MenuItem>
              {isOwner && (
                <>
                  <Divider />
                  <MenuItem component={RouterLink} to="/staff-management" onClick={handleMenuClose}>
                    <ListItemText primary="Manage Staff" />
                  </MenuItem>
                  <MenuItem component={RouterLink} to="/analytics" onClick={handleMenuClose}>
                    <ListItemText primary="Analytics" />
                  </MenuItem>
                </>
              )}
              <Divider />
              <MenuItem onClick={handleLogout} sx={{ color: 'error.main' }}>
                Logout
              </MenuItem>
            </Menu>
          </>
        ) : user && isMobile ? (
          // Mobile: just show avatar that opens drawer
          <IconButton
            color="inherit"
            onClick={() => setMobileMenuOpen(true)}
          >
            <Avatar
              sx={{
                width: 32,
                height: 32,
                bgcolor: 'rgba(255,255,255,0.2)',
                fontWeight: 'bold',
                fontSize: '0.9rem'
              }}
            >
              {(displayName || '').charAt(0).toUpperCase()}
            </Avatar>
          </IconButton>
        ) : (
          <Button
            color="inherit"
            component={RouterLink}
            to="/auth"
            sx={{
              fontWeight: 600,
              px: { xs: 2, sm: 3 },
              bgcolor: 'rgba(255,255,255,0.2)',
              '&:hover': { bgcolor: 'rgba(255,255,255,0.3)' },
              fontSize: { xs: '0.8rem', sm: '0.875rem' }
            }}
          >
            Login
          </Button>
        )}
      </Toolbar>
      
      {/* Mobile drawer */}
      <Drawer
        anchor="left"
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      >
        {mobileDrawer}
      </Drawer>
    </AppBar>
  )
}
