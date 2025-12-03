import React, { useEffect, useState, useCallback } from 'react'
import { 
  Text, 
  View, 
  TextInput, 
  TouchableOpacity, 
  TouchableWithoutFeedback,
  StyleSheet, 
  ScrollView, 
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Modal,
  Dimensions,
  RefreshControl
} from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { LinearGradient } from 'expo-linear-gradient'
import * as Clipboard from 'expo-clipboard'

const { width } = Dimensions.get('window')

// Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyDB9J7r4GEokO_dcSOAcGZbbIF3qPBr2x4",
  authDomain: "artisanstock-21dc6.firebaseapp.com",
  projectId: "artisanstock-21dc6",
  storageBucket: "artisanstock-21dc6.firebasestorage.app",
  messagingSenderId: "933645651880",
  appId: "1:933645651880:android:09d1e8c4c588a89365979d"
}

// Lazy load Firebase to avoid initialization errors
let firebase = null
let auth = null
let db = null

function initFirebase() {
  if (!firebase) {
    firebase = require('firebase/compat/app').default
    require('firebase/compat/auth')
    require('firebase/compat/firestore')
    
    if (!firebase.apps.length) {
      firebase.initializeApp(firebaseConfig)
    }
    auth = firebase.auth()
    db = firebase.firestore()
  }
  return { firebase, auth, db }
}

// Luxury Noir Color Palette - Refined & Cohesive
const lightTheme = {
  primary: '#2C3E50',
  primaryDark: '#1A252F',
  primaryLight: '#34495E',
  accent: '#D4AF37',
  accentMuted: '#B8960C',
  success: '#27AE60',
  successLight: '#2ECC71',
  successMuted: '#1E8449',
  warning: '#F39C12',
  warningMuted: '#D68910',
  error: '#C0392B',
  errorMuted: '#922B21',
  background: '#F8F9FA',
  surface: '#FFFFFF',
  card: '#FFFFFF',
  elevated: '#F1F2F6',
  text: '#1A1A1A',
  textSecondary: '#666666',
  textMuted: '#999999',
  textLight: '#888888',
  border: '#E8E8E8',
  borderLight: '#F0F0F0',
  shadow: 'rgba(0,0,0,0.1)',
  headerBg: '#1E272E',
  navBg: '#FFFFFF',
  inputBg: '#F5F6FA',
  overlay: 'rgba(0,0,0,0.5)',
}

const darkTheme = {
  primary: '#D4AF37',
  primaryDark: '#B8960C',
  primaryLight: '#E5C158',
  accent: '#D4AF37',
  accentMuted: '#B8960C',
  success: '#2ECC71',
  successLight: '#58D68D',
  successMuted: '#27AE60',
  warning: '#F1C40F',
  warningMuted: '#D4AC0D',
  error: '#E74C3C',
  errorMuted: '#C0392B',
  background: '#121212',
  surface: '#1E1E1E',
  card: '#252525',
  elevated: '#2D2D2D',
  text: '#FFFFFF',
  textSecondary: '#A0A0A0',
  textMuted: '#666666',
  textLight: '#888888',
  border: '#2A2A2A',
  borderLight: '#333333',
  shadow: 'rgba(0,0,0,0.3)',
  headerBg: '#1A1A1A',
  navBg: '#1A1A1A',
  inputBg: '#2D2D2D',
  overlay: 'rgba(0,0,0,0.7)',
}

// Default colors (will be overridden by theme)
let colors = { ...lightTheme }

// Gradient Button Component
function GradientButton({ onPress, title, colors: gradColors, style, disabled, loading }) {
  const bgColor = gradColors?.[0] || colors.primary
  return (
    <TouchableOpacity onPress={onPress} disabled={disabled || loading} style={style}>
      <View style={[styles.gradientButton, { backgroundColor: bgColor }, disabled && { opacity: 0.6 }]}>
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.gradientButtonText}>{title}</Text>
        )}
      </View>
    </TouchableOpacity>
  )
}

// Premium Card Component
function PremiumCard({ children, style, gradient }) {
  if (gradient) {
    return (
      <View style={[styles.premiumCard, { backgroundColor: gradient[0] || colors.primary }, style]}>
        {children}
      </View>
    )
  }
  return <View style={[styles.card, style]}>{children}</View>
}

// Stat Card Component
function StatCard({ title, value, icon, gradient }) {
  const bgColor = gradient?.[0] || colors.primary
  return (
    <View style={[styles.statCard, { backgroundColor: bgColor }]}>
      <Text style={styles.statIcon}>{icon}</Text>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statTitle}>{title}</Text>
    </View>
  )
}

// Alert Badge Component
function AlertBadge({ count, type }) {
  const bgColor = type === 'warning' ? colors.warning : colors.error
  return (
    <View style={[styles.alertBadge, { backgroundColor: bgColor }]}>
      <Text style={styles.alertBadgeText}>{count}</Text>
    </View>
  )
}

// Auth Screen with Role Selection (Owner/Staff)
function AuthScreen({ onLogin, onLoginWithProfile }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [mode, setMode] = useState('login') // login, register
  const [role, setRole] = useState('') // owner, staff
  const [organizationName, setOrganizationName] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit() {
    if (!email || !password) {
      Alert.alert('Error', 'Please enter email and password')
      return
    }
    
    if (mode === 'register') {
      if (!firstName || !lastName) {
        Alert.alert('Error', 'Please enter your first and last name')
        return
      }
      if (!role) {
        Alert.alert('Error', 'Please select a role')
        return
      }
      if (role === 'owner' && !organizationName) {
        Alert.alert('Error', 'Organization name is required for owners')
        return
      }
      if (role === 'staff' && !inviteCode) {
        Alert.alert('Error', 'Invite code is required for staff members')
        return
      }
    }
    
    setLoading(true)
    try {
      const { firebase, auth, db } = initFirebase()
      
      if (mode === 'login') {
        // Login flow
        const result = await auth.signInWithEmailAndPassword(email, password)
        
        // Get user profile to check role
        const userDoc = await db.collection('users').doc(result.user.uid).get()
        if (userDoc.exists) {
          const profile = userDoc.data()
          onLoginWithProfile(result.user, profile)
        } else {
          // No profile - old account, treat as owner
          onLoginWithProfile(result.user, { role: 'owner' })
        }
      } else {
        // Register flow
        let user = null
        
        try {
          const userCredential = await auth.createUserWithEmailAndPassword(email, password)
          user = userCredential.user
        } catch (createError) {
          if (createError.code === 'auth/email-already-in-use') {
            Alert.alert('Error', 'This email is already registered. Please login instead.')
            setLoading(false)
            return
          }
          throw createError
        }
        
        // Create user profile
        const userProfile = {
          uid: user.uid,
          email: user.email,
          firstName,
          lastName,
          role,
          createdAt: firebase.firestore.FieldValue.serverTimestamp(),
          updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
          active: true
        }
        
        if (role === 'owner') {
          userProfile.organizationName = organizationName
          userProfile.isOrganizationCreator = true
        }
        
        if (role === 'staff') {
          // Validate invite code
          const inviteSnapshot = await db.collection('invites')
            .where('inviteCode', '==', inviteCode)
            .where('status', '==', 'pending')
            .get()
          
          if (inviteSnapshot.empty) {
            Alert.alert('Error', 'Invalid or expired invite code')
            // Delete the newly created account
            await user.delete()
            setLoading(false)
            return
          }
          
          const inviteDoc = inviteSnapshot.docs[0]
          const inviteData = inviteDoc.data()
          
          // Add organization info to profile (handle undefined values)
          if (inviteData.organizationName) {
            userProfile.organizationName = inviteData.organizationName
          }
          userProfile.organizationId = inviteData.organizationId || inviteData.createdBy
          userProfile.invitedBy = inviteData.createdBy
          userProfile.assignedStores = inviteData.assignedStores || []
          userProfile.assignedStoreNames = inviteData.assignedStoreNames || []
          
          // Mark invite as used
          await db.collection('invites').doc(inviteDoc.id).update({
            status: 'accepted',
            usedAt: firebase.firestore.FieldValue.serverTimestamp(),
            usedBy: user.uid
          })
        }
        
        await db.collection('users').doc(user.uid).set(userProfile)
        onLoginWithProfile(user, userProfile)
      }
    } catch (e) {
      Alert.alert('Error', e.message)
    } finally {
      setLoading(false)
    }
  }

  function resetForm() {
    setFirstName('')
    setLastName('')
    setRole('')
    setOrganizationName('')
    setInviteCode('')
  }

  return (
    <KeyboardAvoidingView style={styles.authContainer} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <View style={[styles.authGradient, { backgroundColor: colors.primary }]}>
        <ScrollView contentContainerStyle={styles.authScrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.authCard}>
            <Text style={styles.authLogo}>📦</Text>
            <Text style={styles.authTitle}>{mode === 'login' ? 'Welcome Back' : 'Create Account'}</Text>
            <Text style={styles.authSubtitle}>
              {mode === 'login' 
                ? 'Sign in to manage your inventory' 
                : 'Join as an owner or staff member'}
            </Text>
            
            {/* Register Only: Name Fields */}
            {mode === 'register' && (
              <View style={styles.nameRow}>
                <View style={[styles.inputContainer, { flex: 1, marginRight: 8 }]}>
                  <TextInput
                    style={styles.authInput}
                    placeholder="First Name"
                    placeholderTextColor="#999"
                    value={firstName}
                    onChangeText={setFirstName}
                  />
                </View>
                <View style={[styles.inputContainer, { flex: 1 }]}>
                  <TextInput
                    style={styles.authInput}
                    placeholder="Last Name"
                    placeholderTextColor="#999"
                    value={lastName}
                    onChangeText={setLastName}
                  />
                </View>
              </View>
            )}
            
            <View style={styles.inputContainer}>
              <Text style={styles.inputIcon}>✉️</Text>
              <TextInput
                style={styles.authInput}
                placeholder="Email"
                placeholderTextColor="#999"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
              />
            </View>
            
            <View style={styles.inputContainer}>
              <Text style={styles.inputIcon}>🔒</Text>
              <TextInput
                style={styles.authInput}
                placeholder="Password"
                placeholderTextColor="#999"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />
            </View>
            
            {/* Register Only: Role Selection */}
            {mode === 'register' && (
              <>
                <Text style={styles.roleLabel}>Select Your Role</Text>
                <View style={styles.roleOptions}>
                  <TouchableOpacity
                    style={[styles.roleCard, role === 'owner' && styles.roleCardActive]}
                    onPress={() => setRole('owner')}
                  >
                    <View style={[styles.roleCardGradient, { backgroundColor: role === 'owner' ? colors.primary : '#f8f9fa' }]}>
                      <Text style={styles.roleIcon}>👔</Text>
                      <Text style={[styles.roleTitle, role === 'owner' && styles.roleTitleActive]}>Business Owner</Text>
                      <Text style={[styles.roleDesc, role === 'owner' && styles.roleDescActive]}>
                        Create & manage your business
                      </Text>
                    </View>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={[styles.roleCard, role === 'staff' && styles.roleCardActive]}
                    onPress={() => setRole('staff')}
                  >
                    <View style={[styles.roleCardGradient, { backgroundColor: role === 'staff' ? colors.success : '#f8f9fa' }]}>
                      <Text style={styles.roleIcon}>👷</Text>
                      <Text style={[styles.roleTitle, role === 'staff' && styles.roleTitleActive]}>Staff Member</Text>
                      <Text style={[styles.roleDesc, role === 'staff' && styles.roleDescActive]}>
                        Join with an invite code
                      </Text>
                    </View>
                  </TouchableOpacity>
                </View>
                
                {/* Owner: Organization Name */}
                {role === 'owner' && (
                  <View style={styles.inputContainer}>
                    <Text style={styles.inputIcon}>🏢</Text>
                    <TextInput
                      style={styles.authInput}
                      placeholder="Organization/Business Name"
                      placeholderTextColor="#999"
                      value={organizationName}
                      onChangeText={setOrganizationName}
                    />
                  </View>
                )}
                
                {/* Staff: Invite Code */}
                {role === 'staff' && (
                  <View style={styles.inputContainer}>
                    <Text style={styles.inputIcon}>🎟️</Text>
                    <TextInput
                      style={[styles.authInput, { letterSpacing: 2, fontWeight: '700' }]}
                      placeholder="Enter Invite Code"
                      placeholderTextColor="#999"
                      value={inviteCode}
                      onChangeText={(v) => setInviteCode(v.toUpperCase())}
                      autoCapitalize="characters"
                      maxLength={8}
                    />
                  </View>
                )}
              </>
            )}
            
            <GradientButton
              onPress={handleSubmit}
              title={mode === 'login' ? 'Sign In' : 'Create Account'}
              loading={loading}
              disabled={loading}
              colors={[colors.success, colors.successLight]}
              style={{ marginTop: 10 }}
            />
            
            <TouchableOpacity onPress={() => {
              setMode(mode === 'login' ? 'register' : 'login')
              resetForm()
            }}>
              <Text style={styles.switchText}>
                {mode === 'login' ? "Don't have an account? Register" : 'Already have an account? Sign In'}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  )
}

// Main App
export default function App() {
  const [user, setUser] = useState(null)
  const [userProfile, setUserProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [stores, setStores] = useState([])
  const [selectedStore, setSelectedStore] = useState(null)
  const [items, setItems] = useState([])
  const [newStoreName, setNewStoreName] = useState('')
  const [view, setView] = useState('dashboard')
  const [error, setError] = useState(null)
  const [refreshing, setRefreshing] = useState(false)
  
  // Theme state
  const [isDarkMode, setIsDarkMode] = useState(false)
  const theme = isDarkMode ? darkTheme : lightTheme
  
  // Inventory form states
  const [showAddItem, setShowAddItem] = useState(false)
  const [newItemName, setNewItemName] = useState('')
  const [newItemQty, setNewItemQty] = useState('')
  const [newItemUnit, setNewItemUnit] = useState('pcs')
  const [newItemCost, setNewItemCost] = useState('')
  const [newItemExpiry, setNewItemExpiry] = useState('')
  
  // Edit states
  const [editingItem, setEditingItem] = useState(null)
  const [editValues, setEditValues] = useState({})
  
  // Currency
  const [currency, setCurrency] = useState('INR')
  
  // Recipe states
  const [recipes, setRecipes] = useState([])
  const [showAddRecipe, setShowAddRecipe] = useState(false)
  const [newRecipeName, setNewRecipeName] = useState('')
  const [newRecipeIngredients, setNewRecipeIngredients] = useState([{ name: '', quantity: '', unit: '' }])
  
  // Recipe Production states (Staff feature)
  const [selectedProductionRecipe, setSelectedProductionRecipe] = useState(null)
  const [productionQuantity, setProductionQuantity] = useState('1')
  const [producing, setProducing] = useState(false)
  
  // Contacts states
  const [contacts, setContacts] = useState([])
  const [showAddContact, setShowAddContact] = useState(false)
  const [editingContact, setEditingContact] = useState(null)
  const [contactForm, setContactForm] = useState({ name: '', phone: '', email: '', location: '', supplies: '', notes: '', pricingTier: 'standard', deliverySpeed: 'standard' })
  
  // AI Procurement states
  const [shoppingList, setShoppingList] = useState([])
  const [showOrderPlanner, setShowOrderPlanner] = useState(false)
  const [orderPlanRecipes, setOrderPlanRecipes] = useState([])
  const [urgencyMode, setUrgencyMode] = useState('standard')
  const [supplierOrders, setSupplierOrders] = useState([])
  const [showAIProcurement, setShowAIProcurement] = useState(false)
  const [customIngredientName, setCustomIngredientName] = useState('')
  const [customIngredientQty, setCustomIngredientQty] = useState('')
  const [customIngredientUnit, setCustomIngredientUnit] = useState('pcs')
  const [copiedOrderText, setCopiedOrderText] = useState('')
  const [showUnitPicker, setShowUnitPicker] = useState(null)
  const [showOrderListModal, setShowOrderListModal] = useState(false)
  const [selectedOrderForList, setSelectedOrderForList] = useState(null)
  
  // Profile states
  const [displayName, setDisplayName] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)
  
  // Staff states (owner only)
  const [staffMembers, setStaffMembers] = useState([])
  const [pendingInvites, setPendingInvites] = useState([])
  const [showInviteModal, setShowInviteModal] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [selectedStoresForInvite, setSelectedStoresForInvite] = useState([])
  const [generatedInviteCode, setGeneratedInviteCode] = useState(null)
  const [editStaffModal, setEditStaffModal] = useState(null)
  const [editStoresSelection, setEditStoresSelection] = useState([])

  // Helper to check if user is owner
  const isOwner = userProfile?.role === 'owner' || (!userProfile?.role && user)
  const isStaff = userProfile?.role === 'staff'

  // Handler for login with profile
  const handleLoginWithProfile = (loggedInUser, profile) => {
    setUser(loggedInUser)
    setUserProfile(profile)
  }

  // Listen to auth state changes
  useEffect(() => {
    let unsubscribe = () => {}
    
    try {
      const { auth, db } = initFirebase()
      unsubscribe = auth.onAuthStateChanged(async (currentUser) => {
        if (currentUser) {
          // Fetch user profile
          try {
            const userDoc = await db.collection('users').doc(currentUser.uid).get()
            if (userDoc.exists) {
              setUserProfile(userDoc.data())
            } else {
              // No profile - old account, treat as owner
              setUserProfile({ role: 'owner' })
            }
          } catch (e) {
            console.log('Profile fetch error:', e)
            setUserProfile({ role: 'owner' })
          }
          setUser(currentUser)
        } else {
          setUser(null)
          setUserProfile(null)
        }
        setLoading(false)
      })
    } catch (e) {
      console.log('Auth init error:', e)
      setError(e.message)
      setLoading(false)
    }
    
    return () => unsubscribe()
  }, [])

  // Load stores when user changes (different logic for owner vs staff)
  useEffect(() => {
    if (!user) {
      setStores([])
      setSelectedStore(null)
      return
    }
    
    // Wait for userProfile to load before querying stores
    if (!userProfile) {
      return
    }
    
    let unsubscribe = () => {}
    
    try {
      const { db } = initFirebase()
      
      if (isStaff && userProfile?.assignedStores?.length > 0) {
        // Staff: Only load assigned stores
        unsubscribe = db.collection('stores')
          .where('__name__', 'in', userProfile.assignedStores)
          .onSnapshot((snapshot) => {
            const storeList = []
            snapshot.forEach((doc) => storeList.push({ id: doc.id, ...doc.data() }))
            setStores(storeList)
            if (storeList.length > 0) setSelectedStore(prev => prev || storeList[0])
          }, (err) => console.log('Store error:', err))
      } else if (isStaff && (!userProfile?.assignedStores || userProfile.assignedStores.length === 0)) {
        // Staff with no assigned stores - show empty state
        console.log('Staff has no assigned stores')
        setStores([])
        setSelectedStore(null)
      } else {
        // Owner or default: Load all their stores
        unsubscribe = db.collection('stores')
          .where('ownerId', '==', user.uid)
          .onSnapshot((snapshot) => {
            const storeList = []
            snapshot.forEach((doc) => storeList.push({ id: doc.id, ...doc.data() }))
            setStores(storeList)
            if (storeList.length > 0) setSelectedStore(prev => prev || storeList[0])
          }, (err) => console.log('Store error:', err))
      }
    } catch (e) {
      console.log('Store load error:', e)
    }
    
    return () => unsubscribe()
  }, [user, userProfile, isOwner, isStaff])

  // Load items when store changes
  useEffect(() => {
    if (!selectedStore) {
      setItems([])
      return
    }
    
    try {
      const { db } = initFirebase()
      const unsubscribe = db.collection('stores').doc(selectedStore.id).collection('items')
        .onSnapshot((snapshot) => {
          const itemList = []
          snapshot.forEach((doc) => itemList.push({ id: doc.id, ...doc.data() }))
          setItems(itemList)
        }, (err) => console.log('Items error:', err))
      return unsubscribe
    } catch (e) {
      console.log('Items load error:', e)
    }
  }, [selectedStore])

  // Load recipes when store changes
  useEffect(() => {
    if (!selectedStore) {
      setRecipes([])
      return
    }
    
    try {
      const { db } = initFirebase()
      const unsubscribe = db.collection('stores').doc(selectedStore.id).collection('recipes')
        .onSnapshot((snapshot) => {
          const recipeList = []
          snapshot.forEach((doc) => recipeList.push({ id: doc.id, ...doc.data() }))
          setRecipes(recipeList)
        }, (err) => console.log('Recipes error:', err))
      return unsubscribe
    } catch (e) {
      console.log('Recipes load error:', e)
    }
  }, [selectedStore])

  // Load contacts for the owner (or staff's organization owner)
  useEffect(() => {
    if (!user) {
      setContacts([])
      return
    }
    
    try {
      const { db } = initFirebase()
      // Staff members see their organization owner's contacts
      const ownerId = isStaff ? userProfile?.organizationId : user.uid
      
      if (!ownerId) {
        setContacts([])
        return
      }
      
      const unsubscribe = db.collection('contacts')
        .where('ownerId', '==', ownerId)
        .onSnapshot((snapshot) => {
          const contactList = []
          snapshot.forEach((doc) => contactList.push({ id: doc.id, ...doc.data() }))
          // Sort by name
          contactList.sort((a, b) => (a.name || '').localeCompare(b.name || ''))
          setContacts(contactList)
        }, (err) => console.log('Contacts error:', err))
      return unsubscribe
    } catch (e) {
      console.log('Contacts load error:', e)
    }
  }, [user, userProfile, isStaff])

  // Load staff members (owner only)
  useEffect(() => {
    if (!user || !isOwner) {
      setStaffMembers([])
      return
    }
    
    try {
      const { db } = initFirebase()
      const unsubscribe = db.collection('users')
        .where('organizationId', '==', user.uid)
        .where('role', '==', 'staff')
        .onSnapshot((snapshot) => {
          const staffList = []
          snapshot.forEach((doc) => staffList.push({ id: doc.id, ...doc.data() }))
          setStaffMembers(staffList)
        }, (err) => console.log('Staff error:', err))
      return unsubscribe
    } catch (e) {
      console.log('Staff load error:', e)
    }
  }, [user, isOwner])

  // Load pending invites (owner only)
  useEffect(() => {
    if (!user || !isOwner) {
      setPendingInvites([])
      return
    }
    
    try {
      const { db } = initFirebase()
      const unsubscribe = db.collection('invites')
        .where('organizationId', '==', user.uid)
        .where('status', '==', 'pending')
        .onSnapshot((snapshot) => {
          const inviteList = []
          snapshot.forEach((doc) => inviteList.push({ id: doc.id, ...doc.data() }))
          setPendingInvites(inviteList)
        }, (err) => console.log('Invites error:', err))
      return unsubscribe
    } catch (e) {
      console.log('Invites load error:', e)
    }
  }, [user, isOwner])

  // Set display name when user changes
  useEffect(() => {
    if (user) {
      setDisplayName(user.displayName || '')
    }
  }, [user])

  const onRefresh = useCallback(() => {
    setRefreshing(true)
    setTimeout(() => setRefreshing(false), 1000)
  }, [])

  async function handleLogout() {
    try {
      const { auth } = initFirebase()
      await auth.signOut()
    } catch (e) {
      Alert.alert('Error', e.message)
    }
  }

  async function addStore() {
    if (!newStoreName.trim()) return
    try {
      const { firebase, db } = initFirebase()
      await db.collection('stores').add({
        name: newStoreName.trim(),
        ownerId: user.uid,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      })
      setNewStoreName('')
    } catch (e) {
      Alert.alert('Error', e.message)
    }
  }

  async function addItem() {
    if (!selectedStore) {
      Alert.alert('Error', 'No store selected. Please select a store first.')
      return
    }
    if (!newItemName.trim()) return
    try {
      const { firebase, db } = initFirebase()
      const newItem = {
        name: newItemName.trim(),
        quantity: parseInt(newItemQty) || 0,
        unit: newItemUnit || 'pcs',
        cost: parseFloat(newItemCost) || 0,
        currency: currency,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      }
      if (newItemExpiry) {
        newItem.expiryDate = newItemExpiry
      }
      await db.collection('stores').doc(selectedStore.id).collection('items').add(newItem)
      setNewItemName('')
      setNewItemQty('')
      setNewItemUnit('pcs')
      setNewItemCost('')
      setNewItemExpiry('')
      setShowAddItem(false)
    } catch (e) {
      Alert.alert('Error', e.message)
    }
  }

  async function updateItem(itemId) {
    try {
      const { firebase, db } = initFirebase()
      await db.collection('stores').doc(selectedStore.id).collection('items').doc(itemId).update({
        name: editValues.name,
        quantity: parseInt(editValues.quantity) || 0,
        unit: editValues.unit || 'pcs',
        cost: parseFloat(editValues.cost) || 0,
        expiryDate: editValues.expiryDate || null,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      })
      setEditingItem(null)
      setEditValues({})
    } catch (e) {
      Alert.alert('Error', e.message)
    }
  }

  async function deleteItem(itemId) {
    Alert.alert('Delete Item', 'Are you sure you want to delete this item?', [
      { text: 'Cancel', style: 'cancel' },
      { 
        text: 'Delete', 
        style: 'destructive',
        onPress: async () => {
          try {
            const { db } = initFirebase()
            await db.collection('stores').doc(selectedStore.id).collection('items').doc(itemId).delete()
          } catch (e) {
            Alert.alert('Error', e.message)
          }
        }
      }
    ])
  }

  // Recipe functions
  function addIngredientRow() {
    setNewRecipeIngredients([...newRecipeIngredients, { name: '', quantity: '', unit: '' }])
  }

  function updateIngredient(index, field, value) {
    const updated = [...newRecipeIngredients]
    updated[index][field] = value
    setNewRecipeIngredients(updated)
  }

  function removeIngredient(index) {
    if (newRecipeIngredients.length > 1) {
      setNewRecipeIngredients(newRecipeIngredients.filter((_, i) => i !== index))
    }
  }

  async function addRecipe() {
    if (!selectedStore) {
      Alert.alert('Error', 'No store selected. Please select a store first.')
      return
    }
    if (!newRecipeName.trim()) return
    const validIngredients = newRecipeIngredients.filter(ing => ing.name && ing.quantity)
    if (validIngredients.length === 0) {
      Alert.alert('Error', 'Please add at least one ingredient')
      return
    }
    
    try {
      const { firebase, db } = initFirebase()
      await db.collection('stores').doc(selectedStore.id).collection('recipes').add({
        name: newRecipeName.trim(),
        ingredients: validIngredients,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      })
      setNewRecipeName('')
      setNewRecipeIngredients([{ name: '', quantity: '', unit: '' }])
      setShowAddRecipe(false)
    } catch (e) {
      Alert.alert('Error', e.message)
    }
  }

  async function deleteRecipe(recipeId) {
    Alert.alert('Delete Recipe', 'Are you sure you want to delete this recipe?', [
      { text: 'Cancel', style: 'cancel' },
      { 
        text: 'Delete', 
        style: 'destructive',
        onPress: async () => {
          try {
            const { db } = initFirebase()
            await db.collection('stores').doc(selectedStore.id).collection('recipes').doc(recipeId).delete()
          } catch (e) {
            Alert.alert('Error', e.message)
          }
        }
      }
    ])
  }

  function checkRecipeAvailability(recipe) {
    if (!recipe.ingredients || recipe.ingredients.length === 0) return false
    return recipe.ingredients.every(ing => {
      const item = items.find(i => i.name?.toLowerCase() === ing.name?.toLowerCase())
      return item && item.quantity >= Number(ing.quantity)
    })
  }

  // Contact functions
  function resetContactForm() {
    setContactForm({ name: '', phone: '', email: '', location: '', supplies: '', notes: '', pricingTier: 'standard', deliverySpeed: 'standard' })
    setEditingContact(null)
  }

  function openEditContact(contact) {
    setEditingContact(contact)
    setContactForm({
      name: contact.name || '',
      phone: contact.phone || '',
      email: contact.email || '',
      location: contact.location || '',
      supplies: contact.supplies || '',
      notes: contact.notes || '',
      pricingTier: contact.pricingTier || 'standard',
      deliverySpeed: contact.deliverySpeed || 'standard'
    })
    setShowAddContact(true)
  }

  async function saveContact() {
    if (!contactForm.name.trim()) {
      Alert.alert('Error', 'Please enter supplier name')
      return
    }
    
    try {
      const { firebase, db } = initFirebase()
      const contactData = {
        name: contactForm.name.trim(),
        phone: contactForm.phone.trim(),
        email: contactForm.email.trim(),
        location: contactForm.location.trim(),
        supplies: contactForm.supplies.trim(),
        notes: contactForm.notes.trim(),
        pricingTier: contactForm.pricingTier,
        deliverySpeed: contactForm.deliverySpeed,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }
      
      if (editingContact) {
        await db.collection('contacts').doc(editingContact.id).update(contactData)
      } else {
        await db.collection('contacts').add({
          ...contactData,
          ownerId: user.uid,
          createdAt: firebase.firestore.FieldValue.serverTimestamp()
        })
      }
      
      setShowAddContact(false)
      resetContactForm()
    } catch (e) {
      Alert.alert('Error', e.message)
    }
  }

  async function deleteContact(contactId) {
    Alert.alert('Delete Supplier', 'Are you sure you want to delete this supplier?', [
      { text: 'Cancel', style: 'cancel' },
      { 
        text: 'Delete', 
        style: 'destructive',
        onPress: async () => {
          try {
            const { db } = initFirebase()
            await db.collection('contacts').doc(contactId).delete()
          } catch (e) {
            Alert.alert('Error', e.message)
          }
        }
      }
    ])
  }

  // Profile functions
  async function saveProfile() {
    setSavingProfile(true)
    try {
      const { auth } = initFirebase()
      if (auth.currentUser) {
        await auth.currentUser.updateProfile({ displayName: displayName || null })
        Alert.alert('Success', 'Profile updated successfully')
      }
    } catch (e) {
      Alert.alert('Error', e.message)
    } finally {
      setSavingProfile(false)
    }
  }

  // Staff management functions
  function generateInviteCode() {
    return Math.random().toString(36).substring(2, 8).toUpperCase()
  }

  function toggleStoreForInvite(storeId) {
    setSelectedStoresForInvite(prev => 
      prev.includes(storeId) 
        ? prev.filter(id => id !== storeId)
        : [...prev, storeId]
    )
  }

  function toggleStoreForEdit(storeId) {
    setEditStoresSelection(prev => 
      prev.includes(storeId) 
        ? prev.filter(id => id !== storeId)
        : [...prev, storeId]
    )
  }

  async function createStaffInvite() {
    if (!inviteEmail.trim()) {
      Alert.alert('Error', 'Please enter an email address')
      return
    }
    if (selectedStoresForInvite.length === 0) {
      Alert.alert('Error', 'Please select at least one store')
      return
    }
    
    try {
      const { firebase, db } = initFirebase()
      const inviteCode = generateInviteCode()
      const assignedStoreNames = stores
        .filter(s => selectedStoresForInvite.includes(s.id))
        .map(s => s.name)
      
      // Get owner's organization name from profile
      const ownerOrgName = userProfile?.organizationName || 'My Business'
      
      await db.collection('invites').add({
        email: inviteEmail.trim().toLowerCase(),
        role: 'staff',
        organizationId: user.uid,
        organizationName: ownerOrgName,
        inviteCode,
        assignedStores: selectedStoresForInvite,
        assignedStoreNames,
        status: 'pending',
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        createdBy: user.uid
      })
      
      setGeneratedInviteCode({
        email: inviteEmail.trim().toLowerCase(),
        code: inviteCode,
        stores: assignedStoreNames
      })
    } catch (e) {
      Alert.alert('Error', e.message)
    }
  }

  function closeInviteModal() {
    setShowInviteModal(false)
    setInviteEmail('')
    setSelectedStoresForInvite([])
    setGeneratedInviteCode(null)
  }

  function openEditStaffModal(staff) {
    setEditStaffModal(staff)
    setEditStoresSelection(staff.assignedStores || [])
  }

  async function saveStaffStoreAssignment() {
    if (!editStaffModal) return
    if (editStoresSelection.length === 0) {
      Alert.alert('Error', 'Staff must have access to at least one store')
      return
    }
    
    try {
      const { firebase, db } = initFirebase()
      const assignedStoreNames = stores
        .filter(s => editStoresSelection.includes(s.id))
        .map(s => s.name)
      
      await db.collection('users').doc(editStaffModal.id).update({
        assignedStores: editStoresSelection,
        assignedStoreNames,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      })
      
      setEditStaffModal(null)
      setEditStoresSelection([])
      Alert.alert('Success', 'Store assignments updated')
    } catch (e) {
      Alert.alert('Error', e.message)
    }
  }

  async function removeStaff(staffId, staffEmail) {
    Alert.alert(
      'Remove Staff',
      `Are you sure you want to permanently remove ${staffEmail}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              const { db } = initFirebase()
              await db.collection('users').doc(staffId).delete()
              Alert.alert('Success', 'Staff member removed')
            } catch (e) {
              Alert.alert('Error', e.message)
            }
          }
        }
      ]
    )
  }

  async function deleteInvite(inviteId) {
    Alert.alert(
      'Delete Invite',
      'Are you sure you want to delete this pending invite?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const { db } = initFirebase()
              await db.collection('invites').doc(inviteId).delete()
            } catch (e) {
              Alert.alert('Error', e.message)
            }
          }
        }
      ]
    )
  }

  function calculateRecipeCost(recipe) {
    if (!recipe.ingredients || recipe.ingredients.length === 0) return { total: 0, hasAllPrices: false }
    
    let total = 0
    let hasAllPrices = true
    
    for (const ing of recipe.ingredients) {
      const item = items.find(i => i.name?.toLowerCase() === ing.name?.toLowerCase())
      if (item && item.cost !== undefined && item.cost !== null && item.quantity > 0) {
        const costPerUnit = item.cost / item.quantity
        total += costPerUnit * Number(ing.quantity)
      } else {
        hasAllPrices = false
      }
    }
    
    return { total, hasAllPrices }
  }

  // Helper functions
  function formatCurrency(amount) {
    const symbol = currency === 'INR' ? '₹' : '$'
    return `${symbol}${(amount || 0).toFixed(2)}`
  }

  function getExpiryStatus(expiryDate) {
    if (!expiryDate) return null
    const expiry = new Date(expiryDate)
    const today = new Date()
    const daysUntilExpiry = Math.ceil((expiry - today) / (1000 * 60 * 60 * 24))
    
    if (daysUntilExpiry < 0) return { status: 'expired', days: Math.abs(daysUntilExpiry) }
    if (daysUntilExpiry <= 2) return { status: 'expiring', days: daysUntilExpiry }
    return { status: 'ok', days: daysUntilExpiry }
  }

  function getLowStockItems() {
    return items.filter(item => {
      const threshold = item.lowThreshold || 5
      return item.quantity <= threshold
    })
  }

  function getExpiryAlerts() {
    return items.filter(item => {
      const status = getExpiryStatus(item.expiryDate)
      return status && (status.status === 'expired' || status.status === 'expiring')
    })
  }

  function getTotalStockValue() {
    return items.reduce((sum, item) => sum + (item.cost || 0) * (item.quantity || 0), 0)
  }

  function getTotalQuantity() {
    return items.reduce((sum, item) => sum + (item.quantity || 0), 0)
  }

  // ===== AI SMART PROCUREMENT FUNCTIONS =====
  
  // Find which suppliers sell a specific item
  function findSuppliersForItem(itemName) {
    return contacts.filter(contact => {
      if (!contact.supplies) return false
      const suppliedItems = contact.supplies.toLowerCase().split(',').map(s => s.trim())
      return suppliedItems.some(supplied => 
        itemName.toLowerCase().includes(supplied) || supplied.includes(itemName.toLowerCase())
      )
    })
  }

  // Score a supplier based on urgency mode
  function scoreSupplier(supplier, urgency) {
    let score = 0
    const pricingTier = supplier.pricingTier || 'standard'
    const deliverySpeed = supplier.deliverySpeed || 'standard'
    
    if (urgency === 'urgent') {
      if (deliverySpeed === 'fast') score += 100
      else if (deliverySpeed === 'standard') score += 50
      else score += 10
      if (pricingTier === 'budget') score += 30
      else if (pricingTier === 'standard') score += 20
      else score += 10
    } else if (urgency === 'budget') {
      if (pricingTier === 'budget') score += 100
      else if (pricingTier === 'standard') score += 50
      else score += 10
      if (deliverySpeed === 'slow') score += 30
      else if (deliverySpeed === 'standard') score += 20
      else score += 10
    } else {
      if (pricingTier === 'standard') score += 50
      else if (pricingTier === 'budget') score += 40
      else score += 30
      if (deliverySpeed === 'standard') score += 50
      else if (deliverySpeed === 'fast') score += 40
      else score += 30
    }
    
    return score
  }

  // Calculate shopping list from inventory low stock
  function calculateShoppingListFromLowStock() {
    const lowStockItems = getLowStockItems()
    const list = lowStockItems.map(item => ({
      name: item.name,
      required: (item.lowThreshold || 5) * 2, // Order double the threshold
      available: item.quantity || 0,
      toOrder: Math.max(0, ((item.lowThreshold || 5) * 2) - (item.quantity || 0)),
      unit: item.unit || 'pcs',
      isCustom: false
    }))
    setShoppingList(list)
    setShowOrderPlanner(true)
  }

  // Calculate shopping list from recipes
  function calculateShoppingListFromRecipes() {
    const ingredientMap = new Map()

    for (const planItem of orderPlanRecipes) {
      const recipe = recipes.find(r => r.id === planItem.recipeId)
      if (!recipe || !recipe.ingredients) continue

      for (const ing of recipe.ingredients) {
        const key = ing.name.toLowerCase()
        const requiredQty = Number(ing.quantity) * planItem.quantity
        
        if (ingredientMap.has(key)) {
          const existing = ingredientMap.get(key)
          existing.required += requiredQty
        } else {
          const inventoryItem = items.find(i => i.name?.toLowerCase() === key)
          ingredientMap.set(key, {
            name: ing.name,
            required: requiredQty,
            available: inventoryItem?.quantity || 0,
            unit: ing.unit || inventoryItem?.unit || '',
            isCustom: false
          })
        }
      }
    }

    const list = Array.from(ingredientMap.values()).map(item => ({
      ...item,
      toOrder: Math.max(0, item.required - item.available)
    }))

    setShoppingList(list)
  }

  // Add recipe to order plan
  function addRecipeToOrderPlan(recipeId, qty) {
    if (!recipeId || qty < 1) return
    
    const existing = orderPlanRecipes.find(r => r.recipeId === recipeId)
    if (existing) {
      setOrderPlanRecipes(orderPlanRecipes.map(r => 
        r.recipeId === recipeId ? { ...r, quantity: r.quantity + qty } : r
      ))
    } else {
      setOrderPlanRecipes([...orderPlanRecipes, { recipeId, quantity: qty }])
    }
  }

  // Remove recipe from order plan
  function removeRecipeFromOrderPlan(recipeId) {
    setOrderPlanRecipes(orderPlanRecipes.filter(r => r.recipeId !== recipeId))
  }

  // Update recipe quantity in order plan (+ / -)
  function updateRecipeQuantity(recipeId, delta) {
    setOrderPlanRecipes(orderPlanRecipes.map(r => {
      if (r.recipeId === recipeId) {
        const newQty = Math.max(1, r.quantity + delta)
        return { ...r, quantity: newQty }
      }
      return r
    }))
  }

  // Add custom ingredient to shopping list
  function addCustomIngredient() {
    if (!customIngredientName.trim() || !customIngredientQty) return
    
    const newItem = {
      name: customIngredientName.trim(),
      required: Number(customIngredientQty),
      available: 0,
      toOrder: Number(customIngredientQty),
      unit: customIngredientUnit,
      isCustom: true
    }
    
    setShoppingList([...shoppingList, newItem])
    setCustomIngredientName('')
    setCustomIngredientQty('')
    setCustomIngredientUnit('pcs')
  }

  // Remove shopping list item
  function removeShoppingListItem(index) {
    setShoppingList(shoppingList.filter((_, i) => i !== index))
  }

  // Open order list modal for a supplier
  function openOrderList(order) {
    setSelectedOrderForList(order)
    setShowOrderListModal(true)
  }

  // Get formatted order text for copy/print
  function getFormattedOrderText(order) {
    const storeName = selectedStore?.name || 'My Store'
    const businessName = userProfile?.organizationName || storeName
    const date = new Date().toLocaleDateString('en-IN', { 
      day: '2-digit', 
      month: 'short', 
      year: 'numeric' 
    })
    
    const itemsList = order.items.map((item, index) => 
      `${index + 1}. ${item.name} - ${item.toOrder} ${item.unit}`
    ).join('\n')
    
    return `PURCHASE ORDER

From: ${businessName}
To: ${order.supplier.name}
Date: ${date}
${order.supplier.phone ? `Contact: ${order.supplier.phone}` : ''}${order.supplier.email ? `\nEmail: ${order.supplier.email}` : ''}

ORDER DETAILS:
${itemsList}

Please confirm availability and delivery time.

Thank you,
${businessName}`
  }

  // Copy supplier order to clipboard (individual supplier - formal format)
  async function copySupplierOrder(order) {
    const orderText = getFormattedOrderText(order || selectedOrderForList)
    await Clipboard.setStringAsync(orderText)
    setCopiedOrderText('copied')
    setTimeout(() => setCopiedOrderText(''), 2000)
  }

  // Print order (share functionality for mobile)
  async function printOrder() {
    if (!selectedOrderForList) return
    
    const orderText = getFormattedOrderText(selectedOrderForList)
    
    // Use Share API to allow printing or sharing
    try {
      const { Share } = await import('react-native')
      await Share.share({
        message: orderText,
        title: `Order for ${selectedOrderForList.supplier.name}`
      })
    } catch (e) {
      Alert.alert('Error', 'Could not share/print the order')
    }
  }

  // ============ RECIPE PRODUCTION (Staff Feature) ============
  
  // Check ingredient availability for selected recipe
  function checkIngredientAvailability(recipe, quantity) {
    if (!recipe || !recipe.ingredients) return []
    
    return recipe.ingredients.map(ing => {
      const inventoryItem = items.find(item => 
        item.name?.toLowerCase() === ing.name?.toLowerCase()
      )
      const available = inventoryItem?.quantity || 0
      const required = Number(ing.quantity) * Number(quantity)
      
      return {
        name: ing.name,
        required: required,
        available: available,
        unit: ing.unit || inventoryItem?.unit || 'pcs',
        status: available >= required ? 'available' : 'insufficient'
      }
    })
  }
  
  // Check if all ingredients are available
  function allIngredientsAvailable(recipe, quantity) {
    if (!recipe || !recipe.ingredients) return false
    
    return recipe.ingredients.every(ing => {
      const inventoryItem = items.find(item => 
        item.name?.toLowerCase() === ing.name?.toLowerCase()
      )
      const available = inventoryItem?.quantity || 0
      const required = Number(ing.quantity) * Number(quantity)
      return available >= required
    })
  }
  
  // Handle recipe production - deduct ingredients from inventory
  async function handleProduceRecipe() {
    if (!selectedProductionRecipe || !selectedStore) return
    
    const qty = parseInt(productionQuantity, 10)
    if (isNaN(qty) || qty < 1) {
      Alert.alert('Invalid Quantity', 'Please enter a valid quantity (minimum 1)')
      return
    }
    
    if (!allIngredientsAvailable(selectedProductionRecipe, qty)) {
      Alert.alert('Insufficient Ingredients', 'Not enough ingredients in stock to produce this recipe')
      return
    }
    
    setProducing(true)
    
    try {
      const { db } = initFirebase()
      const batch = db.batch()
      const ingredientsUsed = []
      
      // Deduct each ingredient from inventory
      for (const ing of selectedProductionRecipe.ingredients) {
        const inventoryItem = items.find(item => 
          item.name?.toLowerCase() === ing.name?.toLowerCase()
        )
        
        if (inventoryItem) {
          const deductAmount = Number(ing.quantity) * qty
          const newQty = Math.max(0, (inventoryItem.quantity || 0) - deductAmount)
          
          const itemRef = db.collection('stores').doc(selectedStore.id).collection('items').doc(inventoryItem.id)
          batch.update(itemRef, {
            quantity: newQty,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          })
          
          ingredientsUsed.push({
            name: ing.name,
            amountUsed: deductAmount,
            unit: ing.unit || inventoryItem.unit || 'pcs'
          })
        }
      }
      
      // Log to production history
      const historyRef = db.collection('stores').doc(selectedStore.id).collection('production_history').doc()
      batch.set(historyRef, {
        recipeName: selectedProductionRecipe.name,
        recipeId: selectedProductionRecipe.id,
        quantityProduced: qty,
        ingredientsUsed: ingredientsUsed,
        producedBy: user?.email || 'Unknown',
        producedAt: firebase.firestore.FieldValue.serverTimestamp()
      })
      
      await batch.commit()
      
      Alert.alert(
        '✅ Production Complete',
        `Successfully produced ${qty} × ${selectedProductionRecipe.name}\n\nIngredients have been deducted from inventory.`
      )
      
      // Reset form
      setSelectedProductionRecipe(null)
      setProductionQuantity('1')
      
    } catch (error) {
      console.error('Production error:', error)
      Alert.alert('Error', 'Failed to complete production: ' + error.message)
    } finally {
      setProducing(false)
    }
  }

  // Update shopping list item
  function updateShoppingListItem(index, field, value) {
    const updated = [...shoppingList]
    updated[index][field] = field === 'toOrder' ? Math.max(0, Number(value)) : value
    setShoppingList(updated)
  }

  // AI Smart Procurement - Generate optimized supplier orders
  function generateAIProcurement() {
    const itemsToOrder = shoppingList.filter(item => item.toOrder > 0)
    
    if (itemsToOrder.length === 0) {
      Alert.alert('Info', 'No items to order!')
      return
    }
    
    if (contacts.length === 0) {
      Alert.alert('No Suppliers', 'Please add suppliers in the Contacts section first.')
      return
    }
    
    const supplierOrdersMap = new Map()
    const unassignedItems = []
    
    for (const item of itemsToOrder) {
      const possibleSuppliers = findSuppliersForItem(item.name)
      
      if (possibleSuppliers.length === 0) {
        unassignedItems.push(item)
        continue
      }
      
      const scoredSuppliers = possibleSuppliers.map(s => ({
        ...s,
        score: scoreSupplier(s, urgencyMode)
      })).sort((a, b) => b.score - a.score)
      
      const bestSupplier = scoredSuppliers[0]
      
      if (!supplierOrdersMap.has(bestSupplier.id)) {
        supplierOrdersMap.set(bestSupplier.id, {
          supplier: bestSupplier,
          items: []
        })
      }
      
      supplierOrdersMap.get(bestSupplier.id).items.push(item)
    }
    
    const orders = Array.from(supplierOrdersMap.values())
    
    if (unassignedItems.length > 0) {
      orders.push({
        supplier: { id: 'unassigned', name: '⚠️ No Supplier Found', pricingTier: 'unknown', deliverySpeed: 'unknown' },
        items: unassignedItems
      })
    }
    
    setSupplierOrders(orders)
    setShowAIProcurement(true)
  }

  // Get pricing tier label
  function getPricingLabel(tier) {
    switch (tier) {
      case 'budget': return '💰 Budget'
      case 'premium': return '💎 Premium'
      default: return '⚖️ Standard'
    }
  }

  // Get delivery speed label
  function getDeliveryLabel(speed) {
    switch (speed) {
      case 'fast': return '🚀 Fast'
      case 'slow': return '🐢 Slow'
      default: return '📦 Standard'
    }
  }

  // Error screen
  if (error) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorText}>⚠️ Error</Text>
        <Text style={styles.errorMessage}>{error}</Text>
        <StatusBar style="auto" />
      </View>
    )
  }

  // Loading screen while checking auth
  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.primary }]}>
        <ActivityIndicator size="large" color="#fff" />
        <Text style={styles.loadingTextWhite}>Loading...</Text>
        <StatusBar style="light" />
      </View>
    )
  }

  // Auth screen - show if no user
  if (!user) {
    return (
      <>
        <AuthScreen onLogin={setUser} onLoginWithProfile={handleLoginWithProfile} />
        <StatusBar style="light" />
      </>
    )
  }

  // Dashboard View
  const renderDashboard = () => {
    const lowStockItems = getLowStockItems()
    const expiryAlerts = getExpiryAlerts()
    
    return (
      <ScrollView 
        style={[styles.content, { backgroundColor: theme.background }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.accent} />}
      >
        {/* Welcome Header */}
        <View style={[styles.welcomeCard, { backgroundColor: theme.surface }]}>
          <Text style={[styles.welcomeText, { color: theme.text }]}>
            {isOwner ? 'Welcome, Boss!' : 'Welcome!'}
          </Text>
          <Text style={[styles.storeName, { color: theme.accent }]}>{selectedStore?.name || 'Select a Store'}</Text>
          <Text style={[styles.welcomeSubtext, { color: theme.textSecondary }]}>
            {isOwner 
              ? 'Monitor your inventory and manage your team'
              : userProfile?.organizationName 
                ? `Working at ${userProfile.organizationName}`
                : 'Monitor inventory and alerts'
            }
          </Text>
          {isStaff && userProfile?.assignedStoreNames?.length > 0 && (
            <View style={[styles.assignedBadge, { backgroundColor: theme.accent + '20', borderColor: theme.accent }]}>
              <Text style={[styles.assignedBadgeText, { color: theme.accent }]}>
                {userProfile.assignedStoreNames.join(', ')}
              </Text>
            </View>
          )}
        </View>

        {/* Stats Cards - Muted colors */}
        <View style={styles.statsRow}>
          {isOwner && (
            <View style={[styles.statCard, { backgroundColor: theme.card }]}>
              <Text style={[styles.statValue, { color: theme.accent }]}>{formatCurrency(getTotalStockValue())}</Text>
              <Text style={[styles.statTitle, { color: theme.textSecondary }]}>Stock Value</Text>
            </View>
          )}
          <View style={[styles.statCard, { backgroundColor: theme.card }]}>
            <Text style={[styles.statValue, { color: theme.text }]}>{items.length}</Text>
            <Text style={[styles.statTitle, { color: theme.textSecondary }]}>Total Items</Text>
          </View>
        </View>
        
        <View style={styles.statsRow}>
          <View style={[styles.statCard, { backgroundColor: theme.card }]}>
            <Text style={[styles.statValue, { color: theme.success }]}>{getTotalQuantity().toLocaleString()}</Text>
            <Text style={[styles.statTitle, { color: theme.textSecondary }]}>Total Qty</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: theme.card, borderLeftWidth: lowStockItems.length > 0 ? 3 : 0, borderLeftColor: theme.error }]}>
            <Text style={[styles.statValue, { color: lowStockItems.length > 0 ? theme.error : theme.text }]}>{lowStockItems.length}</Text>
            <Text style={[styles.statTitle, { color: theme.textSecondary }]}>Low Stock</Text>
          </View>
        </View>

        {/* Low Stock Alerts */}
        {lowStockItems.length > 0 && (
          <View style={[styles.alertSection, { backgroundColor: theme.card }]}>
            <View style={styles.alertHeader}>
              <Text style={[styles.alertTitle, { color: theme.text }]}>Low Stock Alerts</Text>
              <View style={[styles.alertBadge, { backgroundColor: theme.warning }]}>
                <Text style={styles.alertBadgeText}>{lowStockItems.length}</Text>
              </View>
            </View>
            {lowStockItems.map((item) => (
              <View key={item.id} style={[styles.alertItem, { backgroundColor: theme.elevated, borderLeftWidth: 3, borderLeftColor: theme.warning }]}>
                <View style={styles.alertItemLeft}>
                  <Text style={[styles.alertItemName, { color: theme.text }]}>{item.name}</Text>
                  <Text style={[styles.alertItemQty, { color: theme.textSecondary }]}>Qty: {item.quantity} {item.unit}</Text>
                </View>
                <Text style={[styles.alertStatusText, { color: theme.warning }]}>Low</Text>
              </View>
            ))}
          </View>
        )}

        {/* Expiry Alerts */}
        {expiryAlerts.length > 0 && (
          <View style={[styles.alertSection, { backgroundColor: theme.card }]}>
            <View style={styles.alertHeader}>
              <Text style={[styles.alertTitle, { color: theme.text }]}>Expiry Alerts</Text>
              <View style={[styles.alertBadge, { backgroundColor: theme.error }]}>
                <Text style={styles.alertBadgeText}>{expiryAlerts.length}</Text>
              </View>
            </View>
            {expiryAlerts.map((item) => {
              const status = getExpiryStatus(item.expiryDate)
              return (
                <View key={item.id} style={[styles.alertItem, { backgroundColor: theme.elevated, borderLeftWidth: 3, borderLeftColor: status?.status === 'expired' ? theme.error : theme.warning }]}>
                  <View style={styles.alertItemLeft}>
                    <Text style={[styles.alertItemName, { color: theme.text }]}>{item.name}</Text>
                    <Text style={[styles.alertItemQty, { color: theme.textSecondary }]}>
                      {status?.status === 'expired' 
                        ? `Expired ${status.days} day(s) ago` 
                        : `Expires in ${status?.days} day(s)`}
                    </Text>
                  </View>
                  <Text style={[styles.alertStatusText, { color: status?.status === 'expired' ? theme.error : theme.warning }]}>
                    {status?.status === 'expired' ? 'Expired' : 'Soon'}
                  </Text>
                </View>
              )
            })}
          </View>
        )}

        {/* All Good Message */}
        {lowStockItems.length === 0 && expiryAlerts.length === 0 && items.length > 0 && (
          <View style={[styles.successCard, { backgroundColor: theme.card }]}>
            <Text style={[styles.successTitle, { color: theme.success }]}>All Good!</Text>
            <Text style={[styles.successText, { color: theme.textSecondary }]}>No alerts. All inventory levels are healthy.</Text>
          </View>
        )}

        {/* No Items Message */}
        {items.length === 0 && (
          <View style={[styles.emptyCard, { backgroundColor: theme.card }]}>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>No Items Yet</Text>
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>Add your first item in the Inventory tab</Text>
          </View>
        )}
      </ScrollView>
    )
  }

  // Inventory View
  const renderInventory = () => (
    <ScrollView 
      style={[styles.content, { backgroundColor: theme.background }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.accent} />}
    >
      {/* Header */}
      <View style={[styles.pageHeader, { backgroundColor: theme.surface }]}>
        <Text style={[styles.pageTitle, { color: theme.text }]}>Inventory</Text>
        <Text style={[styles.pageSubtitle, { color: theme.textSecondary }]}>{selectedStore?.name || 'Select a Store'}</Text>
      </View>

      {/* No Store Warning */}
      {!selectedStore && (
        <View style={[styles.warningCard, { backgroundColor: theme.warning + '20', borderColor: theme.warning }]}>
          <Text style={[styles.warningTitle, { color: theme.warning }]}>No Store Selected</Text>
          <Text style={[styles.warningText, { color: theme.textSecondary }]}>
            {stores.length === 0 
              ? 'You need to create a store first before adding items.' 
              : 'Please select a store from the Stores tab.'}
          </Text>
          <TouchableOpacity 
            style={[styles.warningButton, { backgroundColor: theme.accent }]}
            onPress={() => setView('stores')}
          >
            <Text style={[styles.warningButtonText, { color: '#000' }]}>
              {stores.length === 0 ? 'Create Store' : 'Go to Stores'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Currency Toggle */}
      <View style={[styles.currencyToggle, { backgroundColor: theme.card }]}>
        <Text style={[styles.currencyLabel, { color: theme.textSecondary }]}>Currency:</Text>
        <TouchableOpacity
          style={[styles.currencyBtn, { backgroundColor: theme.elevated }, currency === 'INR' && { backgroundColor: theme.accent }]}
          onPress={() => setCurrency('INR')}
        >
          <Text style={[styles.currencyBtnText, { color: theme.textSecondary }, currency === 'INR' && { color: '#000' }]}>₹ INR</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.currencyBtn, { backgroundColor: theme.elevated }, currency === 'USD' && { backgroundColor: theme.accent }]}
          onPress={() => setCurrency('USD')}
        >
          <Text style={[styles.currencyBtnText, { color: theme.textSecondary }, currency === 'USD' && { color: '#000' }]}>$ USD</Text>
        </TouchableOpacity>
      </View>

      {/* Add Item Button */}
      <TouchableOpacity
        style={[styles.addButton, { backgroundColor: theme.accent }]}
        onPress={() => setShowAddItem(true)}
      >
        <Text style={[styles.addButtonText, { color: '#000' }]}>+ Add New Item</Text>
      </TouchableOpacity>

      {/* View Suppliers Button */}
      <TouchableOpacity 
        style={[styles.suppliersLinkBtn, { backgroundColor: theme.card }]}
        onPress={() => setView('contacts')}
      >
        <Text style={[styles.suppliersLinkText, { color: theme.text }]}>View Suppliers</Text>
        <Text style={[styles.suppliersLinkArrow, { color: theme.accent }]}>→</Text>
      </TouchableOpacity>

      {/* Items List */}
      {items.length === 0 ? (
        <View style={[styles.emptyCard, { backgroundColor: theme.card }]}>
          <Text style={[styles.emptyTitle, { color: theme.text }]}>No Items Yet</Text>
          <Text style={[styles.emptyText, { color: theme.textSecondary }]}>Tap the button above to add your first item</Text>
        </View>
      ) : (
        items.map((item) => {
          const expiryStatus = getExpiryStatus(item.expiryDate)
          const isEditing = editingItem === item.id
          
          return (
            <View 
              key={item.id} 
              style={[
                styles.itemCard,
                { backgroundColor: theme.card },
                expiryStatus?.status === 'expired' && { borderLeftWidth: 3, borderLeftColor: theme.error },
                expiryStatus?.status === 'expiring' && { borderLeftWidth: 3, borderLeftColor: theme.warning }
              ]}
            >
              {isEditing ? (
                // Edit Mode
                <View style={styles.editForm}>
                  <TextInput
                    style={[styles.editInput, { backgroundColor: theme.elevated, color: theme.text, borderColor: theme.border }]}
                    value={editValues.name}
                    onChangeText={(v) => setEditValues({...editValues, name: v})}
                    placeholder="Item Name"
                    placeholderTextColor={theme.textMuted}
                  />
                  <View style={styles.editRow}>
                    <TextInput
                      style={[styles.editInput, { flex: 1, backgroundColor: theme.elevated, color: theme.text, borderColor: theme.border }]}
                      value={String(editValues.quantity)}
                      onChangeText={(v) => setEditValues({...editValues, quantity: v})}
                      placeholder="Qty"
                      placeholderTextColor={theme.textMuted}
                      keyboardType="numeric"
                    />
                    <TextInput
                      style={[styles.editInput, { flex: 1, marginLeft: 8, backgroundColor: theme.elevated, color: theme.text, borderColor: theme.border }]}
                      value={editValues.unit}
                      onChangeText={(v) => setEditValues({...editValues, unit: v})}
                      placeholder="Unit"
                      placeholderTextColor={theme.textMuted}
                    />
                  </View>
                  <View style={styles.editRow}>
                    <TextInput
                      style={[styles.editInput, { flex: 1, backgroundColor: theme.elevated, color: theme.text, borderColor: theme.border }]}
                      value={String(editValues.cost)}
                      onChangeText={(v) => setEditValues({...editValues, cost: v})}
                      placeholder="Cost"
                      placeholderTextColor={theme.textMuted}
                      keyboardType="numeric"
                    />
                    <TextInput
                      style={[styles.editInput, { flex: 1, marginLeft: 8, backgroundColor: theme.elevated, color: theme.text, borderColor: theme.border }]}
                      value={editValues.expiryDate || ''}
                      onChangeText={(v) => setEditValues({...editValues, expiryDate: v})}
                      placeholder="YYYY-MM-DD"
                      placeholderTextColor={theme.textMuted}
                    />
                  </View>
                  <View style={styles.editActions}>
                    <TouchableOpacity style={[styles.saveBtn, { backgroundColor: theme.success }]} onPress={() => updateItem(item.id)}>
                      <Text style={styles.saveBtnText}>Save</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.cancelBtn, { borderColor: theme.border }]} onPress={() => setEditingItem(null)}>
                      <Text style={[styles.cancelBtnText, { color: theme.textSecondary }]}>Cancel</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                // Display Mode
                <>
                  <View style={styles.itemHeader}>
                    <Text style={[styles.itemName, { color: theme.text }]}>{item.name}</Text>
                    {expiryStatus && expiryStatus.status !== 'ok' && (
                      <View style={[
                        styles.expiryBadge, 
                        { backgroundColor: expiryStatus.status === 'expired' ? theme.error + '20' : theme.warning + '20' }
                      ]}>
                        <Text style={[styles.expiryBadgeText, { color: expiryStatus.status === 'expired' ? theme.error : theme.warning }]}>
                          {expiryStatus.status === 'expired' ? 'Expired' : 'Expiring'}
                        </Text>
                      </View>
                    )}
                  </View>
                  
                  <View style={styles.itemDetails}>
                    <View style={styles.itemDetail}>
                      <Text style={[styles.itemDetailLabel, { color: theme.textSecondary }]}>Quantity</Text>
                      <Text style={[styles.itemDetailValue, { color: theme.text }]}>{item.quantity} {item.unit}</Text>
                    </View>
                    <View style={styles.itemDetail}>
                      <Text style={[styles.itemDetailLabel, { color: theme.textSecondary }]}>Cost</Text>
                      <Text style={[styles.itemDetailValue, { color: theme.accent }]}>{formatCurrency(item.cost)}</Text>
                    </View>
                    {item.expiryDate && (
                      <View style={styles.itemDetail}>
                        <Text style={[styles.itemDetailLabel, { color: theme.textSecondary }]}>Expiry</Text>
                        <Text style={[styles.itemDetailValue, { color: theme.text }]}>{item.expiryDate}</Text>
                      </View>
                    )}
                  </View>
                  
                  <View style={styles.itemActions}>
                    <TouchableOpacity 
                      style={[styles.editBtn, { borderColor: theme.accent }]} 
                      onPress={() => {
                        setEditingItem(item.id)
                        setEditValues({
                          name: item.name,
                          quantity: item.quantity,
                          unit: item.unit || 'pcs',
                          cost: item.cost || 0,
                          expiryDate: item.expiryDate || ''
                        })
                      }}
                    >
                      <Text style={[styles.editBtnText, { color: theme.accent }]}>Edit</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.deleteBtn, { borderColor: theme.error }]} onPress={() => deleteItem(item.id)}>
                      <Text style={[styles.deleteBtnText, { color: theme.error }]}>Delete</Text>
                    </TouchableOpacity>
                  </View>
                </>
              )}
            </View>
          )
        })
      )}
    </ScrollView>
  )

  // Stores View
  const renderStores = () => (
    <ScrollView 
      style={[styles.content, { backgroundColor: theme.background }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.accent} />}
    >
      <View style={[styles.pageHeader, { backgroundColor: theme.surface }]}>
        <Text style={[styles.pageTitle, { color: theme.text }]}>Your Stores</Text>
        <Text style={[styles.pageSubtitle, { color: theme.textSecondary }]}>{stores.length} store(s)</Text>
      </View>

      {/* Add Store Form */}
      <PremiumCard style={styles.addStoreCard}>
        <Text style={styles.addStoreTitle}>Add New Store</Text>
        <View style={styles.addStoreRow}>
          <TextInput
            style={styles.addStoreInput}
            placeholder="Store name"
            value={newStoreName}
            onChangeText={setNewStoreName}
          />
          <TouchableOpacity style={styles.addStoreBtn} onPress={addStore}>
            <Text style={styles.addStoreBtnText}>Add</Text>
          </TouchableOpacity>
        </View>
      </PremiumCard>

      {/* Stores List */}
      {stores.map((store) => (
        <TouchableOpacity
          key={store.id}
          onPress={() => {
            setSelectedStore(store)
            setView('dashboard')
          }}
        >
          <PremiumCard style={[styles.storeCard, selectedStore?.id === store.id && styles.storeCardActive]}>
            <View style={styles.storeCardContent}>
              <Text style={styles.storeIcon}>🏪</Text>
              <View style={styles.storeInfo}>
                <Text style={styles.storeCardName}>{store.name}</Text>
                <Text style={styles.storeCardText}>Tap to select</Text>
              </View>
              {selectedStore?.id === store.id && (
                <Text style={styles.storeCheckmark}>✓</Text>
              )}
            </View>
          </PremiumCard>
        </TouchableOpacity>
      ))}

      {stores.length === 0 && (
        <PremiumCard style={styles.emptyCard}>
          <Text style={styles.emptyIcon}>🏪</Text>
          <Text style={styles.emptyTitle}>No Stores Yet</Text>
          <Text style={styles.emptyText}>Create your first store above</Text>
        </PremiumCard>
      )}
    </ScrollView>
  )

  // Recipes View
  const renderRecipes = () => (
    <ScrollView 
      style={[styles.content, { backgroundColor: theme.background }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.accent} />}
    >
      {/* Header */}
      <View style={[styles.pageHeader, { backgroundColor: theme.surface }]}>
        <Text style={[styles.pageTitle, { color: theme.text }]}>Recipes</Text>
        <Text style={[styles.pageSubtitle, { color: theme.textSecondary }]}>{selectedStore?.name || 'Select a Store'}</Text>
      </View>

      {/* No Store Warning */}
      {!selectedStore && (
        <View style={[styles.warningCard, { backgroundColor: theme.warning + '20', borderColor: theme.warning }]}>
          <Text style={[styles.warningTitle, { color: theme.warning }]}>No Store Selected</Text>
          <Text style={[styles.warningText, { color: theme.textSecondary }]}>
            {stores.length === 0 
              ? 'You need to create a store first before adding recipes.' 
              : 'Please select a store from the Stores tab.'}
          </Text>
          <TouchableOpacity 
            style={[styles.warningButton, { backgroundColor: theme.accent }]}
            onPress={() => setView('stores')}
          >
            <Text style={[styles.warningButtonText, { color: '#000' }]}>
              {stores.length === 0 ? 'Create Store' : 'Go to Stores'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Add Recipe Button */}
      <TouchableOpacity 
        style={[styles.addButton, { backgroundColor: theme.accent }]}
        onPress={() => setShowAddRecipe(true)}
      >
        <Text style={[styles.addButtonText, { color: '#000' }]}>+ Add New Recipe</Text>
      </TouchableOpacity>

      {/* Recipes List */}
      {recipes.length === 0 ? (
        <View style={[styles.emptyCard, { backgroundColor: theme.card }]}>
          <Text style={[styles.emptyTitle, { color: theme.text }]}>No Recipes Yet</Text>
          <Text style={[styles.emptyText, { color: theme.textSecondary }]}>Create recipes to track ingredient availability</Text>
        </View>
      ) : (
        recipes.map((recipe) => {
          const isAvailable = checkRecipeAvailability(recipe)
          const costInfo = calculateRecipeCost(recipe)
          
          return (
            <View key={recipe.id} style={[styles.recipeCard, { backgroundColor: theme.card }]}>
              <View style={styles.recipeHeader}>
                <Text style={[styles.recipeName, { color: theme.text }]}>{recipe.name}</Text>
                <View style={[
                  styles.availabilityBadge,
                  { backgroundColor: isAvailable ? theme.success + '20' : theme.error + '20' }
                ]}>
                  <Text style={[styles.availabilityText, { color: isAvailable ? theme.success : theme.error }]}>
                    {isAvailable ? 'Available' : 'Unavailable'}
                  </Text>
                </View>
              </View>
              
              {/* Cost */}
              <View style={styles.recipeCost}>
                <Text style={[styles.recipeCostLabel, { color: theme.textSecondary }]}>Estimated Cost:</Text>
                <Text style={[styles.recipeCostValue, { color: theme.accent }]}>
                  {formatCurrency(costInfo.total)}
                  {!costInfo.hasAllPrices && ' *'}
                </Text>
              </View>
              {!costInfo.hasAllPrices && (
                <Text style={[styles.recipeCostNote, { color: theme.textMuted }]}>* Some ingredients missing prices</Text>
              )}
              
              {/* Ingredients */}
              <Text style={[styles.ingredientsTitle, { color: theme.text }]}>Ingredients:</Text>
              {recipe.ingredients?.map((ing, index) => {
                const item = items.find(i => i.name?.toLowerCase() === ing.name?.toLowerCase())
                const hasEnough = item && item.quantity >= Number(ing.quantity)
                
                return (
                  <View key={index} style={[styles.ingredientRow, { backgroundColor: theme.elevated }]}>
                    <View style={styles.ingredientInfo}>
                      <Text style={[styles.ingredientName, { color: theme.text }]}>{ing.name}</Text>
                      <Text style={[styles.ingredientQty, { color: theme.textSecondary }]}>
                        Need: {ing.quantity} {ing.unit || ''} | Have: {item?.quantity || 0}
                      </Text>
                    </View>
                    <Text style={[styles.ingredientStatusText, { color: hasEnough ? theme.success : theme.error }]}>
                      {hasEnough ? '✓' : '✗'}
                    </Text>
                  </View>
                )
              })}
              
              {/* Delete Button */}
              <TouchableOpacity 
                style={[styles.recipeDeleteBtn, { borderColor: theme.error }]}
                onPress={() => deleteRecipe(recipe.id)}
              >
                <Text style={[styles.recipeDeleteText, { color: theme.error }]}>Delete Recipe</Text>
              </TouchableOpacity>
            </View>
          )
        })
      )}
    </ScrollView>
  )

  // Production View (Staff Only) - For processing orders by producing recipes
  const renderProduction = () => (
    <ScrollView 
      style={[styles.content, { backgroundColor: theme.background }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.accent} />}
    >
      {/* Header */}
      <View style={[styles.pageHeader, { backgroundColor: theme.surface }]}>
        <Text style={[styles.pageTitle, { color: theme.text }]}>Recipe Orders</Text>
        <Text style={[styles.pageSubtitle, { color: theme.textSecondary }]}>Produce recipes & deduct ingredients</Text>
      </View>

      {/* Info Card */}
      <View style={[styles.infoCard, { backgroundColor: theme.elevated, borderLeftWidth: 3, borderLeftColor: theme.accent }]}>
        <Text style={[styles.infoText, { color: theme.textSecondary }]}>
          Select a recipe and quantity to produce. When you tap "Produce", ingredients will be automatically deducted from inventory.
        </Text>
      </View>

      {/* Recipe Selection */}
      <View style={[styles.productionSection, { backgroundColor: theme.card }]}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Select Recipe</Text>
        
        {recipes.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: theme.elevated }]}>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>No recipes available</Text>
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>Ask your manager to add recipes</Text>
          </View>
        ) : (
          <View style={styles.recipeGrid}>
            {recipes.map(recipe => {
              const isAvailable = checkRecipeAvailability(recipe)
              const isSelected = selectedProductionRecipe?.id === recipe.id
              
              return (
                <TouchableOpacity
                  key={recipe.id}
                  style={[
                    styles.recipeSelectCard,
                    { backgroundColor: theme.elevated },
                    isSelected && { borderColor: theme.accent, borderWidth: 2 },
                    !isAvailable && { opacity: 0.6 }
                  ]}
                  onPress={() => {
                    setSelectedProductionRecipe(recipe)
                    if (!isAvailable) {
                      Alert.alert(
                        'Insufficient Ingredients',
                        `Some ingredients for "${recipe.name}" are not available in sufficient quantity. Check the details below.`,
                        [{ text: 'OK' }]
                      )
                    }
                  }}
                >
                  <Text style={[
                    styles.recipeSelectName,
                    { color: theme.text },
                    isSelected && { color: theme.accent }
                  ]}>
                    {recipe.name}
                  </Text>
                  <View style={[
                    styles.recipeSelectBadge,
                    { backgroundColor: isAvailable ? theme.success + '20' : theme.error + '20' }
                  ]}>
                    <Text style={[styles.recipeSelectBadgeText, { color: isAvailable ? theme.success : theme.error }]}>
                      {isAvailable ? 'Ready' : 'Low Stock'}
                    </Text>
                  </View>
                </TouchableOpacity>
              )
            })}
          </View>
        )}
      </View>

      {/* Production Form - Show when recipe is selected */}
      {selectedProductionRecipe && (
        <View style={[styles.productionFormCard, { backgroundColor: theme.card }]}>
          <View style={styles.selectedRecipeHeader}>
            <Text style={[styles.selectedRecipeLabel, { color: theme.textSecondary }]}>Selected Recipe:</Text>
            <Text style={[styles.selectedRecipeName, { color: theme.accent }]}>{selectedProductionRecipe.name}</Text>
          </View>

          {/* Quantity Input */}
          <View style={styles.quantitySection}>
            <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Quantity to Produce</Text>
            <View style={styles.quantityInputRow}>
              <TouchableOpacity 
                style={[styles.quantityBtn, { backgroundColor: theme.elevated }]}
                onPress={() => {
                  const current = parseInt(productionQuantity, 10) || 1
                  if (current > 1) setProductionQuantity((current - 1).toString())
                }}
              >
                <Text style={[styles.quantityBtnText, { color: theme.text }]}>−</Text>
              </TouchableOpacity>
              <TextInput
                style={[styles.quantityInput, { backgroundColor: theme.elevated, color: theme.text, borderColor: theme.border }]}
                value={productionQuantity}
                onChangeText={setProductionQuantity}
                keyboardType="numeric"
                textAlign="center"
              />
              <TouchableOpacity 
                style={[styles.quantityBtn, { backgroundColor: theme.elevated }]}
                onPress={() => {
                  const current = parseInt(productionQuantity, 10) || 0
                  setProductionQuantity((current + 1).toString())
                }}
              >
                <Text style={[styles.quantityBtnText, { color: theme.text }]}>+</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Ingredient Availability Table */}
          <View style={styles.ingredientTable}>
            <Text style={[styles.ingredientTableTitle, { color: theme.text }]}>Ingredients Required</Text>
            <View style={[styles.ingredientTableHeader, { backgroundColor: theme.elevated }]}>
              <Text style={[styles.ingredientTableHeaderCell, styles.ingredientNameCol, { color: theme.textSecondary }]}>Item</Text>
              <Text style={[styles.ingredientTableHeaderCell, styles.ingredientQtyCol, { color: theme.textSecondary }]}>Need</Text>
              <Text style={[styles.ingredientTableHeaderCell, styles.ingredientQtyCol, { color: theme.textSecondary }]}>Have</Text>
              <Text style={[styles.ingredientTableHeaderCell, styles.ingredientStatusCol, { color: theme.textSecondary }]}>OK?</Text>
            </View>
            {checkIngredientAvailability(selectedProductionRecipe, productionQuantity).map((ing, idx) => (
              <View key={idx} style={[
                styles.ingredientTableRow,
                { backgroundColor: theme.surface },
                ing.status === 'insufficient' && { backgroundColor: theme.error + '15' }
              ]}>
                <Text style={[styles.ingredientTableCell, styles.ingredientNameCol, { color: theme.text }]} numberOfLines={1}>
                  {ing.name}
                </Text>
                <Text style={[styles.ingredientTableCell, styles.ingredientQtyCol, { color: theme.text }]}>
                  {ing.required}
                </Text>
                <Text style={[styles.ingredientTableCell, styles.ingredientQtyCol, { color: theme.text }]}>
                  {ing.available}
                </Text>
                <View style={styles.ingredientStatusCol}>
                  <Text style={{ color: ing.status === 'available' ? theme.success : theme.error, fontWeight: '600' }}>
                    {ing.status === 'available' ? '✓' : '✗'}
                  </Text>
                </View>
              </View>
            ))}
          </View>

          {/* Warning if ingredients not available */}
          {!allIngredientsAvailable(selectedProductionRecipe, productionQuantity) && (
            <View style={[styles.warningBox, { backgroundColor: theme.warning + '15', borderLeftWidth: 3, borderLeftColor: theme.warning }]}>
              <Text style={[styles.warningText, { color: theme.warning }]}>
                Cannot produce - some ingredients are insufficient. Please restock or reduce quantity.
              </Text>
            </View>
          )}

          {/* Produce Button */}
          <TouchableOpacity
            style={[
              styles.produceButton,
              { backgroundColor: allIngredientsAvailable(selectedProductionRecipe, productionQuantity) ? theme.success : theme.textMuted }
            ]}
            onPress={handleProduceRecipe}
            disabled={
              producing || 
              !allIngredientsAvailable(selectedProductionRecipe, productionQuantity)
            }
          >
            <Text style={styles.produceButtonText}>{producing ? "Processing..." : "Produce & Deduct Stock"}</Text>
          </TouchableOpacity>

          {/* Clear Selection */}
          <TouchableOpacity 
            style={[styles.clearSelectionBtn, { borderColor: theme.border }]}
            onPress={() => {
              setSelectedProductionRecipe(null)
              setProductionQuantity('1')
            }}
          >
            <Text style={[styles.clearSelectionText, { color: theme.textSecondary }]}>Clear Selection</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Empty state when no recipe selected */}
      {!selectedProductionRecipe && recipes.length > 0 && (
        <View style={[styles.emptyCard, { backgroundColor: theme.card }]}>
          <Text style={[styles.emptyText, { color: theme.textSecondary }]}>Select a recipe above to start production</Text>
        </View>
      )}
    </ScrollView>
  )

  // Contacts View
  const renderContacts = () => (
    <ScrollView 
      style={[styles.content, { backgroundColor: theme.background }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.accent} />}
    >
      {/* Header */}
      <View style={[styles.pageHeader, { backgroundColor: theme.surface }]}>
        <Text style={[styles.pageTitle, { color: theme.text }]}>Supplier Contacts</Text>
        <Text style={[styles.pageSubtitle, { color: theme.textSecondary }]}>{contacts.length} supplier(s)</Text>
      </View>

      {/* Add Contact Button */}
      <TouchableOpacity 
        style={[styles.addButton, { backgroundColor: theme.accent }]}
        onPress={() => {
          resetContactForm()
          setShowAddContact(true)
        }}
      >
        <Text style={[styles.addButtonText, { color: '#000' }]}>+ Add Supplier</Text>
      </TouchableOpacity>

      {/* Contacts List */}
      {contacts.length === 0 ? (
        <View style={[styles.emptyCard, { backgroundColor: theme.card }]}>
          <Text style={[styles.emptyTitle, { color: theme.text }]}>No Suppliers Yet</Text>
          <Text style={[styles.emptyText, { color: theme.textSecondary }]}>Add your first supplier to keep track of contact info</Text>
        </View>
      ) : (
        contacts.map((contact) => (
          <View key={contact.id} style={[styles.contactCard, { backgroundColor: theme.card }]}>
            <View style={styles.contactHeader}>
              <View style={[styles.contactAvatar, { backgroundColor: theme.accent + '30' }]}>
                <Text style={[styles.contactAvatarText, { color: theme.accent }]}>
                  {contact.name?.charAt(0)?.toUpperCase() || '?'}
                </Text>
              </View>
              <View style={styles.contactInfo}>
                <Text style={[styles.contactName, { color: theme.text }]}>{contact.name}</Text>
                {contact.location && (
                  <Text style={[styles.contactLocation, { color: theme.textSecondary }]}>{contact.location}</Text>
                )}
              </View>
            </View>
            
            {/* Contact Details */}
            <View style={styles.contactDetails}>
              {contact.phone && (
                <View style={styles.contactDetailRow}>
                  <Text style={[styles.contactDetailText, { color: theme.textSecondary }]}>{contact.phone}</Text>
                </View>
              )}
              {contact.email && (
                <View style={styles.contactDetailRow}>
                  <Text style={[styles.contactDetailText, { color: theme.textSecondary }]}>{contact.email}</Text>
                </View>
              )}
            </View>
            
            {/* Supplies */}
            {contact.supplies && (
              <View style={styles.suppliesSection}>
                <Text style={[styles.suppliesLabel, { color: theme.textSecondary }]}>Supplies:</Text>
                <View style={styles.suppliesTags}>
                  {contact.supplies.split(',').map((item, i) => (
                    <View key={i} style={[styles.supplyTag, { backgroundColor: theme.elevated, borderColor: theme.border }]}>
                      <Text style={[styles.supplyTagText, { color: theme.text }]}>{item.trim()}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}
            
            {/* Notes */}
            {contact.notes && (
              <Text style={[styles.contactNotes, { color: theme.textMuted }]}>"{contact.notes}"</Text>
            )}
            
            {/* Actions */}
            <View style={styles.contactActions}>
              <TouchableOpacity 
                style={[styles.contactEditBtn, { borderColor: theme.accent }]}
                onPress={() => openEditContact(contact)}
              >
                <Text style={[styles.contactEditText, { color: theme.accent }]}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.contactDeleteBtn, { borderColor: theme.error }]}
                onPress={() => deleteContact(contact.id)}
              >
                <Text style={[styles.contactDeleteText, { color: theme.error }]}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  )

  // Order Planner View with AI Procurement
  const renderOrderPlanner = () => {
    const itemsToOrder = shoppingList.filter(i => i.toOrder > 0)
    
    return (
      <ScrollView 
        style={[styles.content, { backgroundColor: theme.background }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.accent} />}
      >
        {/* Header */}
        <View style={[styles.pageHeader, { backgroundColor: theme.surface }]}>
          <Text style={[styles.pageTitle, { color: theme.text }]}>AI Order Planner</Text>
          <Text style={[styles.pageSubtitle, { color: theme.textSecondary }]}>Smart procurement optimization</Text>
        </View>

        {/* Quick Actions */}
        <View style={[styles.aiSection, { backgroundColor: theme.card }]}>
          <Text style={[styles.aiSectionTitle, { color: theme.text }]}>Create Shopping List</Text>
          <Text style={[styles.aiSectionSubtitle, { color: theme.textSecondary }]}>Choose how to generate your list:</Text>
          
          <TouchableOpacity 
            style={[styles.aiActionBtn, { backgroundColor: theme.elevated }]}
            onPress={calculateShoppingListFromLowStock}
          >
            <View style={styles.aiActionContent}>
              <View style={styles.aiActionText}>
                <Text style={[styles.aiActionTitle, { color: theme.text }]}>From Low Stock Items</Text>
                <Text style={[styles.aiActionDesc, { color: theme.textSecondary }]}>Auto-add items that need restocking</Text>
              </View>
            </View>
          </TouchableOpacity>
          
          {recipes.length > 0 && (
            <View style={styles.recipeOrderSection}>
              <Text style={[styles.recipeOrderLabel, { color: theme.textSecondary }]}>Or from Recipes:</Text>
              {recipes.slice(0, 5).map((recipe) => {
                const inPlan = orderPlanRecipes.find(r => r.recipeId === recipe.id)
                return (
                  <View 
                    key={recipe.id}
                    style={[styles.recipeOrderItem, { backgroundColor: theme.elevated }, inPlan && { borderColor: theme.accent, borderWidth: 1 }]}
                  >
                    <TouchableOpacity 
                      style={styles.recipeOrderNameArea}
                      onPress={() => inPlan ? removeRecipeFromOrderPlan(recipe.id) : addRecipeToOrderPlan(recipe.id, 1)}
                    >
                      <Text style={[styles.recipeOrderName, { color: theme.text }]}>{recipe.name}</Text>
                    </TouchableOpacity>
                    {inPlan && (
                      <View style={styles.recipeQtyControls}>
                        <TouchableOpacity 
                          style={[styles.qtyBtn, { backgroundColor: theme.surface }]}
                          onPress={() => updateRecipeQuantity(recipe.id, -1)}
                        >
                          <Text style={[styles.qtyBtnText, { color: theme.text }]}>−</Text>
                        </TouchableOpacity>
                        <Text style={[styles.recipeOrderQty, { color: theme.accent }]}>{inPlan.quantity}</Text>
                        <TouchableOpacity 
                          style={[styles.qtyBtn, { backgroundColor: theme.surface }]}
                          onPress={() => updateRecipeQuantity(recipe.id, 1)}
                        >
                          <Text style={[styles.qtyBtnText, { color: theme.text }]}>+</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                )
              })}
              
              {orderPlanRecipes.length > 0 && (
                <TouchableOpacity
                  style={[styles.addButton, { backgroundColor: theme.success }]}
                  onPress={calculateShoppingListFromRecipes}
                >
                  <Text style={[styles.addButtonText, { color: '#fff' }]}>Calculate from Recipes</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>

        {/* Add Custom Ingredient Section */}
        <View style={[styles.aiSection, { backgroundColor: theme.card }]}>
          <Text style={[styles.aiSectionTitle, { color: theme.text }]}>Add Custom Item</Text>
          <Text style={[styles.aiSectionSubtitle, { color: theme.textSecondary }]}>Manually add items to your shopping list</Text>
          
          <View style={styles.customIngredientRow}>
            <TextInput
              style={[styles.customIngredientNameInput, { backgroundColor: theme.surface, color: theme.text, borderColor: theme.border }]}
              placeholder="Item name"
              placeholderTextColor={theme.textMuted}
              value={customIngredientName}
              onChangeText={setCustomIngredientName}
            />
            <TextInput
              style={[styles.customIngredientQtyInput, { backgroundColor: theme.surface, color: theme.text, borderColor: theme.border }]}
              placeholder="Qty"
              placeholderTextColor={theme.textMuted}
              value={customIngredientQty}
              onChangeText={setCustomIngredientQty}
              keyboardType="numeric"
            />
          </View>
          
          <View style={styles.customIngredientUnitRow}>
            <Text style={[styles.customIngredientLabel, { color: theme.textSecondary }]}>Unit:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.unitScrollView}>
              {['pcs', 'kg', 'g', 'litre', 'ml'].map((unit) => (
                <TouchableOpacity 
                  key={unit}
                  style={[styles.unitOption, { backgroundColor: theme.elevated }, customIngredientUnit === unit && { backgroundColor: theme.accent }]}
                  onPress={() => setCustomIngredientUnit(unit)}
                >
                  <Text style={[styles.unitOptionText, { color: theme.textSecondary }, customIngredientUnit === unit && { color: '#000' }]}>{unit}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
          
          <TouchableOpacity
            style={[styles.addButton, { backgroundColor: theme.accent, opacity: (!customIngredientName.trim() || !customIngredientQty) ? 0.5 : 1 }]}
            onPress={addCustomIngredient}
            disabled={!customIngredientName.trim() || !customIngredientQty}
          >
            <Text style={[styles.addButtonText, { color: '#000' }]}>Add to List</Text>
          </TouchableOpacity>
        </View>

        {/* Shopping List */}
        {shoppingList.length > 0 && (
          <View style={[styles.aiSection, { backgroundColor: theme.card }]}>
            <View style={styles.shoppingListHeader}>
              <View>
                <Text style={[styles.aiSectionTitle, { color: theme.text }]}>Shopping List</Text>
                <Text style={[styles.aiSectionSubtitle, { color: theme.textSecondary }]}>{itemsToOrder.length} items to order</Text>
              </View>
              {shoppingList.length > 0 && (
                <TouchableOpacity
                  style={[styles.clearListBtn, { backgroundColor: theme.error + '20' }]}
                  onPress={() => setShoppingList([])}
                >
                  <Text style={[styles.clearListBtnText, { color: theme.error }]}>Clear All</Text>
                </TouchableOpacity>
              )}
            </View>
            
            {shoppingList.map((item, index) => (
              <View key={index} style={[styles.shoppingItem, { backgroundColor: theme.elevated }, item.toOrder === 0 && { opacity: 0.5 }, item.isCustom && { borderLeftWidth: 3, borderLeftColor: theme.accent }]}>
                <View style={styles.shoppingItemInfo}>
                  <Text style={[styles.shoppingItemName, { color: theme.text }]}>{item.name}</Text>
                  <Text style={[styles.shoppingItemDetails, { color: theme.textSecondary }]}>
                    {item.isCustom ? 'Custom item' : `Need: ${item.required} | Have: ${item.available}`}
                  </Text>
                </View>
                <View style={styles.shoppingItemRight}>
                  <TextInput
                    style={[styles.shoppingItemInput, { backgroundColor: theme.surface, color: theme.text, borderColor: theme.border }]}
                    value={String(item.toOrder)}
                    onChangeText={(v) => updateShoppingListItem(index, 'toOrder', v)}
                    keyboardType="numeric"
                  />
                  <Text style={[styles.shoppingItemUnit, { color: theme.textSecondary }]}>{item.unit}</Text>
                </View>
                <TouchableOpacity onPress={() => removeShoppingListItem(index)}>
                  <Text style={[styles.shoppingItemDelete, { color: theme.error }]}>✕</Text>
                </TouchableOpacity>
              </View>
            ))}
            
            {itemsToOrder.length === 0 && (
              <View style={[styles.allInStockBox, { backgroundColor: theme.success + '20' }]}>
                <Text style={[styles.allInStockText, { color: theme.success }]}>All items in stock!</Text>
              </View>
            )}
          </View>
        )}

        {/* AI Procurement */}
        {shoppingList.length > 0 && itemsToOrder.length > 0 && (
          <View style={[styles.aiSection, { backgroundColor: theme.card }]}>
            <View style={styles.aiProcurementHeader}>
              <Text style={[styles.aiSectionTitle, { color: theme.text }]}>AI Smart Procurement</Text>
              <View style={[styles.aiBadge, { backgroundColor: theme.accent }]}>
                <Text style={[styles.aiBadgeText, { color: '#000' }]}>AI</Text>
              </View>
            </View>
            <Text style={[styles.aiSectionSubtitle, { color: theme.textSecondary }]}>
              Auto-split orders by supplier based on what they sell
            </Text>
            
            {/* Urgency Mode */}
            <Text style={[styles.urgencyLabel, { color: theme.textSecondary }]}>Order Priority:</Text>
            <View style={styles.urgencyOptions}>
              <TouchableOpacity 
                style={[styles.urgencyBtn, { backgroundColor: theme.elevated }, urgencyMode === 'urgent' && { backgroundColor: theme.accent }]}
                onPress={() => setUrgencyMode('urgent')}
              >
                <Text style={[styles.urgencyBtnText, { color: theme.textSecondary }, urgencyMode === 'urgent' && { color: '#000' }]}>
                  Urgent
                </Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.urgencyBtn, { backgroundColor: theme.elevated }, urgencyMode === 'standard' && { backgroundColor: theme.accent }]}
                onPress={() => setUrgencyMode('standard')}
              >
                <Text style={[styles.urgencyBtnText, { color: theme.textSecondary }, urgencyMode === 'standard' && { color: '#000' }]}>
                  Standard
                </Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.urgencyBtn, { backgroundColor: theme.elevated }, urgencyMode === 'budget' && { backgroundColor: theme.accent }]}
                onPress={() => setUrgencyMode('budget')}
              >
                <Text style={[styles.urgencyBtnText, { color: theme.textSecondary }, urgencyMode === 'budget' && { color: '#000' }]}>
                  Budget
                </Text>
              </TouchableOpacity>
            </View>
            
            {contacts.length === 0 ? (
              <View style={[styles.noSuppliersWarning, { backgroundColor: theme.warning + '15' }]}>
                <Text style={[styles.noSuppliersText, { color: theme.warning }]}>No suppliers found!</Text>
                <Text style={[styles.noSuppliersSubtext, { color: theme.textSecondary }]}>Add suppliers in Contacts to use AI procurement</Text>
              </View>
            ) : (
              <TouchableOpacity
                style={[styles.addButton, { backgroundColor: theme.accent }]}
                onPress={generateAIProcurement}
              >
                <Text style={[styles.addButtonText, { color: '#000' }]}>Generate Supplier Orders</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* AI Generated Orders */}
        {showAIProcurement && supplierOrders.length > 0 && (
          <View style={styles.supplierOrdersSection}>
            <View style={styles.supplierOrdersTitleRow}>
              <Text style={[styles.supplierOrdersTitle, { color: theme.text }]}>
                Generated Purchase Orders ({supplierOrders.length})
              </Text>
              <Text style={[styles.copyHint, { color: theme.textSecondary }]}>
                Copy each order separately ↓
              </Text>
            </View>
            
            {supplierOrders.map((order, idx) => (
              <View 
                key={order.supplier.id || idx} 
                style={[
                  styles.supplierOrderCard,
                  { backgroundColor: theme.card },
                  order.supplier.id === 'unassigned' && { borderLeftWidth: 3, borderLeftColor: theme.warning }
                ]}
              >
                <View style={styles.supplierOrderHeader}>
                  <Text style={[styles.supplierOrderName, { color: theme.text }]}>{order.supplier.name}</Text>
                  {order.supplier.id !== 'unassigned' && (
                    <View style={styles.supplierBadges}>
                      <View style={[styles.supplierBadge, { backgroundColor: theme.elevated }]}>
                        <Text style={[styles.supplierBadgeText, { color: theme.textSecondary }]}>{getPricingLabel(order.supplier.pricingTier)}</Text>
                      </View>
                      <View style={[styles.supplierBadge, { backgroundColor: theme.elevated }]}>
                        <Text style={[styles.supplierBadgeText, { color: theme.textSecondary }]}>{getDeliveryLabel(order.supplier.deliverySpeed)}</Text>
                      </View>
                    </View>
                  )}
                </View>
                
                {order.supplier.phone && (
                  <Text style={[styles.supplierContact, { color: theme.textSecondary }]}>{order.supplier.phone}</Text>
                )}
                {order.supplier.email && (
                  <Text style={[styles.supplierContact, { color: theme.textSecondary }]}>{order.supplier.email}</Text>
                )}
                
                <View style={styles.supplierItemsList}>
                  <Text style={[styles.supplierItemsLabel, { color: theme.textSecondary }]}>Items ({order.items.length}):</Text>
                  {order.items.map((item, i) => (
                    <View key={i} style={[styles.supplierItem, { backgroundColor: theme.elevated }]}>
                      <Text style={[styles.supplierItemName, { color: theme.text }]}>{item.name}</Text>
                      <Text style={[styles.supplierItemQty, { color: theme.accent }]}>{item.toOrder} {item.unit}</Text>
                    </View>
                  ))}
                </View>
                
                {/* Create Order List Button */}
                <TouchableOpacity 
                  style={[styles.createListBtn, { backgroundColor: theme.accent }]}
                  onPress={() => openOrderList(order)}
                >
                  <Text style={[styles.createListBtnText, { color: '#000' }]}>
                    📄 Create Order List
                  </Text>
                </TouchableOpacity>
              </View>
            ))}
            
            {supplierOrders.some(o => o.supplier.id === 'unassigned') && (
              <View style={[styles.unmatchedWarning, { backgroundColor: theme.warning + '15' }]}>
                <Text style={[styles.unmatchedText, { color: theme.warning }]}>
                  Some items couldn't be matched. Update supplier "Supplies" field.
                </Text>
              </View>
            )}
          </View>
        )}
        
        {/* Empty State */}
        {shoppingList.length === 0 && (
          <View style={[styles.emptyCard, { backgroundColor: theme.card }]}>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>No Shopping List Yet</Text>
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>Generate a list from low stock items or recipes above</Text>
          </View>
        )}
      </ScrollView>
    )
  }

  // Profile View
  const renderProfile = () => (
    <ScrollView 
      style={[styles.content, { backgroundColor: theme.background }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.accent} />}
    >
      {/* Header */}
      <View style={[styles.pageHeader, { backgroundColor: theme.surface }]}>
        <Text style={[styles.pageTitle, { color: theme.text }]}>My Profile</Text>
        <Text style={[styles.pageSubtitle, { color: theme.textSecondary }]}>
          {isOwner ? 'Business Owner' : 'Staff Member'}
        </Text>
      </View>

      {/* Role Badge */}
      <View style={[styles.profileSection, { backgroundColor: theme.card }]}>
        <View style={styles.roleBadgeContainer}>
          <View style={[styles.roleBadgeLarge, { backgroundColor: theme.accent + '20', borderColor: theme.accent, borderWidth: 1 }]}>
            <Text style={[styles.roleBadgeName, { color: theme.accent }]}>{isOwner ? 'Business Owner' : 'Staff Member'}</Text>
          </View>
          {userProfile?.organizationName && (
            <Text style={[styles.organizationLabel, { color: theme.textSecondary }]}>
              {userProfile.organizationName}
            </Text>
          )}
        </View>
      </View>

      {/* Account Info */}
      <View style={[styles.profileSection, { backgroundColor: theme.card }]}>
        <View style={styles.profileSectionHeader}>
          <Text style={[styles.profileSectionTitle, { color: theme.text }]}>Account Information</Text>
        </View>
        
        <View style={styles.profileForm}>
          {userProfile?.firstName && (
            <>
              <Text style={[styles.profileLabel, { color: theme.textSecondary }]}>Name</Text>
              <View style={[styles.profileInputDisabled, { backgroundColor: theme.elevated }]}>
                <Text style={[styles.profileInputDisabledText, { color: theme.text }]}>
                  {userProfile.firstName} {userProfile.lastName || ''}
                </Text>
              </View>
            </>
          )}
          
          <Text style={[styles.profileLabel, { color: theme.textSecondary }]}>Display Name</Text>
          <TextInput
            style={[styles.profileInput, { backgroundColor: theme.elevated, color: theme.text, borderColor: theme.border }]}
            value={displayName}
            onChangeText={setDisplayName}
            placeholder="Enter your name"
            placeholderTextColor={theme.textMuted}
          />
          
          <Text style={[styles.profileLabel, { color: theme.textSecondary }]}>Email</Text>
          <View style={[styles.profileInputDisabled, { backgroundColor: theme.elevated }]}>
            <Text style={[styles.profileInputDisabledText, { color: theme.text }]}>{user?.email}</Text>
          </View>
          
          <TouchableOpacity
            style={[styles.saveButton, { backgroundColor: theme.accent }]}
            onPress={saveProfile}
            disabled={savingProfile}
          >
            <Text style={[styles.saveButtonText, { color: '#000' }]}>{savingProfile ? 'Saving...' : 'Save Changes'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Staff: Show Assigned Stores */}
      {isStaff && (
        <View style={[styles.profileSection, { backgroundColor: theme.card }]}>
          <View style={styles.profileSectionHeader}>
            <Text style={[styles.profileSectionTitle, { color: theme.text }]}>Your Assigned Stores</Text>
          </View>
          
          {userProfile?.assignedStoreNames?.length > 0 ? (
            userProfile.assignedStoreNames.map((name, index) => (
              <View key={index} style={[styles.assignedStoreRow, { backgroundColor: theme.elevated }]}>
                <Text style={[styles.assignedStoreName, { color: theme.text }]}>{name}</Text>
              </View>
            ))
          ) : (
            <View style={[styles.noStoresBox, { backgroundColor: theme.elevated }]}>
              <Text style={[styles.noStoresText, { color: theme.textSecondary }]}>No stores assigned yet. Contact your owner.</Text>
            </View>
          )}
        </View>
      )}

      {/* Owner: Stores Section */}
      {isOwner && (
        <View style={[styles.profileSection, { backgroundColor: theme.card }]}>
          <View style={styles.profileSectionHeader}>
            <Text style={[styles.profileSectionTitle, { color: theme.text }]}>Your Stores</Text>
          </View>
          
          {/* Create Store Form */}
          <View style={[styles.createStoreForm, { backgroundColor: theme.elevated }]}>
            <Text style={[styles.createStoreLabel, { color: theme.textSecondary }]}>Create New Store</Text>
            <View style={styles.createStoreRow}>
              <TextInput
                style={[styles.createStoreInput, { backgroundColor: theme.surface, color: theme.text, borderColor: theme.border }]}
                placeholder="Store name"
                placeholderTextColor={theme.textMuted}
                value={newStoreName}
                onChangeText={setNewStoreName}
              />
              <TouchableOpacity 
                style={[styles.createStoreBtn, { backgroundColor: theme.accent }]}
                onPress={addStore}
              >
                <Text style={[styles.createStoreBtnText, { color: '#000' }]}>Create</Text>
              </TouchableOpacity>
            </View>
          </View>
          
          {stores.length === 0 ? (
            <View style={[styles.noStoresBox, { backgroundColor: theme.elevated }]}>
              <Text style={[styles.noStoresText, { color: theme.textSecondary }]}>No stores yet. Create your first store above!</Text>
            </View>
          ) : (
            stores.map((store) => (
              <TouchableOpacity
                key={store.id}
                style={[
                  styles.profileStoreItem,
                  { backgroundColor: theme.elevated },
                  selectedStore?.id === store.id && { borderColor: theme.accent, borderWidth: 1 }
                ]}
                onPress={() => {
                  setSelectedStore(store)
                  setView('dashboard')
                }}
              >
                <Text style={[styles.profileStoreName, { color: theme.text }]}>{store.name}</Text>
                {selectedStore?.id === store.id && (
                  <Text style={[styles.profileStoreCheck, { color: theme.accent }]}>✓</Text>
                )}
              </TouchableOpacity>
            ))
          )}
        </View>
      )}

      {/* Appearance Settings */}
      <View style={[styles.profileSection, { backgroundColor: theme.card }]}>
        <View style={styles.profileSectionHeader}>
          <Text style={[styles.profileSectionTitle, { color: theme.text }]}>Appearance</Text>
        </View>
        
        <View style={styles.themeToggleRow}>
          <View style={styles.themeToggleInfo}>
            <Text style={[styles.themeToggleLabel, { color: theme.text }]}>
              {isDarkMode ? 'Dark Mode' : 'Light Mode'}
            </Text>
            <Text style={[styles.themeToggleSubtext, { color: theme.textSecondary }]}>
              {isDarkMode ? 'Easy on the eyes' : 'Classic bright look'}
            </Text>
          </View>
          <TouchableOpacity 
            style={[
              styles.themeToggleSwitch,
              { backgroundColor: isDarkMode ? theme.accent : theme.elevated }
            ]}
            onPress={() => setIsDarkMode(!isDarkMode)}
          >
            <View style={[
              styles.themeToggleKnob,
              { 
                backgroundColor: '#fff',
                transform: [{ translateX: isDarkMode ? 22 : 2 }]
              }
            ]} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Account Actions */}
      <View style={[styles.profileSection, { backgroundColor: theme.card }]}>
        <View style={styles.profileSectionHeader}>
          <Text style={[styles.profileSectionTitle, { color: theme.text }]}>Account Actions</Text>
        </View>
        
        <TouchableOpacity style={[styles.logoutButton, { backgroundColor: theme.error }]} onPress={handleLogout}>
          <Text style={styles.logoutButtonText}>Sign Out</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  )

  // Staff View (Owner Only)
  const renderStaff = () => (
    <ScrollView 
      style={[styles.content, { backgroundColor: theme.background }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.accent} />}
    >
      {/* Header */}
      <View style={[styles.pageHeader, { backgroundColor: theme.surface }]}>
        <Text style={[styles.pageTitle, { color: theme.text }]}>Staff Management</Text>
        <Text style={[styles.pageSubtitle, { color: theme.textSecondary }]}>{staffMembers.length} staff member(s)</Text>
      </View>

      {/* Invite Staff Button */}
      <TouchableOpacity 
        style={[styles.addButton, { backgroundColor: theme.accent }]}
        onPress={() => setShowInviteModal(true)}
      >
        <Text style={[styles.addButtonText, { color: '#000' }]}>+ Invite Staff Member</Text>
      </TouchableOpacity>

      {/* Current Staff Members */}
      <View style={styles.staffSection}>
        <Text style={[styles.staffSectionTitle, { color: theme.text }]}>Current Staff ({staffMembers.length})</Text>
        
        {staffMembers.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: theme.card }]}>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>No staff members yet</Text>
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>Invite your first team member above</Text>
          </View>
        ) : (
          staffMembers.map((staff) => (
            <View key={staff.id} style={[styles.staffCard, { backgroundColor: theme.card }]}>
              <View style={styles.staffHeader}>
                <View style={[styles.staffAvatar, { backgroundColor: theme.accent + '30' }]}>
                  <Text style={[styles.staffAvatarText, { color: theme.accent }]}>
                    {(staff.firstName?.charAt(0) || staff.email?.charAt(0) || '?').toUpperCase()}
                  </Text>
                </View>
                <View style={styles.staffInfo}>
                  <Text style={[styles.staffName, { color: theme.text }]}>
                    {staff.firstName ? `${staff.firstName} ${staff.lastName || ''}` : staff.email}
                  </Text>
                  <Text style={[styles.staffEmail, { color: theme.textSecondary }]}>{staff.email}</Text>
                </View>
                <View style={[styles.staffStatusBadge, { backgroundColor: theme.success + '20' }]}>
                  <Text style={[styles.staffStatusText, { color: theme.success }]}>Active</Text>
                </View>
              </View>
              
              {/* Assigned Stores */}
              <View style={styles.assignedStoresSection}>
                <Text style={[styles.assignedStoresLabel, { color: theme.textSecondary }]}>Assigned Stores:</Text>
                <View style={styles.assignedStoresTags}>
                  {staff.assignedStoreNames?.length > 0 ? (
                    staff.assignedStoreNames.map((name, i) => (
                      <View key={i} style={[styles.storeTag, { backgroundColor: theme.elevated, borderColor: theme.border }]}>
                        <Text style={[styles.storeTagText, { color: theme.text }]}>{name}</Text>
                      </View>
                    ))
                  ) : (
                    <Text style={[styles.noStoresAssigned, { color: theme.textMuted }]}>No stores assigned</Text>
                  )}
                </View>
              </View>
              
              {/* Actions */}
              <View style={styles.staffActions}>
                <TouchableOpacity 
                  style={[styles.staffEditBtn, { borderColor: theme.accent }]}
                  onPress={() => openEditStaffModal(staff)}
                >
                  <Text style={[styles.staffEditText, { color: theme.accent }]}>Edit Stores</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.staffRemoveBtn, { borderColor: theme.error }]}
                  onPress={() => removeStaff(staff.id, staff.email)}
                >
                  <Text style={[styles.staffRemoveText, { color: theme.error }]}>Remove</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </View>

      {/* Pending Invites */}
      <View style={styles.staffSection}>
        <Text style={[styles.staffSectionTitle, { color: theme.text }]}>Pending Invites ({pendingInvites.length})</Text>
        
        {pendingInvites.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: theme.card }]}>
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>No pending invites</Text>
          </View>
        ) : (
          pendingInvites.map((invite) => (
            <View key={invite.id} style={[styles.inviteCard, { backgroundColor: theme.card }]}>
              <View style={styles.inviteHeader}>
                <View style={styles.inviteInfo}>
                  <Text style={[styles.inviteEmail, { color: theme.text }]}>{invite.email}</Text>
                  <View style={styles.inviteCodeRow}>
                    <Text style={[styles.inviteCodeLabel, { color: theme.textSecondary }]}>Code:</Text>
                    <Text style={[styles.inviteCode, { color: theme.accent }]}>{invite.inviteCode}</Text>
                    <TouchableOpacity 
                      style={[styles.copyCodeBtn, { backgroundColor: theme.elevated }]}
                      onPress={() => {
                        Clipboard.setStringAsync(invite.inviteCode)
                        Alert.alert('Copied!', `Invite code "${invite.inviteCode}" copied to clipboard`)
                      }}
                    >
                      <Text style={[styles.copyCodeBtnText, { color: theme.accent }]}>Copy</Text>
                    </TouchableOpacity>
                  </View>
                </View>
                <View style={[styles.pendingBadge, { backgroundColor: theme.warning + '20' }]}>
                  <Text style={[styles.pendingBadgeText, { color: theme.warning }]}>Pending</Text>
                </View>
              </View>
              
              {/* Assigned Stores */}
              {invite.assignedStoreNames?.length > 0 && (
                <View style={styles.inviteStores}>
                  {invite.assignedStoreNames.map((name, i) => (
                    <View key={i} style={[styles.inviteStoreTag, { backgroundColor: theme.elevated }]}>
                      <Text style={[styles.inviteStoreTagText, { color: theme.text }]}>{name}</Text>
                    </View>
                  ))}
                </View>
              )}
              
              <TouchableOpacity 
                style={[styles.deleteInviteBtn, { borderColor: theme.error }]}
                onPress={() => deleteInvite(invite.id)}
              >
                <Text style={[styles.deleteInviteText, { color: theme.error }]}>Cancel Invite</Text>
              </TouchableOpacity>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  )

  // Staff Invite Modal
  const renderStaffInviteModal = () => (
    <Modal
      visible={showInviteModal}
      animationType="slide"
      transparent={true}
      onRequestClose={closeInviteModal}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { maxHeight: '85%' }]}>
          {!generatedInviteCode ? (
            <>
              <Text style={styles.modalTitle}>Invite Staff Member</Text>
              
              <Text style={styles.inputLabel}>Staff Email Address</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="staff@example.com"
                value={inviteEmail}
                onChangeText={setInviteEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
              
              <Text style={styles.inputLabel}>Assign Store Access</Text>
              <Text style={styles.inputHint}>Select which stores this staff member can access:</Text>
              
              {stores.length === 0 ? (
                <View style={styles.noStoresWarning}>
                  <Text style={styles.noStoresWarningText}>⚠️ Create a store first before inviting staff</Text>
                </View>
              ) : (
                <ScrollView style={{ maxHeight: 200 }}>
                  {stores.map((store) => (
                    <TouchableOpacity
                      key={store.id}
                      style={[
                        styles.storeCheckbox,
                        selectedStoresForInvite.includes(store.id) && styles.storeCheckboxSelected
                      ]}
                      onPress={() => toggleStoreForInvite(store.id)}
                    >
                      <Text style={styles.storeCheckboxIcon}>
                        {selectedStoresForInvite.includes(store.id) ? '☑️' : '⬜'}
                      </Text>
                      <Text style={styles.storeCheckboxText}>🏪 {store.name}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              )}
              
              {selectedStoresForInvite.length > 0 && (
                <View style={styles.selectedStoresInfo}>
                  <Text style={styles.selectedStoresInfoText}>
                    ✓ Staff will have access to {selectedStoresForInvite.length} store(s)
                  </Text>
                </View>
              )}
              
              <View style={styles.modalActions}>
                <GradientButton
                  onPress={createStaffInvite}
                  title="Create Invite Code"
                  colors={[colors.primary, colors.primaryDark]}
                  disabled={!inviteEmail.trim() || selectedStoresForInvite.length === 0}
                />
                <TouchableOpacity style={styles.modalCancelBtn} onPress={closeInviteModal}>
                  <Text style={styles.modalCancelText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <>
              <Text style={styles.modalTitle}>✅ Invite Created!</Text>
              
              <View style={styles.inviteSuccessBox}>
                <Text style={styles.inviteSuccessEmail}>For: {generatedInviteCode.email}</Text>
                
                {generatedInviteCode.stores?.length > 0 && (
                  <View style={styles.inviteSuccessStores}>
                    <Text style={styles.inviteSuccessStoresLabel}>Store Access:</Text>
                    <Text style={styles.inviteSuccessStoresText}>
                      {generatedInviteCode.stores.join(', ')}
                    </Text>
                  </View>
                )}
              </View>
              
              <Text style={styles.shareCodeLabel}>Share this code with the staff member:</Text>
              
              <TouchableOpacity 
                style={styles.inviteCodeDisplay}
                onPress={() => {
                  Clipboard.setStringAsync(generatedInviteCode.code)
                  Alert.alert('Copied!', `Invite code "${generatedInviteCode.code}" copied to clipboard`)
                }}
                activeOpacity={0.8}
              >
                <Text style={styles.inviteCodeBig}>{generatedInviteCode.code}</Text>
                <View style={styles.copyBadge}>
                  <Text style={styles.copyBadgeText}>📋 Tap to Copy</Text>
                </View>
              </TouchableOpacity>
              
              <View style={styles.inviteInstructions}>
                <Text style={styles.inviteInstructionsTitle}>Instructions:</Text>
                <Text style={styles.inviteInstructionsText}>1. Go to registration page</Text>
                <Text style={styles.inviteInstructionsText}>2. Select "Staff Member" role</Text>
                <Text style={styles.inviteInstructionsText}>3. Enter code: {generatedInviteCode.code}</Text>
                <Text style={styles.inviteInstructionsText}>4. Complete registration</Text>
              </View>
              
              <GradientButton
                onPress={closeInviteModal}
                title="Done"
                colors={[colors.success, colors.successLight]}
              />
            </>
          )}
        </View>
      </View>
    </Modal>
  )

  // Edit Staff Stores Modal
  const renderEditStaffModal = () => (
    <Modal
      visible={!!editStaffModal}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setEditStaffModal(null)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Edit Store Access</Text>
          <Text style={styles.editStaffName}>
            {editStaffModal?.firstName} {editStaffModal?.lastName || ''}
          </Text>
          
          <Text style={styles.inputLabel}>Select stores this staff can access:</Text>
          
          <ScrollView style={{ maxHeight: 250 }}>
            {stores.map((store) => (
              <TouchableOpacity
                key={store.id}
                style={[
                  styles.storeCheckbox,
                  editStoresSelection.includes(store.id) && styles.storeCheckboxSelected
                ]}
                onPress={() => toggleStoreForEdit(store.id)}
              >
                <Text style={styles.storeCheckboxIcon}>
                  {editStoresSelection.includes(store.id) ? '☑️' : '⬜'}
                </Text>
                <Text style={styles.storeCheckboxText}>🏪 {store.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          
          {editStoresSelection.length === 0 && (
            <View style={styles.noStoresWarning}>
              <Text style={styles.noStoresWarningText}>⚠️ Staff must have access to at least one store</Text>
            </View>
          )}
          
          <View style={styles.modalActions}>
            <GradientButton
              onPress={saveStaffStoreAssignment}
              title="Save Changes"
              colors={[colors.primary, colors.primaryDark]}
              disabled={editStoresSelection.length === 0}
            />
            <TouchableOpacity 
              style={styles.modalCancelBtn} 
              onPress={() => setEditStaffModal(null)}
            >
              <Text style={styles.modalCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  )

  // Add Contact Modal
  const renderAddContactModal = () => (
    <Modal
      visible={showAddContact}
      animationType="slide"
      transparent={true}
      onRequestClose={() => {
        setShowAddContact(false)
        resetContactForm()
      }}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { maxHeight: '85%' }]}>
          <Text style={styles.modalTitle}>
            {editingContact ? 'Edit Supplier' : 'Add New Supplier'}
          </Text>
          
          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={styles.inputLabel}>Supplier Name *</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="e.g., ABC Distributors"
              value={contactForm.name}
              onChangeText={(v) => setContactForm({...contactForm, name: v})}
            />
            
            <Text style={styles.inputLabel}>Phone Number</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="+91 98765 43210"
              value={contactForm.phone}
              onChangeText={(v) => setContactForm({...contactForm, phone: v})}
              keyboardType="phone-pad"
            />
            
            <Text style={styles.inputLabel}>Email</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="supplier@example.com"
              value={contactForm.email}
              onChangeText={(v) => setContactForm({...contactForm, email: v})}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            
            <Text style={styles.inputLabel}>Location / Address</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="City, State or full address"
              value={contactForm.location}
              onChangeText={(v) => setContactForm({...contactForm, location: v})}
            />
            
            <Text style={styles.inputLabel}>What do they supply?</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Flour, Sugar, Oil (comma-separated)"
              value={contactForm.supplies}
              onChangeText={(v) => setContactForm({...contactForm, supplies: v})}
            />
            
            {/* AI Procurement Fields */}
            <Text style={styles.inputLabel}>Pricing Tier (for AI)</Text>
            <View style={styles.pricingOptions}>
              <TouchableOpacity 
                style={[styles.pricingBtn, contactForm.pricingTier === 'budget' && styles.pricingBtnActive]}
                onPress={() => setContactForm({...contactForm, pricingTier: 'budget'})}
              >
                <Text style={[styles.pricingBtnText, contactForm.pricingTier === 'budget' && styles.pricingBtnTextActive]}>💰 Budget</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.pricingBtn, contactForm.pricingTier === 'standard' && styles.pricingBtnActive]}
                onPress={() => setContactForm({...contactForm, pricingTier: 'standard'})}
              >
                <Text style={[styles.pricingBtnText, contactForm.pricingTier === 'standard' && styles.pricingBtnTextActive]}>⚖️ Standard</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.pricingBtn, contactForm.pricingTier === 'premium' && styles.pricingBtnActive]}
                onPress={() => setContactForm({...contactForm, pricingTier: 'premium'})}
              >
                <Text style={[styles.pricingBtnText, contactForm.pricingTier === 'premium' && styles.pricingBtnTextActive]}>💎 Premium</Text>
              </TouchableOpacity>
            </View>
            
            <Text style={styles.inputLabel}>Delivery Speed (for AI)</Text>
            <View style={styles.pricingOptions}>
              <TouchableOpacity 
                style={[styles.pricingBtn, contactForm.deliverySpeed === 'fast' && styles.pricingBtnActive]}
                onPress={() => setContactForm({...contactForm, deliverySpeed: 'fast'})}
              >
                <Text style={[styles.pricingBtnText, contactForm.deliverySpeed === 'fast' && styles.pricingBtnTextActive]}>🚀 Fast</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.pricingBtn, contactForm.deliverySpeed === 'standard' && styles.pricingBtnActive]}
                onPress={() => setContactForm({...contactForm, deliverySpeed: 'standard'})}
              >
                <Text style={[styles.pricingBtnText, contactForm.deliverySpeed === 'standard' && styles.pricingBtnTextActive]}>📦 Standard</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.pricingBtn, contactForm.deliverySpeed === 'slow' && styles.pricingBtnActive]}
                onPress={() => setContactForm({...contactForm, deliverySpeed: 'slow'})}
              >
                <Text style={[styles.pricingBtnText, contactForm.deliverySpeed === 'slow' && styles.pricingBtnTextActive]}>🐢 Slow</Text>
              </TouchableOpacity>
            </View>
            
            <Text style={styles.inputLabel}>Notes (Optional)</Text>
            <TextInput
              style={[styles.modalInput, { height: 80, textAlignVertical: 'top' }]}
              placeholder="Any additional notes..."
              value={contactForm.notes}
              onChangeText={(v) => setContactForm({...contactForm, notes: v})}
              multiline
            />
          </ScrollView>
          
          <View style={styles.modalActions}>
            <GradientButton
              onPress={saveContact}
              title={editingContact ? 'Save Changes' : 'Add Supplier'}
              colors={[colors.success, colors.successLight]}
            />
            <TouchableOpacity 
              style={styles.modalCancelBtn} 
              onPress={() => {
                setShowAddContact(false)
                resetContactForm()
              }}
            >
              <Text style={styles.modalCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  )

  // Add Recipe Modal
  const renderAddRecipeModal = () => {
    const unitTypes = ['pcs', 'kg', 'g', 'litre', 'ml', 'box', 'pack']
    
    return (
      <Modal
        visible={showAddRecipe}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowAddRecipe(false)}
      >
        <KeyboardAvoidingView 
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 20 : 0}
        >
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <View style={styles.modalOverlay}>
              <View style={[styles.modalContent, styles.tallModal, { backgroundColor: theme.card }]}>
                <ScrollView 
                  keyboardShouldPersistTaps="handled"
                  contentContainerStyle={styles.modalScrollContent}
                  showsVerticalScrollIndicator={false}
                >
                  <Text style={[styles.modalTitle, { color: theme.text }]}>Add New Recipe</Text>
                  
                  <Text style={[styles.inputLabel, { color: theme.text }]}>Recipe Name *</Text>
                  <TextInput
                    style={[styles.modalInput, { backgroundColor: theme.elevated, color: theme.text, borderColor: theme.border, borderWidth: 1 }]}
                    placeholder="Enter recipe name"
                    placeholderTextColor={theme.textMuted}
                    value={newRecipeName}
                    onChangeText={setNewRecipeName}
                  />
                  
                  <Text style={[styles.ingredientsSectionTitle, { color: theme.text }]}>Ingredients</Text>
                  
                  {newRecipeIngredients.map((ing, index) => (
                    <View key={index} style={[styles.ingredientCard, { backgroundColor: theme.elevated, borderColor: theme.border }]}>
                      <View style={styles.ingredientCardHeader}>
                        <Text style={[styles.ingredientCardLabel, { color: theme.textSecondary }]}>Ingredient {index + 1}</Text>
                        {newRecipeIngredients.length > 1 && (
                          <TouchableOpacity onPress={() => removeIngredient(index)}>
                            <Text style={[styles.removeIngredientText, { color: theme.error }]}>Remove</Text>
                          </TouchableOpacity>
                        )}
                      </View>
                      
                      <Text style={[styles.inputLabelSmall, { color: theme.textSecondary }]}>Name</Text>
                      <TextInput
                        style={[styles.modalInput, { backgroundColor: theme.surface, color: theme.text, borderColor: theme.border, borderWidth: 1, marginBottom: 10 }]}
                        placeholder="Ingredient name"
                        placeholderTextColor={theme.textMuted}
                        value={ing.name}
                        onChangeText={(v) => updateIngredient(index, 'name', v)}
                      />
                      
                      <View style={styles.qtyUnitRow}>
                        <View style={{ flex: 1, marginRight: 10 }}>
                          <Text style={[styles.inputLabelSmall, { color: theme.textSecondary }]}>Quantity</Text>
                          <TextInput
                            style={[styles.modalInput, { backgroundColor: theme.surface, color: theme.text, borderColor: theme.border, borderWidth: 1, marginBottom: 0 }]}
                            placeholder="0"
                            placeholderTextColor={theme.textMuted}
                            value={ing.quantity}
                            onChangeText={(v) => updateIngredient(index, 'quantity', v)}
                            keyboardType="numeric"
                          />
                        </View>
                        
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.inputLabelSmall, { color: theme.textSecondary }]}>Unit</Text>
                          <TouchableOpacity 
                            style={[styles.unitDropdown, { backgroundColor: theme.surface, borderColor: theme.border }]}
                            onPress={() => setShowUnitPicker(showUnitPicker === index ? null : index)}
                          >
                            <Text style={[styles.unitDropdownText, { color: theme.text }]}>{ing.unit || 'Select'}</Text>
                            <Text style={[styles.unitDropdownArrow, { color: theme.textSecondary }]}>▼</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                      
                      {/* Unit Picker Dropdown */}
                      {showUnitPicker === index && (
                        <View style={[styles.unitPickerDropdown, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                          {unitTypes.map((unit) => (
                            <TouchableOpacity
                              key={unit}
                              style={[
                                styles.unitPickerOption,
                                { borderBottomColor: theme.border },
                                ing.unit === unit && { backgroundColor: theme.accent + '20' }
                              ]}
                              onPress={() => {
                                updateIngredient(index, 'unit', unit)
                                setShowUnitPicker(null)
                              }}
                            >
                              <Text style={[
                                styles.unitPickerOptionText,
                                { color: theme.text },
                                ing.unit === unit && { color: theme.accent, fontWeight: '600' }
                              ]}>
                                {unit}
                              </Text>
                            </TouchableOpacity>
                          ))}
                        </View>
                      )}
                    </View>
                  ))}
                  
                  <TouchableOpacity style={[styles.addIngredientBtn, { borderColor: theme.accent }]} onPress={addIngredientRow}>
                    <Text style={[styles.addIngredientText, { color: theme.accent }]}>+ Add Ingredient</Text>
                  </TouchableOpacity>
                </ScrollView>
                
                <View style={styles.modalActions}>
                  <TouchableOpacity style={[styles.saveRecipeBtn, { backgroundColor: theme.accent }]} onPress={addRecipe}>
                    <Text style={[styles.saveRecipeBtnText, { color: '#000' }]}>Save Recipe</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.modalCancelBtn, { borderColor: theme.border }]} onPress={() => {
                    setShowAddRecipe(false)
                    setNewRecipeName('')
                    setNewRecipeIngredients([{ name: '', quantity: '', unit: 'pcs' }])
                  }}>
                    <Text style={[styles.modalCancelText, { color: theme.textSecondary }]}>Cancel</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
      </Modal>
    )
  }

  // Order List Modal - Shows formal order for supplier with copy/print options
  const renderOrderListModal = () => {
    if (!selectedOrderForList) return null
    
    const storeName = selectedStore?.name || 'My Store'
    const businessName = userProfile?.organizationName || storeName
    const date = new Date().toLocaleDateString('en-IN', { 
      weekday: 'short',
      day: '2-digit', 
      month: 'short', 
      year: 'numeric' 
    })
    
    return (
      <Modal
        visible={showOrderListModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowOrderListModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, styles.orderListModal, { backgroundColor: theme.card }]}>
            {/* Header */}
            <View style={[styles.orderListHeader, { borderBottomColor: theme.border }]}>
              <Text style={[styles.orderListTitle, { color: theme.text }]}>Purchase Order</Text>
              <TouchableOpacity 
                style={styles.orderListCloseBtn}
                onPress={() => setShowOrderListModal(false)}
              >
                <Text style={[styles.orderListCloseBtnText, { color: theme.textSecondary }]}>✕</Text>
              </TouchableOpacity>
            </View>
            
            {/* Order Content */}
            <ScrollView 
              style={styles.orderListScroll}
              showsVerticalScrollIndicator={true}
            >
              {/* From Section */}
              <View style={[styles.orderListSection, { backgroundColor: theme.elevated }]}>
                <Text style={[styles.orderListLabel, { color: theme.textSecondary }]}>FROM</Text>
                <Text style={[styles.orderListValue, { color: theme.text }]}>{businessName}</Text>
              </View>
              
              {/* To Section */}
              <View style={[styles.orderListSection, { backgroundColor: theme.elevated }]}>
                <Text style={[styles.orderListLabel, { color: theme.textSecondary }]}>TO</Text>
                <Text style={[styles.orderListValue, { color: theme.text }]}>{selectedOrderForList.supplier.name}</Text>
                {selectedOrderForList.supplier.phone && (
                  <Text style={[styles.orderListContact, { color: theme.textSecondary }]}>
                    📞 {selectedOrderForList.supplier.phone}
                  </Text>
                )}
                {selectedOrderForList.supplier.email && (
                  <Text style={[styles.orderListContact, { color: theme.textSecondary }]}>
                    ✉️ {selectedOrderForList.supplier.email}
                  </Text>
                )}
              </View>
              
              {/* Date */}
              <View style={[styles.orderListSection, { backgroundColor: theme.elevated }]}>
                <Text style={[styles.orderListLabel, { color: theme.textSecondary }]}>DATE</Text>
                <Text style={[styles.orderListValue, { color: theme.text }]}>{date}</Text>
              </View>
              
              {/* Items List */}
              <View style={[styles.orderListItemsSection, { backgroundColor: theme.elevated }]}>
                <Text style={[styles.orderListLabel, { color: theme.textSecondary }]}>ORDER ITEMS</Text>
                <View style={styles.orderListItemsTable}>
                  {/* Table Header */}
                  <View style={[styles.orderListTableRow, styles.orderListTableHeader, { borderBottomColor: theme.border }]}>
                    <Text style={[styles.orderListTableHeaderText, { color: theme.textSecondary, flex: 0.5 }]}>#</Text>
                    <Text style={[styles.orderListTableHeaderText, { color: theme.textSecondary, flex: 2 }]}>Item</Text>
                    <Text style={[styles.orderListTableHeaderText, { color: theme.textSecondary, flex: 1, textAlign: 'right' }]}>Qty</Text>
                  </View>
                  
                  {/* Table Rows */}
                  {selectedOrderForList.items.map((item, index) => (
                    <View 
                      key={index} 
                      style={[
                        styles.orderListTableRow, 
                        { borderBottomColor: theme.border },
                        index === selectedOrderForList.items.length - 1 && { borderBottomWidth: 0 }
                      ]}
                    >
                      <Text style={[styles.orderListTableCell, { color: theme.textMuted, flex: 0.5 }]}>{index + 1}</Text>
                      <Text style={[styles.orderListTableCell, { color: theme.text, flex: 2 }]}>{item.name}</Text>
                      <Text style={[styles.orderListTableCell, { color: theme.accent, flex: 1, textAlign: 'right', fontWeight: '600' }]}>
                        {item.toOrder} {item.unit}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
              
              {/* Footer Message */}
              <View style={styles.orderListFooter}>
                <Text style={[styles.orderListFooterText, { color: theme.textSecondary }]}>
                  Please confirm availability and delivery time.
                </Text>
                <Text style={[styles.orderListFooterSignature, { color: theme.text }]}>
                  Thank you, {businessName}
                </Text>
              </View>
            </ScrollView>
            
            {/* Action Buttons */}
            <View style={styles.orderListActions}>
              <TouchableOpacity 
                style={[styles.orderListCopyBtn, { backgroundColor: copiedOrderText === 'copied' ? theme.success : theme.accent }]}
                onPress={() => copySupplierOrder(selectedOrderForList)}
              >
                <Text style={[styles.orderListCopyBtnText, { color: '#000' }]}>
                  {copiedOrderText === 'copied' ? '✓ Copied!' : '📋 Copy Order'}
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.orderListPrintBtn, { backgroundColor: theme.elevated, borderColor: theme.border }]}
                onPress={printOrder}
              >
                <Text style={[styles.orderListPrintBtnText, { color: theme.text }]}>
                  📤 Share / Print
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    )
  }

  // Add Item Modal
  const renderAddItemModal = () => {
    const unitTypes = ['pcs', 'kg', 'g', 'litre', 'ml', 'box', 'pack']
    
    return (
      <Modal
        visible={showAddItem}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowAddItem(false)}
      >
        <KeyboardAvoidingView 
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Add New Item</Text>
              
              <ScrollView 
                showsVerticalScrollIndicator={true}
                style={{ flexGrow: 0, flexShrink: 1 }}
                contentContainerStyle={{ paddingBottom: 20 }}
                keyboardShouldPersistTaps="handled"
              >
                <Text style={[styles.inputLabel, { color: theme.text }]}>Item Name *</Text>
                <TextInput
                  style={[styles.modalInput, { backgroundColor: theme.elevated, color: theme.text, borderColor: theme.border, borderWidth: 1 }]}
                  placeholder="Enter item name"
                  placeholderTextColor={theme.textMuted}
                  value={newItemName}
                  onChangeText={setNewItemName}
                />
                
                <Text style={[styles.inputLabel, { color: theme.text }]}>Quantity</Text>
                <TextInput
                  style={[styles.modalInput, { backgroundColor: theme.elevated, color: theme.text, borderColor: theme.border, borderWidth: 1 }]}
                  placeholder="Enter quantity"
                  placeholderTextColor={theme.textMuted}
                  value={newItemQty}
                  onChangeText={setNewItemQty}
                  keyboardType="numeric"
                />
                
                <Text style={[styles.inputLabel, { color: theme.text }]}>Unit</Text>
                <View style={styles.unitSelectorRow}>
                  {unitTypes.map((unit) => (
                    <TouchableOpacity
                      key={unit}
                      style={[
                        styles.unitChip,
                        { backgroundColor: theme.elevated, borderColor: theme.border },
                        newItemUnit === unit && { backgroundColor: theme.accent, borderColor: theme.accent }
                      ]}
                      onPress={() => setNewItemUnit(unit)}
                    >
                      <Text style={[
                        styles.unitChipText,
                        { color: theme.textSecondary },
                        newItemUnit === unit && { color: '#000', fontWeight: '600' }
                      ]}>
                        {unit}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <TextInput
                  style={[styles.modalInput, { backgroundColor: theme.elevated, color: theme.text, borderColor: theme.border, borderWidth: 1, marginTop: 8 }]}
                  placeholder="Or type custom unit"
                  placeholderTextColor={theme.textMuted}
                  value={!unitTypes.includes(newItemUnit) ? newItemUnit : ''}
                  onChangeText={(v) => setNewItemUnit(v)}
                />
                
                <Text style={[styles.inputLabel, { color: theme.text }]}>Cost ({currency === 'INR' ? '₹' : '$'})</Text>
                <TextInput
                  style={[styles.modalInput, { backgroundColor: theme.elevated, color: theme.text, borderColor: theme.border, borderWidth: 1 }]}
                  placeholder="Enter cost per unit"
                  placeholderTextColor={theme.textMuted}
                  value={newItemCost}
                  onChangeText={setNewItemCost}
                  keyboardType="numeric"
                />
                
                <Text style={[styles.inputLabel, { color: theme.text }]}>Expiry Date</Text>
                <TextInput
                  style={[styles.modalInput, { backgroundColor: theme.elevated, color: theme.text, borderColor: theme.border, borderWidth: 1 }]}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={theme.textMuted}
                  value={newItemExpiry}
                  onChangeText={setNewItemExpiry}
                />
              </ScrollView>
              
              <View style={styles.modalActions}>
                <TouchableOpacity 
                  style={[styles.saveRecipeBtn, { backgroundColor: theme.success }]} 
                  onPress={addItem}
                >
                  <Text style={[styles.saveRecipeBtnText, { color: '#fff' }]}>Add Item</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.modalCancelBtn, { borderColor: theme.border }]} onPress={() => setShowAddItem(false)}>
                  <Text style={[styles.modalCancelText, { color: theme.textSecondary }]}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    )
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <StatusBar style={isDarkMode ? "light" : "dark"} />
      
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.headerBg }]}>
        <View style={styles.headerLeft}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>Stock Manager</Text>
          <View style={[styles.roleChip, { backgroundColor: theme.accent + '20' }]}>
            <Text style={[styles.roleChipText, { color: theme.accent }]}>{isOwner ? 'Owner' : 'Staff'}</Text>
          </View>
        </View>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
          <Text style={[styles.logoutText, { color: theme.textSecondary }]}>Logout</Text>
        </TouchableOpacity>
      </View>

      {/* Store Picker */}
      {stores.length > 0 && (
        <ScrollView horizontal style={[styles.storePicker, { backgroundColor: theme.card }]} showsHorizontalScrollIndicator={false}>
          {stores.map((s) => (
            <TouchableOpacity
              key={s.id}
              style={[
                styles.storeChip, 
                { backgroundColor: theme.inputBg, borderColor: theme.border },
                selectedStore?.id === s.id && { backgroundColor: theme.primary, borderColor: theme.primary }
              ]}
              onPress={() => setSelectedStore(s)}
            >
              <Text style={[
                styles.storeChipText, 
                { color: theme.textLight },
                selectedStore?.id === s.id && { color: '#fff' }
              ]}>
                {s.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* Content */}
      {view === 'dashboard' && renderDashboard()}
      {view === 'inventory' && renderInventory()}
      {view === 'recipes' && renderRecipes()}
      {view === 'production' && renderProduction()}
      {view === 'contacts' && renderContacts()}
      {view === 'orders' && renderOrderPlanner()}
      {view === 'profile' && renderProfile()}
      {view === 'stores' && renderStores()}
      {view === 'staff' && renderStaff()}
      
      {/* Bottom Navigation - Elegant design */}
      <View style={[styles.bottomNav, { backgroundColor: theme.navBg, borderTopColor: theme.border }]}>
        <TouchableOpacity 
          style={styles.bottomNavBtn} 
          onPress={() => setView('dashboard')}
        >
          <Text style={[styles.bottomNavIcon, { opacity: view === 'dashboard' ? 1 : 0.5 }]}>🏠</Text>
          <Text style={[styles.bottomNavText, { color: theme.textSecondary }, view === 'dashboard' && { color: theme.accent }]}>Home</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.bottomNavBtn} 
          onPress={() => setView('inventory')}
        >
          <Text style={[styles.bottomNavIcon, { opacity: view === 'inventory' ? 1 : 0.5 }]}>📦</Text>
          <Text style={[styles.bottomNavText, { color: theme.textSecondary }, view === 'inventory' && { color: theme.accent }]}>Items</Text>
        </TouchableOpacity>
        {/* Recipes - Available to both Owner and Staff */}
        <TouchableOpacity 
          style={styles.bottomNavBtn} 
          onPress={() => setView('recipes')}
        >
          <Text style={[styles.bottomNavIcon, { opacity: view === 'recipes' ? 1 : 0.5 }]}>📋</Text>
          <Text style={[styles.bottomNavText, { color: theme.textSecondary }, view === 'recipes' && { color: theme.accent }]}>Recipes</Text>
        </TouchableOpacity>
        {/* Recipe Orders - Staff only */}
        {isStaff && (
          <TouchableOpacity 
            style={styles.bottomNavBtn} 
            onPress={() => setView('production')}
          >
            <Text style={[styles.bottomNavIcon, { opacity: view === 'production' ? 1 : 0.5 }]}>🍳</Text>
            <Text style={[styles.bottomNavText, { color: theme.textSecondary }, view === 'production' && { color: theme.accent }]}>Orders</Text>
          </TouchableOpacity>
        )}
        {/* AI Orders - Owner only */}
        {isOwner && (
          <TouchableOpacity 
            style={styles.bottomNavBtn} 
            onPress={() => setView('orders')}
          >
            <Text style={[styles.bottomNavIcon, { opacity: view === 'orders' ? 1 : 0.5 }]}>🤖</Text>
            <Text style={[styles.bottomNavText, { color: theme.textSecondary }, view === 'orders' && { color: theme.accent }]}>AI</Text>
          </TouchableOpacity>
        )}
        {/* Staff management only visible to owners */}
        {isOwner && (
          <TouchableOpacity 
            style={styles.bottomNavBtn} 
            onPress={() => setView('staff')}
          >
            <Text style={[styles.bottomNavIcon, { opacity: view === 'staff' ? 1 : 0.5 }]}>👥</Text>
            <Text style={[styles.bottomNavText, { color: theme.textSecondary }, view === 'staff' && { color: theme.accent }]}>Staff</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity 
          style={styles.bottomNavBtn} 
          onPress={() => setView('profile')}
        >
          <Text style={[styles.bottomNavIcon, { opacity: view === 'profile' ? 1 : 0.5 }]}>👤</Text>
          <Text style={[styles.bottomNavText, { color: theme.textSecondary }, view === 'profile' && { color: theme.accent }]}>Profile</Text>
        </TouchableOpacity>
      </View>
      
      {/* Modals */}
      {renderAddItemModal()}
      {renderAddRecipeModal()}
      {renderAddContactModal()}
      {renderStaffInviteModal()}
      {renderEditStaffModal()}
      {renderOrderListModal()}
    </View>
  )
}

const styles = StyleSheet.create({
  // Container
  container: { 
    flex: 1, 
    backgroundColor: colors.background, 
    paddingTop: Platform.OS === 'android' ? 35 : 50 
  },
  
  // Loading
  loadingContainer: { 
    flex: 1, 
    justifyContent: 'center', 
    alignItems: 'center', 
    backgroundColor: colors.background, 
    padding: 20 
  },
  loadingText: { marginTop: 12, fontSize: 16, color: colors.textLight },
  loadingTextWhite: { marginTop: 12, fontSize: 16, color: '#fff' },
  errorText: { fontSize: 24, color: colors.error, marginBottom: 8 },
  errorMessage: { fontSize: 14, color: colors.textLight, textAlign: 'center' },
  
  // Auth
  authContainer: { flex: 1 },
  authGradient: { flex: 1 },
  authScrollContent: { 
    flexGrow: 1, 
    justifyContent: 'center', 
    padding: 20 
  },
  authCard: { 
    backgroundColor: '#fff', 
    padding: 28, 
    borderRadius: 24, 
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  authLogo: { fontSize: 48, textAlign: 'center', marginBottom: 8 },
  authTitle: { 
    fontSize: 28, 
    fontWeight: '800', 
    marginBottom: 8, 
    textAlign: 'center',
    color: colors.text 
  },
  authSubtitle: { 
    fontSize: 14, 
    color: colors.textLight, 
    textAlign: 'center',
    marginBottom: 24 
  },
  nameRow: {
    flexDirection: 'row',
    marginBottom: 14,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: 12,
    marginBottom: 14,
    paddingHorizontal: 14,
  },
  inputIcon: { fontSize: 18, marginRight: 10 },
  authInput: {
    flex: 1,
    paddingVertical: 14,
    fontSize: 16,
    color: colors.text,
  },
  roleLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 12,
    marginTop: 8,
    textAlign: 'center',
  },
  roleOptions: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  roleCard: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  roleCardActive: {
    borderColor: colors.primary,
  },
  roleCardGradient: {
    padding: 16,
    alignItems: 'center',
  },
  roleIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  roleTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4,
    textAlign: 'center',
  },
  roleTitleActive: {
    color: '#fff',
  },
  roleDesc: {
    fontSize: 11,
    color: colors.textLight,
    textAlign: 'center',
  },
  roleDescActive: {
    color: 'rgba(255,255,255,0.9)',
  },
  switchText: { 
    color: colors.primary, 
    textAlign: 'center', 
    marginTop: 20,
    fontSize: 14 
  },
  
  // Gradient Button
  gradientButton: {
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
  },
  gradientButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  
  // Header
  header: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    paddingHorizontal: 20, 
    paddingTop: 50,
    paddingBottom: 16,
  },
  headerLeft: {
    flexDirection: 'column',
  },
  headerTitle: { fontSize: 24, fontWeight: '800', letterSpacing: 0.5 },
  roleChip: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 4,
    alignSelf: 'flex-start',
  },
  roleChipText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },
  logoutBtn: { 
    backgroundColor: 'rgba(255,255,255,0.2)', 
    paddingHorizontal: 14, 
    paddingVertical: 8, 
    borderRadius: 20 
  },
  logoutText: { color: '#fff', fontWeight: '600', fontSize: 14 },
  
  // Bottom Navigation
  bottomNav: { 
    flexDirection: 'row', 
    backgroundColor: '#fff', 
    paddingVertical: 8,
    paddingBottom: Platform.OS === 'ios' ? 24 : 8,
    borderTopWidth: 1, 
    borderTopColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 10,
  },
  bottomNavBtn: { 
    flex: 1, 
    alignItems: 'center',
    paddingVertical: 6,
  },
  bottomNavIcon: { fontSize: 20, marginBottom: 2 },
  bottomNavText: { fontWeight: '600', fontSize: 10 },
  
  // Store Picker
  storePicker: { 
    backgroundColor: '#fff', 
    paddingVertical: 10, 
    paddingHorizontal: 16, 
    borderBottomWidth: 1, 
    borderBottomColor: colors.border, 
    flexGrow: 0 
  },
  storeChip: { 
    paddingHorizontal: 18, 
    paddingVertical: 10, 
    backgroundColor: colors.background, 
    borderRadius: 25, 
    marginRight: 10 
  },
  storeChipActive: { backgroundColor: colors.primary },
  storeChipText: { color: colors.textLight, fontWeight: '600' },
  storeChipTextActive: { color: '#fff' },
  
  // Content
  content: { flex: 1, padding: 16 },
  
  // Cards
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  premiumCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  
  // Welcome Card
  welcomeCard: {
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
  },
  welcomeText: { 
    fontSize: 24, 
    fontWeight: '700',
    marginBottom: 4 
  },
  storeName: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 6,
  },
  welcomeSubtext: { 
    fontSize: 14 
  },
  assignedBadge: {
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  assignedBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  
  // Stats
  statsRow: { 
    flexDirection: 'row', 
    marginBottom: 12,
    gap: 12,
  },
  statCard: {
    flex: 1,
    borderRadius: 12,
    padding: 16,
  },
  statValue: { 
    fontSize: 20, 
    fontWeight: '700',
    marginBottom: 4,
  },
  statTitle: { 
    fontSize: 12, 
    fontWeight: '500' 
  },
  
  // Alerts
  alertSection: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  alertHeader: { 
    flexDirection: 'row', 
    alignItems: 'center',
    marginBottom: 12,
  },
  alertTitle: { 
    fontSize: 16, 
    fontWeight: '600', 
    flex: 1,
  },
  alertBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  alertBadgeText: { 
    color: '#fff', 
    fontWeight: '700', 
    fontSize: 12 
  },
  alertItem: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  alertItemLeft: { flex: 1 },
  alertItemName: { 
    fontSize: 15, 
    fontWeight: '600',
    marginBottom: 2,
  },
  alertItemQty: { 
    fontSize: 12, 
  },
  alertStatusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  expiredBadge: {
    backgroundColor: colors.error,
  },
  expiringBadge: {
    backgroundColor: '#ffa502',
  },
  alertItemBadgeText: { 
    color: '#fff', 
    fontWeight: '700', 
    fontSize: 11 
  },
  
  // Recipe Production Styles (Staff Feature)
  productionSection: {
    backgroundColor: '#fff',
    marginBottom: 12,
  },
  productionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  productionIcon: {
    fontSize: 24,
    marginRight: 10,
  },
  productionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
  },
  productionSubtitle: {
    fontSize: 13,
    color: colors.textLight,
    marginBottom: 16,
    lineHeight: 18,
  },
  productionForm: {
    marginTop: 8,
  },
  recipeSelector: {
    flexDirection: 'row',
    marginBottom: 16,
    marginTop: 8,
  },
  recipeSelectorItem: {
    backgroundColor: colors.background,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    marginRight: 10,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  recipeSelectorItemActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primaryDark,
  },
  recipeSelectorText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  recipeSelectorTextActive: {
    color: '#fff',
  },
  noRecipesText: {
    fontSize: 14,
    color: colors.textLight,
    fontStyle: 'italic',
    padding: 12,
  },
  productionInput: {
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    color: colors.text,
    marginTop: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  ingredientTable: {
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
  },
  ingredientTableTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 12,
  },
  ingredientTableHeader: {
    flexDirection: 'row',
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    marginBottom: 8,
  },
  ingredientTableRow: {
    flexDirection: 'row',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    alignItems: 'center',
  },
  ingredientRowInsufficient: {
    backgroundColor: '#fff5f5',
    marginHorizontal: -14,
    paddingHorizontal: 14,
  },
  ingredientTableCell: {
    fontSize: 13,
    color: colors.text,
  },
  ingredientName: {
    flex: 2,
    fontWeight: '500',
  },
  ingredientQty: {
    flex: 1,
    textAlign: 'center',
  },
  ingredientStatus: {
    flex: 0.8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusBadgeSuccess: {
    backgroundColor: colors.success,
  },
  statusBadgeError: {
    backgroundColor: colors.error,
  },
  statusBadgeText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 12,
  },
  insufficientWarning: {
    textAlign: 'center',
    color: colors.error,
    fontSize: 13,
    marginTop: 12,
    fontWeight: '500',
  },
  
  // Additional Production Page Styles
  infoCard: {
    backgroundColor: '#e3f2fd',
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  infoIcon: {
    fontSize: 20,
    marginRight: 10,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: '#1565c0',
    lineHeight: 18,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 12,
  },
  noRecipesContainer: {
    alignItems: 'center',
    padding: 24,
  },
  noRecipesIcon: {
    fontSize: 40,
    marginBottom: 8,
  },
  noRecipesSubtext: {
    fontSize: 13,
    color: colors.textLight,
    marginTop: 4,
  },
  recipeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -4,
  },
  recipeSelectCard: {
    width: '48%',
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 14,
    margin: '1%',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  recipeSelectCardActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primaryDark,
  },
  recipeSelectCardUnavailable: {
    opacity: 0.7,
  },
  recipeSelectName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  recipeSelectNameActive: {
    color: '#fff',
  },
  recipeSelectBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  recipeSelectBadgeAvailable: {
    backgroundColor: colors.success,
  },
  recipeSelectBadgeUnavailable: {
    backgroundColor: colors.error,
  },
  recipeSelectBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
  productionFormCard: {
    backgroundColor: '#fff',
    marginBottom: 12,
  },
  selectedRecipeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    backgroundColor: colors.background,
    padding: 12,
    borderRadius: 10,
  },
  selectedRecipeLabel: {
    fontSize: 13,
    color: colors.textLight,
    marginRight: 8,
  },
  selectedRecipeName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primary,
  },
  quantitySection: {
    marginBottom: 16,
  },
  quantityInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  quantityBtn: {
    width: 44,
    height: 44,
    backgroundColor: colors.primary,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quantityBtnText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '600',
  },
  quantityInput: {
    flex: 1,
    marginHorizontal: 12,
    backgroundColor: colors.background,
    borderRadius: 10,
    padding: 12,
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
  },
  ingredientTableHeaderCell: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textLight,
    textTransform: 'uppercase',
  },
  ingredientNameCol: {
    flex: 2,
  },
  ingredientQtyCol: {
    flex: 1,
    textAlign: 'center',
  },
  ingredientStatusCol: {
    width: 40,
    alignItems: 'center',
  },
  warningBox: {
    backgroundColor: '#fff3cd',
    borderRadius: 10,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 12,
  },
  warningIcon: {
    fontSize: 18,
    marginRight: 8,
  },
  warningText: {
    flex: 1,
    fontSize: 13,
    color: '#856404',
    lineHeight: 18,
  },
  produceButton: {
    marginTop: 16,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  produceButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  clearSelectionBtn: {
    marginTop: 12,
    paddingVertical: 10,
    alignItems: 'center',
    borderTopWidth: 1,
  },
  clearSelectionText: {
    fontSize: 14,
  },
  
  // Success/Empty Cards
  successCard: {
    backgroundColor: '#e8f5e9',
    alignItems: 'center',
    padding: 32,
  },
  successIcon: { fontSize: 48, marginBottom: 12 },
  successTitle: { 
    fontSize: 20, 
    fontWeight: '700', 
    color: colors.success,
    marginBottom: 6,
  },
  successText: { 
    color: colors.textLight, 
    textAlign: 'center' 
  },
  emptyCard: {
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    marginBottom: 12,
  },
  emptyTitle: { 
    fontSize: 16, 
    fontWeight: '600',
    marginBottom: 6,
  },
  emptyText: { 
    textAlign: 'center',
    fontSize: 14,
  },
  
  // Warning Card (No Store Selected)
  warningCard: {
    borderRadius: 12,
    padding: 20,
    marginHorizontal: 16,
    marginBottom: 16,
    borderWidth: 1,
    alignItems: 'center',
  },
  warningTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
  },
  warningText: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 20,
  },
  warningButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  warningButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  
  // Success Card
  successCard: {
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    marginBottom: 12,
  },
  successTitle: { 
    fontSize: 16, 
    fontWeight: '600',
    marginBottom: 4,
  },
  successText: { 
    textAlign: 'center',
    fontSize: 14,
  },
  
  // Add Button
  addButton: {
    borderRadius: 10,
    padding: 14,
    alignItems: 'center',
    marginBottom: 12,
  },
  addButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  
  // Save Button
  saveButton: {
    borderRadius: 10,
    padding: 14,
    alignItems: 'center',
    marginTop: 12,
  },
  saveButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  
  // Page Header
  pageHeader: {
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
  },
  pageTitle: { 
    fontSize: 22, 
    fontWeight: '700',
    marginBottom: 4,
  },
  pageSubtitle: { 
    fontSize: 14,
    fontWeight: '500',
  },
  
  // Currency Toggle
  currencyToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  currencyLabel: {
    fontSize: 14,
    color: colors.textLight,
    marginRight: 12,
  },
  currencyBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: colors.background,
    marginRight: 8,
  },
  currencyBtnActive: {
    backgroundColor: colors.primary,
  },
  currencyBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textLight,
  },
  currencyBtnTextActive: {
    color: '#fff',
  },
  
  // Suppliers Link Button
  suppliersLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  suppliersLinkIcon: {
    fontSize: 20,
    marginRight: 10,
  },
  suppliersLinkText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  suppliersLinkArrow: {
    fontSize: 18,
    color: colors.primary,
    fontWeight: '600',
  },
  
  // Item Card
  itemCard: {
    backgroundColor: '#fff',
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
  },
  expiredCard: {
    borderLeftColor: colors.error,
    backgroundColor: '#fff5f5',
  },
  expiringCard: {
    borderLeftColor: '#ffa502',
    backgroundColor: '#fff9e6',
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  itemName: { 
    fontSize: 18, 
    fontWeight: '700', 
    color: colors.text,
    flex: 1,
  },
  expiryBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  expiryBadgeText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 11,
  },
  itemDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 12,
  },
  itemDetail: {
    marginRight: 20,
    marginBottom: 8,
  },
  itemDetailLabel: {
    fontSize: 11,
    color: colors.textLight,
    marginBottom: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  itemDetailValue: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  itemActions: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 12,
    marginTop: 4,
  },
  editBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    marginRight: 8,
    backgroundColor: colors.primary + '15',
    borderRadius: 8,
  },
  editBtnText: {
    color: colors.primary,
    fontWeight: '600',
    fontSize: 14,
  },
  deleteBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    backgroundColor: colors.error + '15',
    borderRadius: 8,
  },
  deleteBtnText: {
    color: colors.error,
    fontWeight: '600',
    fontSize: 14,
  },
  
  // Edit Form
  editForm: { marginTop: 8 },
  editInput: {
    backgroundColor: colors.background,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    marginBottom: 10,
  },
  editRow: {
    flexDirection: 'row',
  },
  editActions: {
    flexDirection: 'row',
    marginTop: 8,
  },
  saveBtn: {
    flex: 1,
    backgroundColor: colors.success,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginRight: 8,
  },
  saveBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: colors.background,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  cancelBtnText: {
    color: colors.textLight,
    fontWeight: '600',
    fontSize: 15,
  },
  
  // Store Card
  addStoreCard: {
    backgroundColor: '#fff',
    marginBottom: 16,
  },
  addStoreTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 12,
  },
  addStoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addStoreInput: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    marginRight: 10,
  },
  addStoreBtn: {
    backgroundColor: colors.success,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
  },
  addStoreBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  storeCard: {
    backgroundColor: '#fff',
    marginBottom: 10,
  },
  storeCardActive: {
    borderWidth: 2,
    borderColor: colors.primary,
  },
  storeCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  storeIcon: {
    fontSize: 32,
    marginRight: 14,
  },
  storeInfo: {
    flex: 1,
  },
  storeCardName: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 2,
  },
  storeCardText: {
    fontSize: 13,
    color: colors.textLight,
  },
  storeCheckmark: {
    fontSize: 22,
    color: colors.success,
    fontWeight: '700',
  },
  
  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
    maxHeight: '85%',
  },
  tallModal: {
    maxHeight: '92%',
  },
  modalScrollContent: {
    paddingBottom: 20,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 20,
    textAlign: 'center',
  },
  modalInput: {
    backgroundColor: colors.background,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    marginBottom: 12,
  },
  ingredientInputName: {
    flex: 2,
    marginBottom: 0,
  },
  ingredientInputQty: {
    flex: 1,
    marginLeft: 8,
    marginBottom: 0,
  },
  ingredientInputUnit: {
    flex: 1,
    marginLeft: 8,
    marginBottom: 0,
  },
  modalRow: {
    flexDirection: 'row',
  },
  modalActions: {
    marginTop: 12,
  },
  modalCancelBtn: {
    alignItems: 'center',
    paddingVertical: 14,
    marginTop: 10,
  },
  modalCancelText: {
    color: colors.textLight,
    fontWeight: '600',
    fontSize: 16,
  },
  // Input Labels
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 6,
  },
  inputLabelSmall: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 4,
  },
  // Unit Selector
  unitSelectorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 4,
  },
  unitChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  unitChipText: {
    fontSize: 14,
  },
  // Ingredient Card Style
  ingredientCard: {
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
  },
  ingredientCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  ingredientCardLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  qtyUnitRow: {
    flexDirection: 'row',
  },
  // Unit Dropdown
  unitDropdown: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  unitDropdownText: {
    fontSize: 16,
  },
  unitDropdownArrow: {
    fontSize: 10,
    marginLeft: 8,
  },
  unitPickerDropdown: {
    marginTop: 8,
    borderWidth: 1,
    borderRadius: 10,
    overflow: 'hidden',
  },
  unitPickerOption: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
  },
  unitPickerOptionText: {
    fontSize: 15,
  },
  
  // Recipe Styles
  addRecipeBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 16,
  },
  addRecipeBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  recipeCard: {
    backgroundColor: '#fff',
    marginBottom: 12,
  },
  recipeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  recipeName: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    flex: 1,
  },
  availabilityBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  availableBadge: {
    backgroundColor: '#e8f5e9',
  },
  unavailableBadge: {
    backgroundColor: '#ffebee',
  },
  availabilityText: {
    fontSize: 12,
    fontWeight: '700',
  },
  recipeCost: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  recipeCostLabel: {
    fontSize: 14,
    color: colors.textLight,
    marginRight: 8,
  },
  recipeCostValue: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primary,
  },
  recipeCostNote: {
    fontSize: 11,
    color: colors.textLight,
    fontStyle: 'italic',
    marginBottom: 12,
  },
  ingredientsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginTop: 8,
    marginBottom: 8,
  },
  ingredientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: 8,
    padding: 10,
    marginBottom: 6,
  },
  ingredientInfo: {
    flex: 1,
  },
  ingredientName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  ingredientQty: {
    fontSize: 12,
    color: colors.textLight,
  },
  ingredientStatus: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ingredientOk: {
    backgroundColor: '#e8f5e9',
  },
  ingredientLow: {
    backgroundColor: '#ffebee',
  },
  ingredientStatusText: {
    fontSize: 14,
    fontWeight: '700',
  },
  recipeDeleteBtn: {
    alignItems: 'center',
    paddingVertical: 10,
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  recipeDeleteText: {
    color: colors.error,
    fontWeight: '600',
    fontSize: 14,
  },
  ingredientsSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 12,
  },
  ingredientInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  removeIngredientBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.error + '20',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  removeIngredientText: {
    color: colors.error,
    fontSize: 16,
    fontWeight: '700',
  },
  addIngredientBtn: {
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 8,
    borderStyle: 'dashed',
    marginTop: 8,
    marginBottom: 16,
  },
  addIngredientText: {
    color: colors.primary,
    fontWeight: '600',
  },
  saveRecipeBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveRecipeBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  
  // Contact Styles
  addContactBtn: {
    backgroundColor: colors.success,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 16,
  },
  addContactBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  contactCard: {
    backgroundColor: '#fff',
    marginBottom: 12,
  },
  contactHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  contactAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary + '20',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  contactAvatarText: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.primary,
  },
  contactInfo: {
    flex: 1,
  },
  contactName: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 2,
  },
  contactLocation: {
    fontSize: 13,
    color: colors.textLight,
  },
  contactDetails: {
    marginBottom: 12,
  },
  contactDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  contactDetailIcon: {
    fontSize: 14,
    marginRight: 8,
  },
  contactDetailText: {
    fontSize: 14,
    color: colors.text,
  },
  suppliesSection: {
    marginBottom: 12,
  },
  suppliesLabel: {
    fontSize: 12,
    color: colors.textLight,
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  suppliesTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  supplyTag: {
    backgroundColor: colors.primary + '15',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 6,
    marginBottom: 6,
  },
  supplyTagText: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '600',
  },
  contactNotes: {
    fontSize: 13,
    color: colors.textLight,
    fontStyle: 'italic',
    marginBottom: 12,
  },
  contactActions: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 12,
  },
  contactEditBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    marginRight: 8,
    backgroundColor: colors.primary + '15',
    borderRadius: 8,
  },
  contactEditText: {
    color: colors.primary,
    fontWeight: '600',
    fontSize: 14,
  },
  contactDeleteBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    backgroundColor: colors.error + '15',
    borderRadius: 8,
  },
  contactDeleteText: {
    color: colors.error,
    fontWeight: '600',
    fontSize: 14,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textLight,
    marginBottom: 6,
    marginTop: 8,
  },
  
  // Profile Styles
  profileSection: {
    backgroundColor: '#fff',
    marginBottom: 16,
  },
  roleBadgeContainer: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  roleBadgeLarge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 50,
    marginBottom: 12,
  },
  roleBadgeIcon: {
    fontSize: 24,
    marginRight: 10,
  },
  roleBadgeName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
  organizationLabel: {
    fontSize: 14,
    color: colors.textLight,
    fontWeight: '500',
  },
  assignedStoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
  },
  assignedStoreIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  assignedStoreName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  assignedBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginTop: 12,
  },
  assignedBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
  profileSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  profileSectionIcon: {
    fontSize: 22,
    marginRight: 10,
  },
  profileSectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
  },
  profileForm: {},
  profileLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textLight,
    marginBottom: 6,
    marginTop: 8,
  },
  profileInput: {
    backgroundColor: colors.background,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: colors.text,
  },
  profileInputDisabled: {
    backgroundColor: colors.background,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  profileInputDisabledText: {
    fontSize: 16,
    color: colors.textLight,
  },
  createStoreForm: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  createStoreLabel: {
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 10,
  },
  createStoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  createStoreInput: {
    flex: 1,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    borderWidth: 1,
  },
  createStoreBtn: {
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  createStoreBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  noStoresBox: {
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  noStoresText: {
    fontSize: 14,
    color: colors.textLight,
    textAlign: 'center',
  },
  profileStoreItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
  },
  profileStoreItemActive: {
    backgroundColor: colors.primary + '15',
    borderWidth: 1,
    borderColor: colors.primary,
  },
  profileStoreIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  profileStoreName: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  profileStoreCheck: {
    fontSize: 18,
    color: colors.success,
    fontWeight: '700',
  },
  logoutButton: {
    backgroundColor: colors.error + '15',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  logoutButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  
  // Theme Toggle Styles
  themeToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  themeToggleInfo: {
    flex: 1,
  },
  themeToggleLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  themeToggleSubtext: {
    fontSize: 12,
  },
  themeToggleSwitch: {
    width: 52,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
  },
  themeToggleKnob: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  themeToggleKnobIcon: {
    fontSize: 12,
  },
  
  // Staff Management Styles
  inviteStaffBtn: {
    backgroundColor: '#6c5ce7',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 20,
  },
  inviteStaffBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  staffSection: {
    marginBottom: 24,
  },
  staffSectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 12,
  },
  emptyStaffCard: {
    backgroundColor: '#fff',
    alignItems: 'center',
    padding: 32,
  },
  emptyStaffIcon: {
    fontSize: 40,
    marginBottom: 8,
  },
  emptyStaffText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
  },
  emptyStaffSubtext: {
    fontSize: 13,
    color: colors.textLight,
  },
  staffCard: {
    backgroundColor: '#fff',
    marginBottom: 12,
  },
  staffHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  staffAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#6c5ce7' + '20',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  staffAvatarText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#6c5ce7',
  },
  staffInfo: {
    flex: 1,
  },
  staffName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 2,
  },
  staffEmail: {
    fontSize: 13,
    color: colors.textLight,
  },
  staffStatusBadge: {
    backgroundColor: '#e8f5e9',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  staffStatusText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.success,
  },
  assignedStoresSection: {
    marginBottom: 12,
  },
  assignedStoresLabel: {
    fontSize: 12,
    color: colors.textLight,
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  assignedStoresTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  storeTag: {
    backgroundColor: colors.primary + '15',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    marginRight: 6,
    marginBottom: 6,
  },
  storeTagText: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '600',
  },
  noStoresAssigned: {
    fontSize: 13,
    color: colors.warning,
    fontStyle: 'italic',
  },
  staffActions: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 12,
  },
  staffEditBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    marginRight: 8,
    backgroundColor: colors.primary + '15',
    borderRadius: 8,
  },
  staffEditText: {
    color: colors.primary,
    fontWeight: '600',
    fontSize: 14,
  },
  staffRemoveBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    backgroundColor: colors.error + '15',
    borderRadius: 8,
  },
  staffRemoveText: {
    color: colors.error,
    fontWeight: '600',
    fontSize: 14,
  },
  emptyInvitesCard: {
    backgroundColor: '#fff',
    padding: 20,
    alignItems: 'center',
  },
  emptyInvitesText: {
    fontSize: 14,
    color: colors.textLight,
  },
  inviteCard: {
    backgroundColor: '#fff',
    marginBottom: 10,
  },
  inviteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  inviteInfo: {
    flex: 1,
  },
  inviteEmail: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
  },
  inviteCodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  inviteCodeLabel: {
    fontSize: 12,
    color: colors.textLight,
    marginRight: 4,
  },
  inviteCode: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  pendingBadge: {
    backgroundColor: '#fff3e0',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  pendingBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#f57c00',
  },
  inviteStores: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 10,
  },
  inviteStoreTag: {
    backgroundColor: colors.background,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginRight: 6,
    marginBottom: 4,
  },
  inviteStoreTagText: {
    fontSize: 11,
    color: colors.textLight,
  },
  deleteInviteBtn: {
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  deleteInviteText: {
    color: colors.error,
    fontWeight: '600',
    fontSize: 13,
  },
  inputHint: {
    fontSize: 12,
    color: colors.textLight,
    marginBottom: 10,
  },
  noStoresWarning: {
    backgroundColor: '#fff3e0',
    padding: 12,
    borderRadius: 8,
    marginVertical: 10,
  },
  noStoresWarningText: {
    fontSize: 13,
    color: '#f57c00',
    textAlign: 'center',
  },
  storeCheckbox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    padding: 12,
    borderRadius: 10,
    marginBottom: 8,
  },
  storeCheckboxSelected: {
    backgroundColor: colors.primary + '15',
    borderWidth: 1,
    borderColor: colors.primary,
  },
  storeCheckboxIcon: {
    fontSize: 18,
    marginRight: 10,
  },
  storeCheckboxText: {
    fontSize: 15,
    color: colors.text,
    fontWeight: '500',
  },
  selectedStoresInfo: {
    backgroundColor: '#e8f5e9',
    padding: 10,
    borderRadius: 8,
    marginTop: 10,
  },
  selectedStoresInfoText: {
    fontSize: 13,
    color: colors.success,
    textAlign: 'center',
    fontWeight: '600',
  },
  inviteSuccessBox: {
    backgroundColor: colors.background,
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  inviteSuccessEmail: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  inviteSuccessStores: {
    marginTop: 8,
  },
  inviteSuccessStoresLabel: {
    fontSize: 12,
    color: colors.textLight,
    marginBottom: 4,
  },
  inviteSuccessStoresText: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '600',
  },
  shareCodeLabel: {
    fontSize: 14,
    color: colors.textLight,
    textAlign: 'center',
    marginBottom: 12,
  },
  inviteCodeDisplay: {
    backgroundColor: colors.primary,
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  inviteCodeBig: {
    fontSize: 36,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 6,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  copyBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginTop: 10,
  },
  copyBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  copyCodeBtn: {
    backgroundColor: colors.primary + '20',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginLeft: 8,
  },
  copyCodeBtnText: {
    fontSize: 16,
  },
  inviteInstructions: {
    backgroundColor: colors.background,
    padding: 14,
    borderRadius: 10,
    marginBottom: 16,
  },
  inviteInstructionsTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 8,
  },
  inviteInstructionsText: {
    fontSize: 13,
    color: colors.textLight,
    marginBottom: 4,
  },
  editStaffName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.primary,
    textAlign: 'center',
    marginBottom: 16,
  },
  
  // AI Order Planner Styles
  aiSection: {
    backgroundColor: '#fff',
    marginBottom: 16,
  },
  aiSectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4,
  },
  aiSectionSubtitle: {
    fontSize: 13,
    color: colors.textLight,
    marginBottom: 12,
  },
  aiActionBtn: {
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  aiActionContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  aiActionIcon: {
    fontSize: 28,
    marginRight: 12,
  },
  aiActionText: {
    flex: 1,
  },
  aiActionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 2,
  },
  aiActionDesc: {
    fontSize: 12,
    color: colors.textLight,
  },
  recipeOrderSection: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  recipeOrderLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 10,
  },
  recipeOrderItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: 8,
    padding: 12,
    marginBottom: 6,
  },
  recipeOrderItemActive: {
    backgroundColor: colors.primary + '20',
    borderWidth: 1,
    borderColor: colors.primary,
  },
  recipeOrderName: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text,
  },
  recipeOrderQty: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
  },
  shoppingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
  shoppingItemComplete: {
    backgroundColor: '#e8f5e9',
  },
  shoppingItemInfo: {
    flex: 1,
  },
  shoppingItemName: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  shoppingItemDetails: {
    fontSize: 12,
    color: colors.textLight,
    marginTop: 2,
  },
  shoppingItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 10,
  },
  shoppingItemInput: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    width: 50,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '600',
  },
  shoppingItemUnit: {
    fontSize: 12,
    color: colors.textLight,
    marginLeft: 6,
  },
  shoppingItemDelete: {
    fontSize: 18,
    color: colors.error,
    fontWeight: '700',
  },
  allInStockBox: {
    backgroundColor: '#e8f5e9',
    borderRadius: 10,
    padding: 16,
    alignItems: 'center',
  },
  allInStockText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.success,
  },
  aiProcurementHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  aiBadge: {
    backgroundColor: '#9c27b0',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  aiBadgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
  urgencyLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginTop: 12,
    marginBottom: 8,
  },
  urgencyOptions: {
    flexDirection: 'row',
    gap: 8,
  },
  urgencyBtn: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  urgencyBtnActive: {
    backgroundColor: '#9c27b0',
  },
  urgencyBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text,
  },
  urgencyBtnTextActive: {
    color: '#fff',
  },
  noSuppliersWarning: {
    backgroundColor: '#fff3e0',
    borderRadius: 10,
    padding: 16,
    marginTop: 12,
    alignItems: 'center',
  },
  noSuppliersText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#f57c00',
    marginBottom: 4,
  },
  noSuppliersSubtext: {
    fontSize: 12,
    color: '#f57c00',
    textAlign: 'center',
  },
  supplierOrdersSection: {
    marginTop: 8,
    paddingHorizontal: 16,
  },
  supplierOrdersTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    flex: 1,
  },
  supplierOrderCard: {
    backgroundColor: '#fff',
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#9c27b0',
    borderRadius: 12,
    padding: 16,
  },
  supplierOrderCardWarning: {
    borderLeftColor: '#ff9800',
    backgroundColor: '#fff8e1',
  },
  supplierOrderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  supplierOrderName: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 6,
    flex: 1,
  },
  supplierBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    maxWidth: 120,
  },
  supplierBadge: {
    backgroundColor: colors.background,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  supplierBadgeText: {
    fontSize: 10,
    color: colors.text,
  },
  supplierContact: {
    fontSize: 13,
    color: colors.textLight,
    marginBottom: 2,
  },
  supplierItemsList: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  supplierItemsLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textLight,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  supplierItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  supplierItemName: {
    fontSize: 14,
    color: colors.text,
  },
  supplierItemQty: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },
  unmatchedWarning: {
    backgroundColor: '#fff3e0',
    borderRadius: 10,
    padding: 12,
    marginTop: 12,
  },
  unmatchedText: {
    fontSize: 13,
    color: '#f57c00',
    textAlign: 'center',
  },
  pricingOptions: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  pricingBtn: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  pricingBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  pricingBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.text,
  },
  pricingBtnTextActive: {
    color: '#fff',
  },
  // New styles for enhanced AI ordering
  recipeOrderNameArea: {
    flex: 1,
  },
  recipeQtyControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  qtyBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnText: {
    fontSize: 18,
    fontWeight: '600',
  },
  customIngredientRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  customIngredientNameInput: {
    flex: 2,
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
  },
  customIngredientQtyInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    textAlign: 'center',
  },
  customIngredientUnitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 10,
  },
  customIngredientLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  unitScrollView: {
    flexGrow: 0,
  },
  unitOption: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    marginRight: 8,
  },
  unitOptionText: {
    fontSize: 13,
    fontWeight: '500',
  },
  shoppingListHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  clearListBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  clearListBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
  supplierOrdersTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  copyHint: {
    fontSize: 12,
    fontStyle: 'italic',
  },
  copyAllBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  copyAllBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  copyOrderBtn: {
    marginTop: 14,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  copyOrderBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  
  // Create List Button
  createListBtn: {
    marginTop: 14,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  createListBtnText: {
    fontSize: 15,
    fontWeight: '600',
  },
  
  // Order List Modal
  orderListModal: {
    maxHeight: '90%',
  },
  orderListHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 16,
    marginBottom: 16,
    borderBottomWidth: 1,
  },
  orderListTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  orderListCloseBtn: {
    padding: 8,
  },
  orderListCloseBtnText: {
    fontSize: 20,
    fontWeight: '600',
  },
  orderListScroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  orderListSection: {
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  orderListLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1,
    marginBottom: 6,
  },
  orderListValue: {
    fontSize: 16,
    fontWeight: '600',
  },
  orderListContact: {
    fontSize: 14,
    marginTop: 4,
  },
  orderListItemsSection: {
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  orderListItemsTable: {
    marginTop: 10,
  },
  orderListTableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  orderListTableHeader: {
    paddingVertical: 8,
  },
  orderListTableHeaderText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  orderListTableCell: {
    fontSize: 15,
  },
  orderListFooter: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  orderListFooterText: {
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 8,
  },
  orderListFooterSignature: {
    fontSize: 14,
    fontWeight: '600',
  },
  orderListActions: {
    flexDirection: 'row',
    gap: 12,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
    marginTop: 8,
  },
  orderListCopyBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  orderListCopyBtnText: {
    fontSize: 15,
    fontWeight: '600',
  },
  orderListPrintBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
  },
  orderListPrintBtnText: {
    fontSize: 15,
    fontWeight: '600',
  },
})
