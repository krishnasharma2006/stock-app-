import React from 'react'
import { Routes, Route } from 'react-router-dom'
import CssBaseline from '@mui/material/CssBaseline'
import { AuthProvider } from './auth/AuthProvider'
import { RoleBasedRoute, UnauthorizedPage } from './auth/RoleBasedRoute'
import SelectedStoreProvider from './SelectedStoreProvider'
import Header from './layout/Header'
import Dashboard from './pages/Dashboard'
import MainInventory from './pages/Inventory/MainInventory'
import Auth from './pages/Auth/Auth'
import Profile from './pages/Auth/Profile'
import ProfileSetup from './pages/Auth/ProfileSetup'
import StoreDashboard from './pages/Store/StoreDashboard'
import StoreInventory from './pages/Store/Inventory'
import Recipes from './pages/Recipes/Recipes'
import StaffManagement from './pages/StaffManagement'
import Contacts from './pages/Contacts/Contacts'
import RequireAuth from './auth/RequireAuth'

export default function App() {
  return (
    <div className="app">
      <CssBaseline />
      <AuthProvider>
        <SelectedStoreProvider>
          <Header />
        <Routes>
          {/* Public Routes */}
          <Route path="/auth" element={<Auth />} />
          <Route path="/auth/login" element={<Auth />} />
          <Route path="/auth/register" element={<Auth />} />
          <Route path="/auth/profile-setup" element={<ProfileSetup />} />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />
          
          {/* Protected Routes */}
          <Route path="/" element={
            <RequireAuth>
              <Dashboard />
            </RequireAuth>
          } />
          <Route path="/inventory" element={
            <RequireAuth>
              <RoleBasedRoute allowedRoles={['owner', 'staff']}>
                <MainInventory />
              </RoleBasedRoute>
            </RequireAuth>
          } />
          <Route path="/recipes" element={
            <RequireAuth>
              <RoleBasedRoute allowedRoles={['owner', 'staff']}>
                <Recipes />
              </RoleBasedRoute>
            </RequireAuth>
          } />
          <Route path="/staff-management" element={
            <RequireAuth>
              <RoleBasedRoute requireOwner={true}>
                <StaffManagement />
              </RoleBasedRoute>
            </RequireAuth>
          } />
          <Route path="/analytics" element={
            <RequireAuth>
              <RoleBasedRoute requireOwner={true}>
                <div>Analytics Page (Coming Soon)</div>
              </RoleBasedRoute>
            </RequireAuth>
          } />
          <Route path="/contacts" element={
            <RequireAuth>
              <RoleBasedRoute requireOwner={true}>
                <Contacts />
              </RoleBasedRoute>
            </RequireAuth>
          } />
          <Route path="/profile" element={
            <RequireAuth>
              <Profile />
            </RequireAuth>
          } />
          <Route path="/store/:storeId/*" element={
            <RequireAuth>
              <RoleBasedRoute allowedRoles={['owner', 'staff']}>
                <StoreDashboard />
              </RoleBasedRoute>
            </RequireAuth>
          } />
          <Route path="/store/:storeId/inventory" element={
            <RequireAuth>
              <RoleBasedRoute allowedRoles={['owner', 'staff']}>
                <StoreInventory />
              </RoleBasedRoute>
            </RequireAuth>
          } />
        </Routes>
        </SelectedStoreProvider>
      </AuthProvider>
    </div>
  )
}
