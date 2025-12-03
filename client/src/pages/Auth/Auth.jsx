import React from 'react'
import Container from '@mui/material/Container'
import Tabs from '@mui/material/Tabs'
import Tab from '@mui/material/Tab'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import Login from './Login'
import Register from './Register'

export default function Auth() {
  const [tab, setTab] = React.useState(0)

  return (
    <Box
      sx={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        py: 4
      }}
    >
      <Container maxWidth="sm">
        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <Typography variant="h2" fontWeight="bold" color="white" gutterBottom>
            📦 Stock App
          </Typography>
          <Typography variant="h6" color="white" sx={{ opacity: 0.9 }}>
            Manage your inventory with ease
          </Typography>
        </Box>

        <Card
          sx={{
            borderRadius: 3,
            boxShadow: '0 10px 40px rgba(0,0,0,0.3)'
          }}
        >
          <CardContent sx={{ p: 4 }}>
            <Tabs
              value={tab}
              onChange={(_, v) => setTab(v)}
              aria-label="auth tabs"
              centered
              sx={{
                mb: 3,
                '& .MuiTab-root': {
                  fontWeight: 600,
                  fontSize: '1rem'
                }
              }}
            >
              <Tab label="Sign In" />
              <Tab label="Sign Up" />
            </Tabs>
            <Box>
              {tab === 0 ? <Login /> : <Register />}
            </Box>
          </CardContent>
        </Card>
      </Container>
    </Box>
  )
}
