import React, { createContext, useContext, useEffect, useState } from 'react'
import { initFirebase, getFirestore } from './firebaseConfig'
import { collection, query, where, onSnapshot, documentId } from 'firebase/firestore'
import { useAuth } from './auth/AuthProvider'

const SelectedStoreContext = createContext({ selectedStoreId: null, setSelectedStoreId: () => {}, stores: [] })

export function SelectedStoreProvider({ children }) {
  const { user, userProfile, isOwner, isStaff } = useAuth()
  const [selectedStoreId, setSelectedStoreId] = useState(() => {
    try {
      return localStorage.getItem('selectedStoreId')
    } catch (e) {
      return null
    }
  })
  const [stores, setStores] = useState([])

  useEffect(() => {
    if (!user) return
    initFirebase()
    const db = getFirestore()
    
    let unsub = () => {}
    
    if (isOwner) {
      // Owner can see all their stores
      const q = query(collection(db, 'stores'), where('ownerId', '==', user.uid))
      unsub = onSnapshot(q, (snap) => {
        const arr = []
        snap.forEach((d) => arr.push({ id: d.id, ...d.data() }))
        setStores(arr)
        // if selectedStoreId is not set, pick first store
        if (!selectedStoreId && arr.length > 0) {
          setSelectedStoreId((prev) => prev || arr[0].id)
        }
      })
    } else if (isStaff && userProfile?.assignedStores?.length > 0) {
      // Staff can only see their assigned stores
      // Firestore 'in' queries support up to 10 values
      const assignedStores = userProfile.assignedStores.slice(0, 10)
      const q = query(collection(db, 'stores'), where(documentId(), 'in', assignedStores))
      unsub = onSnapshot(q, (snap) => {
        const arr = []
        snap.forEach((d) => arr.push({ id: d.id, ...d.data() }))
        setStores(arr)
        // if selectedStoreId is not set or not in assigned stores, pick first store
        if (arr.length > 0) {
          const currentIsValid = arr.some(s => s.id === selectedStoreId)
          if (!currentIsValid) {
            setSelectedStoreId(arr[0].id)
          }
        }
      })
    } else if (isStaff) {
      // Staff with no assigned stores
      setStores([])
    }
    
    return () => unsub()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, isOwner, isStaff, userProfile?.assignedStores])

  useEffect(() => {
    try {
      if (selectedStoreId) localStorage.setItem('selectedStoreId', selectedStoreId)
      else localStorage.removeItem('selectedStoreId')
    } catch (e) {}
  }, [selectedStoreId])

  return (
    <SelectedStoreContext.Provider value={{ selectedStoreId, setSelectedStoreId, stores }}>
      {children}
    </SelectedStoreContext.Provider>
  )
}

export function useSelectedStore() {
  return useContext(SelectedStoreContext)
}

export default SelectedStoreProvider
