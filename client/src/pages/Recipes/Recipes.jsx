import React, { useEffect, useState } from 'react'
import Container from '@mui/material/Container'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import TableContainer from '@mui/material/TableContainer'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import Chip from '@mui/material/Chip'
import DeleteIcon from '@mui/icons-material/Delete'
import AddIcon from '@mui/icons-material/Add'
import AttachMoneyIcon from '@mui/icons-material/AttachMoney'
import CurrencyRupeeIcon from '@mui/icons-material/CurrencyRupee'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useTheme } from '@mui/material/styles'
import { useSelectedStore } from '../../SelectedStoreProvider'
import { useAuth } from '../../auth/AuthProvider'
import { initFirebase, getFirestore } from '../../firebaseConfig'
import {
  collection,
  doc,
  addDoc,
  onSnapshot,
  deleteDoc,
  serverTimestamp
} from 'firebase/firestore'

export default function Recipes() {
  const { selectedStoreId } = useSelectedStore()
  const { isOwner } = useAuth()
  const [recipes, setRecipes] = useState([])
  const [items, setItems] = useState([])
  const [recipeName, setRecipeName] = useState('')
  const [ingredients, setIngredients] = useState([{ name: '', quantity: '', unit: '' }])
  const [currency, setCurrency] = useState(() => localStorage.getItem('preferredCurrency') || 'INR')
  
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))

  useEffect(() => {
    if (!selectedStoreId) return
    initFirebase()
    const db = getFirestore()

    // Subscribe to recipes
    const recipesCol = collection(doc(collection(db, 'stores'), selectedStoreId), 'recipes')
    const unsubRecipes = onSnapshot(recipesCol, (snap) => {
      const arr = []
      snap.forEach((d) => arr.push({ id: d.id, ...d.data() }))
      setRecipes(arr)
    })

    // Subscribe to items for ingredient picker
    const itemsCol = collection(doc(collection(db, 'stores'), selectedStoreId), 'items')
    const unsubItems = onSnapshot(itemsCol, (snap) => {
      const arr = []
      snap.forEach((d) => arr.push({ id: d.id, ...d.data() }))
      setItems(arr)
    })

    return () => {
      unsubRecipes()
      unsubItems()
    }
  }, [selectedStoreId])

  function addIngredientRow() {
    setIngredients([...ingredients, { name: '', quantity: '', unit: '' }])
  }

  function updateIngredient(index, field, value) {
    const updated = [...ingredients]
    updated[index][field] = value
    setIngredients(updated)
  }

  function removeIngredient(index) {
    setIngredients(ingredients.filter((_, i) => i !== index))
  }

  async function handleAddRecipe(e) {
    e.preventDefault()
    if (!recipeName || ingredients.length === 0) return
    try {
      const db = getFirestore()
      const recipesCol = collection(doc(collection(db, 'stores'), selectedStoreId), 'recipes')
      await addDoc(recipesCol, {
        name: recipeName,
        ingredients: ingredients.filter(ing => ing.name && ing.quantity),
        createdAt: serverTimestamp()
      })
      setRecipeName('')
      setIngredients([{ name: '', quantity: '', unit: '' }])
    } catch (err) {
      console.error('add recipe', err)
      alert('Failed to add recipe')
    }
  }

  async function handleDeleteRecipe(id) {
    if (!confirm('Delete this recipe?')) return
    try {
      const db = getFirestore()
      const recipeRef = doc(doc(collection(db, 'stores'), selectedStoreId), 'recipes', id)
      await deleteDoc(recipeRef)
    } catch (err) {
      console.error('delete recipe', err)
      alert('Failed to delete')
    }
  }

  function checkAvailability(recipe) {
    // Check if all ingredients are available in sufficient quantity
    // Match by ingredient name (case-insensitive)
    return recipe.ingredients?.every(ing => {
      const item = items.find(i => i.name?.toLowerCase() === ing.name?.toLowerCase())
      return item && item.quantity >= Number(ing.quantity)
    })
  }

  // Calculate the total cost of a recipe based on ingredient costs
  function calculateRecipeCost(recipe) {
    if (!recipe.ingredients || recipe.ingredients.length === 0) {
      return { total: 0, breakdown: [], hasAllPrices: false }
    }

    let total = 0
    let hasAllPrices = true
    const breakdown = []

    for (const ing of recipe.ingredients) {
      const item = items.find(i => i.name?.toLowerCase() === ing.name?.toLowerCase())
      
      if (item && item.cost !== undefined && item.cost !== null) {
        // Calculate cost per unit used
        // Assuming item.cost is total cost for item.quantity units
        const costPerUnit = item.quantity > 0 ? item.cost / item.quantity : 0
        const ingredientCost = costPerUnit * Number(ing.quantity)
        total += ingredientCost
        breakdown.push({
          name: ing.name,
          quantity: ing.quantity,
          unit: ing.unit || item.unit || '',
          costPerUnit: costPerUnit,
          totalCost: ingredientCost,
          found: true
        })
      } else {
        hasAllPrices = false
        breakdown.push({
          name: ing.name,
          quantity: ing.quantity,
          unit: ing.unit || '',
          costPerUnit: 0,
          totalCost: 0,
          found: !!item,
          noCost: true
        })
      }
    }

    return { total, breakdown, hasAllPrices }
  }

  // Format currency
  function formatCurrency(amount) {
    const symbol = currency === 'INR' ? '₹' : '$'
    return `${symbol}${amount.toFixed(2)}`
  }

  if (!selectedStoreId) {
    return (
      <Container>
        <Box sx={{ my: 4 }}>
          <Typography variant="h4">Recipes</Typography>
          <Typography sx={{ mt: 2 }}>Select a store from the header to manage recipes.</Typography>
        </Box>
      </Container>
    )
  }

  return (
    <Container maxWidth="lg">
      <Box sx={{ my: { xs: 2, sm: 5 } }}>
        <Box
          sx={{
            background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
            borderRadius: { xs: 2, sm: 3 },
            p: { xs: 2, sm: 4 },
            mb: { xs: 2, sm: 4 },
            color: 'white',
            boxShadow: '0 10px 40px rgba(245, 87, 108, 0.3)'
          }}
        >
          <Typography 
            variant={isMobile ? "h5" : "h3"} 
            component="h1" 
            fontWeight="bold" 
            gutterBottom
          >
            Recipes
          </Typography>
          <Typography variant={isMobile ? "body2" : "subtitle1"} sx={{ opacity: 0.9 }}>
            Create and manage your recipes with automatic availability checking
          </Typography>
        </Box>

        <Card
          sx={{
            mt: { xs: 2, sm: 3 },
            mb: { xs: 2, sm: 4 },
            borderRadius: { xs: 2, sm: 3 },
            boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
            overflow: 'visible'
          }}
        >
          <CardContent sx={{ p: { xs: 2, sm: 4 }, overflow: 'visible' }}>
            <Typography variant={isMobile ? "h6" : "h5"} fontWeight="600" gutterBottom>
              Add New Recipe
            </Typography>
            <Box component="form" onSubmit={handleAddRecipe}>
              <TextField
                label="Recipe Name"
                value={recipeName}
                onChange={(e) => setRecipeName(e.target.value)}
                fullWidth
                required
                sx={{ mb: { xs: 2, sm: 3 } }}
                variant="outlined"
                size={isMobile ? "small" : "medium"}
              />
              
              <Typography variant="subtitle1" fontWeight="600" gutterBottom sx={{ mt: 2, mb: 2 }}>
                Ingredients
              </Typography>
              {ingredients.map((ing, index) => (
                <Box
                  key={index}
                  sx={{
                    mb: 2,
                    p: { xs: 1.5, sm: 2 },
                    bgcolor: 'grey.50',
                    borderRadius: 2
                  }}
                >
                  <Box sx={{ mb: 1.5 }}>
                    <TextField
                      label="Ingredient Name"
                      value={ing.name}
                      onChange={(e) => updateIngredient(index, 'name', e.target.value)}
                      fullWidth
                      size="small"
                      required
                      placeholder="e.g., Flour, Sugar, Milk"
                      InputLabelProps={{ shrink: true }}
                      sx={{ 
                        '& .MuiOutlinedInput-root': {
                          bgcolor: 'white'
                        }
                      }}
                    />
                  </Box>
                  <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                    <TextField
                      label="Quantity"
                      type="number"
                      value={ing.quantity}
                      onChange={(e) => updateIngredient(index, 'quantity', e.target.value)}
                      size="small"
                      required
                      InputLabelProps={{ shrink: true }}
                      inputProps={{ min: 0, step: 0.01 }}
                      sx={{ 
                        flex: 1,
                        '& .MuiOutlinedInput-root': {
                          bgcolor: 'white'
                        }
                      }}
                    />
                    <TextField
                      label="Unit"
                      value={ing.unit}
                      onChange={(e) => updateIngredient(index, 'unit', e.target.value)}
                      size="small"
                      placeholder="kg, g, L"
                      InputLabelProps={{ shrink: true }}
                      sx={{ 
                        flex: 1,
                        '& .MuiOutlinedInput-root': {
                          bgcolor: 'white'
                        }
                      }}
                    />
                    <IconButton
                      onClick={() => removeIngredient(index)}
                      color="error"
                      size="small"
                      disabled={ingredients.length === 1}
                    >
                      <DeleteIcon />
                    </IconButton>
                  </Box>
                </Box>
              ))}
              <Button
                startIcon={<AddIcon />}
                onClick={addIngredientRow}
                variant="outlined"
                size={isMobile ? "small" : "medium"}
                sx={{ mb: { xs: 2, sm: 3 } }}
              >
                Add Ingredient
              </Button>
              <Box>
                <Button
                  type="submit"
                  variant="contained"
                  size={isMobile ? "medium" : "large"}
                  fullWidth={isMobile}
                  sx={{
                    background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                    px: { xs: 2, sm: 4 },
                    py: { xs: 1, sm: 1.5 },
                    fontWeight: 'bold'
                  }}
                >
                  Save Recipe
                </Button>
              </Box>
            </Box>
          </CardContent>
        </Card>

        <Typography variant={isMobile ? "h6" : "h5"} fontWeight="600" gutterBottom sx={{ mb: { xs: 2, sm: 3 } }}>
          Saved Recipes
        </Typography>
        {recipes.length === 0 ? (
          <Card sx={{ borderRadius: { xs: 2, sm: 3 }, p: { xs: 2, sm: 3 }, textAlign: 'center', bgcolor: 'grey.50' }}>
            <Typography color="text.secondary">No recipes yet. Create your first recipe above!</Typography>
          </Card>
        ) : (
          <Card sx={{ borderRadius: { xs: 2, sm: 3 }, boxShadow: '0 4px 20px rgba(0,0,0,0.08)', overflow: 'hidden' }}>
            <TableContainer sx={{ maxWidth: '100%', overflowX: 'auto' }}>
              <Table sx={{ minWidth: isMobile ? 500 : 'auto' }}>
                <TableHead>
                  <TableRow sx={{ bgcolor: 'grey.100' }}>
                    <TableCell sx={{ fontWeight: 'bold', fontSize: isMobile ? '0.8rem' : '0.875rem' }}>Recipe</TableCell>
                    <TableCell sx={{ fontWeight: 'bold', fontSize: isMobile ? '0.8rem' : '0.875rem' }}>Ingredients</TableCell>
                    {isOwner && (
                      <TableCell sx={{ fontWeight: 'bold', fontSize: isMobile ? '0.8rem' : '0.875rem' }}>
                        Cost
                      </TableCell>
                    )}
                    <TableCell sx={{ fontWeight: 'bold', fontSize: isMobile ? '0.8rem' : '0.875rem' }}>Status</TableCell>
                    <TableCell sx={{ fontWeight: 'bold', fontSize: isMobile ? '0.8rem' : '0.875rem' }}>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {recipes.map((recipe) => {
                    const available = checkAvailability(recipe)
                    const costInfo = calculateRecipeCost(recipe)
                    return (
                      <TableRow
                        key={recipe.id}
                        sx={{
                          '&:hover': { bgcolor: 'grey.50' },
                          transition: 'background-color 0.2s'
                        }}
                      >
                        <TableCell>
                          <Typography fontWeight="600" fontSize={isMobile ? '0.85rem' : '1rem'}>
                            {recipe.name}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          {recipe.ingredients?.map((ing, i) => (
                            <Box key={i} sx={{ mb: 0.5 }}>
                              <Typography variant="body2" fontSize={isMobile ? '0.75rem' : '0.875rem'}>
                                {ing.name}: <strong>{ing.quantity}</strong> {ing.unit || ''}
                              </Typography>
                            </Box>
                          ))}
                        </TableCell>
                        {isOwner && (
                          <TableCell>
                            <Tooltip
                              title={
                                <Box sx={{ p: 1 }}>
                                  <Typography variant="subtitle2" fontWeight="bold" sx={{ mb: 1 }}>
                                    Cost Breakdown:
                                  </Typography>
                                  {costInfo.breakdown.map((item, idx) => (
                                    <Box key={idx} sx={{ mb: 0.5 }}>
                                      <Typography variant="body2">
                                        {item.name}: {item.quantity} {item.unit}
                                        {item.noCost ? (
                                          <span style={{ color: '#ffab00' }}> (no price set)</span>
                                        ) : (
                                          <span> = {formatCurrency(item.totalCost)}</span>
                                        )}
                                      </Typography>
                                    </Box>
                                  ))}
                                  <Box sx={{ mt: 1, pt: 1, borderTop: '1px solid rgba(255,255,255,0.3)' }}>
                                    <Typography variant="body2" fontWeight="bold">
                                      Total: {formatCurrency(costInfo.total)}
                                    </Typography>
                                  </Box>
                                  {!costInfo.hasAllPrices && (
                                    <Typography variant="caption" sx={{ color: '#ffab00', display: 'block', mt: 1 }}>
                                      * Some ingredients don't have prices set in inventory
                                    </Typography>
                                  )}
                                </Box>
                              }
                              arrow
                              placement="top"
                            >
                              <Box sx={{ cursor: 'pointer' }}>
                                <Chip
                                  icon={currency === 'INR' ? <CurrencyRupeeIcon /> : <AttachMoneyIcon />}
                                  label={formatCurrency(costInfo.total)}
                                  color={costInfo.hasAllPrices ? 'primary' : 'warning'}
                                  variant={costInfo.hasAllPrices ? 'filled' : 'outlined'}
                                  size="small"
                                  sx={{ fontWeight: 'bold' }}
                                />
                                {!costInfo.hasAllPrices && (
                                  <Typography variant="caption" color="warning.main" display="block">
                                    *partial
                                  </Typography>
                                )}
                              </Box>
                            </Tooltip>
                          </TableCell>
                        )}
                        <TableCell>
                          <Box
                            sx={{
                              display: 'inline-block',
                              px: { xs: 1, sm: 2 },
                              py: 0.5,
                              borderRadius: 20,
                              bgcolor: available ? 'success.light' : 'error.light',
                              color: available ? 'success.dark' : 'error.dark',
                              fontWeight: 'bold',
                              fontSize: isMobile ? '0.7rem' : '0.875rem'
                            }}
                          >
                            {available ? 'Available' : 'Unavailable'}
                          </Box>
                        </TableCell>
                        <TableCell>
                          <IconButton onClick={() => handleDeleteRecipe(recipe.id)} color="error" size="small">
                            <DeleteIcon fontSize={isMobile ? "small" : "medium"} />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          </Card>
        )}
      </Box>
    </Container>
  )
}
