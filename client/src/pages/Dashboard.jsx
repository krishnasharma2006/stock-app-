import React from 'react'
import Container from '@mui/material/Container'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid'
import Alert from '@mui/material/Alert'
import AlertTitle from '@mui/material/AlertTitle'
import WarningAmberIcon from '@mui/icons-material/WarningAmber'
import PersonIcon from '@mui/icons-material/Person'
import BusinessIcon from '@mui/icons-material/Business'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import CancelIcon from '@mui/icons-material/Cancel'
import RestaurantMenuIcon from '@mui/icons-material/RestaurantMenu'
import EventBusyIcon from '@mui/icons-material/EventBusy'
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart'
import AddIcon from '@mui/icons-material/Add'
import DeleteIcon from '@mui/icons-material/Delete'
import CalculateIcon from '@mui/icons-material/Calculate'
import PrintIcon from '@mui/icons-material/Print'
import ContentCopyIcon from '@mui/icons-material/ContentCopy'
import Chip from '@mui/material/Chip'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import CircularProgress from '@mui/material/CircularProgress'
import TextField from '@mui/material/TextField'
import FormControl from '@mui/material/FormControl'
import InputLabel from '@mui/material/InputLabel'
import Select from '@mui/material/Select'
import MenuItem from '@mui/material/MenuItem'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import TableContainer from '@mui/material/TableContainer'
import Divider from '@mui/material/Divider'
import { initFirebase, getFirestore } from '../firebaseConfig'
import { collection, doc, onSnapshot, updateDoc, increment, addDoc, serverTimestamp, query, where } from 'firebase/firestore'
import { useSelectedStore } from '../SelectedStoreProvider'
import { useAuth } from '../auth/AuthProvider'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useTheme } from '@mui/material/styles'

// AI Icon
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome'
import LocalShippingIcon from '@mui/icons-material/LocalShipping'

export default function Dashboard() {
  const { selectedStoreId, stores } = useSelectedStore()
  const { userProfile, isOwner, isStaff, user, loading } = useAuth()
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
  const [alerts, setAlerts] = useState([])
  const [expiryAlerts, setExpiryAlerts] = useState([])
  const [recipes, setRecipes] = useState([])
  const [items, setItems] = useState([])
  const [selectedRecipe, setSelectedRecipe] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [producing, setProducing] = useState(false)
  const navigate = useNavigate()
  
  // Order Planner State
  const [orderPlanRecipes, setOrderPlanRecipes] = useState([]) // [{recipeId, quantity}]
  const [shoppingList, setShoppingList] = useState([]) // [{name, required, available, toOrder, unit, isCustom}]
  const [showOrderPlanner, setShowOrderPlanner] = useState(false)
  const [customIngredient, setCustomIngredient] = useState({ name: '', quantity: '', unit: '' })
  
  // AI Procurement State
  const [contacts, setContacts] = useState([])
  const [urgencyMode, setUrgencyMode] = useState('standard') // 'urgent', 'standard', 'budget'
  const [supplierOrders, setSupplierOrders] = useState([]) // AI-generated supplier-wise orders
  const [showAIProcurement, setShowAIProcurement] = useState(false)

  // Show loading while auth is loading
  if (loading) {
    return (
      <Container>
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
          <CircularProgress />
        </Box>
      </Container>
    )
  }

  // If user is logged in but has no profile (only for OLD accounts created before role system)
  if (user && !userProfile && !loading) {
    return (
      <Container maxWidth="sm">
        <Box sx={{ mt: 8, textAlign: 'center' }}>
          <Typography variant="h4" component="h1" gutterBottom>
            Complete Your Profile
          </Typography>
          <Alert severity="info" sx={{ mt: 3, mb: 3 }}>
            <Typography variant="body1">
              Your account was created before our role system. Please update your profile to continue.
            </Typography>
          </Alert>
          <Button 
            variant="contained" 
            size="large"
            onClick={() => {
              window.location.href = '/auth/profile-setup'
            }}
          >
            Complete Profile Setup
          </Button>
        </Box>
      </Container>
    )
  }

  const selectedStore = stores.find(s => s.id === selectedStoreId)
  const storeName = selectedStore?.name || 'Store'

  // Helper function to check expiry status
  const getExpiryStatus = (expiry) => {
    if (!expiry) return null
    const expiryDate = new Date(expiry)
    const today = new Date()
    const daysUntilExpiry = Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24))
    
    if (daysUntilExpiry < 0) return { status: 'expired', days: Math.abs(daysUntilExpiry) }
    if (daysUntilExpiry <= 2) return { status: 'expiring-soon', days: daysUntilExpiry }
    return null
  }

  useEffect(() => {
    if (!selectedStoreId) {
      setAlerts([])
      setExpiryAlerts([])
      setRecipes([])
      setItems([])
      return
    }
    initFirebase()
    const db = getFirestore()
    const storeDoc = doc(collection(db, 'stores'), selectedStoreId)
    
    // Subscribe to items
    const itemsCol = collection(storeDoc, 'items')
    const unsubItems = onSnapshot(itemsCol, (snap) => {
      const arr = []
      snap.forEach((d) => {
        const data = d.data()
        arr.push({ id: d.id, ...data })
      })
      setItems(arr)
      
      // Set alerts for low stock items
      const lowStock = arr.filter(item => {
        const lowThreshold = item.lowThreshold || 5
        return (typeof item.quantity === 'number' && item.quantity <= lowThreshold) || item.alert === true
      })
      setAlerts(lowStock)

      // Set alerts for expiring/expired items
      const expiringItems = arr.filter(item => {
        if (!item.expiryDate) return false
        const expiryDate = new Date(item.expiryDate)
        const today = new Date()
        const daysUntilExpiry = Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24))
        return daysUntilExpiry <= 2 // Show items expiring within 2 days or already expired
      }).map(item => ({
        ...item,
        expiryInfo: getExpiryStatus(item.expiryDate)
      }))
      setExpiryAlerts(expiringItems)
    })

    // Subscribe to recipes
    const recipesCol = collection(storeDoc, 'recipes')
    const unsubRecipes = onSnapshot(recipesCol, (snap) => {
      const arr = []
      snap.forEach((d) => arr.push({ id: d.id, ...d.data() }))
      setRecipes(arr)
    })

    return () => {
      unsubItems()
      unsubRecipes()
    }
  }, [selectedStoreId])

  // Load contacts/suppliers for AI procurement
  useEffect(() => {
    if (!user) {
      setContacts([])
      return
    }
    
    initFirebase()
    const db = getFirestore()
    
    const contactsQuery = query(
      collection(db, 'contacts'),
      where('ownerId', '==', user.uid)
    )
    
    const unsubContacts = onSnapshot(contactsQuery, (snap) => {
      const arr = []
      snap.forEach((d) => arr.push({ id: d.id, ...d.data() }))
      setContacts(arr)
    })
    
    return () => unsubContacts()
  }, [user])

  const getRoleChip = () => {
    if (isOwner) {
      return <Chip icon={<BusinessIcon />} label="Owner" color="primary" variant="filled" />
    }
    if (isStaff) {
      return <Chip icon={<PersonIcon />} label="Staff" color="secondary" variant="filled" />
    }
    return null
  }

  // Get the selected recipe object
  const currentRecipe = recipes.find(r => r.id === selectedRecipe)

  // Check ingredient availability for selected quantity
  // Match by ingredient name (case-insensitive)
  const checkIngredientAvailability = (ingredient, qty) => {
    const item = items.find(i => i.name?.toLowerCase() === ingredient.name?.toLowerCase())
    const requiredQty = Number(ingredient.quantity) * qty
    const availableQty = item?.quantity || 0
    return {
      item,
      ingredientName: ingredient.name,
      unit: ingredient.unit || '',
      required: requiredQty,
      available: availableQty,
      isAvailable: availableQty >= requiredQty
    }
  }

  // Check if all ingredients are available for the recipe
  const allIngredientsAvailable = () => {
    if (!currentRecipe || !currentRecipe.ingredients) return false
    return currentRecipe.ingredients.every(ing => {
      const check = checkIngredientAvailability(ing, quantity)
      return check.isAvailable
    })
  }

  // Produce recipe - deduct ingredients from inventory
  const handleProduceRecipe = async () => {
    if (!currentRecipe || !allIngredientsAvailable()) return
    
    setProducing(true)
    try {
      const db = getFirestore()
      const storeDoc = doc(collection(db, 'stores'), selectedStoreId)
      
      // Deduct each ingredient from inventory
      for (const ing of currentRecipe.ingredients) {
        const item = items.find(i => i.name?.toLowerCase() === ing.name?.toLowerCase())
        if (item) {
          const itemRef = doc(storeDoc, 'items', item.id)
          const deductAmount = Number(ing.quantity) * quantity
          await updateDoc(itemRef, {
            quantity: increment(-deductAmount)
          })
        }
      }

      // Log production history
      const productionCol = collection(storeDoc, 'production_history')
      await addDoc(productionCol, {
        recipeName: currentRecipe.name,
        recipeId: currentRecipe.id,
        quantity: quantity,
        producedBy: userProfile?.firstName + ' ' + (userProfile?.lastName || ''),
        producedByUid: user.uid,
        producedAt: serverTimestamp(),
        ingredients: currentRecipe.ingredients.map(ing => ({
          name: ing.name,
          quantityUsed: Number(ing.quantity) * quantity,
          unit: ing.unit || ''
        }))
      })

      alert(`Successfully produced ${quantity}x ${currentRecipe.name}! Ingredients have been deducted from inventory.`)
      setSelectedRecipe('')
      setQuantity(1)
    } catch (err) {
      console.error('Production error:', err)
      alert('Failed to produce recipe. Please try again.')
    } finally {
      setProducing(false)
    }
  }

  // ===== ORDER PLANNER FUNCTIONS =====
  
  // Add recipe to order plan
  const addRecipeToOrderPlan = (recipeId, qty) => {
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
  const removeRecipeFromOrderPlan = (recipeId) => {
    setOrderPlanRecipes(orderPlanRecipes.filter(r => r.recipeId !== recipeId))
  }

  // Update recipe quantity in order plan
  const updateOrderPlanQuantity = (recipeId, newQty) => {
    if (newQty < 1) {
      removeRecipeFromOrderPlan(recipeId)
      return
    }
    setOrderPlanRecipes(orderPlanRecipes.map(r =>
      r.recipeId === recipeId ? { ...r, quantity: newQty } : r
    ))
  }

  // Calculate shopping list from order plan
  const calculateShoppingList = () => {
    const ingredientMap = new Map()

    // Sum up all required ingredients from all recipes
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

    // Convert to array and calculate toOrder amount
    const list = Array.from(ingredientMap.values()).map(item => ({
      ...item,
      toOrder: Math.max(0, item.required - item.available)
    }))

    // Keep any custom items that were already added
    const customItems = shoppingList.filter(item => item.isCustom)
    
    setShoppingList([...list, ...customItems])
  }

  // Update shopping list item
  const updateShoppingListItem = (index, field, value) => {
    const updated = [...shoppingList]
    updated[index][field] = field === 'toOrder' ? Math.max(0, Number(value)) : value
    setShoppingList(updated)
  }

  // Remove item from shopping list
  const removeShoppingListItem = (index) => {
    setShoppingList(shoppingList.filter((_, i) => i !== index))
  }

  // Add custom ingredient to shopping list
  const addCustomIngredient = () => {
    if (!customIngredient.name || !customIngredient.quantity) return
    
    const inventoryItem = items.find(i => i.name?.toLowerCase() === customIngredient.name.toLowerCase())
    
    setShoppingList([...shoppingList, {
      name: customIngredient.name,
      required: Number(customIngredient.quantity),
      available: inventoryItem?.quantity || 0,
      toOrder: Number(customIngredient.quantity),
      unit: customIngredient.unit || inventoryItem?.unit || '',
      isCustom: true
    }])
    
    setCustomIngredient({ name: '', quantity: '', unit: '' })
  }

  // Copy shopping list to clipboard
  const copyShoppingList = () => {
    const itemsToOrder = shoppingList.filter(item => item.toOrder > 0)
    if (itemsToOrder.length === 0) {
      alert('No items to order!')
      return
    }
    
    const text = `Shopping List (${new Date().toLocaleDateString()}):\n\n` +
      itemsToOrder.map(item => `• ${item.name}: ${item.toOrder} ${item.unit}`).join('\n')
    
    navigator.clipboard.writeText(text)
    alert('Shopping list copied to clipboard!')
  }

  // Print shopping list
  const printShoppingList = () => {
    const itemsToOrder = shoppingList.filter(item => item.toOrder > 0)
    if (itemsToOrder.length === 0) {
      alert('No items to order!')
      return
    }

    const printContent = `
      <html>
        <head>
          <title>Shopping List - ${storeName}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            h1 { color: #333; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #ddd; padding: 12px; text-align: left; }
            th { background-color: #667eea; color: white; }
            tr:nth-child(even) { background-color: #f9f9f9; }
            .date { color: #666; margin-bottom: 20px; }
          </style>
        </head>
        <body>
          <h1>🛒 Shopping List - ${storeName}</h1>
          <p class="date">Generated: ${new Date().toLocaleString()}</p>
          <table>
            <tr>
              <th>Item</th>
              <th>Quantity to Order</th>
              <th>Unit</th>
            </tr>
            ${itemsToOrder.map(item => `
              <tr>
                <td>${item.name}</td>
                <td>${item.toOrder}</td>
                <td>${item.unit}</td>
              </tr>
            `).join('')}
          </table>
        </body>
      </html>
    `
    
    const printWindow = window.open('', '_blank')
    printWindow.document.write(printContent)
    printWindow.document.close()
    printWindow.print()
  }

  // ===== AI SMART PROCUREMENT FUNCTIONS =====
  
  // Find which suppliers sell a specific item
  const findSuppliersForItem = (itemName) => {
    return contacts.filter(contact => {
      if (!contact.supplies) return false
      const suppliedItems = contact.supplies.toLowerCase().split(',').map(s => s.trim())
      return suppliedItems.some(supplied => 
        itemName.toLowerCase().includes(supplied) || supplied.includes(itemName.toLowerCase())
      )
    })
  }

  // Score a supplier based on urgency mode
  const scoreSupplier = (supplier, urgencyMode) => {
    let score = 0
    const pricingTier = supplier.pricingTier || 'standard'
    const deliverySpeed = supplier.deliverySpeed || 'standard'
    
    if (urgencyMode === 'urgent') {
      // Prioritize fast delivery
      if (deliverySpeed === 'fast') score += 100
      else if (deliverySpeed === 'standard') score += 50
      else score += 10
      // Secondary: any pricing is acceptable
      if (pricingTier === 'budget') score += 30
      else if (pricingTier === 'standard') score += 20
      else score += 10
    } else if (urgencyMode === 'budget') {
      // Prioritize low cost
      if (pricingTier === 'budget') score += 100
      else if (pricingTier === 'standard') score += 50
      else score += 10
      // Secondary: slower delivery is fine
      if (deliverySpeed === 'slow') score += 30
      else if (deliverySpeed === 'standard') score += 20
      else score += 10
    } else {
      // Standard: balanced
      if (pricingTier === 'standard') score += 50
      else if (pricingTier === 'budget') score += 40
      else score += 30
      if (deliverySpeed === 'standard') score += 50
      else if (deliverySpeed === 'fast') score += 40
      else score += 30
    }
    
    return score
  }

  // AI Smart Procurement - Generate optimized supplier orders
  const generateAIProcurement = () => {
    const itemsToOrder = shoppingList.filter(item => item.toOrder > 0)
    
    if (itemsToOrder.length === 0) {
      alert('No items to order!')
      return
    }
    
    if (contacts.length === 0) {
      alert('No suppliers found! Please add suppliers in the Contacts page first.')
      return
    }
    
    // Map items to best suppliers
    const supplierOrdersMap = new Map() // supplierId -> { supplier, items: [] }
    const unassignedItems = []
    
    for (const item of itemsToOrder) {
      const possibleSuppliers = findSuppliersForItem(item.name)
      
      if (possibleSuppliers.length === 0) {
        unassignedItems.push(item)
        continue
      }
      
      // Score and sort suppliers
      const scoredSuppliers = possibleSuppliers.map(s => ({
        ...s,
        score: scoreSupplier(s, urgencyMode)
      })).sort((a, b) => b.score - a.score)
      
      // Assign to best supplier
      const bestSupplier = scoredSuppliers[0]
      
      if (!supplierOrdersMap.has(bestSupplier.id)) {
        supplierOrdersMap.set(bestSupplier.id, {
          supplier: bestSupplier,
          items: []
        })
      }
      
      supplierOrdersMap.get(bestSupplier.id).items.push(item)
    }
    
    // Convert to array
    const orders = Array.from(supplierOrdersMap.values())
    
    // Add unassigned items section if any
    if (unassignedItems.length > 0) {
      orders.push({
        supplier: { id: 'unassigned', name: '⚠️ No Supplier Found', pricingTier: 'unknown', deliverySpeed: 'unknown' },
        items: unassignedItems
      })
    }
    
    setSupplierOrders(orders)
    setShowAIProcurement(true)
  }

  // Copy supplier order to clipboard
  const copySupplierOrder = (order) => {
    const text = `Order for ${order.supplier.name}:\n` +
      order.items.map(item => `• ${item.name}: ${item.toOrder} ${item.unit}`).join('\n')
    
    navigator.clipboard.writeText(text)
    alert(`Order for ${order.supplier.name} copied!`)
  }

  // Copy all supplier orders
  const copyAllSupplierOrders = () => {
    const text = supplierOrders.map(order => 
      `=== ${order.supplier.name} ===\n` +
      (order.supplier.phone ? `📞 ${order.supplier.phone}\n` : '') +
      (order.supplier.email ? `✉️ ${order.supplier.email}\n` : '') +
      `\nItems:\n` +
      order.items.map(item => `• ${item.name}: ${item.toOrder} ${item.unit}`).join('\n')
    ).join('\n\n')
    
    navigator.clipboard.writeText(text)
    alert('All supplier orders copied to clipboard!')
  }

  // Get pricing tier label
  const getPricingLabel = (tier) => {
    switch (tier) {
      case 'budget': return '💰 Budget'
      case 'premium': return '💎 Premium'
      default: return '⚖️ Standard'
    }
  }

  // Get delivery speed label
  const getDeliveryLabel = (speed) => {
    switch (speed) {
      case 'fast': return '🚀 Fast'
      case 'slow': return '🐢 Slow'
      default: return '📦 Standard'
    }
  }

  // Get currency symbol
  const getCurrencySymbol = () => {
    const currency = localStorage.getItem('preferredCurrency') || 'INR'
    return currency === 'INR' ? '₹' : '$'
  }

  return (
    <Container maxWidth="lg" sx={{ px: { xs: 1, sm: 2, md: 3 } }}>
      <Box sx={{ my: { xs: 2, sm: 3, md: 5 } }}>
        <Box
          sx={{
            background: isOwner 
              ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
              : 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
            borderRadius: { xs: 2, sm: 3 },
            p: { xs: 2, sm: 3, md: 4 },
            mb: { xs: 2, sm: 3, md: 4 },
            color: 'white',
            boxShadow: '0 10px 40px rgba(102, 126, 234, 0.3)'
          }}
        >
          <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, justifyContent: 'space-between', alignItems: { xs: 'flex-start', sm: 'center' }, mb: 2, gap: 1 }}>
            <Typography variant="h3" component="h1" fontWeight="bold" sx={{ fontSize: { xs: '1.5rem', sm: '2rem', md: '2.5rem' } }}>
              Welcome, {userProfile?.firstName || 'User'}
            </Typography>
            {getRoleChip()}
          </Box>
          
          <Typography variant="h4" gutterBottom sx={{ fontSize: { xs: '1.1rem', sm: '1.5rem', md: '2rem' } }}>
            {selectedStoreId ? storeName : 'Dashboard'}
          </Typography>
          
          <Typography variant="subtitle1" sx={{ opacity: 0.9, fontSize: { xs: '0.85rem', sm: '1rem' } }}>
            {selectedStoreId
              ? `Monitor your inventory alerts and key metrics`
              : 'Select a store from the menu to get started'}
          </Typography>

          {isOwner && (
            <Box sx={{ mt: { xs: 2, sm: 3 }, display: 'flex', flexWrap: 'wrap', gap: { xs: 1, sm: 2 } }}>
              <Button 
                variant="contained" 
                size="small"
                sx={{ bgcolor: 'rgba(255,255,255,0.2)', '&:hover': { bgcolor: 'rgba(255,255,255,0.3)' }, fontSize: { xs: '0.75rem', sm: '0.875rem' } }}
                onClick={() => navigate('/staff-management')}
              >
                Manage Staff
              </Button>
              <Button 
                variant="contained" 
                size="small"
                sx={{ bgcolor: 'rgba(255,255,255,0.2)', '&:hover': { bgcolor: 'rgba(255,255,255,0.3)' }, fontSize: { xs: '0.75rem', sm: '0.875rem' } }}
                onClick={() => navigate('/contacts')}
              >
                Suppliers
              </Button>
              <Button 
                variant="contained" 
                size="small"
                sx={{ bgcolor: 'rgba(255,255,255,0.2)', '&:hover': { bgcolor: 'rgba(255,255,255,0.3)' }, fontSize: { xs: '0.75rem', sm: '0.875rem' } }}
                onClick={() => navigate('/analytics')}
              >
                Analytics
              </Button>
            </Box>
          )}
        </Box>

        {/* Total Stock Value - Owner Only */}
        {isOwner && selectedStoreId && items.length > 0 && (
          <Card
            sx={{
              mb: { xs: 2, sm: 4 },
              borderRadius: { xs: 2, sm: 3 },
              background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
              color: 'white',
              boxShadow: '0 10px 40px rgba(240, 147, 251, 0.3)'
            }}
          >
            <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
              <Grid container spacing={2} alignItems="center">
                <Grid item xs={12} sm={4}>
                  <Typography variant="overline" sx={{ opacity: 0.8 }}>Total Stock Value</Typography>
                  <Typography variant={isMobile ? "h4" : "h3"} fontWeight="bold">
                    {(() => {
                      const currency = localStorage.getItem('preferredCurrency') || 'INR'
                      const symbol = currency === 'INR' ? '₹' : '$'
                      const totalValue = items.reduce((sum, item) => {
                        const itemValue = (item.cost || 0) * (item.quantity || 0)
                        return sum + itemValue
                      }, 0)
                      return `${symbol}${totalValue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                    })()}
                  </Typography>
                </Grid>
                <Grid item xs={6} sm={4}>
                  <Typography variant="overline" sx={{ opacity: 0.8 }}>Total Items</Typography>
                  <Typography variant={isMobile ? "h5" : "h4"} fontWeight="bold">
                    {items.length}
                  </Typography>
                </Grid>
                <Grid item xs={6} sm={4}>
                  <Typography variant="overline" sx={{ opacity: 0.8 }}>Total Quantity</Typography>
                  <Typography variant={isMobile ? "h5" : "h4"} fontWeight="bold">
                    {items.reduce((sum, item) => sum + (item.quantity || 0), 0).toLocaleString()}
                  </Typography>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        )}

        {/* ===== ORDER PLANNER SECTION ===== */}
        {selectedStoreId && recipes.length > 0 && (
          <Card sx={{ mb: { xs: 2, sm: 4 }, borderRadius: { xs: 2, sm: 3 }, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
            <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
              <Box 
                sx={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 2,
                  mb: 2 
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <ShoppingCartIcon color="primary" sx={{ fontSize: { xs: 24, sm: 32 } }} />
                  <Typography variant={isMobile ? "h6" : "h5"} fontWeight="600">
                    Order Planner
                  </Typography>
                </Box>
                <Button
                  variant={showOrderPlanner ? "outlined" : "contained"}
                  size={isMobile ? "small" : "medium"}
                  onClick={() => setShowOrderPlanner(!showOrderPlanner)}
                  sx={{
                    background: showOrderPlanner ? 'transparent' : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                  }}
                >
                  {showOrderPlanner ? 'Hide Planner' : 'Plan Order'}
                </Button>
              </Box>
              
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Plan what you need to make tomorrow - calculate ingredients and generate a shopping list
              </Typography>

              {showOrderPlanner && (
                <>
                  <Divider sx={{ my: 2 }} />
                  
                  {/* Step 1: Add Recipes */}
                  <Typography variant="subtitle1" fontWeight="600" sx={{ mb: 2 }}>
                    Step 1: What do you want to make?
                  </Typography>
                  
                  <Grid container spacing={2} sx={{ mb: 2 }}>
                    <Grid item xs={12} sm={5}>
                      <FormControl fullWidth size="small">
                        <InputLabel>Select Recipe</InputLabel>
                        <Select
                          value=""
                          label="Select Recipe"
                          onChange={(e) => {
                            if (e.target.value) {
                              addRecipeToOrderPlan(e.target.value, 1)
                            }
                          }}
                        >
                          <MenuItem value="">-- Add Recipe --</MenuItem>
                          {recipes.map(recipe => (
                            <MenuItem key={recipe.id} value={recipe.id}>
                              {recipe.name}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>
                  </Grid>

                  {/* Selected Recipes List */}
                  {orderPlanRecipes.length > 0 && (
                    <Box sx={{ mb: 3, p: 2, bgcolor: 'grey.50', borderRadius: 2 }}>
                      <Typography variant="subtitle2" fontWeight="600" sx={{ mb: 1 }}>
                        Recipes to Make:
                      </Typography>
                      {orderPlanRecipes.map((planItem) => {
                        const recipe = recipes.find(r => r.id === planItem.recipeId)
                        return (
                          <Box 
                            key={planItem.recipeId}
                            sx={{ 
                              display: 'flex', 
                              alignItems: 'center', 
                              gap: 1, 
                              mb: 1,
                              p: 1,
                              bgcolor: 'white',
                              borderRadius: 1
                            }}
                          >
                            <Typography sx={{ flex: 1, fontWeight: 500 }}>
                              {recipe?.name || 'Unknown'}
                            </Typography>
                            <TextField
                              type="number"
                              size="small"
                              value={planItem.quantity}
                              onChange={(e) => updateOrderPlanQuantity(planItem.recipeId, Number(e.target.value))}
                              inputProps={{ min: 1, style: { width: 60, textAlign: 'center' } }}
                              sx={{ width: 80 }}
                            />
                            <Typography variant="body2" color="text.secondary">qty</Typography>
                            <IconButton 
                              size="small" 
                              color="error"
                              onClick={() => removeRecipeFromOrderPlan(planItem.recipeId)}
                            >
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Box>
                        )
                      })}
                      
                      <Button
                        variant="contained"
                        startIcon={<CalculateIcon />}
                        onClick={calculateShoppingList}
                        sx={{ 
                          mt: 2,
                          background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)'
                        }}
                        fullWidth={isMobile}
                      >
                        Calculate Shopping List
                      </Button>
                    </Box>
                  )}

                  {/* Step 2: Shopping List */}
                  {shoppingList.length > 0 && (
                    <>
                      <Divider sx={{ my: 2 }} />
                      
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1, mb: 2 }}>
                        <Typography variant="subtitle1" fontWeight="600">
                          Step 2: Shopping List (Editable)
                        </Typography>
                        <Box sx={{ display: 'flex', gap: 1 }}>
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<ContentCopyIcon />}
                            onClick={copyShoppingList}
                          >
                            Copy
                          </Button>
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<PrintIcon />}
                            onClick={printShoppingList}
                          >
                            Print
                          </Button>
                        </Box>
                      </Box>

                      <TableContainer sx={{ mb: 2 }}>
                        <Table size="small">
                          <TableHead>
                            <TableRow sx={{ bgcolor: 'grey.100' }}>
                              <TableCell sx={{ fontWeight: 'bold' }}>Ingredient</TableCell>
                              <TableCell sx={{ fontWeight: 'bold' }}>Required</TableCell>
                              <TableCell sx={{ fontWeight: 'bold' }}>In Stock</TableCell>
                              <TableCell sx={{ fontWeight: 'bold' }}>To Order</TableCell>
                              <TableCell sx={{ fontWeight: 'bold' }}>Unit</TableCell>
                              <TableCell></TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {shoppingList.map((item, index) => (
                              <TableRow 
                                key={index}
                                sx={{ 
                                  bgcolor: item.toOrder > 0 ? 'warning.lighter' : 'success.lighter'
                                }}
                              >
                                <TableCell>
                                  <Typography fontWeight={item.isCustom ? 400 : 500}>
                                    {item.name}
                                    {item.isCustom && (
                                      <Chip label="custom" size="small" sx={{ ml: 1 }} />
                                    )}
                                  </Typography>
                                </TableCell>
                                <TableCell>{item.required}</TableCell>
                                <TableCell>
                                  <Typography color={item.available >= item.required ? 'success.main' : 'warning.main'}>
                                    {item.available}
                                  </Typography>
                                </TableCell>
                                <TableCell>
                                  <TextField
                                    type="number"
                                    size="small"
                                    value={item.toOrder}
                                    onChange={(e) => updateShoppingListItem(index, 'toOrder', e.target.value)}
                                    inputProps={{ min: 0, style: { width: 50, textAlign: 'center' } }}
                                    sx={{ width: 70 }}
                                  />
                                </TableCell>
                                <TableCell>
                                  <TextField
                                    size="small"
                                    value={item.unit}
                                    onChange={(e) => updateShoppingListItem(index, 'unit', e.target.value)}
                                    inputProps={{ style: { width: 40 } }}
                                    sx={{ width: 60 }}
                                  />
                                </TableCell>
                                <TableCell>
                                  <IconButton 
                                    size="small" 
                                    color="error"
                                    onClick={() => removeShoppingListItem(index)}
                                  >
                                    <DeleteIcon fontSize="small" />
                                  </IconButton>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>

                      {/* Add Custom Ingredient */}
                      <Box sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 2 }}>
                        <Typography variant="subtitle2" fontWeight="600" sx={{ mb: 1 }}>
                          Add Custom Item:
                        </Typography>
                        <Grid container spacing={1} alignItems="center">
                          <Grid item xs={12} sm={4}>
                            <TextField
                              size="small"
                              fullWidth
                              placeholder="Item name"
                              value={customIngredient.name}
                              onChange={(e) => setCustomIngredient({ ...customIngredient, name: e.target.value })}
                            />
                          </Grid>
                          <Grid item xs={5} sm={3}>
                            <TextField
                              size="small"
                              fullWidth
                              type="number"
                              placeholder="Quantity"
                              value={customIngredient.quantity}
                              onChange={(e) => setCustomIngredient({ ...customIngredient, quantity: e.target.value })}
                            />
                          </Grid>
                          <Grid item xs={4} sm={2}>
                            <TextField
                              size="small"
                              fullWidth
                              placeholder="Unit"
                              value={customIngredient.unit}
                              onChange={(e) => setCustomIngredient({ ...customIngredient, unit: e.target.value })}
                            />
                          </Grid>
                          <Grid item xs={3} sm={3}>
                            <Button
                              variant="contained"
                              size="small"
                              startIcon={<AddIcon />}
                              onClick={addCustomIngredient}
                              disabled={!customIngredient.name || !customIngredient.quantity}
                              fullWidth
                            >
                              Add
                            </Button>
                          </Grid>
                        </Grid>
                      </Box>

                      {/* Summary */}
                      <Box sx={{ mt: 2, p: 2, bgcolor: 'primary.lighter', borderRadius: 2 }}>
                        <Typography variant="subtitle2" fontWeight="600">
                          Summary: {shoppingList.filter(i => i.toOrder > 0).length} items to order
                        </Typography>
                        {shoppingList.filter(i => i.toOrder > 0).length === 0 && (
                          <Typography variant="body2" color="success.main" sx={{ mt: 1 }}>
                            ✓ You have all ingredients in stock!
                          </Typography>
                        )}
                      </Box>

                      {/* AI Smart Procurement Section */}
                      {shoppingList.filter(i => i.toOrder > 0).length > 0 && (
                        <Box sx={{ mt: 3 }}>
                          <Divider sx={{ mb: 2 }} />
                          
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                            <AutoAwesomeIcon sx={{ color: '#9c27b0' }} />
                            <Typography variant="subtitle1" fontWeight="700" color="primary">
                              AI Smart Procurement
                            </Typography>
                          </Box>
                          
                          <Alert severity="info" sx={{ mb: 2 }}>
                            <Typography variant="body2">
                              🤖 AI will automatically split your shopping list across suppliers based on what they sell, 
                              pricing, and delivery speed preferences.
                            </Typography>
                          </Alert>
                          
                          <Grid container spacing={2} sx={{ mb: 2 }}>
                            <Grid item xs={12} sm={6}>
                              <FormControl fullWidth size="small">
                                <InputLabel>Order Priority</InputLabel>
                                <Select
                                  value={urgencyMode}
                                  label="Order Priority"
                                  onChange={(e) => setUrgencyMode(e.target.value)}
                                >
                                  <MenuItem value="urgent">🚀 Urgent - Need it NOW (Fast delivery)</MenuItem>
                                  <MenuItem value="standard">⚖️ Standard - Balanced</MenuItem>
                                  <MenuItem value="budget">💰 Budget - Save money (Slower OK)</MenuItem>
                                </Select>
                              </FormControl>
                            </Grid>
                            <Grid item xs={12} sm={6}>
                              <Button
                                variant="contained"
                                fullWidth
                                startIcon={<AutoAwesomeIcon />}
                                onClick={generateAIProcurement}
                                sx={{ 
                                  height: '100%',
                                  background: 'linear-gradient(135deg, #9c27b0 0%, #673ab7 100%)',
                                  '&:hover': {
                                    background: 'linear-gradient(135deg, #7b1fa2 0%, #512da8 100%)'
                                  }
                                }}
                              >
                                Generate Supplier Orders
                              </Button>
                            </Grid>
                          </Grid>
                          
                          {contacts.length === 0 && (
                            <Alert severity="warning" sx={{ mb: 2 }}>
                              No suppliers found! <Button size="small" onClick={() => navigate('/contacts')}>Add Suppliers</Button>
                            </Alert>
                          )}
                          
                          {/* AI Generated Supplier Orders */}
                          {showAIProcurement && supplierOrders.length > 0 && (
                            <Box sx={{ mt: 2 }}>
                              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                                <Typography variant="subtitle1" fontWeight="600">
                                  📋 Generated Purchase Orders ({supplierOrders.length} suppliers)
                                </Typography>
                                <Button
                                  size="small"
                                  variant="outlined"
                                  startIcon={<ContentCopyIcon />}
                                  onClick={copyAllSupplierOrders}
                                >
                                  Copy All
                                </Button>
                              </Box>
                              
                              <Grid container spacing={2}>
                                {supplierOrders.map((order, idx) => (
                                  <Grid item xs={12} md={6} key={order.supplier.id || idx}>
                                    <Card 
                                      sx={{ 
                                        borderRadius: 2, 
                                        border: order.supplier.id === 'unassigned' 
                                          ? '2px solid #ff9800' 
                                          : '1px solid',
                                        borderColor: order.supplier.id === 'unassigned' ? '#ff9800' : 'divider',
                                        bgcolor: order.supplier.id === 'unassigned' ? '#fff8e1' : 'background.paper'
                                      }}
                                    >
                                      <CardContent sx={{ p: 2 }}>
                                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                                          <Box>
                                            <Typography variant="subtitle1" fontWeight="700">
                                              {order.supplier.name}
                                            </Typography>
                                            {order.supplier.id !== 'unassigned' && (
                                              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 0.5 }}>
                                                <Chip 
                                                  size="small" 
                                                  label={getPricingLabel(order.supplier.pricingTier)}
                                                  sx={{ fontSize: '0.7rem' }}
                                                />
                                                <Chip 
                                                  size="small" 
                                                  label={getDeliveryLabel(order.supplier.deliverySpeed)}
                                                  sx={{ fontSize: '0.7rem' }}
                                                />
                                              </Box>
                                            )}
                                          </Box>
                                          <IconButton 
                                            size="small" 
                                            onClick={() => copySupplierOrder(order)}
                                            title="Copy this order"
                                          >
                                            <ContentCopyIcon fontSize="small" />
                                          </IconButton>
                                        </Box>
                                        
                                        {order.supplier.phone && (
                                          <Typography variant="caption" color="text.secondary" display="block">
                                            📞 {order.supplier.phone}
                                          </Typography>
                                        )}
                                        {order.supplier.email && (
                                          <Typography variant="caption" color="text.secondary" display="block">
                                            ✉️ {order.supplier.email}
                                          </Typography>
                                        )}
                                        
                                        <Divider sx={{ my: 1 }} />
                                        
                                        <Typography variant="caption" fontWeight="600" color="text.secondary">
                                          Items ({order.items.length}):
                                        </Typography>
                                        <Box sx={{ mt: 1 }}>
                                          {order.items.map((item, i) => (
                                            <Box 
                                              key={i} 
                                              sx={{ 
                                                display: 'flex', 
                                                justifyContent: 'space-between',
                                                py: 0.5,
                                                borderBottom: i < order.items.length - 1 ? '1px solid' : 'none',
                                                borderColor: 'divider'
                                              }}
                                            >
                                              <Typography variant="body2">{item.name}</Typography>
                                              <Typography variant="body2" fontWeight="600">
                                                {item.toOrder} {item.unit}
                                              </Typography>
                                            </Box>
                                          ))}
                                        </Box>
                                      </CardContent>
                                    </Card>
                                  </Grid>
                                ))}
                              </Grid>
                              
                              {supplierOrders.some(o => o.supplier.id === 'unassigned') && (
                                <Alert severity="warning" sx={{ mt: 2 }}>
                                  Some items couldn't be matched to suppliers. Please update your supplier's "Supplies" 
                                  field in the Contacts page to include these items.
                                </Alert>
                              )}
                            </Box>
                          )}
                        </Box>
                      )}
                    </>
                  )}

                  {orderPlanRecipes.length === 0 && (
                    <Alert severity="info" sx={{ mt: 2 }}>
                      Select recipes and quantities above to calculate what ingredients you need to order.
                    </Alert>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        )}

        {!selectedStoreId ? (
          <Alert severity="info" sx={{ borderRadius: 2 }}>
            <AlertTitle>No Store Selected</AlertTitle>
            Please select a store from the menu to view its dashboard and alerts.
          </Alert>
        ) : (
          <>
            {/* Owner-only section */}
            {isOwner && (alerts.length > 0 || expiryAlerts.length > 0) && (
              <Alert severity="warning" sx={{ mb: 3, borderRadius: 2 }}>
                <AlertTitle>Owner Alert</AlertTitle>
                As the business owner, you have full control over these alerts. 
                You can assign staff to handle specific items or manage them yourself.
              </Alert>
            )}

            {/* Staff notification */}
            {isStaff && (
              <Card sx={{ mb: 4, borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
                <CardContent sx={{ p: 4 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
                    <RestaurantMenuIcon color="primary" sx={{ fontSize: 32 }} />
                    <Typography variant="h5" fontWeight="600">
                      Recipe Production
                    </Typography>
                  </Box>

                  <Grid container spacing={3} sx={{ mb: 3 }}>
                    <Grid item xs={12} md={6}>
                      <FormControl fullWidth>
                        <InputLabel>Select Recipe</InputLabel>
                        <Select
                          value={selectedRecipe}
                          label="Select Recipe"
                          onChange={(e) => setSelectedRecipe(e.target.value)}
                        >
                          <MenuItem value="">-- Choose a recipe --</MenuItem>
                          {recipes.map(recipe => (
                            <MenuItem key={recipe.id} value={recipe.id}>
                              {recipe.name}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <TextField
                        fullWidth
                        type="number"
                        label="Quantity to Make"
                        value={quantity}
                        onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                        inputProps={{ min: 1 }}
                      />
                    </Grid>
                  </Grid>

                  {currentRecipe && currentRecipe.ingredients && (
                    <>
                      <Box 
                        sx={{ 
                          p: 2, 
                          mb: 3, 
                          borderRadius: 2, 
                          bgcolor: allIngredientsAvailable() ? 'success.light' : 'error.light',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 2
                        }}
                      >
                        {allIngredientsAvailable() ? (
                          <>
                            <CheckCircleIcon sx={{ color: 'success.dark', fontSize: 28 }} />
                            <Typography variant="h6" sx={{ color: 'success.dark', fontWeight: 'bold' }}>
                              ✓ All ingredients available! You can make {quantity} {currentRecipe.name}
                            </Typography>
                          </>
                        ) : (
                          <>
                            <CancelIcon sx={{ color: 'error.dark', fontSize: 28 }} />
                            <Typography variant="h6" sx={{ color: 'error.dark', fontWeight: 'bold' }}>
                              ✗ Some ingredients are missing or insufficient
                            </Typography>
                          </>
                        )}
                      </Box>

                      <Typography variant="h6" fontWeight="600" sx={{ mb: 2 }}>
                        Required Ingredients for {quantity}x {currentRecipe.name}
                      </Typography>
                      
                      <Table>
                        <TableHead>
                          <TableRow sx={{ bgcolor: 'grey.100' }}>
                            <TableCell sx={{ fontWeight: 'bold' }}>Ingredient</TableCell>
                            <TableCell sx={{ fontWeight: 'bold' }}>Required</TableCell>
                            <TableCell sx={{ fontWeight: 'bold' }}>Available</TableCell>
                            <TableCell sx={{ fontWeight: 'bold' }}>Status</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {currentRecipe.ingredients.map((ing, index) => {
                            const check = checkIngredientAvailability(ing, quantity)
                            return (
                              <TableRow key={index}>
                                <TableCell>
                                  <Typography fontWeight="500">
                                    {check.ingredientName || 'Unknown'}
                                    {!check.item && (
                                      <Typography variant="caption" color="error" display="block">
                                        (Not found in inventory)
                                      </Typography>
                                    )}
                                  </Typography>
                                </TableCell>
                                <TableCell>
                                  <Typography fontWeight="600">{check.required}</Typography>
                                </TableCell>
                                <TableCell>
                                  <Typography 
                                    fontWeight="600" 
                                    color={check.isAvailable ? 'success.main' : 'error.main'}
                                  >
                                    {check.available}
                                  </Typography>
                                </TableCell>
                                <TableCell>
                                  <Box
                                    sx={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: 1,
                                      px: 2,
                                      py: 0.5,
                                      borderRadius: 20,
                                      bgcolor: check.isAvailable ? 'success.main' : 'error.main',
                                      color: 'white',
                                      fontWeight: 'bold',
                                      fontSize: '0.875rem'
                                    }}
                                  >
                                    {check.isAvailable ? (
                                      <>
                                        <CheckCircleIcon sx={{ fontSize: 18 }} />
                                        OK
                                      </>
                                    ) : (
                                      <>
                                        <CancelIcon sx={{ fontSize: 18 }} />
                                        Need {check.required - check.available} more
                                      </>
                                    )}
                                  </Box>
                                </TableCell>
                              </TableRow>
                            )
                          })}
                        </TableBody>
                      </Table>
                    </>
                  )}

                  {currentRecipe && currentRecipe.ingredients && (
                    <Box sx={{ mt: 3, display: 'flex', justifyContent: 'center' }}>
                      <Button
                        variant="contained"
                        size="large"
                        disabled={!allIngredientsAvailable() || producing}
                        onClick={handleProduceRecipe}
                        sx={{
                          px: 6,
                          py: 1.5,
                          fontWeight: 'bold',
                          fontSize: '1.1rem',
                          background: allIngredientsAvailable()
                            ? 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)'
                            : 'grey.400',
                          '&:hover': {
                            background: allIngredientsAvailable()
                              ? 'linear-gradient(135deg, #0f8a7e 0%, #2ed96d 100%)'
                              : 'grey.400'
                          }
                        }}
                      >
                        {producing ? (
                          <CircularProgress size={24} sx={{ color: 'white', mr: 1 }} />
                        ) : null}
                        {producing ? 'Producing...' : `Produce ${quantity}x ${currentRecipe.name}`}
                      </Button>
                    </Box>
                  )}

                  {!selectedRecipe && recipes.length > 0 && (
                    <Alert severity="info">
                      Select a recipe to check ingredient availability
                    </Alert>
                  )}

                  {recipes.length === 0 && (
                    <Alert severity="warning">
                      No recipes available. Please ask your manager to add recipes.
                    </Alert>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Expiry Alerts Section */}
            {expiryAlerts.length > 0 && (
              <Box sx={{ mb: 4 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 3, gap: 1 }}>
                  <EventBusyIcon color="error" />
                  <Typography variant="h5" fontWeight="600">Expiry Alerts</Typography>
                  <Box
                    sx={{
                      ml: 1,
                      px: 1.5,
                      py: 0.5,
                      borderRadius: 20,
                      bgcolor: 'error.main',
                      color: 'white',
                      fontSize: '0.875rem',
                      fontWeight: 'bold'
                    }}
                  >
                    {expiryAlerts.length}
                  </Box>
                </Box>

                <Grid container spacing={3}>
                  {expiryAlerts.map((item) => (
                    <Grid item key={item.id} xs={12} md={6} lg={4}>
                      <Card
                        sx={{
                          borderRadius: 3,
                          boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                          transition: 'transform 0.2s, box-shadow 0.2s',
                          '&:hover': {
                            transform: 'translateY(-4px)',
                            boxShadow: '0 8px 30px rgba(0,0,0,0.12)'
                          },
                          borderLeft: '4px solid',
                          borderLeftColor: item.expiryInfo?.status === 'expired' ? 'error.main' : 'warning.main',
                          bgcolor: item.expiryInfo?.status === 'expired' ? 'error.lighter' : 'warning.lighter'
                        }}
                      >
                        <CardContent>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                            <Typography variant="h6" fontWeight="600">
                              {item.name}
                            </Typography>
                            <Chip 
                              size="small" 
                              label={item.expiryInfo?.status === 'expired' ? 'EXPIRED' : 'Expiring Soon'} 
                              color={item.expiryInfo?.status === 'expired' ? 'error' : 'warning'}
                              icon={<EventBusyIcon />}
                            />
                          </Box>
                          
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                            <Typography variant="body2" color="text.secondary">
                              Expiry Date:
                            </Typography>
                            <Typography
                              variant="body1"
                              fontWeight="bold"
                              color={item.expiryInfo?.status === 'expired' ? 'error.main' : 'warning.dark'}
                            >
                              {new Date(item.expiryDate).toLocaleDateString()}
                            </Typography>
                          </Box>

                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                            <Typography variant="body2" color="text.secondary">
                              Status:
                            </Typography>
                            <Typography
                              variant="body1"
                              fontWeight="bold"
                              color={item.expiryInfo?.status === 'expired' ? 'error.main' : 'warning.dark'}
                            >
                              {item.expiryInfo?.status === 'expired' 
                                ? `Expired ${item.expiryInfo.days} day(s) ago`
                                : `Expires in ${item.expiryInfo?.days} day(s)`
                              }
                            </Typography>
                          </Box>
                          
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Typography variant="body2" color="text.secondary">
                              Quantity in stock:
                            </Typography>
                            <Typography variant="body1" fontWeight="bold">
                              {item.quantity} {item.unit}
                            </Typography>
                          </Box>
                        </CardContent>
                      </Card>
                    </Grid>
                  ))}
                </Grid>
              </Box>
            )}

            {/* Low Stock Alerts Section */}
            <Grid container spacing={3}>
              {alerts.length === 0 && expiryAlerts.length === 0 ? (
                <Grid item xs={12}>
                  <Alert severity="success" sx={{ borderRadius: 2 }}>
                    <AlertTitle>All Good!</AlertTitle>
                    No alerts for this store. All inventory levels are healthy and no items are expiring soon.
                  </Alert>
                </Grid>
              ) : alerts.length === 0 ? (
                <Grid item xs={12}>
                  <Alert severity="info" sx={{ borderRadius: 2 }}>
                    <AlertTitle>Stock Levels OK</AlertTitle>
                    No low stock alerts. Check expiry alerts above if any.
                  </Alert>
                </Grid>
              ) : (
                alerts.map((a) => (
                  <Grid item key={a.id} xs={12} md={6} lg={4}>
                    <Card
                      sx={{
                        borderRadius: 3,
                        boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                        transition: 'transform 0.2s, box-shadow 0.2s',
                        '&:hover': {
                          transform: 'translateY(-4px)',
                          boxShadow: '0 8px 30px rgba(0,0,0,0.12)'
                        },
                        borderLeft: '4px solid',
                        borderLeftColor: 'warning.main',
                        position: 'relative'
                      }}
                    >
                      <CardContent>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                          <Typography variant="h6" fontWeight="600">
                            {a.name}
                          </Typography>
                          {isOwner && (
                            <Chip size="small" label="Owner View" color="primary" variant="outlined" />
                          )}
                        </Box>
                        
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                          <Typography variant="body2" color="text.secondary">
                            Quantity:
                          </Typography>
                          <Typography
                            variant="body1"
                            fontWeight="bold"
                            color={a.quantity <= (a.lowThreshold || 5) ? 'error.main' : 'text.primary'}
                          >
                            {a.quantity}
                          </Typography>
                        </Box>
                        
                        {isOwner && (
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                            <Typography variant="body2" color="text.secondary">
                              Actions:
                            </Typography>
                            <Typography variant="body2" color="primary">
                              Full Control
                            </Typography>
                          </Box>
                        )}
                        
                        {a.note && (
                          <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5, fontStyle: 'italic' }}>
                            {a.note}
                          </Typography>
                        )}
                      </CardContent>
                    </Card>
                  </Grid>
                ))
              )}
            </Grid>

            {/* Low Stock Header - only show if there are low stock alerts */}
            {alerts.length > 0 && (
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 3, mt: 4, gap: 1 }}>
                <WarningAmberIcon color="warning" />
                <Typography variant="h5" fontWeight="600">Low Stock Alerts</Typography>
                <Box
                  sx={{
                    ml: 1,
                    px: 1.5,
                    py: 0.5,
                    borderRadius: 20,
                    bgcolor: 'warning.main',
                    color: 'white',
                    fontSize: '0.875rem',
                    fontWeight: 'bold'
                  }}
                >
                  {alerts.length}
                </Box>
              </Box>
            )}
          </>
        )}
      </Box>
    </Container>
  )
}
