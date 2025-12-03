import React, { createContext, useContext, useEffect, useState } from 'react'
import { onAuthStateChanged, signOut } from 'firebase/auth'
import { doc, getDoc, onSnapshot } from 'firebase/firestore'
import { initFirebase, getAuth, getFirestore } from '../firebaseConfig'
import { useNavigate, useLocation } from 'react-router-dom'

const AuthContext = createContext({ 
  user: null, 
  userProfile: null, 
  isOwner: false, 
  isStaff: false,
  loading: true
})

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [userProfile, setUserProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    initFirebase()
    const auth = getAuth()
    const db = getFirestore()
    
    let profileUnsub = null
    
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u)
      
      // Clean up previous profile subscription
      if (profileUnsub) {
        profileUnsub()
        profileUnsub = null
      }
      
      if (u) {
        // Listen to user profile changes
        const userDocRef = doc(db, 'users', u.uid)
        profileUnsub = onSnapshot(userDocRef, async (docSnap) => {
          if (docSnap.exists()) {
            const profileData = docSnap.data()
            setUserProfile(profileData)
          } else {
            // User profile doesn't exist (was deleted by owner)
            // Sign them out
            setUserProfile(null)
            try {
              await signOut(auth)
              alert('Your account has been removed by the business owner. Please contact them for assistance.')
            } catch (err) {
              console.error('Error signing out removed user:', err)
            }
          }
          setLoading(false)
        }, (error) => {
          console.error('Error fetching user profile:', error)
          setUserProfile(null)
          setLoading(false)
        })
      } else {
        setUserProfile(null)
        setLoading(false)
      }
    })
    
    return () => {
      unsub()
      if (profileUnsub) {
        profileUnsub()
      }
    }
  }, [])

  const isOwner = userProfile?.role === 'owner'
  const isStaff = userProfile?.role === 'staff'

  return (
    <AuthContext.Provider value={{ 
      user, 
      userProfile, 
      isOwner, 
      isStaff,
      loading 
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
